/* ---------- weekly overview (saved as progress id 'weekly': server + offline outbox) ---------- */
let wk = null, wkDraft = null;
const dayAdd = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 864e5);
/* ---------- cycles: study blocks + revision dates + merged graph (progress id 'cycles') ---------- */
let cy = { list: [] };
const CY_COL = ['#7c9cff', '#d6ad62', '#a68cff', '#5fc3d6', '#f08cc0', '#c4c7cc'];
const cySave = () => api('saveProgress', { id: 'cycles', data: cy }).catch(e => toast('Save failed: ' + e.message));
async function cyLoad() { try { const j = await api('getProgress', { id: 'cycles' }); cy = j.data && Array.isArray(j.data.list) ? j.data : { list: [] }; } catch { } }
const cyGaps = c => c.gaps && c.gaps.length ? c.gaps : [1, 5, 13];
const cyRd = (c, i) => dayAdd(c.to, cyGaps(c)[i]);
const cyOk = (c, i) => !!(c.rv && c.rv[i]);
const cyTopics = c => String(c.topics || '').split('\n').map(x => x.trim()).filter(Boolean);
const cyMon = s => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { month: 'short' });
const cyDay = s => new Date(s + 'T00:00:00').getDate() + ' ' + cyMon(s);
const cyRange = c => { const f = new Date(c.from + 'T00:00:00'), t = new Date(c.to + 'T00:00:00'), y = t.getFullYear(); return f.getMonth() === t.getMonth() && f.getFullYear() === y ? `${f.getDate()}–${t.getDate()} ${cyMon(c.to)} ${y}` : `${cyDay(c.from)} – ${cyDay(c.to)} ${y}`; };
const cySorted = () => [...cy.list].sort((a, b) => a.from.localeCompare(b.from));
function cyModel(c, endOff, t) {
  const evs = cyGaps(c).map((g, i) => ({ i, off: g, k: cyOk(c, i) ? 'ok' : cyRd(c, i) <= t ? 'due' : 'up' }));
  const act = evs.filter(e => e.k !== 'due').sort((a, b) => a.off - b.off);
  const at = x => { let last = 0, S = 3; for (const e of act) if (e.off <= x) { last = e.off; S *= 2.2; } return 100 * Math.exp(-(x - last) / S); };
  const xs = []; for (let x = 0; x <= endOff; x += 0.25) xs.push(x);
  act.forEach(e => { if (e.off <= endOff) xs.push(e.off - 1e-6, e.off); });
  xs.sort((a, b) => a - b);
  return { evs, at, pts: xs.map(x => [x, at(x)]) };
}
function cyGraph(L) {
  const t = today(), min = L.reduce((m, c) => c.from < m ? c.from : m, L[0].from);
  let max = t; L.forEach(c => cyGaps(c).forEach((g, i) => { const d = cyRd(c, i); if (d > max) max = d; }));
  max = dayAdd(max, 1);
  const span = Math.max(dayDiff(max, min), 2), W = 360, H = 128, ml = 26, mr = 8, mt = 14, mb = 22, pw = W - ml - mr, ph = H - mt - mb;
  const X = d => ml + d / span * pw, Y = v => mt + (1 - v / 100) * ph, step = Math.max(1, Math.ceil(span / 6));
  let ax = [0, 50, 100].map(v => `<line class="ax" x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${ml - 5}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`).join('');
  for (let d = 0; d <= span; d += step) ax += `<text x="${X(d).toFixed(1)}" y="${H - 6}" text-anchor="middle">${cyDay(dayAdd(min, d))}</text>`;
  const tx = dayDiff(t, min);
  const td = tx >= 0 && tx <= span ? `<line class="td" x1="${X(tx)}" x2="${X(tx)}" y1="${mt - 4}" y2="${mt + ph}"/><text x="${X(tx)}" y="9" text-anchor="middle">today</text>` : '';
  const path = a => a.map((q, k) => (k ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('');
  const lines = L.map((c, i) => {
    const col = CY_COL[i % CY_COL.length], o = dayDiff(c.to, min), m = cyModel(c, span - o, t);
    const P = m.pts.map(([x, v]) => [X(o + x), Y(v), o + x]), past = P.filter(q => q[2] <= tx), fut = P.filter(q => q[2] >= tx);
    const x0 = X(dayDiff(c.from, min)), x1 = X(o), band = `<rect x="${x0.toFixed(1)}" y="${mt + ph - 2}" width="${Math.max(x1 - x0, 4).toFixed(1)}" height="4" rx="2" fill="${col}"/>`;
    const mk = m.evs.map(e => `<circle cx="${X(o + e.off).toFixed(1)}" cy="${Y(m.at(e.off)).toFixed(1)}" r="3.6" fill="${e.k === 'ok' ? 'var(--green)' : e.k === 'due' ? 'var(--red)' : 'var(--bg)'}" stroke="${e.k === 'up' ? col : 'var(--bg)'}" stroke-width="1.5"/>`).join('');
    return `${band}${past.length > 1 ? `<path d="${path(past)}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>` : ''}${fut.length > 1 ? `<path d="${path(fut)}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="4 4" opacity=".75"/>` : ''}${mk}`;
  }).join('');
  const lg = L.map((c, i) => `<span><i style="background:${CY_COL[i % CY_COL.length]}"></i>${esc(c.name)}</span>`).join('');
  const due = [], up = [];
  L.forEach(c => { const k = cyGaps(c).findIndex((_, j) => !cyOk(c, j)); if (k < 0) return; const d = cyRd(c, k), dd = dayDiff(d, t); (dd <= 0 ? due : up).push({ c, k, d, dd }); });
  up.sort((a, b) => a.dd - b.dd); due.sort((a, b) => a.dd - b.dd);
  const chips = due.length ? due.map(x => `<button class="cy-chip" data-c="rv" data-id="${x.c.id}" data-i="${x.k}"><span class="rv due"></span>${esc(x.c.name)} · R${x.k + 1} · ${x.dd < 0 ? -x.dd + 'd late' : 'today'}</button>`).join('')
    : up.length ? `<div class="rv-ok"><span class="rv ok big"></span>Nothing due · next ${esc(up[0].c.name)} R${up[0].k + 1} on ${cyDay(up[0].d)}</div>` : '<div class="rv-ok"><span class="rv ok big"></span>All revisions done</div>';
  return `<div class="wk-card"><div class="rv-h">Memory vs date</div><svg class="cy-g" viewBox="0 0 ${W} ${H}">${ax}${td}${lines}</svg><div class="cy-lg">${lg}</div><div class="cy-due">${chips}</div></div>`;
}
function cyCard(c, i) {
  const tp = cyTopics(c), t = today();
  return `<div class="wk-card cy-c" style="--cc:${CY_COL[i % CY_COL.length]}"><div class="cy-top"><div><h3><i></i>${esc(c.name)}</h3><small>${cyRange(c)} · ${dayDiff(c.to, c.from)} days</small></div><button class="btn ghost mini" data-c="edit" data-id="${c.id}">Edit</button></div>
  ${tp.length ? `<ul class="cy-tp">${tp.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<div class="rv-ok" style="margin:12px 0">No topics yet. Tap Edit to add what you studied.</div>'}
  <div class="cy-rv">${cyGaps(c).map((g, k) => { const d = cyRd(c, k), ok = cyOk(c, k); return `<button class="cy-p" data-c="rv" data-id="${c.id}" data-i="${k}"><span class="rv ${ok ? 'ok' : d <= t ? 'due' : ''}"></span>R${k + 1} · ${cyDay(d)}</button>`; }).join('')}</div></div>`;
}
function cyHtml() {
  const L = cySorted();
  return `<div id="wk" class="wk-wrap"><div class="wk-bar" style="justify-content:flex-end">${L.length ? '<button class="btn ghost mini" data-c="pdf">PDF</button>' : ''}</div>
  ${L.length ? cyGraph(L) : ''}${L.map(cyCard).join('') || '<div class="empty">No cycles yet. Add your first study cycle.</div>'}
  <button class="add" data-c="add">+ New cycle</button></div>`;
}
function cyPaint() { if (location.hash.startsWith('#/prog')) paintProg(); }
function cyForm(id) {
  const e = cy.list.find(x => x.id === id) || null, last = cy.list.map(c => c.to).sort().pop();
  const from = e ? e.from : last ? dayAdd(last, 1) : today();
  const v = e || { name: 'Cycle ' + (cy.list.length + 1), from, to: dayAdd(from, 3), topics: '', gaps: [1, 5, 13] };
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box"><h3>${e ? 'Edit cycle' : 'New cycle'}</h3>
      <input id="cyN" maxlength="40" placeholder="Cycle name" value="${esc(v.name)}">
      <div class="fld"><input type="date" id="cyF" value="${v.from}"><input type="date" id="cyT" value="${v.to}"></div>
      <textarea id="cyP" rows="6" placeholder="Topics studied in this cycle (one per line)">${esc(v.topics || '')}</textarea>
      <input id="cyG" placeholder="Revise after (days), e.g. 1, 5, 13" value="${cyGaps(v).join(', ')}">
      <div class="row">${e ? '<button class="btn ghost" id="cyX" style="color:var(--red)">Delete</button>' : ''}<button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">${e ? 'Update' : 'Add'}</button></div></div>`;
    document.body.appendChild(d);
    const q = k => d.querySelector(k), close = x => { d.remove(); res(x); };
    q('#mc').onclick = () => close(null); d.onclick = ev => { if (ev.target === d) close(null); };
    if (q('#cyX')) q('#cyX').onclick = () => close({ del: true });
    q('#mo').onclick = () => {
      const name = q('#cyN').value.trim(), from = q('#cyF').value, to = q('#cyT').value;
      if (!name || !from || !to) return toast('Name and dates are required');
      if (to < from) return toast('End date must be after the start date');
      const gaps = [...new Set(q('#cyG').value.split(/[\s,]+/).map(Number).filter(n => n >= 1 && n <= 90))].sort((a, b) => a - b).slice(0, 6);
      if (!gaps.length) return toast('Add at least one revision day, like 1, 5, 13');
      close({ name, from, to, topics: q('#cyP').value.trim(), gaps });
    };
  });
}
function cyPdf() {
  const t = today();
  const rows = cySorted().map(c => `<tr><td><b>${esc(c.name)}</b><br>${cyRange(c)}</td><td>${cyTopics(c).map(x => '• ' + esc(x)).join('<br>')}</td><td>${cyGaps(c).map((g, i) => { const d = cyRd(c, i); return `<span class="p ${cyOk(c, i) ? 'y' : d <= t ? 'n' : ''}">R${i + 1} · ${cyDay(d)}</span>`; }).join('')}</td></tr>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><title>Study cycles</title><style>body{font:14px/1.6 'Noto Sans Bengali',system-ui,sans-serif;color:#121212;background:#fff}table{width:100%;border-collapse:collapse}td,th{border:1px solid #bbb;padding:6px 8px;text-align:left;vertical-align:top}.p{display:inline-block;color:#fff;background:#999;border-radius:99px;padding:2px 10px;margin:2px 4px 2px 0;font-size:12px}.p.y{background:#14804a}.p.n{background:#d71921}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style><h2>Study cycles</h2><table><tr><th>Cycle</th><th>Topics studied</th><th>Revision</th></tr>${rows}</table>`;
  if (IS_APP) return saveFile(new Blob([html], { type: 'text/html' }), 'Study cycles.html');
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0';
  f.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); };
  f.srcdoc = html; document.body.appendChild(f);
}
app.addEventListener('click', async e => {
  const el = e.target.closest('[data-c]'); if (!el || !el.closest('#wk')) return;
  const a = el.dataset.c, c = cy.list.find(x => x.id === el.dataset.id);
  if (a === 'pdf') return cyPdf();
  if (a === 'rv' && c) { c.rv = c.rv || []; const i = +el.dataset.i; c.rv[i] = !c.rv[i]; await cySave(); return cyPaint(); }
  if (a === 'edit' || a === 'add') {
    const v = await cyForm(a === 'edit' ? el.dataset.id : null); if (!v) return;
    if (v.del) { if (!await ask({ title: 'Delete cycle?', input: false, ok: 'Delete', danger: true })) return; cy.list = cy.list.filter(x => x.id !== el.dataset.id); }
    else if (c) { Object.assign(c, v); c.rv = (c.rv || []).slice(0, v.gaps.length); }
    else cy.list.push({ id: uid(), rv: [], ...v });
    await cySave(); toast('Saved'); cyPaint();
  }
});

