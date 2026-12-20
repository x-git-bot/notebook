/* ---------- weekly overview (saved as progress id 'weekly': server + offline outbox) ---------- */
let wk = null, wkDraft = null;
const wkRow = () => ({ id: uid(), topic: '', subject: '', st: false, nt: false });
const wkSave = () => api('saveProgress', { id: 'weekly', data: wk }).catch(e => toast('Save failed: ' + e.message));
const wkData = () => wkDraft || wk;
function wkCur() { const d = wkData(), L = cySorted(); if (!L.find(c => c.id === d.sel)) d.sel = L.length ? L[L.length - 1].id : ''; return d.sel ? (d.by[d.sel] || (d.by[d.sel] = [])) : null; }
function wkCommit() { wk = wkDraft; wkDraft = null; return wkSave(); }
const dayAdd = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 864e5);
async function viewWeekly() {
  if (wkDraft) return wkPaint();
  app.innerHTML = '<div class="wrap"><div class="empty">Loading…</div></div>';
  try {
    const j = await api('getProgress', { id: 'weekly' });
    if (location.hash !== '#/wk') return;
    wk = j.data && j.data.by ? j.data : { sel: '', by: {} };
    await cyLoad(); wkPaint();
  } catch (e) {
    if (location.hash === '#/wk') app.innerHTML = `<div class="wrap"><div class="empty">Could not load. ${esc(e.message)}<br><br><button class="btn ghost" onclick="viewWeekly()">Retry</button></div></div>`;
  }
}
const WK_PROMPT = 'Read my syllabus / topic list (photo, PDF or text) and reply with ONLY a JSON array, no explanation and no markdown fences. Each item: {"topic": "short topic name", "subject": "subject name"}. Keep the original language and the original order. Do not use double quote characters inside text.';
function wkParseTopics(t) {
  const s = String(t).replace(/```[a-zA-Z]*/g, ''), i = s.search(/[\[{]/);
  if (i >= 0) { try { let v = JSON.parse(s.slice(i, s.lastIndexOf(s[i] === '[' ? ']' : '}') + 1)); if (!Array.isArray(v)) v = v.topics || [v]; return v.map(o => typeof o === 'string' ? { topic: o, subject: '' } : { topic: String(o.topic || o.name || o.title || ''), subject: String(o.subject || '') }).filter(o => o.topic.trim()); } catch {} }
  return s.split('\n').map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean).map(l => { const p = l.split(/\s*[|\t]\s*/); return { topic: p[0], subject: p[1] || '' }; });
}
function wkPaint() {
  if (wkMode === 'cy') return cyPaint();
  const L = cySorted(), d = wkData(), rows = wkCur(), ed = !!wkDraft, head = `<h1 class="t">Weekly overview</h1>${wkSeg()}`;
  if (!rows) { app.innerHTML = `<div class="wrap wk-wrap" id="wk">${head}<div class="empty">Add a cycle first, then its subtopics live here.</div></div>`; return; }
  const IC = { st: '<svg viewBox="0 0 24 24"><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13"/></svg>', nt: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 3 3L8 18.5zM14 6.5l3.5 3.5"/></svg>' };
  const yn = (r, k, l) => `<button class="tp-b ${r[k] ? 'y' : ''}" data-w="${k}" data-r="${r.id}" aria-label="${l}">${IC[k]}</button>`;
  const inp = (r, k, l) => `<input data-f="${k}" data-r="${r.id}" value="${esc(r[k]).replace(/"/g, '&quot;')}" placeholder="${l}">`;
  app.innerHTML = `<div class="wrap wk-wrap" id="wk">${head}
  <div class="wk-bar"><select data-f="sel">${L.map(c => `<option value="${c.id}" ${c.id === d.sel ? 'selected' : ''}>${esc(c.name)} · ${cyRange(c)}</option>`).join('')}</select>
    <button class="btn mini" data-w="edit">${ed ? 'Save' : 'Edit'}</button>
    <button class="btn ghost mini" data-a="theme" aria-label="Light or dark">${resolvedTheme() === 'light' ? '☾' : '☀'}</button></div>
  <div class="row" style="justify-content:flex-start;gap:8px;margin:0 0 10px;flex-wrap:wrap"><button class="btn ghost mini" data-w="import">Paste topic list (JSON)</button><button class="btn ghost mini" data-w="prompt">Copy AI prompt</button></div>
  <div class="tp-sum"><span><b>${rows.filter(r => r.st).length}</b> studied</span><span><b>${rows.filter(r => r.nt).length}</b> notes</span><span><b>${rows.length}</b> topics</span></div>
  <div class="tp">${rows.map((r, i) => `<div class="tp-r"><div class="tp-n">${i + 1}</div><div class="tp-m">${ed ? inp(r, 'topic', 'Topic') + inp(r, 'subject', 'Subject') : `<b>${esc(r.topic) || '—'}</b>${r.subject ? `<small>${esc(r.subject)}</small>` : ''}`}</div>${yn(r, 'st', 'Study')}${yn(r, 'nt', 'Note')}${ed ? `<button class="tp-x" data-w="del" data-r="${r.id}">Remove</button>` : ''}</div>`).join('') || '<div class="empty">No subtopics yet for this cycle.</div>'}</div>
  <button class="add" data-w="add">+ Add topic</button></div>`;
}
app.addEventListener('input', e => {
  const el = e.target, f = el.dataset.f; if (!f || !el.closest('#wk')) return;
  if (f === 'sel') { wkData().sel = el.value; if (!wkDraft) wkSave(); return wkPaint(); }
  const r = (wkCur() || []).find(r => r.id === el.dataset.r); if (r) r[f] = el.value;
});
app.addEventListener('click', async e => {
  const el = e.target.closest('[data-w]'); if (!el || !el.closest('#wk')) return;
  const a = el.dataset.w;
  if (a === 'edit') { if (wkDraft) { await wkCommit(); toast('Saved'); } else wkDraft = JSON.parse(JSON.stringify(wk)); return wkPaint(); }
  if (a === 'st' || a === 'nt') { const r = wkCur().find(r => r.id === el.dataset.r); r[a] = !r[a]; if (!wkDraft) wkSave(); return wkPaint(); }
  if (a === 'prompt') { try { await navigator.clipboard.writeText(WK_PROMPT); toast('Prompt copied. Paste it in Gemini with your syllabus.'); } catch { toast('Copy failed'); } return; }
  if (a === 'import') {
    const txt = await ndAskText('Paste topic list', 'Paste JSON like [{"topic":"Cell","subject":"Biology"}] or one topic per line (Topic | Subject).'); if (!txt) return;
    const list = wkParseTopics(txt); if (!list.length) return toast('No topics found');
    if (!wkDraft) wkDraft = JSON.parse(JSON.stringify(wk));
    const rs = wkCur(); list.forEach(o => { const r = wkRow(); r.topic = o.topic; r.subject = o.subject; rs.push(r); });
    await wkCommit(); toast(list.length + ' topics added'); return wkPaint();
  }
  if (!wkDraft) wkDraft = JSON.parse(JSON.stringify(wk));
  const rows = wkCur();
  if (a === 'add') rows.push(wkRow());
  if (a === 'del') { const i = rows.findIndex(r => r.id === el.dataset.r); if (i >= 0) rows.splice(i, 1); }
  wkPaint();
});
window.addEventListener('pagehide', () => { if (wkDraft) wkCommit(); });
/* ---------- cycles: study blocks + revision dates + merged graph (progress id 'cycles') ---------- */
let cy = { list: [] }, wkMode = localStorage.getItem('nn_wkmode') || 'cy';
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
const wkSeg = () => `<div class="cy-seg"><button data-m="cy" class="${wkMode === 'cy' ? 'on' : ''}">Cycles</button><button data-m="wk" class="${wkMode === 'wk' ? 'on' : ''}">Topics</button></div>`;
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
function cyPaint() {
  const L = cySorted();
  app.innerHTML = `<div class="wrap wk-wrap" id="wk"><h1 class="t">Weekly overview</h1>${wkSeg()}
  <div class="wk-bar" style="justify-content:flex-end">${L.length ? '<button class="btn ghost mini" data-c="pdf">PDF</button>' : ''}<button class="btn ghost mini" data-a="theme" aria-label="Light or dark">${resolvedTheme() === 'light' ? '☾' : '☀'}</button></div>
  ${L.length ? cyGraph(L) : ''}${L.map(cyCard).join('') || '<div class="empty">No cycles yet. Add your first study cycle.</div>'}
  <button class="add" data-c="add">+ New cycle</button></div>`;
}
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
  const m = e.target.closest('[data-m]');
  if (m && m.closest('#wk')) { if (wkDraft) await wkCommit(); wkMode = m.dataset.m; localStorage.setItem('nn_wkmode', wkMode); return wkPaint(); }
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
const SH = [
  { k: 'book', n: 'Books', act: 'Reading', st: ['Reading', 'Finished', 'Want to read'], u: 'Author', d: 'Finished on', h: 'Every book you read or are reading. Add who suggested it and the one idea you kept.' },
  { k: 'mile', n: 'Milestones', act: '', st: [], u: 'Where / with whom', d: 'Date', h: 'Firsts and finish lines: first salary, an exam passed, a city you moved to, a habit that reached 100 days.' },
  { k: 'proj', n: 'Projects', act: 'Building', st: ['Building', 'Shipped', 'Paused'], u: 'What it is', d: 'Started', h: 'Things you build: this notebook, an app, a garden, a research paper. Note what is next.' },
  { k: 'skill', n: 'Skills', act: 'Learning', st: ['Learning', 'Got it'], u: 'Learned from', d: 'Since', h: 'Anything you can do now that you could not before: Git, typing speed, a language, a certificate.' },
  { k: 'moment', n: 'Moments', act: '', st: [], u: 'Where / with whom', d: 'Date', h: 'Days worth keeping: a trip, a person, a win, a hard day you got through. One line is enough.' },
  { k: 'dream', n: 'Dreams', act: 'Working on it', st: ['Someday', 'Working on it', 'Done'], u: 'Why it matters', d: 'Target', h: 'Big or small things you want. When one is done, move it to Milestones.' }
];
const SH_COL = ['#c0564b', '#d6ad62', '#4fae80', '#4f9bc9', '#8f78e6', '#d77fae', '#7b8b9c', '#c27d4c'];
let shelf = { items: [] }, shOk = false, shFresh = true;
const shSave = () => api('saveProgress', { id: 'shelf', data: shelf }).catch(e => toast('Save failed: ' + e.message));
const shHash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function shSpine(it, c, i) {
  const h = shHash(it.id), H = 120 + h % 48, W = 36 + (h >> 3) % 16, col = it.col || SH_COL[h % SH_COL.length], on = c.act && it.st === c.act;
  return `<button class="sh-b${on ? ' on' : ''}" data-s="open" data-id="${it.id}" aria-label="${esc(it.title)}" style="--H:${H}px;--W:${W}px;--c:${col};--d:${i * 70}ms">${it.fav ? '<i class="sh-s">★</i>' : ''}<span class="sh-t">${esc(it.title)}</span>${it.date ? `<small>${esc(it.date.slice(0, 4))}</small>` : '<small></small>'}</button>`;
}
function shPaint() {
  const sorted = a => a.map((x, i) => [x, i]).sort((p, q) => (p[0].date ? 0 : 1) - (q[0].date ? 0 : 1) || (p[0].date || '').localeCompare(q[0].date || '') || p[1] - q[1]).map(x => x[0]);
  const secs = SH.map(c => {
    const l = sorted(shelf.items.filter(x => x.cat === c.k));
    return `<section class="sh-sec"><div class="sh-hd"><h2>${c.n}</h2><em>${l.length || ''}</em></div><div class="sh-row">${l.map((x, i) => shSpine(x, c, i)).join('')}<button class="sh-b sh-new" data-s="add" data-k="${c.k}" aria-label="Add to ${c.n}">+</button>${l.length ? '' : `<p class="sh-hint">${c.h}</p>`}</div><div class="sh-plank"></div></section>`;
  }).join('');
  app.innerHTML = `<div class="wrap sh${shFresh ? ' fresh' : ''}" id="sh"><div class="top"><h1 class="t" style="margin:0">Shelf</h1>${topCtl()}</div>
  <p class="sh-lead">${shelf.items.length ? shelf.items.length + (shelf.items.length === 1 ? ' thing' : ' things') + ' on your shelf. Tap a spine to open it.' : 'Your life shelf. Small things count too.'}</p>
  <details class="sh-guide"><summary>What goes on the shelf?</summary>${SH.map(c => `<p><b>${c.n}</b>${c.h}</p>`).join('')}<p class="sh-rule">Small is welcome. A title is enough, everything else is optional. A ribbon marks what you are doing right now, a star marks your favourites.</p></details>
  ${secs}</div>`;
  shFresh = false;
}
async function viewShelf() {
  shFresh = true;
  if (!shOk) {
    app.innerHTML = '<div class="wrap"><div class="empty">Loading…</div></div>';
    try { const j = await api('getProgress', { id: 'shelf' }); shelf = j.data && Array.isArray(j.data.items) ? j.data : { items: [] }; shOk = true; }
    catch (e) { if (location.hash === '#/shelf') app.innerHTML = `<div class="wrap"><div class="empty">Could not load. ${esc(e.message)}<br><br><button class="btn ghost" onclick="viewShelf()">Retry</button></div></div>`; return; }
    if (location.hash !== '#/shelf') return;
  }
  shPaint();
}
function shForm(id, k0) {
  const e = shelf.items.find(x => x.id === id) || null, v = e || { cat: k0 || 'book', title: '', sub: '', st: '', date: '', note: '', col: '', fav: false };
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box sh-card"><div class="sh-strip"></div><h3>${e ? 'On your shelf' : 'Add to shelf'}</h3>
      <div class="fld"><select id="shC">${SH.map(c => `<option value="${c.k}">${c.n}</option>`).join('')}</select><select id="shS"></select></div>
      <input id="shT" maxlength="90" placeholder="Title">
      <input id="shU" maxlength="90">
      <div class="fld"><input type="date" id="shD"><button type="button" class="btn ghost mini" id="shF"></button></div>
      <textarea id="shN" rows="4" maxlength="800" placeholder="One line is enough: what it meant, what you learned"></textarea>
      <div class="sh-sw">${SH_COL.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Colour"></button>`).join('')}</div>
      <div class="row">${e ? '<button class="btn ghost" id="shX" style="color:var(--red)">Remove</button>' : ''}<button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">${e ? 'Update' : 'Add'}</button></div></div>`;
    document.body.appendChild(d);
    const q = k => d.querySelector(k), close = x => { d.remove(); res(x); };
    let col = v.col || '', fav = !!v.fav;
    const cat = () => SH.find(c => c.k === q('#shC').value);
    const sync = keep => {
      const c = cat(); q('#shU').placeholder = c.u; q('#shS').innerHTML = c.st.length ? ['<option value="">Status</option>'].concat(c.st.map(s => `<option>${s}</option>`)).join('') : '<option value="">No status</option>';
      q('#shS').disabled = !c.st.length; if (keep) q('#shS').value = v.st || '';
      q('#shD').title = c.d;
    };
    const paintCol = () => { d.querySelectorAll('.sh-sw button').forEach(b => b.classList.toggle('on', b.dataset.c === col)); q('.sh-strip').style.background = col || 'var(--line2)'; q('#shF').textContent = fav ? '★ Favourite' : '☆ Favourite'; };
    q('#shC').value = v.cat; q('#shT').value = v.title; q('#shU').value = v.sub || ''; q('#shD').value = v.date || ''; q('#shN').value = v.note || '';
    sync(true); paintCol();
    q('#shC').onchange = () => sync(false);
    q('#shF').onclick = () => { fav = !fav; paintCol(); };
    d.querySelectorAll('.sh-sw button').forEach(b => b.onclick = () => { col = col === b.dataset.c ? '' : b.dataset.c; paintCol(); });
    q('#mc').onclick = () => close(null); d.onclick = ev => { if (ev.target === d) close(null); };
    if (q('#shX')) q('#shX').onclick = () => close({ del: true });
    q('#mo').onclick = () => { const title = q('#shT').value.trim(); if (!title) return toast('Add a title'); close({ cat: q('#shC').value, title, sub: q('#shU').value.trim(), st: q('#shS').value, date: q('#shD').value, note: q('#shN').value.trim(), col, fav }); };
    if (!e) q('#shT').focus();
  });
}
app.addEventListener('click', async e => {
  const el = e.target.closest('[data-s]'); if (!el || !el.closest('#sh')) return;
  const it = shelf.items.find(x => x.id === el.dataset.id), v = await shForm(it ? it.id : null, el.dataset.k); if (!v) return;
  if (v.del) { if (!await ask({ title: 'Remove from shelf?', input: false, ok: 'Remove', danger: true })) return; shelf.items = shelf.items.filter(x => x.id !== it.id); }
  else if (it) Object.assign(it, v); else shelf.items.push({ id: uid(), ...v });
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
  if (role === 'user' && !['learn', 'me', 'v', 'f'].includes(k)) return go('/learn');
  if (wkDraft && k !== 'wk') wkCommit();
  if (fresh) window.scrollTo(0, 0);
  setNav(k, id);
  if (k === 'learn') return viewLearn();
  if (k === 'me') return viewMe();
  if (k === 'routine') return viewRoutine();
  if (k === 'wk') return viewWeekly();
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

