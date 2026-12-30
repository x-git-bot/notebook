const app = document.getElementById('app');
let pass = localStorage.getItem('nn_tok') || '';   // login token; the password itself is never stored on the device
// Inside the Android app (APK) the files are local, so requests go to your Vercel address
const LOCAL = !!window.Capacitor && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const IS_APP = !!window.Capacitor;
let apiBase = LOCAL ? (localStorage.getItem('nn_api') || '') : '';
let tree = { subjects: [] };
let fromLearn = false, learnSel = '';
let role = localStorage.getItem('nn_role') || 'admin';   // 'admin' uploads content, 'user' learns
const ADMIN_ONLY = /^(saveTree|savePrompts|savePage|putFileChunk|deleteFiles|deletePages)$/;

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const go = p => { location.hash = p; };

function toast(m) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = m;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}

const I={chk:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',star:'<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8z"/>',sync:'<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',power:'<path d="M12 3v9M6.3 7.5a8 8 0 1 0 11.4 0"/>',cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',back:'<path d="M15 5l-7 7 7 7"/>',reset:'<path d="M4 12a8 8 0 1 1 3 6.2M4 19v-5h5"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H19v-5"/><path d="M9 8h6"/>',clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',chart:'<path d="M5 20V10M12 20V4M19 20v-7"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',chev:'<path d="M6 9l6 6 6-6"/>',bell:'<path d="M6 17h12l-1.5-2V10a4.5 4.5 0 1 0-9 0v5zM10 20a2 2 0 0 0 4 0"/>',grip:'<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',dl:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',l:'<path d="M15 5l-7 7 7 7"/>',r:'<path d="M9 5l7 7-7 7"/>',flame:'<path d="M12 3c.6 3.2 4.5 5 4.5 9.6A4.5 4.5 0 0 1 12 17a4.5 4.5 0 0 1-4.5-4.4c0-1.7.8-2.8 1.7-3.8.2 1.2.8 1.9 1.6 2.2C10.5 8.2 10.8 5.5 12 3z"/>',plus:'<path d="M12 5v14M5 12h14"/>',pdf:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 14h5M9.5 17h5"/>'};
I.shelf='<path d="M5 4h4v13H5zM10.5 7h3.5v10h-3.5zM16 5.5l3.6-.9 2.4 12-3.6.9zM3 20.5h18"/>';
const ic = n => `<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
const fmt = s => new Date(s + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const INT = [1, 3, 7, 21, 45]; // spaced repetition gaps (days after study date)
function tasks() {
  const out = [];
  tree.subjects.forEach(s => s.topics.forEach(t => t.subs.forEach(x => {
    if (x.status !== 'revision' || !x.date) return;
    INT.forEach((n, i) => { const due = addDays(x.date, n); out.push({ s, t, x, due, r: i + 1, done: (x.done || []).includes(due) }); });
  })));
  return out;
}

const NOTE_THEME = ':root{--bg:#131f24;--card:#1f2c33;--line:#37464f;--tx:#f1f7fb;--mu:#8fa5b2;--red:#ff4b4b;--green:#58cc02;--blue:#1cb0f6;color-scheme:dark}:root[data-theme=light]{--bg:#ffffff;--card:#ffffff;--line:#cfd8de;--tx:#3c3c3c;--mu:#777777;--red:#ff4b4b;--green:#58cc02;--blue:#1cb0f6;color-scheme:light}body{font-size:16px!important;line-height:1.7!important;font-weight:600}p{margin:0 0 1.1em!important}li{margin:0 0 .5em!important}h1,h2,h3{line-height:1.3!important;margin:1.1em 0 .5em!important;font-weight:900!important}h1{font-size:24px!important}h2{font-size:19px!important;color:var(--blue)}h3{font-size:16px!important}'
  + "body{font-family:'Nunito','Noto Sans Bengali',system-ui,sans-serif!important}h1,h2,h3,.label,.tab{font-family:'Nunito','Noto Sans Bengali',system-ui,sans-serif!important;letter-spacing:0}.note,.q{border-radius:20px!important;border:2px solid var(--line)!important;border-bottom-width:4px!important}.q button.opt{border-radius:16px!important;border:2px solid var(--line)!important;border-bottom-width:4px!important;font-weight:600;background:var(--card)!important}.q button.opt b,.q .qt b,.ex b{font-weight:900!important}.q button.opt:active{transform:translateY(2px)}.q button.right{background:#d7ffb8!important;border-color:var(--green)!important;color:#3d8c00!important}.q button.wrong{background:#ffdfe0!important;border-color:var(--red)!important;color:#d12b2b!important}.tab{border-radius:14px!important;border:2px solid var(--line)!important;border-bottom-width:4px!important;font-weight:900!important;text-transform:uppercase}.tab.on{background:var(--blue)!important;border-color:#1899d6!important;color:#fff!important}.red{color:var(--blue)!important}.bar{border-bottom:2px solid var(--line)!important}";
const NOTE_EXAM = `.q .label{display:flex;justify-content:space-between;align-items:center}.star{background:none;border:0;font-size:26px;line-height:1;color:var(--mu);padding:0 4px;cursor:pointer}.star.on{color:#ffc800}.bar{flex-wrap:wrap}.acts{flex-basis:100%;display:flex;gap:6px;flex-wrap:wrap}.tab.go{background:var(--green)!important;color:#fff!important;border-color:#46a302!important}.exh{display:flex;align-items:center;gap:12px;width:100%}.tmr{font-weight:900;font-size:22px;background:var(--blue);color:#fff;padding:6px 14px;border-radius:14px;border-bottom:4px solid #1899d6;min-width:84px;text-align:center}.tmr.low{background:var(--red);border-bottom-color:#d12b2b}.exi{flex:1;font-weight:800;line-height:1.25}.exi small{display:block;color:var(--mu);font-size:11px;font-weight:700}.q button.opt.sel{border-color:var(--blue)!important;background:#ddf4ff!important;color:#0a6fa3!important}.exf{display:flex;gap:8px;justify-content:center;margin:16px 0;flex-wrap:wrap}.res{text-align:center;padding:18px 4px}.pct{font-size:58px;font-weight:900;color:var(--blue);line-height:1.1}.rg{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}.rg span{background:var(--card);border:2px solid var(--line);border-bottom-width:4px;border-radius:14px;padding:10px 4px;font-weight:800;font-size:11px;color:var(--mu)}.rg b{display:block;font-size:20px;color:var(--tx)}.rg b.g{color:var(--green)}.rg b.r{color:var(--red)}`;
const noteCss = () => fontCss + NOTE_THEME + NOTE_EXAM;
/* ---- MCQ progress bridge: pages talk to the server through NP ---- */
const HELPER = '<script>(function(){var s={},rs=[];window.NP={loaded:false,data:function(){return s},record:function(id,ok,p){var a=s[id]||(s[id]={c:0,w:0});ok?a.c++:a.w++;a.last=!!ok;a.p=p;a.t=Date.now();parent.postMessage({np:"rec",id:id,ok:!!ok,p:p},"*");return a},reset:function(){parent.postMessage({np:\"reset\"},\"*\")},patch:function(it){it.forEach(function(x){var a=s[x.id]||(s[x.id]={c:0,w:0}),k;for(k in (x.set||{}))a[k]=x.set[k];(x.del||[]).forEach(function(k){delete a[k]})});parent.postMessage({np:"patch",items:it},"*")},onReady:function(f){rs.push(f);if(NP.loaded)f()}};addEventListener("message",function(e){if(e.data&&e.data.np==="init"){s=e.data.data||{};if(e.data.theme){document.documentElement.setAttribute("data-theme",e.data.theme)}if(e.data.css&&!NP._f){NP._f=1;var st=document.createElement("style");st.textContent=e.data.css;(document.head||document.documentElement).appendChild(st)}NP.loaded=true;rs.forEach(function(f){f()})}});parent.postMessage({np:"hello"},"*")})()<\/script>';
const wrap = h => { const nd = isNd(h); h = nd ? renderNd(h) : h; const H = nd ? HELPER : HELPER + KATEX_HEAD; return /<head[^>]*>/i.test(h) ? h.replace(/<head[^>]*>/i, m => m + H) : H + h; };
let cur = null, saveT = null, pending = null;
function sums(p) { let c = 0, w = 0; for (const k in p) { c += p[k].c || 0; w += p[k].w || 0; } return { c, w }; }
function updStat() { const el = document.getElementById('st'); if (el && cur) { const { c, w } = sums(cur.prog); el.textContent = `${c} right · ${w} wrong`; } }
async function doSave() {
  saveT = null; const c = pending; if (!c || !c.save) return;
  try {
    await api('saveProgress', { id: c.id, data: c.prog });
    const f = findSub(c.id); if (f) { f.x.stats = sums(c.prog); await persist(); }
  } catch (e) { toast('Progress not saved'); }
}
function beacon() {
  if (!saveT || !pending || !pending.save) return;
  clearTimeout(saveT); saveT = null; queue('saveProgress', { id: pending.id, data: pending.prog });
  fetch(apiBase + '/api/notes', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'x-token': pass },
    body: JSON.stringify({ action: 'saveProgress', id: pending.id, data: pending.prog }) }).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') beacon(); });