/* ---------- shelf: books, milestones, projects, skills, moments, dreams (progress id 'shelf') ---------- */
const SH = [['book', 'Books'], ['mile', 'Milestones'], ['proj', 'Projects'], ['skill', 'Skills'], ['moment', 'Moments'], ['dream', 'Dreams']];
const SH_ST = ['Not started', 'Started', 'Pending', 'Completed'];
const SH_OLD = { Reading: 'Started', Building: 'Started', Learning: 'Started', 'Working on it': 'Started', Finished: 'Completed', Shipped: 'Completed', 'Got it': 'Completed', Done: 'Completed', Paused: 'Pending' };
const shSt = x => SH_ST.includes(x.st) ? x.st : SH_OLD[x.st] || 'Not started';
let shelf = { items: [] }, shOk = false, shCat = '', shAdm = [];
const shAll = () => shAdm.map(x => ({ ...x, adm: true, st: (shelf.mine || {})[x.id] || x.st })).concat(shelf.items);
const shSave = () => api('saveProgress', { id: 'shelf', data: shelf }).catch(e => toast('Save failed: ' + e.message));
const shPic = (key, label) => `<button class="sh-pic" data-s="pic" data-id="${key}" aria-label="Change picture"><span>${esc(label)}</span><img alt="" data-k="${key}" hidden></button>`;
function shPaint() {
  const c = SH.find(x => x[0] === shCat);
  let body;
  if (!c) body = `<h1 class="t">Shelf</h1><div class="sh-grid">${SH.map(([k, n]) => `<div class="sh-it">${shPic('sh_' + k, '+ Picture')}<button class="sh-name" data-s="cat" data-id="${k}">${n}<em>${shAll().filter(x => x.cat === k).length || ''}</em></button></div>`).join('')}</div>`;
  else {
    const l = shAll().filter(x => x.cat === shCat);
    body = `<button class="back" data-s="back">← Shelf</button><h1 class="t">${c[1]}</h1><div class="sh-grid">${l.map(x => `<div class="sh-it"><div class="sh-ph">${shPic(x.id, '+ Picture')}<button class="sh-pill s${SH_ST.indexOf(shSt(x))}" data-s="st" data-id="${x.id}">${shSt(x)}</button></div>
      <button class="sh-name" data-s="open" data-id="${x.id}">${esc(x.title)}</button><small>Date: ${x.date ? esc(x.date) : '—'}</small>${x.note ? `<details><summary>Note</summary><p>${esc(x.note)}</p></details>` : ''}</div>`).join('')}</div><button class="add" data-s="add">+ Add</button>`;
  }
  app.innerHTML = `<div class="wrap" id="sh">${body}</div>`;
  app.querySelectorAll('#sh img[data-k]').forEach(async im => { const v = await simgGet(im.dataset.k); if (v && im.isConnected) { im.src = v; im.hidden = false; } });
}
async function viewShelf() {
  if (!shOk) {
    app.innerHTML = '<div class="wrap"><div class="empty">Loading…</div></div>';
    try { const j = await api('getProgress', { id: 'shelf' }); shelf = j.data && Array.isArray(j.data.items) ? j.data : { items: [] }; shOk = true; }
    catch (e) { if (location.hash === '#/shelf') app.innerHTML = `<div class="wrap"><div class="empty">Could not load. ${esc(e.message)}<br><br><button class="btn ghost" onclick="viewShelf()">Retry</button></div></div>`; return; }
    if (location.hash !== '#/shelf') return;
  }
  if (role === 'user') { try { shAdm = (await api('getShared', { id: 'shelf' })).data.items || []; } catch {} if (location.hash !== '#/shelf') return; }
  shPaint();
}
function shForm(it) {
  const v = it || { title: '', date: '', note: '' };
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box"><h3>${it ? 'Edit' : 'Add'}</h3><input id="shT" maxlength="90" placeholder="Title"><select id="shS">${SH_ST.map(s => `<option>${s}</option>`).join('')}</select><input type="date" id="shD"><textarea id="shN" rows="4" maxlength="800" placeholder="Note"></textarea>
      <div class="row">${it ? '<button class="btn ghost" id="shX" style="color:var(--red)">Remove</button>' : ''}<button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">Save</button></div></div>`;
    document.body.appendChild(d);
    const q = k => d.querySelector(k), close = x => { d.remove(); res(x); };
    q('#shT').value = v.title; q('#shS').value = shSt(v); q('#shD').value = v.date || ''; q('#shN').value = v.note || '';
    q('#mc').onclick = () => close(null);
    if (it) q('#shX').onclick = () => close({ del: true });
    q('#mo').onclick = () => { const title = q('#shT').value.trim(); if (!title) return toast('Add a title'); close({ title, st: q('#shS').value, date: q('#shD').value, note: q('#shN').value.trim() }); };
  });
}
app.addEventListener('click', async e => {
  const el = e.target.closest('[data-s]'); if (!el || !el.closest('#sh')) return;
  const a = el.dataset.s, id = el.dataset.id, it = shAll().find(x => x.id === id);
  if (role === 'user' && a === 'pic' && (!it || it.adm)) return;
  if (it && it.adm) { if (a === 'st') { (shelf.mine = shelf.mine || {})[id] = SH_ST[(SH_ST.indexOf(shSt(it)) + 1) % SH_ST.length]; await shSave(); shPaint(); } return; }
  if (a === 'cat' || a === 'back') { shCat = a === 'cat' ? id : ''; shPaint(); return scrollTo(0, 0); }
  if (a === 'pic') { const c = SH.find(x => 'sh_' + x[0] === id); return picModal(id, it ? it.title : c[1], shPaint); }
  if (a === 'st') { it.st = SH_ST[(SH_ST.indexOf(shSt(it)) + 1) % SH_ST.length]; await shSave(); return shPaint(); }
  const v = await shForm(a === 'open' ? it : null); if (!v) return;
  if (v.del) { if (!await ask({ title: 'Remove from shelf?', input: false, ok: 'Remove', danger: true })) return; shelf.items = shelf.items.filter(x => x !== it); }
  else if (a === 'open') Object.assign(it, v); else shelf.items.push({ id: uid(), cat: shCat, ...v });
  await shSave(); shPaint();
});

