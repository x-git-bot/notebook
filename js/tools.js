/* ---------- extra offline tools: fonts, embed assets, restore ---------- */
let fontCss = '';
const b64 = blob => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(blob); });
const dataUri = async u => { const r = await fetch(u); if (!r.ok) throw new Error('x'); return b64(await r.blob()); };
async function asyncReplace(str, re, fn) {
  const ms = [...str.matchAll(re)], out = await Promise.all(ms.map(m => fn(m).catch(() => m[0])));
  let i = 0; return str.replace(re, () => out[i++]);
}
/* Fonts are saved once on the phone and handed to every page, so notes show the Nothing fonts offline */
async function buildFontCss() {
  const put = css => { fontCss = css; if (!document.getElementById('nnfonts')) { const s = document.createElement('style'); s.id = 'nnfonts'; s.textContent = css; document.head.appendChild(s); } };
  const c = await idbGet('fontcss5'); if (c) return put(c);
  if (!navigator.onLine) return;
  try {
    const link = document.querySelector('link[href*="fonts.googleapis.com/css2"]'); if (!link) return;
    const css = await (await fetch(link.href)).text();
    const blocks = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)].filter(m => (m[1] === 'latin' && !/Noto Sans Bengali/.test(m[2])) || (m[1] === 'bengali' && /Noto Sans Bengali/.test(m[2]))).map(m => /Noto Sans Bengali/.test(m[2]) ? m[2].replace(/\}\s*$/, 'size-adjust:106%;}') : m[2]);
    let out = '';
    for (const b of blocks) out += (await asyncReplace(b, /url\((https:[^)]+)\)/g, async m => `url(${await dataUri(m[1])})`)) + '\n';
    if (out) { await idbSet('fontcss5', out); put(out); }
  } catch {}
}
/* Embed web images, scripts and stylesheets into the page so it works with no internet */
async function inlineAssets(html) {
  let n = 0, bad = 0;
  const cssUrls = (css, base) => asyncReplace(css, /url\(\s*(['"]?)([^)'"]+)\1\s*\)/g, async m => {
    if (/^data:|^#/.test(m[2])) return m[0];
    try { const d = await dataUri(new URL(m[2], base).href); n++; return `url(${d})`; } catch { bad++; return m[0]; }
  });
  html = await asyncReplace(html, /<link\b[^>]*>/gi, async m => {
    const h = m[0].match(/href=["'](https?:[^"']+)["']/i);
    if (!h || !/rel=["']?stylesheet/i.test(m[0]) || /fonts\.googleapis\.com/.test(h[1])) return m[0];   // Google fonts are handled by the app
    try { const css = await (await fetch(h[1])).text(); n++; return '<style>/* inlined: ' + h[1] + ' */\n' + await cssUrls(css, h[1]) + '</style>'; } catch { bad++; return m[0]; }
  });
  html = await asyncReplace(html, /<script\b[^>]*\bsrc=["'](https?:[^"']+)["'][^>]*>\s*<\/script>/gi, async m => {
    if (/type=["']?module/i.test(m[0])) return m[0];
    try { const js = await (await fetch(m[1])).text(); n++; return '<script>' + js.replace(/<\/script/gi, '<\\/script') + '<\/script>'; } catch { bad++; return m[0]; }
  });
  html = await asyncReplace(html, /(<img\b[^>]*\bsrc=["'])(https?:[^"']+)(["'])/gi, async m => {
    try { const d = await dataUri(m[2]); n++; return m[1] + d + m[3]; } catch { bad++; return m[0]; }
  });
  return { html, n, bad };
}

/* ---------- light / dark theme ---------- */
function resolvedTheme() {
  return localStorage.getItem('nn_theme') || 'light';
}
function applyTheme() {
  const t = resolvedTheme(), de = document.documentElement, m = document.querySelector('meta[name=theme-color]');
  if (de) de.setAttribute('data-theme', t);
  if (m) m.setAttribute('content', t === 'light' ? '#ffffff' : '#000000');
}
applyTheme();

/* ---------- notifications helper: timer alerts only (old revision reminders are switched off) ---------- */
const LN = () => (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications) || null;
const scheduleSoon = () => {};
localStorage.removeItem('nn_rem');
(async () => {
  const ln = LN(); if (!IS_APP || !ln) return;
  try {
    const p = await ln.getPending();
    const old = (p.notifications || []).filter(n => n.id >= 1000 && n.id < 1100).map(n => ({ id: n.id }));
    if (old.length) await ln.cancel({ notifications: old });
  } catch (e) {}
})();

/* study log data is kept on the server and in backups, but there is no timer or log screen any more */
let studyLog = {};
let syncing = false, lastSync = Date.now();
const topCtl = () => role === 'user'
  ? `<div style="display:flex;align-items:center;gap:8px"><span class="sync" id="off" data-a="prefetch"></span><div class="ctl">
  <button class="cb ${syncing ? 'spin' : ''}" data-a="syncNow" title="Sync (auto every minute)">${ic('sync')}</button><span class="sep"></span>
  <button class="cb th" data-a="theme" title="Light / dark">${ic(resolvedTheme() === 'light' ? 'moon' : 'sun')}</button><span class="sep"></span>
  <button class="cb out" data-a="logout" title="Log out">${ic('power')}</button></div></div>`
  : `<div style="display:flex;align-items:center;gap:8px"><span class="sync" id="off" data-a="prefetch"></span><div class="ctl">
  <button class="cb ed ${editing ? 'on' : ''}" data-a="toggleEdit" title="Edit everything">${editing ? 'Done' : 'Edit'}</button><span class="sep"></span>
  <button class="cb ${syncing ? 'spin' : ''}" data-a="syncNow" title="Sync (auto every minute)">${ic('sync')}</button><span class="sep"></span>
  <button class="cb th" data-a="theme" title="Light / dark">${ic(resolvedTheme() === 'light' ? 'moon' : 'sun')}</button><span class="sep"></span>
  <button class="cb adm" data-a="adminMenu" title="Admin: add notes, backup, restore">Admin</button></div></div>`;
async function syncNow(silent) {
  if (syncing || !pass || !navigator.onLine) return;
  const k = (location.hash.split('/')[1] || '');
  if (silent && (k === 'e' || k === 'v' || k === 'f' || editing || document.querySelector('input:focus,textarea:focus,.ov,.modal'))) return;
  syncing = true; document.querySelectorAll('[data-a=syncNow],[data-a=adminMenu]').forEach(b => b.classList.add('spin'));
  try {
    await flushOutbox();
    if (await pendingTree()) { syncing = false; document.querySelectorAll('[data-a=syncNow],[data-a=adminMenu]').forEach(b => b.classList.remove('spin')); return; }
    const t = (await api('getTree')).tree, l = (await api('getLog').catch(() => ({ log: studyLog }))).log || {};
    const ch = JSON.stringify(t) !== JSON.stringify(tree) || JSON.stringify(l) !== JSON.stringify(studyLog);
    if (ch) { tree = t; studyLog = l; normTree(); }
    lastSync = Date.now();
    if (ch && k !== 'e' && k !== 'v' && k !== 'f') route();
    if (!silent) toast(ch ? 'Synced · updated' : 'Already up to date');
    prefetchAll();
  } catch (e) { if (!silent) toast('Sync failed: ' + e.message); }
  syncing = false; document.querySelectorAll('[data-a=syncNow],[data-a=adminMenu]').forEach(b => b.classList.remove('spin'));
}
setInterval(() => { if (document.visibilityState === 'visible') syncNow(true); }, 60000);

/* ---------- bottom tabs, collapsible topics, routine page ---------- */
const NAV = [['home', 'Home', 'book'], ['routine', 'Routine', 'list'], ['habits', 'Habits', 'chart'], ['deadline', 'Deadlines', 'cal'], ['shelf', 'Shelf', 'shelf']];
function setNav(k, id) {
  const n = document.getElementById('nav'); if (!n) return;
  const cur = k === 'dl' ? 'deadline' : k === 'routine' ? 'routine' : k === 'habits' ? 'habits' : k === 'shelf' ? 'shelf' : 'home', idx = NAV.findIndex(x => x[0] === cur);
  n.className = (k === 'e' || k === 'v' || k === 'f') ? '' : 'on';
  if (n.children.length !== NAV.length) n.innerHTML = NAV.map(([a, l, i]) => `<button data-a="nav" data-id="${a}">${ic(i)}<span>${l}</span></button>`).join('');
  n.style.setProperty('--idx', idx);
  [...n.children].forEach((b, i) => b.classList.toggle('on', i === idx));
}
document.getElementById('nav').addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (el && actions[el.dataset.a]) actions[el.dataset.a](el.dataset.id, el.dataset);
});
let colSet = new Set();
try { colSet = new Set(JSON.parse(localStorage.getItem('nn_col') || '[]')); } catch {}
const saveCol = () => localStorage.setItem('nn_col', JSON.stringify([...colSet]));
const viewPath = id => id === 'routine' ? '/routine' : '/v/' + id;
function ctxOf(id) {
  if (id === 'routine') { const x = tree.routine || (tree.routine = { locked: false }); x.name = 'Routine'; return { s: { id: '', name: 'Routine' }, t: { name: 'Direct page' }, x }; }
  return findSub(id);
}
function viewRoutine() {
  if (tree.routine && tree.routine.locked) return viewPage('routine');
  app.innerHTML = `<div class="wrap"><h1 class="t">Routine</h1>
    <p style="color:var(--mu);margin:10px 0 22px">Add your own HTML page here, such as a daily routine or timetable. No topic or sub topic needed.</p>
    ${role === 'user' ? '' : '<button class="btn" data-a="editSub" data-id="routine">Add HTML</button>'}</div>`;
}

/* ---------- edit mode: one Edit button per page, one pencil per row ---------- */
let editing = false;
const editLbl = () => `<button class="btn ghost mini ${editing ? 'on' : ''}" data-a="toggleEdit">${editing ? 'Done' : 'Edit'}</button>`;
const ROWK = { Subject: ['renSubject', 'delSubject', 'Rename'], Topic: ['renTopic', 'delTopic', 'Rename'], Sub: ['renSub', 'delSub', 'Rename'], Prompt: ['editPrompt', 'delPrompt', 'Edit'], Tl: ['stEditTl', 'stDelTl', 'Edit'], File: ['renFile', 'delFile', 'Rename'] };