addEventListener('pagehide', beacon);
function flush() { if (saveT) { clearTimeout(saveT); doSave(); } }
window.addEventListener('message', e => {
  const m = e.data; if (!m || !m.np || !cur) return;
  const fr = document.getElementById(cur.frame); if (!fr || e.source !== fr.contentWindow) return;
  if (m.np === 'hello') return fr.contentWindow.postMessage({ np: 'init', data: cur.prog, css: noteCss(), theme: resolvedTheme() }, '*');
  if (m.np === 'reset') {
    const c = cur; if (!c || !c.save) return;
    ask({ title: 'Reset progress?', input: false, ok: 'Reset', danger: true, msg: 'Right and wrong history for this page will be cleared.' }).then(yes => {
      if (!yes || cur !== c) return;
      c.prog = {}; updStat(); idbSet('prog:' + c.id, { data: {} }); pending = c; clearTimeout(saveT); saveT = setTimeout(doSave, 150);
      fr.contentWindow.postMessage({ np: 'init', data: {}, css: noteCss(), theme: resolvedTheme() }, '*');
    });
    return;
  }
  if (m.np === 'patch') {
    (m.items || []).forEach(it => { const a = cur.prog[it.id] || (cur.prog[it.id] = { c: 0, w: 0 }); Object.assign(a, it.set || {}); (it.del || []).forEach(k => delete a[k]); });
    updStat(); if (cur.save) { idbSet('prog:' + cur.id, { data: cur.prog }); pending = cur; clearTimeout(saveT); saveT = setTimeout(doSave, 150); }
    return;
  }
  if (m.np === 'rec') {
    const a = cur.prog[m.id] || (cur.prog[m.id] = { c: 0, w: 0 });
    m.ok ? a.c++ : a.w++; a.last = !!m.ok; a.p = m.p; a.t = Date.now(); updStat(); if (cur.save) ptAdd();
    if (cur.save) { idbSet('prog:' + cur.id, { data: cur.prog }); pending = cur; clearTimeout(saveT); saveT = setTimeout(doSave, 150); }
  }
});

/* ---------- offline: local database (IndexedDB) ---------- */
const idb = new Promise(res => { try { const r = indexedDB.open('nn', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); } setTimeout(() => res(null), 1500); });
const idbGet = k => idb.then(db => db ? new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }) : undefined);
const idbSet = (k, v) => idb.then(db => db ? new Promise(res => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); }) : undefined);