function route() {   // keep the scroll position when the same page is redrawn (tick a chip, collapse a topic, pick a timeline...)
  const same = location.hash === lastHash, y = window.scrollY;
  routeInner();
  if (same) { window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y)); }
}
function routeInner() {
  app.dataset.ok = '1';
  const fresh = location.hash !== lastHash; lastHash = location.hash;
  app.classList.toggle('enter', fresh); app.classList.toggle('first', fresh && firstRun && !!pass);
  clearTimeout(enterT); enterT = setTimeout(() => { app.classList.remove('enter', 'first'); }, 2200); if (pass) firstRun = false;
  if (!pass) return viewLogin();
  const [, k, id] = (location.hash.slice(1) || '/').split('/');
  flush(); cur = null;
  if (role === 'user' && !['learn', 'me', 'v', 'f', 'routine', 'habits', 'dl', 'shelf'].includes(k)) return go('/learn');
  if (fresh) window.scrollTo(0, 0);
  setNav(k, id);
  if (k === 'learn') return viewLearn();
  if (k === 'me') return viewMe();
  if (k === 'routine') return viewRoutine();
  if (k === 'wk') return go('/prog/spaced');
  if (k === 'habits') return viewHabits();
  if (k === 'dl') return viewDeadlines();
  if (k === 'shelf') return viewShelf();
  if (k === 'r') return viewRev();
  if (k === 's') return viewSubject(id);
  if (k === 'f') return viewFile(id);
  if (k === 'admin') return viewAdmin();
  if (k === 'prog') return viewProg(id);
  if (k === 'e') return viewEditor(id);
  if (k === 'v') return viewPage(id);
  viewHome();
}
window.addEventListener('hashchange', route);

