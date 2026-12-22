// Single API endpoint. Data lives in Upstash Redis, behind your password.
const crypto = require('crypto');

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const PASSWORD = process.env.APP_PASSWORD;            // admin: uploads and edits content
const USER_PASSWORD = process.env.USER_PASSWORD || ''; // learner (optional): read-only panel
// More learners (optional): USERS = "rahim:pass1,karim:pass2". Each password must be different.
const USERS = String(process.env.USERS || '').split(',').map(s => {
  const i = s.indexOf(':');
  return { name: s.slice(0, i).trim().toLowerCase(), pw: s.slice(i + 1).trim() };
}).filter(u => /^[a-z0-9_-]{1,24}$/.test(u.name) && u.pw);
const USER_OK = ['ping','login','getTree','getPage','getFileChunk','getProgress','saveProgress','getPrompts','getLog','saveLog','getShared'];

const TREE_KEY = 'notes:tree';
const REV_KEY = 'notes:treerev';          // goes up by 1 on every tree save; used to detect a save from another device
const TOKEN_DAYS = 60;
const MAX_FAILS = 8, LOCK_SECONDS = 900;   // 8 wrong passwords from one address locks it for 15 minutes
const PROMPTS_KEY = 'notes:prompts';
const LOG_KEY = 'notes:studylog';
const pageKey = id => 'notes:page:' + id;
const progKey = id => 'notes:progress:' + id;
const fileKey = (id, i) => 'notes:file:' + id + ':' + i;
const validId = id => typeof id === 'string' && /^[a-z0-9_-]{1,40}$/i.test(id);

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