/* ---------- API with offline cache + outbox ---------- */
async function rawApi(action, data = {}, ms = 9000) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
  let r;
  try {
    r = await fetch(apiBase + '/api/notes', {
      method: 'POST', signal: ac.signal,
      headers: { 'Content-Type': 'application/json', 'x-token': pass },
      body: JSON.stringify({ action, ...data })
    });
  } finally { clearTimeout(tm); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { const e = new Error(j.error || 'Please sign in again'); e.auth = true; throw e; }
  if (!r.ok) { const e = new Error(j.error || 'Server error'); e.server = true; e.status = r.status; e.body = j; throw e; }
  return j;
}
async function loginApi(pw) {   // the only call that sends the password; the server answers with a 60-day token
  const r = await fetch(apiBase + '/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-password': pw }, body: JSON.stringify({ action: 'login' }) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { const e = new Error(j.error || 'Wrong password'); e.auth = true; throw e; }
  if (!r.ok || !j.token) { const e = new Error(j.error || 'Server error'); e.server = true; throw e; }
  return { token: j.token, role: j.role || 'admin', name: j.name || '' };
}
/* ---- sync: tree saves carry a revision number; if another device saved first, the two versions are merged ---- */
let treeRev = 0, baseTree = null;
const clone = o => JSON.parse(JSON.stringify(o));
async function saveTreeNet(local) {
  for (let i = 0; i < 4; i++) {
    try { const j = await rawApi('saveTree', { tree: local, rev: treeRev }); treeRev = j.rev; baseTree = clone(local); return local; }
    catch (e) {
      if (e.status !== 409 || !e.body || !e.body.tree) throw e;
      local = merge3(baseTree || e.body.tree, local, e.body.tree); treeRev = e.body.rev || 0; baseTree = clone(e.body.tree); mergedNow = true;
    }
  }
  throw new Error('Could not sync: too many changes at once. Try again.');
}
let mergedNow = false;
const pendingTree = async () => { const o = await idbGet('outbox'); return !!(o && o['saveTree:']); };
const RK = { getTree: () => 'tree', getPrompts: () => 'prompts', getLog: () => 'log', getProgress: d => 'prog:' + d.id, getShared: d => 'shared:' + d.id };
const qk = (a, d) => a + ':' + (d.id || '');
let warned = false, offTxt = '';
const wipeLocal = () => idb.then(db => db ? new Promise(res => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').clear(); t.oncomplete = t.onerror = () => res(); }) : undefined);
async function queue(action, data) { const o = (await idbGet('outbox')) || {}; o[qk(action, data)] = { action, data }; await idbSet('outbox', o); setOff(); }
async function unqueue(action, data) { const o = await idbGet('outbox'); const k = qk(action, data); if (o && o[k]) { delete o[k]; await idbSet('outbox', o); } }
function setOff(t) {
  if (t !== undefined) offTxt = t;
  idbGet('outbox').then(o => {
    const n = o ? Object.keys(o).length : 0, el = document.getElementById('off');
    if (el) el.textContent = (navigator.onLine ? '' : 'Offline · ') + offTxt + (n ? ` · ${n} to sync` : '');
  });
}
async function api(action, data = {}) {
  if (role === 'user' && ADMIN_ONLY.test(action)) return { ok: true };   // learners never write content
  // keep a local copy of everything written, so offline reads match
  if (action === 'saveTree') await idbSet('tree', { tree: data.tree, rev: treeRev, base: baseTree });
  else if (action === 'savePrompts') await idbSet('prompts', { prompts: data.prompts });
  else if (action === 'saveLog') await idbSet('log', { log: data.log });
  else if (action === 'saveProgress') await idbSet('prog:' + data.id, { data: data.data });
  else if (action === 'savePage') await idbSet('page:' + data.id, { html: data.html, v: data.v || 0 });
  try {
    let j;
    if (action === 'saveTree') {
      mergedNow = false; const saved = await saveTreeNet(data.tree); j = { ok: true };
      if (mergedNow) { tree = saved; normTree(); toast('Merged with changes from another device'); }
      await idbSet('tree', { tree: saved, rev: treeRev, base: baseTree });
    } else j = await rawApi(action, data);
    if (action === 'getTree') { treeRev = j.rev || 0; baseTree = clone(j.tree); idbSet('tree', { tree: j.tree, rev: treeRev, base: baseTree }); }
    else if (RK[action]) idbSet(RK[action](data), j);
    if (action.startsWith('save')) unqueue(action, data);
    warned = false; return j;
  } catch (e) {
    if (e.auth || e.server) throw e;
    if (RK[action]) { const c = await idbGet(RK[action](data)); if (c) return c; }
    if (action.startsWith('save')) {
      await queue(action, data);
      if (!warned) { warned = true; toast('Offline: saved on this device, will sync later'); }
      return { ok: true, queued: true };
    }
    throw new Error('Offline');
  }
}
let flushing = false;
async function flushOutbox() {
  if (flushing) return; flushing = true;
  try {
    const o = await idbGet('outbox'); if (!o) return;
    for (const k of Object.keys(o)) {
      try {
        if (o[k].action === 'saveTree') { mergedNow = false; const saved = await saveTreeNet(o[k].data.tree); tree = saved; normTree(); await idbSet('tree', { tree: saved, rev: treeRev, base: baseTree }); if (!busy()) route(); }
        else await rawApi(o[k].action, o[k].data);
      } catch (e) { if (!e.server) break; if (e.status >= 500 || e.status === 429) break; }   // temporary problem: keep it queued and retry later
      const c = (await idbGet('outbox')) || {}; delete c[k]; await idbSet('outbox', c);
    }
  } finally { flushing = false; setOff(); }
}
/* page HTML: cached on the phone, re-downloaded only when its version changes */
async function loadPage(id) {
  const f = ctxOf(id), v = (f && f.x.v) || 0, c = await idbGet('page:' + id);
  if (c && (c.v || 0) === v) return c.html;
  try { const j = await api('getPage', { id }); await idbSet('page:' + id, { html: j.html, v }); return j.html; }
  catch (e) { if (c) return c.html; throw e; }
}
let pf = false, pfAt = 0;
async function prefetchAll() {
  if (pf || !navigator.onLine || Date.now() - pfAt < 6e5) return; pf = true; pfAt = Date.now();   // at most every 10 minutes
  const subs = tree.subjects.flatMap(s => s.topics.flatMap(t => t.subs)).concat(tree.routine ? [{ id: 'routine' }] : []).filter(x => x.id === 'routine' ? tree.routine.locked : x.locked);
  let n = 0, bad = 0; setOff(`Saving offline 0/${subs.length}`);
  for (let i = 0; i < subs.length; i += 3)
    await Promise.all(subs.slice(i, i + 3).map(async x => {
      try { await loadPage(x.id); await api('getProgress', { id: x.id }); } catch { bad++; }
      setOff(`Saving offline ${++n}/${subs.length}`);
    }));
  for (const d of dlList()) for (const f of d.files || []) { if (f.url) continue; try { await loadFile(f); } catch {} }
  pf = false; setOff(bad ? `Offline: ${bad} missing` : '');
}

async function persist() {
  try { await api('saveTree', { tree }); }
  catch (e) { toast('Save failed: ' + e.message); }
  scheduleSoon();
}

function ask({ title, value = '', type = 'text', input = true, ok = 'OK', danger = false, msg = '' }) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box"><h3>${esc(title)}</h3>${msg ? `<p>${esc(msg)}</p>` : ''}
      ${input ? `<input id="mi" type="${type}" value="${esc(value)}" maxlength="80" autocomplete="off">` : ''}
      <div class="row"><button class="btn ghost" id="mc">Cancel</button>
      <button class="btn ${danger ? 'danger' : ''}" id="mo">${esc(ok)}</button></div></div>`;
    document.body.appendChild(d);
    const i = d.querySelector('#mi');
    if (i) { i.focus(); if (type === 'text') i.select(); i.addEventListener('keydown', e => { if (e.key === 'Enter') d.querySelector('#mo').click(); }); }
    const close = v => { d.remove(); res(v); };
    d.querySelector('#mc').onclick = () => close(null);
    d.querySelector('#mo').onclick = () => close(input ? (i.value.trim() || null) : true);
    d.onclick = e => { if (e.target === d) close(null); };
  });
}

/* ---------- tree helpers ---------- */
function findSubject(id) { return tree.subjects.find(s => s.id === id); }
function findTopic(id) { for (const s of tree.subjects) { const t = s.topics.find(t => t.id === id); if (t) return { s, t }; } }
function findSub(id) { for (const s of tree.subjects) for (const t of s.topics) { const x = t.subs.find(x => x.id === id); if (x) return { s, t, x }; } }
const subIdsOfTopic = t => t.subs.map(x => x.id);
const subIdsOfSubject = s => s.topics.flatMap(subIdsOfTopic);

/* ---------- views ---------- */
/* offline unlock: only a slow salted hash of the password is kept on the device (never the password) */
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const hasSubtle = () => !!(window.crypto && crypto.subtle);
async function pbk(pw, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']); return b64u(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, k, 256)); }
async function authSave(pw, tok) { if (!hasSubtle()) return idbSet('auth', { tok, role }); const salt = crypto.getRandomValues(new Uint8Array(16)); await idbSet('auth', { tok, role, salt: [...salt], hash: await pbk(pw, salt) }); }
async function authCheck(pw) { const a = await idbGet('auth'); if (!a || !a.hash || !a.tok || !a.salt || !hasSubtle()) return null; if ((await pbk(pw, new Uint8Array(a.salt))) !== a.hash) return null; role = a.role || 'admin'; localStorage.setItem('nn_role', role); return a.tok; }
/* ---------- visual helpers ---------- */
function markSvg() {
  return `<svg viewBox=\"0 0 1024 1024\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"1024\" height=\"1024\" rx=\"232\" fill=\"#1cb0f6\"/><polygon points=\"770,650 905,540 880,650 965,620 800,830 830,700\" fill=\"#111\" stroke=\"#fff\" stroke-width=\"10\" stroke-linejoin=\"round\"/><circle cx=\"372\" cy=\"262\" r=\"74\" fill=\"#111\"/><circle cx=\"652\" cy=\"262\" r=\"74\" fill=\"#111\"/><circle cx=\"372\" cy=\"262\" r=\"38\" fill=\"#49c0f8\"/><circle cx=\"652\" cy=\"262\" r=\"38\" fill=\"#49c0f8\"/><ellipse cx=\"512\" cy=\"660\" rx=\"226\" ry=\"236\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"18\"/><line x1=\"326\" y1=\"610\" x2=\"296\" y2=\"730\" stroke=\"#111\" stroke-width=\"78\" stroke-linecap=\"round\"/><line x1=\"326\" y1=\"610\" x2=\"296\" y2=\"730\" stroke=\"#fff\" stroke-width=\"48\" stroke-linecap=\"round\"/><line x1=\"698\" y1=\"600\" x2=\"782\" y2=\"450\" stroke=\"#111\" stroke-width=\"78\" stroke-linecap=\"round\"/><line x1=\"698\" y1=\"600\" x2=\"782\" y2=\"450\" stroke=\"#fff\" stroke-width=\"48\" stroke-linecap=\"round\"/><polyline points=\"340,650 410,700 480,650 550,700 620,650 690,700\" fill=\"none\" stroke=\"#111\" stroke-width=\"24\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><ellipse cx=\"412\" cy=\"888\" rx=\"76\" ry=\"38\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"16\"/><ellipse cx=\"612\" cy=\"888\" rx=\"76\" ry=\"38\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"16\"/><circle cx=\"512\" cy=\"430\" r=\"212\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"18\"/><ellipse cx=\"436\" cy=\"432\" rx=\"32\" ry=\"44\" fill=\"#111\"/><ellipse cx=\"588\" cy=\"432\" rx=\"32\" ry=\"44\" fill=\"#111\"/><circle cx=\"447\" cy=\"414\" r=\"11\" fill=\"#fff\"/><circle cx=\"599\" cy=\"414\" r=\"11\" fill=\"#fff\"/><polygon points=\"532,236 482,326 514,326 498,386 556,306 522,306\" fill=\"#ffc800\"/><path d=\"M462 514 Q512 590 562 514 Z\" fill=\"#111\"/><path d=\"M490 548 Q512 574 534 548 Q512 536 490 548Z\" fill=\"#1cb0f6\"/></svg>`;
}
const TILES = ['#1cb0f6','#1899d6','#2b70c9','#49c0f8','#ce82ff','#ff9600'];
const tileOf = n => { let h = 0; for (const c of String(n)) h = (h * 31 + c.codePointAt(0)) >>> 0; return TILES[h % TILES.length]; };
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night'; };
function viewLogin(err = '') {
  app.dataset.ok = '1'; document.getElementById('nav').className = '';
  app.innerHTML = `<div class="login">
    <div class="mk">${markSvg()}</div>
    <h2>Job Insights</h2>
    <p class="tag">Learn a little every day</p>
    ${LOCAL ? `<input id="su" type="url" placeholder="https://your-site.vercel.app" value="${esc(apiBase)}" autocapitalize="off" autocomplete="off" spellcheck="false">` : ''}
    <input id="pw" type="password" placeholder="Password" autocomplete="current-password">
    <div class="err" id="er">${esc(err)}</div>
    <button class="btn" id="go">Get started</button></div>`;
  const shake = () => { const l = app.querySelector('.login'); if (l) { l.classList.remove('shake'); void l.offsetWidth; l.classList.add('shake'); } };
  const pw = document.getElementById('pw');
  const submit = async () => {
    const typed = pw.value, er = document.getElementById('er'); er.textContent = '';
    if (LOCAL) {
      const u = (document.getElementById('su').value || '').trim().replace(/\/+$/, '');
      if (!/^https:\/\/[^\s/]+$/i.test(u)) { er.textContent = 'Enter your site address, like https://your-site.vercel.app'; return; }
      apiBase = u; localStorage.setItem('nn_api', u);
    }
    try {
      const lg = await loginApi(typed);
      const who = lg.role + ':' + lg.name, was = localStorage.getItem('nn_who');
      if (was ? was !== who : lg.role === 'user') await wipeLocal();   // never show one person's data to another
      localStorage.setItem('nn_who', who); localStorage.removeItem('nn_locked');
      pass = lg.token; role = lg.role; localStorage.setItem('nn_role', role); location.hash = '';
      localStorage.setItem('nn_tok', pass); await authSave(typed, pass); await boot();
    } catch (e) {
      pass = '';
      if (e.auth || e.server) { shake(); return (er.textContent = e.message); }
      const tok = await authCheck(typed);   // no internet: check against the login saved on this phone
      if (tok) { pass = tok; localStorage.removeItem('nn_locked'); localStorage.setItem('nn_tok', pass); await boot(); }
      else { const a = await idbGet('auth'); shake(); er.textContent = a && a.hash ? 'Wrong password' : 'No internet. Sign in once online on this phone.'; }
    }
  };
  document.getElementById('go').onclick = submit;
  pw.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  pw.focus();
}

function viewHome() {
  const td = today();
  let n = 0;
  const list = subjCards();
  app.innerHTML = `<div class="wrap">
    <div class="top"><div class="logo">${markSvg()}<span>Job Insights</span></div>
      ${topCtl()}</div>
    <div class="label" style="margin:-6px 2px 4px">${greet()} · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}</div>
    <div class="sec">Subjects<em>${tree.subjects.length}</em></div>
    ${list ? `<div class="sgrid" data-box="subject">${list}</div>` : `<div class="empty">No subjects yet.<br>Add one to start organising your notes.</div>`}
    <button class="add" data-a="addSubject">+ Add subject</button></div>`;
  setOff(); subjImgsPaint();
}

const stLabel = x => x.status === 'completed' ? 'Complete' : 'Incomplete';
const doneN = t => t.subs.filter(x => x.status === 'completed').length;
const topicDone = t => t.subs.length > 0 && doneN(t) === t.subs.length;

function viewSubject(sid) {
  const s = findSubject(sid); if (!s) return go('/');
  const topics = s.topics.map(t => {
    const n = t.subs.length, d = doneN(t), full = topicDone(t), hide = colSet.has(t.id) ? 'style="display:none"' : '';
    return `<div class="card tcard drag-item ${full ? 'full' : ''}" data-type="topic" data-id="${t.id}">
    <div class="topic-h"><button class="ic grip" data-a="noop">${ic('grip')}</button><div class="nm" data-a="toggleTopic" data-id="${t.id}"><span class="tname">${esc(t.name)}</span>${full ? '<span class="fire" aria-hidden="true">🔥</span>' : ''}</div>
      <button class="ic ted" data-a="rowEdit" data-kind="Topic" data-id="${t.id}">${ic('edit')}</button></div>
    <div class="subs" data-box="sub" ${hide}>${t.subs.map(x => {
      const ok = x.status === 'completed', tr = x.stats && (x.stats.c + x.stats.w);
      return `<div class="sub drag-item" data-type="sub" data-id="${x.id}" data-a="openSub">
      <button class="ic grip" data-a="noop">${ic('grip')}</button>
      <div class="nm">${esc(x.name)}${tr ? `<small class="rw"><b>✓${x.stats.c}</b> <i>✗${x.stats.w}</i></small>` : ''}</div>
      <button class="tick ${ok ? 'ok' : 'no'}" data-a="setStatus" data-id="${x.id}" title="${stLabel(x)}" aria-label="${stLabel(x)}" aria-pressed="${ok}">${ok ? '✓' : '✗'}</button>
      <button class="ic ted" data-a="rowEdit" data-kind="Sub" data-id="${x.id}">${ic('edit')}</button></div>`; }).join('')}</div>
    ${fileRows(t)}
    <button class="add" data-a="addSub" data-id="${t.id}" ${hide}>+ Add sub topic</button>
    <button class="add" data-a="addFile" data-id="${t.id}" ${hide}>+ Add PDF</button>
    <div class="tprog"><div class="tbar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${d}"><i style="width:${n ? Math.round(d / n * 100) : 0}%"></i></div><span>${d}/${n}</span></div></div>`; }).join('');
  app.innerHTML = `<div class="wrap wide">
    <button class="back" data-a="home">← Subjects</button>
    <h1 class="t">${esc(s.name)}</h1>
    <div class="row" style="justify-content:flex-start;margin-top:8px"><button class="btn ghost mini" data-a="dlSubject" data-id="${s.id}">Download subject</button></div>
    <div class="label" style="margin:20px 2px 12px;display:flex;justify-content:space-between"><span>Topics</span><span><span class="btn ghost mini" data-a="colAll" data-id="${s.id}">Collapse all</span> · <span class="btn ghost mini" data-a="expAll" data-id="${s.id}">Expand all</span></span></div>
    ${s.topics.length ? `<div data-box="topic">${topics}</div>` : `<div class="empty">No topics yet.<br>Add a topic to group your sub topics.</div>`}
    <button class="add" data-a="addTopic" data-id="${s.id}">+ Add topic</button></div>`;
}

const ROUTINE_PROMPT = `Make my daily routine page as ONE complete HTML file with the CSS and JavaScript inside it. Reply with only the code.
- Mobile first (360px wide), no side scrolling; leave 90px space at the bottom for the app's menu bar.
- A nice background and clean UI: time blocks as cards, the current block highlighted, a tap to tick each one.
- It runs in a sandboxed frame: do not use localStorage or cookies, and no external libraries or images (draw with CSS or inline SVG).
- Keep all my times and text exactly. If I give no routine below, ask me for it first.`;
async function viewEditor(id) {
  const f = ctxOf(id); if (!f) return go('/');
  app.innerHTML = `<div class="wrap"><div class="boot" style="padding-top:30vh"><div class="orb"></div>Loading…</div></div>`;
  let html = '';
  try { html = await loadPage(id); } catch (e) { toast(e.message); }
  app.innerHTML = `<div class="wrap">
    <button class="back" data-a="${f.x.locked ? 'viewSub' : 'backSubject'}" data-id="${f.x.locked ? id : f.s.id}">← Cancel</button>
    <div class="label">${esc(f.t.name)}</div><h1 class="t">${esc(f.x.name)}</h1>
    <div class="ed-bar">
      <button class="btn" id="sv">Save</button>
      <button class="btn ghost" id="pvb">Preview</button>
      <button class="btn ghost" id="mo">Make offline</button>
      <button class="btn ghost" id="up">Upload</button>
      ${id === 'routine' ? '<button class="btn ghost" id="rp">Copy AI prompt</button>' : ''}
      <input type="file" id="fi" accept=".html,.htm,text/html" hidden></div>
    <textarea class="code" id="ed" spellcheck="false" placeholder="Paste note JSON from AI or HTML here, or upload a .html file…"></textarea>
    <div id="pvwrap" style="display:none"><iframe class="pv" id="pv" sandbox="allow-scripts allow-popups allow-forms allow-modals"></iframe></div>
    </div>`;
  const ed = document.getElementById('ed'); ed.value = isNd(html) ? JSON.stringify(JSON.parse(html), null, 1) : html;
  const pvw = document.getElementById('pvwrap'), pv = document.getElementById('pv');
  const rp = document.getElementById('rp');
  if (rp) rp.onclick = async () => { try { await navigator.clipboard.writeText(ROUTINE_PROMPT + (ed.value.trim() ? '\n\nMy current code:\n' + ed.value : '')); toast('Prompt copied'); } catch { toast('Copy failed'); } };
  document.getElementById('up').onclick = () => document.getElementById('fi').click();
  document.getElementById('fi').onchange = async e => { const file = e.target.files[0]; if (file) { ed.value = await file.text(); toast('File loaded'); } };
  document.getElementById('mo').onclick = async () => {
    if (isNd(ed.value)) return toast('AI notes are drawn by the app, nothing to embed');
    toast('Embedding files…'); const r = await inlineAssets(ed.value);
    if (r.html.length > 3400000) return toast('Too large to embed (3.5 MB limit)');
    ed.value = r.html; toast(`Embedded ${r.n} file${r.n === 1 ? '' : 's'}${r.bad ? ', ' + r.bad + ' failed' : ''}`);
  };
  document.getElementById('pvb').onclick = () => {
    const show = pvw.style.display === 'none';
    pvw.style.display = show ? 'block' : 'none'; ed.style.display = show ? 'none' : 'block';
    document.getElementById('pvb').textContent = show ? 'Edit' : 'Preview';
    if (show) { cur = { id, frame: 'pv', prog: {}, save: false }; pv.srcdoc = wrap(ed.value); }
  };
  document.getElementById('sv').onclick = async () => {
    if (!ed.value.trim()) return toast('Nothing to save');
    let html = ed.value;
    if (!/^\s*</.test(html)) {   // not HTML: treat it as note JSON from the AI and check it
      try { const n = ndParse(html); if (n.length !== 1) return toast('Several pages found. Use “Paste note from AI” on the home screen.'); html = JSON.stringify(n[0]); } catch (e) { return toast(e.message); }
    }
    try { f.x.v = Date.now(); await api('savePage', { id, html, v: f.x.v }); f.x.locked = true; await api('saveTree', { tree }); toast('Saved'); go(viewPath(id)); }
    catch (e) { toast('Failed: ' + e.message); }
  };
}

async function viewPage(id) {
  const f = ctxOf(id); if (!f) return go('/');
  if (!f.x.locked) return go('/e/' + id);
  app.innerHTML = `<div class="vbar">
    ${id === 'routine' ? '' : role === 'user' || fromLearn ? `<button class="ic" data-a="learnView">${ic('x')}</button>` : `<button class="ic" data-a="backSubject" data-id="${f.s.id}">${ic('back')}</button>`}
    <span class="nm">${esc(f.x.name)}</span><span class="sync" id="st"></span>
    <button class="ic" data-a="resetProg" data-id="${id}" title="Reset MCQ progress">${ic('reset')}</button>
    ${role === 'user' || fromLearn ? '' : `<button class="btn ghost mini" data-a="editSub" data-id="${id}">Edit</button>`}</div>
    <iframe class="full ${id === 'routine' ? 'withnav' : ''}" id="fr" sandbox="allow-scripts allow-popups allow-forms allow-modals"></iframe>`;
  try {
    const [pgHtml, pr] = await Promise.all([loadPage(id), api('getProgress', { id })]);
    cur = { id, frame: 'fr', prog: pr.data || {}, save: true }; updStat();
    document.getElementById('fr').srcdoc = wrap(pgHtml || '<p style="font-family:sans-serif;padding:20px">Empty page.</p>').replace(/<h1>[\s\S]*?<\/h1>/, m => { let n = ''; for (const s of tree.subjects) for (const t of s.topics) for (const x of t.subs) if (x.id === id) n = t.name + ' › ' + x.name; return n ? `<h1>${esc(n)}</h1>` : m; });
  }
  catch (e) { toast(e.message); }
}

let cal = { m: new Date(), sel: today() };
function taskRow(k) {
  const late = !k.done && k.due < today();
  return `<div class="sub"><button class="ic" data-a="toggleRev" data-id="${k.x.id}" data-due="${k.due}"><span class="dot ${k.done ? 'on' : ''}" style="margin:auto"></span></button>
    <div class="nm" data-a="openSub" data-id="${k.x.id}">${esc(k.x.name)}<small><span>${esc(k.s.name)} › ${esc(k.t.name)}</span><span class="chip ${late ? 'late' : ''}">R${k.r}${late ? ' · overdue ' + fmt(k.due) : ''}</span></small></div></div>`;
}
function viewRev() {
  const T = tasks(), td = today();
  const due = T.filter(k => !k.done && k.due <= td).sort((a, b) => a.due < b.due ? -1 : 1);
  const y = cal.m.getFullYear(), mo = cal.m.getMonth();
  const first = new Date(y, mo, 1).getDay(), days = new Date(y, mo + 1, 0).getDate();
  let cells = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<em>${d}</em>`).join('') + '<i></i>'.repeat(first);
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad(mo + 1)}-${pad(d)}`, n = T.filter(k => k.due === ds), un = n.filter(k => !k.done).length;
    cells += `<button class="day ${ds === td ? 'today' : ''} ${ds === cal.sel ? 'sel' : ''}" data-a="selDay" data-id="${ds}">${d}${n.length ? `<b class="${un ? '' : 'ok'}"></b>` : ''}</button>`;
  }
  const sel = T.filter(k => k.due === cal.sel);
  app.innerHTML = `<div class="wrap">
    <button class="back" data-a="home">← Home</button>
    <h1 class="t">Revision</h1>
    <div class="sec" style="margin-top:14px">Due today<em>${due.length}</em></div>
    <div class="card" style="padding:6px 14px">${due.map(taskRow).join('') || '<div class="empty">All caught up. Nothing due today.</div>'}</div>
    <div class="cal-h" style="margin-top:22px"><button class="ic" data-a="prevM">${ic('l')}</button>
      <span>${cal.m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span><button class="ic" data-a="nextM">${ic('r')}</button></div>
    <div class="cal">${cells}</div>
    <div class="label" style="margin-bottom:6px">${fmt(cal.sel)}${cal.sel === td ? ' · today' : ''} · ${sel.length} task${sel.length === 1 ? '' : 's'}</div>
    <div class="card" style="padding:6px 14px">${sel.map(taskRow).join('') || '<div class="empty">Nothing scheduled for this day.</div>'}</div></div>`;
}
/* ---------- prompts, status, export, drag ---------- */
let prompts = [], noClick = 0;
const savePrompts = () => api('savePrompts', { prompts }).catch(e => toast('Save failed: ' + e.message));
const normTree = () => tree.subjects.forEach(s => s.topics.forEach(t => t.subs.forEach(x => { if (!x.status) x.status = 'incomplete'; })));