const busy = () => { const k = (location.hash.split('/')[1] || ''); return k === 'e' || k === 'v' || k === 'f' || !!wkDraft || !!document.querySelector('.modal'); };
async function refresh(first) {
  try {
    await flushOutbox();
    const [t, p, l] = await Promise.all([api('getTree'), api('getPrompts'), api('getLog').catch(() => ({ log: studyLog }))]);
    if (await pendingTree()) return;
    const same = JSON.stringify(t.tree) === JSON.stringify(tree) && JSON.stringify(l.log || {}) === JSON.stringify(studyLog);
    tree = t.tree; prompts = p.prompts || []; studyLog = l.log || {};
    if (!same || first) { normTree(); if (!busy() || first) route(); }
  } catch (e) { if (e.auth) throw e; }
  prefetchAll();
}
async function boot() {
  try {
    buildFontCss();
    const [ct, cp, cl] = await Promise.all([idbGet('tree'), idbGet('prompts'), idbGet('log')]);
    if (ct && ct.tree) {   // instant start from the phone copy, then update quietly
      tree = ct.tree; treeRev = ct.rev || 0; baseTree = ct.base || clone(ct.tree); prompts = (cp && cp.prompts) || []; studyLog = (cl && cl.log) || {}; normTree(); route(); scheduleSoon();
      refresh().catch(e => { if (e.auth) { localStorage.removeItem('nn_tok'); idbSet('auth', {}); pass = ''; viewLogin('Please sign in again'); } });
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
      return;
    }
    await flushOutbox(); const [t, p, l] = await Promise.all([api('getTree'), api('getPrompts'), api('getLog').catch(() => ({ log: studyLog }))]); tree = t.tree; prompts = p.prompts || []; studyLog = l.log || {}; normTree(); route(); prefetchAll(); scheduleSoon(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); }
  catch (e) {
    if (e.message === 'Offline') { app.innerHTML = `<div class="wrap"><div class="empty">You're offline and nothing is saved yet.<br>Open the app once with internet.<br><br><button class="btn ghost" onclick="boot()">Retry</button></div></div>`; return; }
    if (e.auth) { localStorage.removeItem('nn_tok'); idbSet('auth', {}); pass = ''; return viewLogin('Please sign in again'); }
    app.innerHTML = `<div class="wrap"><div class="empty">${esc(e.message)}<br><br><button class="btn ghost" onclick="boot()">Retry</button></div></div>`;
  }
}

// sync across devices when you come back to the app
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !pass) return;
  const k = (location.hash.split('/')[1] || '');
  if (k === 'e' || k === 'v' || k === 'f') return;
  try { await refresh(); } catch {}
});

