/* ---------- strategy tab: step-by-step timelines (history by date, plans, anything) ---------- */
let stg = null;   // { tl: [ { id, name, date, steps: [ { id, t, d, s } ] } ] }  s: 0 red, 1 gold (revising), 2 green (done)
const STC = ['', 'rv', 'ok'];
const saveStg = () => api('saveProgress', { id: 'strategy', data: stg }).catch(e => toast('Save failed: ' + e.message));
async function viewStrategy() {
  stMenu = false;
  if (!stg) app.innerHTML = '<div class="wrap"><h1 class="t">Strategy</h1><div class="empty">Loading…</div></div>';
  try {
    const j = await api('getProgress', { id: 'strategy' });
    if (location.hash !== '#/st') return;
    stg = j.data && Array.isArray(j.data.tl) ? j.data : { tl: [] };
  } catch (e) {
    if (location.hash !== '#/st') return;
    if (!stg) { app.innerHTML = `<div class="wrap"><h1 class="t">Strategy</h1><div class="empty">${esc(e.message)}<br><br><button class="btn ghost" onclick="viewStrategy()">Retry</button></div></div>`; return; }
  }
  paintStg();
}
let stSel = '';
try { stSel = localStorage.getItem('nn_stsel') || ''; } catch {}
let stMenu = false;
const fmtT = ts => { try { return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch { return ''; } };
function stCurrent() {
  if (!stg.tl.length) return null;
  return stg.tl.find(t => t.id === stSel) || stg.tl[0];
}
function stStepHtml(t, x, i) {
  const ok = x.s === 2, chip = x.d ? `<span class="stt">${ic('clock')}${esc(x.d)}</span>` : '';
  const done = ok && x.ct ? `<span class="stt">${ic('flame')}${esc(fmtT(x.ct))}</span>` : '';
  return `<div class="stp"><button class="stn ${STC[x.s || 0]}" data-a="stCycle" data-id="${t.id}" data-sid="${x.id}" aria-label="Change status">${i + 1}</button>
    <div class="stc ${ok ? 'ok' : ''}" data-a="stEditStep" data-id="${t.id}" data-sid="${x.id}"><b>${esc(x.t)}</b>${chip}${chip && done ? ' ' : ''}${done}</div></div>`;
}
function paintStg() {
  const cur = stCurrent();
  let bar = '', card = '';
  if (cur) {
    stSel = cur.id;
    const idx = stg.tl.indexOf(cur), n = cur.steps.length, dn = cur.steps.filter(x => x.s === 2).length;
    const menu = stMenu ? `<div class="stbd" data-a="stMenu"></div><div class="stmenu" role="listbox">${stg.tl.map((t, i) => {
      const d = t.steps.filter(x => x.s === 2).length;
      return `<button class="${t.id === cur.id ? 'on' : ''}" role="option" data-a="stPick" data-id="${t.id}"><span class="no">${i + 1}</span><span class="tx">${esc(t.name)}</span><span class="dn">${d}/${t.steps.length}</span></button>`;
    }).join('')}</div>` : '';
    bar = `<div class="stbar"><button class="stsel" data-a="stMenu" aria-expanded="${stMenu}" aria-haspopup="listbox"><span class="no">${idx + 1}</span><span class="nm">${esc(cur.name)}</span>${ic('chev')}</button>
      <button class="btn ghost stpdf" data-a="stPdf" data-id="${cur.id}" aria-label="Export PDF">${ic('pdf')}PDF</button>${menu}</div>`;
    const body = cur.steps.map((x, i) => stStepHtml(cur, x, i)).join('') || '<div class="empty" style="padding:14px 0">No steps yet.</div>';
    card = `<div class="stl"><div class="stl-h"><div class="stl-top"><div class="stl-t"><h2>${esc(cur.name)}</h2></div>
        <button class="ic" data-a="rowEdit" data-kind="Tl" data-id="${cur.id}">${ic('edit')}</button></div>
        <div class="stl-meta"><span class="stl-sum">${n} step${n === 1 ? '' : 's'}${dn ? ` · ${dn} done` : ''}</span>${cur.date ? `<span class="stl-d">${ic('cal')}${esc(cur.date)}</span>` : ''}</div></div>${body}
        <button class="add" data-a="stAddStep" data-id="${cur.id}">+ Add step</button></div>`;
  }
  app.innerHTML = `<div class="wrap">
    <div class="top" style="margin-bottom:8px"><h1 class="t" style="margin:6px 0">Strategy</h1>${editLbl()}</div>
    ${bar}${card || '<div class="empty">No timelines yet.<br>Add one, or paste your data with JavaScript.</div>'}
    <button class="add" data-a="stAddTl">+ Add timeline</button>
    <button class="add" data-a="stJs">${ic('edit')}<span style="display:inline-block;margin-left:8px">Add with JavaScript</span></button></div>`;
}
/* PDF of ONE strategy: opens the print dialog in a hidden frame -> choose "Save as PDF" */
function stPdf(t) {
  const st = ['#c4413a', '#946610', '#1f8657'], lb = ['Not started', 'Revising', 'Done'];
  const rows = t.steps.map((x, i) => `<div class="r"><div class="n" style="border-color:${st[x.s || 0]};${x.s === 2 ? `background:${st[2]};color:#fff` : ''}">${i + 1}</div>
    <div class="c"><div class="t${x.s === 2 ? ' dn' : ''}">${esc(x.t)}</div><div class="m">${x.d ? `<span class="tm">${esc(x.d)}</span>` : ''}<span style="color:${st[x.s || 0]}">${lb[x.s || 0]}</span></div></div></div>`).join('');
  const dn = t.steps.filter(x => x.s === 2).length;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(t.name)}</title>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&family=Noto+Sans+Bengali:wght@400..700&display=swap" rel="stylesheet">
<style>@page{size:A4;margin:16mm}*{box-sizing:border-box}body{margin:0;font:14px/1.55 'Instrument Sans','Noto Sans Bengali',system-ui,sans-serif;color:#14181d}
h1{font-size:22px;line-height:1.35;margin:0 0 6px}.sum{color:#646d78;font-size:12.5px;margin-bottom:18px}.sum .tm{margin-left:8px}
.r{display:flex;gap:12px;padding:0 0 12px;break-inside:avoid}.n{flex:none;width:30px;height:30px;border-radius:50%;border:2.5px solid;display:grid;place-items:center;font-weight:800;font-size:13px}
.c{flex:1;min-width:0;border:1px solid #e2e5ea;border-radius:10px;padding:8px 12px}.t{font-weight:600;font-size:14px}.t.dn{text-decoration:line-through;color:#646d78}
.m{margin-top:4px;font-size:12px;font-weight:600;display:flex;gap:10px;flex-wrap:wrap}.tm{background:#fde8e8;color:#b3121a;border-radius:99px;padding:1px 9px}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>
<h1>${esc(t.name)}</h1><div class="sum">${t.steps.length} step${t.steps.length === 1 ? '' : 's'} · ${dn} done${t.date ? `<span class="tm">${esc(t.date)}</span>` : ''}</div>${rows || '<p>No steps.</p>'}</body></html>`;
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';
  document.body.appendChild(f);
  f.srcdoc = html;
  f.onload = () => {
    const w = f.contentWindow, go = () => { try { w.focus(); w.print(); } catch (e) { toast('Print failed'); } setTimeout(() => f.remove(), 60000); };
    (w.document.fonts && w.document.fonts.ready ? Promise.race([w.document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(go);
  };
}
function stForm(title, fields, canDel) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box"><h3>${esc(title)}</h3>${fields.map((f, i) => `<input id="sf${i}" placeholder="${esc(f.ph)}" value="${esc(f.value || '')}" maxlength="120" autocomplete="off">`).join('')}
      <div class="row">${canDel ? '<button class="btn danger" id="sd" style="margin-right:auto">Delete</button>' : ''}<button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">Save</button></div></div>`;
    document.body.appendChild(d); d.querySelector('#sf0').focus();
    const close = v => { d.remove(); res(v); };
    const save = () => { const v = fields.map((_, i) => d.querySelector('#sf' + i).value.trim()); close(v[0] ? v : null); };
    d.querySelector('#mc').onclick = () => close(null);
    d.querySelector('#mo').onclick = save;
    if (canDel) d.querySelector('#sd').onclick = () => close('del');
    d.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
    d.onclick = e => { if (e.target === d) close(null); };
  });
}
/* Paste JavaScript like:
   [{ name: 'French Revolution', date: '1789-1799', steps: [['Fall of the Bastille', '14 Jul 1789'], ['Reign of Terror', '1793-94']] }]
   steps can be ['title','date'] pairs, { t, d } / { title, date } objects, or plain strings. */
function parseStJs(code) {
  let v;
  try { v = new Function('"use strict";return (' + code + '\n);')(); }
  catch (e1) { try { v = new Function('"use strict";' + code)(); } catch (e2) { throw e1; } }
  if (v && !Array.isArray(v) && Array.isArray(v.tl)) v = v.tl;
  if (v && !Array.isArray(v)) v = [v];
  if (!Array.isArray(v) || !v.length) throw new Error('Nothing to add');
  return v.map(o => {
    if (!o || typeof o !== 'object') throw new Error('Each timeline must be an object');
    const raw = o.steps || o.items || [];
    if (!Array.isArray(raw)) throw new Error('"steps" must be a list');
    const steps = raw.map(x => Array.isArray(x) ? { t: x[0], d: x[1] } : (x && typeof x === 'object') ? { t: x.t ?? x.title ?? x.name, d: x.d ?? x.date ?? x.time } : { t: x, d: '' })
      .filter(x => x.t != null && String(x.t).trim()).map(x => ({ id: uid(), t: String(x.t).trim(), d: x.d == null ? '' : String(x.d).trim(), s: 0 }));
    return { id: uid(), name: String(o.name ?? o.title ?? 'Timeline').trim() || 'Timeline', date: o.date == null ? '' : String(o.date).trim(), steps };
  });
}
function stJsModal() {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box"><h3>Add with JavaScript</h3><p>Paste JavaScript data. It is added as new timelines.</p>
      <textarea class="code" id="stj" style="height:34dvh" spellcheck="false" placeholder="[{\n  name: 'French Revolution',\n  date: '1789-1799',\n  steps: [\n    ['Fall of the Bastille', '14 Jul 1789'],\n    ['Reign of Terror', '1793-94']\n  ]\n}]"></textarea>
      <div class="err" id="ste" style="margin-top:8px"></div>
      <div class="row"><button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">Add</button></div></div>`;
    document.body.appendChild(d); d.querySelector('#stj').focus();
    const close = v => { d.remove(); res(v); };
    d.querySelector('#mc').onclick = () => close(null);
    d.querySelector('#mo').onclick = () => {
      const code = d.querySelector('#stj').value.trim(); if (!code) return;
      try { close(parseStJs(code)); } catch (e) { d.querySelector('#ste').textContent = 'Error: ' + e.message; }
    };
  });
}
const stFind = (tid, sid) => { const t = stg.tl.find(x => x.id === tid); return { t, x: t && sid ? t.steps.find(y => y.id === sid) : null }; };