// Login tokens: "<expiry>.<signature>". The signature depends on APP_PASSWORD, so changing the password signs every device out.
const SECRET = () => crypto.createHash('sha256').update('notes-token|' + PASSWORD + '|' + (process.env.SESSION_SECRET || '')).digest();
const sign = exp => crypto.createHmac('sha256', SECRET()).update(String(exp)).digest('base64url');
// admin: "exp.sig", shared learner: "exp.u.sig", named learner: "exp.u.name.sig"
const userKey = name => { const u = USERS.find(x => x.name === name); return u ? name + ':' + u.pw : ''; };
function makeToken(role, name) {
  const exp = Date.now() + TOKEN_DAYS * 864e5;
  if (role !== 'user') return exp + '.' + sign(exp);
  return name ? exp + '.u.' + name + '.' + sign(exp + 'u:' + userKey(name)) : exp + '.u.' + sign(exp + 'u');
}
function readToken(t) {   // returns { role, name } or null
  const p = String(t || '').split('.'); const exp = p[0], sig = p[p.length - 1];
  if (!(Number(exp) > Date.now()) || !sig) return null;
  let msg = exp, role = 'admin', name = '';
  if (p.length === 3 && p[1] === 'u') { msg = exp + 'u'; role = 'user'; }
  else if (p.length === 4 && p[1] === 'u' && userKey(p[2])) { name = p[2]; msg = exp + 'u:' + userKey(name); role = 'user'; }
  else if (p.length !== 2) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(msg));
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? { role, name } : null;
}
const clientId = req => crypto.createHash('sha256').update(String((req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'x')).digest('hex').slice(0, 24);
const ALLOWED = ['https://localhost', 'http://localhost', 'capacitor://localhost'];
function cors(req, res) {   // only this site and the Android app may call the API from a browser
  const o = req.headers.origin; res.setHeader('Vary', 'Origin');
  if (o && (ALLOWED.includes(o) || o === 'https://' + req.headers.host)) res.setHeader('Access-Control-Allow-Origin', o);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-token, x-password');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
}

// atomic "save only if nobody else saved first"
const CAS = `local r = redis.call('GET', KEYS[2]) or '0'
if r ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2])
redis.call('SET', KEYS[2], ARGV[3])
return 1`;
async function readTree() {
  const [raw, rev] = await redis(['MGET', TREE_KEY, REV_KEY]);
  return { tree: raw ? JSON.parse(raw) : { subjects: [] }, rev: Number(rev || 0) };
}

function sameText(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!URL_ || !TOKEN || !PASSWORD)
    return res.status(500).json({ error: 'Server not configured (missing env vars)' });

  // 1) a valid login token, or 2) the password (login, and old app versions), with a lockout after repeated wrong passwords
  const pw = req.headers['x-password'], tk = req.headers['x-token'];
  let lockKey = null, isLogin = false;
  let { role, name } = readToken(tk) || { role: null, name: '' };
  if (!role) {
    if (!pw) return res.status(401).json({ error: 'Please sign in again' });
    lockKey = 'notes:fail:' + clientId(req);
    try {
      if (Number(await redis(['GET', lockKey]) || 0) >= MAX_FAILS)
        return res.status(429).json({ error: 'Too many wrong passwords. Try again in 15 minutes.' });
    } catch (e) { /* if the counter is unavailable, do not block */ }
    const isAdmin = sameText(pw, PASSWORD);
    const named = isAdmin ? null : USERS.find(u => sameText(pw, u.pw));
    const isUser = !isAdmin && (!!named || (!!USER_PASSWORD && sameText(pw, USER_PASSWORD)));
    if (!isAdmin && !isUser) {
      try { if (await redis(['INCR', lockKey]) === 1) await redis(['EXPIRE', lockKey, String(LOCK_SECONDS)]); } catch (e) {}
      return res.status(401).json({ error: 'Wrong password' });
    }
    isLogin = true; role = isAdmin ? 'admin' : 'user'; name = named ? named.name : '';
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const { action } = body;
  if (role === 'user' && !USER_OK.includes(action)) return res.status(403).json({ error: 'Admins only' });

  // every learner has their own progress, points and right/wrong counts
  const mine = 'notes:u:' + (name || '_') + ':';
  const myProg = id => role === 'user' ? mine + 'progress:' + id : progKey(id);

  try {
    switch (action) {
      case 'ping':
        return res.json({ ok: true });

      case 'login': {
        if (!isLogin) return res.json({ token: makeToken(role, name), role, name });
        try { await redis(['DEL', lockKey]); } catch (e) {}
        return res.json({ token: makeToken(role, name), role, name });
      }

      case 'getTree': {
        const out = await readTree();
        if (role !== 'user') return res.json(out);
        const flat = (await redis(['HGETALL', mine + 'stats'])) || [];
        const st = {};
        for (let i = 0; i < flat.length; i += 2) st[flat[i]] = JSON.parse(flat[i + 1]);
        for (const s of out.tree.subjects) for (const t of s.topics) for (const x of t.subs) {
          x.stats = st[x.id] || null;
          x.status = x.stats ? 'completed' : 'incomplete';
          x.done = []; delete x.date;
        }
        return res.json(out);
      }

      case 'saveTree': {
        if (!body.tree || !Array.isArray(body.tree.subjects))
          return res.status(400).json({ error: 'Bad tree' });
        const str = JSON.stringify(body.tree);
        if (str.length > 900_000) return res.status(413).json({ error: 'Tree too large' });
        if (typeof body.rev !== 'number') {   // an old app version that does not send a revision: save as before
          const cur = Number(await redis(['GET', REV_KEY]) || 0);
          await redis(['SET', TREE_KEY, str]); await redis(['SET', REV_KEY, String(cur + 1)]);
          return res.json({ ok: true, rev: cur + 1 });
        }
        const next = body.rev + 1;
        let done;
        try { done = await redis(['EVAL', CAS, '2', TREE_KEY, REV_KEY, String(body.rev), str, String(next)]); }
        catch (e) {   // EVAL not available: same check without the atomic guarantee
          const cur = Number(await redis(['GET', REV_KEY]) || 0);
          if (cur === body.rev) { await redis(['SET', TREE_KEY, str]); await redis(['SET', REV_KEY, String(next)]); done = 1; } else done = 0;
        }
        if (Number(done) === 1) return res.json({ ok: true, rev: next });
        return res.status(409).json({ error: 'conflict', ...(await readTree()) });
      }

      case 'getPrompts': {
        const raw = await redis(['GET', PROMPTS_KEY]);
        return res.json({ prompts: raw ? JSON.parse(raw) : [] });
      }

      case 'savePrompts': {
        if (!Array.isArray(body.prompts)) return res.status(400).json({ error: 'Bad prompts' });
        const str = JSON.stringify(body.prompts);
        if (str.length > 400_000) return res.status(413).json({ error: 'Too large' });
        await redis(['SET', PROMPTS_KEY, str]);
        return res.json({ ok: true });
      }

      case 'getLog': {
        const raw = await redis(['GET', role === 'user' ? mine + 'log' : LOG_KEY]);
        return res.json({ log: raw ? JSON.parse(raw) : {} });
      }

      case 'saveLog': {
        if (!body.log || typeof body.log !== 'object' || Array.isArray(body.log)) return res.status(400).json({ error: 'Bad log' });
        const str = JSON.stringify(body.log);
        if (str.length > 900_000) return res.status(413).json({ error: 'Log too large' });
        await redis(['SET', role === 'user' ? mine + 'log' : LOG_KEY, str]);
        return res.json({ ok: true });
      }

      case 'getPage': {
        if (!validId(body.id)) return res.status(400).json({ error: 'Bad id' });
        const html = await redis(['GET', pageKey(body.id)]);
        return res.json({ html: html || '' });
      }

      case 'savePage': {
        if (!validId(body.id) || typeof body.html !== 'string')
          return res.status(400).json({ error: 'Bad request' });
        if (body.html.length > 3_500_000)
          return res.status(413).json({ error: 'HTML too large (max ~3.5 MB)' });
        await redis(['SET', pageKey(body.id), body.html]);
        return res.json({ ok: true });
      }

      case 'putFileChunk': {
        const i = body.i;
        if (!validId(body.id) || !Number.isInteger(i) || i < 0 || i > 99
          || typeof body.data !== 'string' || body.data.length > 800_000
          || !/^[A-Za-z0-9+/=]*$/.test(body.data))
          return res.status(400).json({ error: 'Bad chunk' });
        await redis(['SET', fileKey(body.id, i), body.data]);
        return res.json({ ok: true });
      }

      case 'getFileChunk': {
        const i = body.i;
        if (!validId(body.id) || !Number.isInteger(i) || i < 0 || i > 99)
          return res.status(400).json({ error: 'Bad request' });
        const data = await redis(['GET', fileKey(body.id, i)]);
        if (data == null) return res.status(404).json({ error: 'File part missing' });
        return res.json({ data });
      }

      case 'deleteFiles': {
        const keys = [];
        for (const f of (body.files || []).slice(0, 200)) {
          if (!f || !validId(f.id)) continue;
          const n = Math.min(Number(f.n) || 0, 100);
          for (let i = 0; i < n; i++) keys.push(fileKey(f.id, i));
        }
        if (keys.length) await redis(['DEL', ...keys]);
        return res.json({ ok: true });
      }

      case 'getShared': {   // the admin's content, read only
        if (body.id === 'deadlines') {
          const raw = await redis(['GET', LOG_KEY]);
          const l = (raw && JSON.parse(raw).deadlines) || [];
          return res.json({ data: { list: l.map(d => ({ ...d, files: [], fired: false })) } });
        }
        if (!validId(body.id) || !(body.id === 'shelf' || body.id.startsWith('si_'))) return res.status(400).json({ error: 'Bad id' });
        const raw = await redis(['GET', progKey(body.id)]);
        return res.json({ data: raw ? JSON.parse(raw) : {} });
      }

      case 'getProgress': {
        if (!validId(body.id)) return res.status(400).json({ error: 'Bad id' });
        const raw = await redis(['GET', myProg(body.id)]);
        return res.json({ data: raw ? JSON.parse(raw) : {} });
      }

      case 'saveProgress': {
        if (!validId(body.id) || typeof body.data !== 'object' || !body.data)
          return res.status(400).json({ error: 'Bad request' });
        const str = JSON.stringify(body.data);
        if (str.length > 500_000) return res.status(413).json({ error: 'Progress too large' });
        await redis(['SET', myProg(body.id), str]);
        if (role === 'user' && body.id !== 'points') {
          let c = 0, w = 0;
          for (const v of Object.values(body.data)) { c += Number(v && v.c) || 0; w += Number(v && v.w) || 0; }
          if (c + w) await redis(['HSET', mine + 'stats', body.id, JSON.stringify({ c, w })]);
          else await redis(['HDEL', mine + 'stats', body.id]);
        }
        return res.json({ ok: true });
      }

      case 'deletePages': {
        const ids = (body.ids || []).filter(validId);
        if (ids.length) await redis(['DEL', ...ids.map(pageKey), ...ids.map(progKey)]);
        return res.json({ ok: true });
      }

      default:
        return res.status(400).json({ error: 'Unknown action' });
    }
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
};