function askForm(title, fields) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box"><h3>${esc(title)}</h3>${fields.map((f, i) => f.ta
      ? `<textarea id="f${i}" placeholder="${esc(f.label)}" rows="9">${esc(f.value || '')}</textarea>`
      : `<input id="f${i}" placeholder="${esc(f.label)}" value="${esc(f.value || '')}" maxlength="80">`).join('')}
      <div class="row"><button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">Save</button></div></div>`;
    document.body.appendChild(d); d.querySelector('#f0').focus();
    const close = v => { d.remove(); res(v); };
    d.querySelector('#mc').onclick = () => close(null);
    d.querySelector('#mo').onclick = () => { const v = fields.map((_, i) => d.querySelector('#f' + i).value.trim()); close(v[1] ? v : null); };
  });
}

function askStatus(x) {
  return new Promise(res => {
    let st = x.status || 'not_started';
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box"><h3>Status</h3>
      <div class="seg">${[['not_started', 'Not started'], ['revision', 'Revision'], ['completed', 'Completed']].map(([k, l]) => `<button class="btn ghost mini" data-s="${k}">${l}</button>`).join('')}</div>
      <div id="dw"><p>Revision starts from this date: +1, 3, 7, 21 and 45 days.</p><input id="di" type="date" value="${x.date || today()}"></div>
      <div class="row"><button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">Save</button></div></div>`;
    document.body.appendChild(d);
    const paint = () => { d.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === st)); d.querySelector('#dw').style.display = st === 'revision' ? 'block' : 'none'; };
    d.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { st = b.dataset.s; paint(); }); paint();
    const close = v => { d.remove(); res(v); };
    d.querySelector('#mc').onclick = () => close(null);
    d.querySelector('#mo').onclick = () => close({ status: st, date: d.querySelector('#di').value || today() });
    d.onclick = e => { if (e.target === d) close(null); };
  });
}

async function saveFile(blob, name) {
  const P = window.Capacitor && Capacitor.Plugins;
  if (IS_APP && P && P.Filesystem && P.Share) {   // Android: save then open the share sheet (Drive, Files, WhatsApp…)
    try {
      const safe = name.replace(/[\\/:*?"<>|]/g, '_');
      const txt = /^(text|application\/json)/.test(blob.type);
      const r = await P.Filesystem.writeFile(txt ? { path: safe, data: await blob.text(), directory: 'CACHE', encoding: 'utf8' } : { path: safe, data: (await b64(blob)).split(',')[1], directory: 'CACHE' });
      await P.Share.share({ title: safe, url: r.uri, dialogTitle: 'Save or send file' });
    } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast('Could not save file'); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name.replace(/[\\/:*?"<>|]/g, '_');
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function fetchPages(subs) {
  const pages = {}, list = subs.filter(x => x.locked);
  for (let i = 0; i < list.length; i += 5)
    await Promise.all(list.slice(i, i + 5).map(async x => { pages[x.id] = await loadPage(x.id); }));
  return pages;
}
const EXPORT = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>__TITLE__</title>
<style>body{margin:0;background:#000;color:#f2f2f2;font-family:system-ui,sans-serif}.w{max-width:720px;margin:0 auto;padding:20px 16px 60px}h1{font-size:34px;margin:0 0 14px}h2{font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#8a8a8a;margin:22px 0 8px}button{display:block;width:100%;text-align:left;background:#0b0b0b;color:inherit;border:1px solid #2a2a2a;border-radius:16px;padding:13px 16px;margin:6px 0;font:inherit}#v{position:fixed;inset:0;background:#fff;display:none;flex-direction:column}#v.on{display:flex}#v nav{background:#000;padding:10px 12px;display:flex;gap:10px;align-items:center;color:#fff}#v nav button{width:auto;margin:0;padding:8px 14px;border-radius:999px}iframe{flex:1;border:0;width:100%}</style></head><body>
<div class="w"><h1>__TITLE__</h1><div id="l"></div></div>
<div id="v"><nav><button id="b">Back</button><span id="n"></span></nav><iframe id="f" sandbox="allow-scripts allow-popups allow-forms allow-modals"></iframe></div>
<script>var D=__DATA__,L=document.getElementById('l'),V=document.getElementById('v'),F=document.getElementById('f');
D.topics.forEach(function(t){var h=document.createElement('h2');h.textContent=t.name;L.appendChild(h);t.subs.forEach(function(s){var b=document.createElement('button');b.textContent=s.name;if(!s.html)b.style.opacity=.4;b.onclick=function(){if(!s.html)return;document.getElementById('n').textContent=s.name;F.srcdoc=s.html;V.className='on'};L.appendChild(b)})});
document.getElementById('b').onclick=function(){V.className='';F.srcdoc=''};<\/script></body></html>`;

/* drag to reorder (grip handle; works with touch) */
let drag = null;
app.addEventListener('pointerdown', e => {
  const g = e.target.closest('.grip'); if (!g) return;
  const item = g.closest('.drag-item'); if (!item) return;
  e.preventDefault(); drag = { item, type: item.dataset.type, id: e.pointerId }; item.classList.add('dragging');
});
window.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const { item, type } = drag, y = e.clientY;
  if (y < 70) scrollBy(0, -12); else if (y > innerHeight - 70) scrollBy(0, 12);
  const el = document.elementFromPoint(e.clientX, y); if (!el) return;
  const t = el.closest(`.drag-item[data-type="${type}"]`);
  if (t && t !== item && !item.contains(t)) {
    const r = t.getBoundingClientRect(); t.parentNode.insertBefore(item, (type === 'subject' ? e.clientX < r.left + r.width / 2 : y < r.top + r.height / 2) ? t : t.nextSibling);
  } else if (!t) { const box = el.closest(`[data-box="${type}"]`); if (box && !item.contains(box)) box.appendChild(item); }
});
function endDrag() {
  if (!drag) return; const d = drag; drag = null; d.item.classList.remove('dragging'); noClick = Date.now() + 400; commitOrder(d.type);
}
window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);
function commitOrder(type) {
  const ids = box => [...box.children].filter(c => c.classList.contains('drag-item')).map(c => c.dataset.id);
  if (type === 'subject') {
    const m = new Map(tree.subjects.map(s => [s.id, s]));
    const n = ids(app.querySelector('[data-box="subject"]')).map(i => m.get(i)).filter(Boolean);
    if (n.length !== tree.subjects.length) return route();
    tree.subjects = n;
  } else {
    const s = findSubject(location.hash.split('/')[2]); if (!s) return route();
    const tm = new Map(s.topics.map(t => [t.id, t])), all = s.topics.flatMap(t => t.subs), sm = new Map(all.map(x => [x.id, x]));
    const order = ids(app.querySelector('[data-box="topic"]')).map(i => tm.get(i)).filter(Boolean);
    const subs = new Map(); let count = 0;
    app.querySelectorAll('[data-type="topic"]').forEach(card => { const l = ids(card.querySelector('[data-box="sub"]')).map(i => sm.get(i)).filter(Boolean); subs.set(card.dataset.id, l); count += l.length; });
    if (order.length !== s.topics.length || count !== all.length) return route();
    order.forEach(t => { t.subs = subs.get(t.id); }); s.topics = order;
  }
  persist();
}

