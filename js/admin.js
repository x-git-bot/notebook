/* ---------- Admin screen, new backups, visual note editor (no code shown) ---------- */
if (window.Capacitor) document.documentElement.classList.add('cap');
const $q = (r, s) => r.querySelector(s);
const adModal = (html, wide) => {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="box${wide ? ' adbox' : ''}">${html}</div>`; document.body.appendChild(m);
  m.onclick = e => { if (e.target === m) m.remove(); };
  return m;
};

/* ================= (1) BACKUP: full notes or one subject ================= */
const BK_EXTRA = ['weekly', 'strategy', 'cycles', 'points', 'shelf', 'habits', 'exam'];
async function bkProgress(subs) {
  const out = {}, ids = subs.filter(x => x.locked).map(x => x.id);
  for (let i = 0; i < ids.length; i += 5)
    await Promise.all(ids.slice(i, i + 5).map(async id => { try { const d = (await api('getProgress', { id })).data; if (d && Object.keys(d).length) out[id] = d; } catch {} }));
  return out;
}
async function bkPut(pages, progress) {
  for (const [id, html] of Object.entries(pages || {})) { const v = Date.now(), hit = findSub(id); if (hit) hit.x.v = v; await api('savePage', { id, html, v }); }
  for (const [id, data] of Object.entries(progress || {})) await api('saveProgress', { id, data });
}
Object.assign(actions, {
  backupMenu() {
    const m = adModal(`<h3>Backup</h3><div class="seg" style="flex-direction:column;margin:0">
      <button class="btn" data-k="full" style="width:100%;padding:14px">Full notes (everything)</button>
      <div class="label" style="margin:10px 2px 2px">Individual subject</div>
      ${tree.subjects.map(s => `<button class="btn ghost" data-k="${s.id}" style="width:100%;padding:12px">${esc(s.name)} <small style="opacity:.6">· ${subIdsOfSubject(s).length} pages</small></button>`).join('') || '<div class="empty">No subjects yet.</div>'}
      <button class="btn ghost" data-k="" style="width:100%;padding:12px">Cancel</button></div>`);
    m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; m.remove(); if (k === 'full') actions.backup(); else if (k) actions.backupSubject(k); });
  },
  async backup() {   // FULL NOTES
    toast('Preparing full backup…');
    try {
      const subs = tree.subjects.flatMap(s => s.topics.flatMap(t => t.subs)).concat(tree.routine && tree.routine.locked ? [{ id: 'routine', locked: true }] : []);
      const pages = await fetchPages(subs), progress = await bkProgress(subs), extra = {};
      for (const k of BK_EXTRA) extra[k] = (await api('getProgress', { id: k })).data;
      await admLoad();
      saveFile(new Blob([JSON.stringify({ kind: 'full', format: 2, ...extra, exported: new Date().toISOString(), tree, pages, progress, prompts, adminPrompts: admPr, log: studyLog }, null, 1)], { type: 'application/json' }), 'notes-FULL-backup-' + today() + '.json');
      toast('Full backup saved');
    } catch (e) { toast('Failed: ' + e.message); }
  },
  async backupSubject(sid) {   // ONE SUBJECT
    const s = findSubject(sid); if (!s) return;
    toast('Preparing “' + s.name + '” backup…');
    try {
      const subs = s.topics.flatMap(t => t.subs), pages = await fetchPages(subs), progress = await bkProgress(subs);
      saveFile(new Blob([JSON.stringify({ kind: 'subject', format: 2, exported: new Date().toISOString(), subject: s, pages, progress }, null, 1)], { type: 'application/json' }), 'notes-subject-' + s.name.replace(/[^\w\u0980-\u09FF-]+/g, '_') + '-' + today() + '.json');
      toast('Subject backup saved');
    } catch (e) { toast('Failed: ' + e.message); }
  },
  restore() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const file = inp.files[0]; if (!file) return;
      let b; try { b = JSON.parse(await file.text()); } catch { return toast('Not a valid backup'); }
      const isSub = b.kind === 'subject' && b.subject && Array.isArray(b.subject.topics);
      if (!isSub && !(b.tree && Array.isArray(b.tree.subjects))) return toast('Not a valid backup');
      try {
        if (isSub) {
          const sj = b.subject, i = tree.subjects.findIndex(x => x.id === sj.id || ndKey(x.name) === ndKey(sj.name));
          if (!await ask({ title: 'Restore subject “' + sj.name + '”?', input: false, ok: 'Restore', danger: i >= 0, msg: i >= 0 ? 'This replaces the current “' + tree.subjects[i].name + '” subject only. Other subjects are not touched.' : 'It will be added as a new subject. Nothing else changes.' })) return;
          toast('Restoring…');
          if (i >= 0) tree.subjects[i] = sj; else tree.subjects.push(sj);
          normTree(); await bkPut(b.pages, b.progress); await api('saveTree', { tree }); toast('Subject restored'); return route();
        }
        if (!await ask({ title: 'Restore full backup?', input: false, ok: 'Restore', danger: true, msg: 'This replaces ALL your current subjects, pages and prompts with the backup.' })) return;
        toast('Restoring…');
        tree = b.tree; normTree(); prompts = b.prompts || []; if (b.log) studyLog = b.log;
        await bkPut(b.pages, b.progress);
        await api('saveTree', { tree }); await api('savePrompts', { prompts }); if (b.log) await api('saveLog', { log: studyLog });
        if (b.adminPrompts) { admPr = b.adminPrompts; await admSave(); }
        for (const k of BK_EXTRA) if (b[k] && Object.keys(b[k]).length) await api('saveProgress', { id: k, data: b[k] });
        toast('Restored'); route();
      } catch (e) { toast('Failed: ' + e.message); }
    };
    inp.click();
  },
  adminOpen: () => go('/admin'),
  adminBack: () => go('/')
});

/* ================= (4) ADMIN: choose destination, preview, then add; prompts ================= */
const ADM_KEY = 'adminprompts';
let admPr = null;
const admLoad = async () => { if (admPr) return admPr; try { admPr = (await api('getProgress', { id: ADM_KEY })).data; } catch {} if (!admPr || typeof admPr !== 'object') admPr = {}; admPr.over = admPr.over || {}; admPr.extra = admPr.extra || []; return admPr; };
const admSave = () => api('saveProgress', { id: ADM_KEY, data: admPr }).catch(e => toast('Save failed: ' + e.message));
const ADM_BUILTIN = [
  { k: 'mcq', title: 'MCQs from PDF', desc: 'Copies every MCQ from your PDF with bold, italic, underline and JavaScript code kept. No subject or topic: you choose where it goes.' }
];
const admDefault = k => ND_PROMPTS[k]();
const admText = k => (admPr.over[k] != null ? admPr.over[k] : admDefault(k));
const admCopy = async t => { try { await navigator.clipboard.writeText(t); toast('Prompt copied. Paste it in Gemini with your photo.'); } catch { toast('Copy failed'); } };
function admPromptForm(title, o) {
  return new Promise(res => {
    const m = adModal(`<h3>${esc(title)}</h3>
      ${o.noTitle ? '' : `<input id="a1" placeholder="Name" maxlength="60" value="${esc(o.name || '')}"><input id="a2" placeholder="What it does (short English note)" maxlength="140" value="${esc(o.desc || '')}">`}
      <div class="label" style="margin:8px 2px 4px">${esc(o.label)}</div>
      <textarea id="a3" class="code" style="height:40dvh" spellcheck="false">${esc(o.text || '')}</textarea>
      <div class="row"><button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">Save</button></div>`, true);
    const done = v => { m.remove(); res(v); };
    $q(m, '#mc').onclick = () => done(null);
    $q(m, '#mo').onclick = () => { const t = $q(m, '#a3').value.trim(); if (!t) return toast('Write the prompt first'); done({ name: o.noTitle ? '' : $q(m, '#a1').value.trim(), desc: o.noTitle ? '' : $q(m, '#a2').value.trim(), text: t }); };
  });
}
let adm = { pages: [], idx: 0, ready: false };
const admSel = (id, list, cur, newLbl, keepLbl) => `<select id="${id}">${keepLbl ? `<option value="">${keepLbl}</option>` : ''}${list.map(x => `<option value="${x.id}" ${x.id === cur ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="__new">${newLbl}</option></select>`;
function admDest() {
  const sv = $q(app, '#ds').value, tv = $q(app, '#dt').value, xv = $q(app, '#dx').value;
  const s = tree.subjects.find(x => x.id === sv), t = s && s.topics.find(x => x.id === tv), x = t && t.subs.find(y => y.id === xv);
  return { s, t, x, sName: sv === '__new' ? $q(app, '#dsn').value.trim() : s ? s.name : '', tName: tv === '__new' ? $q(app, '#dtn').value.trim() : t ? t.name : '', title: xv === '__new' ? $q(app, '#dxn').value.trim() : x ? x.name : '' };
}
function admFillTopics() {
  const sv = $q(app, '#ds').value, s = tree.subjects.find(x => x.id === sv), sel = $q(app, '#dt');
  sel.innerHTML = (s ? s.topics.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('') : '') + '<option value="__new">＋ New topic…</option>';
  $q(app, '#dsn').style.display = sv === '__new' ? '' : 'none'; admFillSubs();
}
function admFillSubs() {
  const sv = $q(app, '#ds').value, tv = $q(app, '#dt').value, s = tree.subjects.find(x => x.id === sv), t = s && s.topics.find(x => x.id === tv), sel = $q(app, '#dx');
  sel.innerHTML = (t ? t.subs.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('') : '') + '<option value="__new">＋ New sub topic…</option>';
  $q(app, '#dtn').style.display = tv === '__new' ? '' : 'none'; admSubNew();
}
const admSubNew = () => { $q(app, '#dxn').style.display = $q(app, '#dx').value === '__new' ? '' : 'none'; };
function admRead(text, fname) {   // JSON from AI -> pages; or a whole .html file -> one page
  if (/^\s*</.test(text)) return [{ html: text, title: (fname || 'Page').replace(/\.[^.]+$/, ''), subject: '', topic: '' }];
  return ndParse(text);
}
function admPreview() {
  const text = $q(app, '#atx').value.trim(); if (!text) return toast('Paste the AI reply or choose a file first');
  { const d = admDest(); if (!d.sName || !d.tName) return toast('Choose the subject and topic first'); }
  try { adm.pages = admRead(text, adm.fname); } catch (e) { return toast(e.message); }
  adm.idx = 0; adm.ready = true; admPaint();
}
function admPaint() {
  const box = $q(app, '#apv'); if (!adm.ready) { box.innerHTML = ''; return; }
  const d = admDest(), p = adm.pages[adm.idx], one = adm.pages.length === 1;
  const where = x => `${d.sName || '(choose a subject)'} › ${d.tName || '(choose a topic)'} › ${(one && d.title) || x.title}`;
  box.innerHTML = `<div class="sec" style="margin-top:14px">Preview<em>${adm.pages.length} page${one ? '' : 's'}</em></div>
    ${one ? '' : `<div class="adtabs">${adm.pages.map((x, i) => `<button class="btn ghost mini ${i === adm.idx ? 'on' : ''}" data-i="${i}">${esc(x.title)}</button>`).join('')}</div>`}
    <div class="adwhere">Will be added to:<b>${esc(where(p))}</b></div>
    <iframe class="pv" id="apf" sandbox="allow-scripts allow-popups allow-forms allow-modals" style="height:56dvh"></iframe>
    <div class="row" style="margin-top:10px"><button class="btn ghost" id="aed">Back to edit</button><button class="btn" id="aok">Add to notes</button></div>`;
  cur = { id: 'adm', frame: 'apf', prog: {}, save: false };
  $q(box, '#apf').srcdoc = wrap(p.html != null ? p.html : JSON.stringify({ nd: 1, subject: p.subject, topic: p.topic, title: p.title, notes: p.notes, mcqs: p.mcqs }));
  box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { adm.idx = +b.dataset.i; admPaint(); });
  $q(box, '#aed').onclick = () => { adm.ready = false; admPaint(); $q(app, '#atx').focus(); };
  $q(box, '#aok').onclick = admAdd;
}
async function admAdd() {
  const d = admDest(), one = adm.pages.length === 1, made = [];
  try {
    for (const p of adm.pages) {
      const sName = d.sName, tName = d.tName, title = (one && d.title) || p.title;
      if (!sName || !tName) throw new Error('Choose the subject and topic first');
      let s = d.s && d.s.name === sName ? d.s : tree.subjects.find(x => ndKey(x.name) === ndKey(sName)); if (!s) tree.subjects.push(s = { id: uid(), name: sName, topics: [] });
      let t = d.t && d.t.name === tName && s === d.s ? d.t : s.topics.find(x => ndKey(x.name) === ndKey(tName)); if (!t) s.topics.push(t = { id: uid(), name: tName, subs: [] });
      let x = t.subs.find(y => ndKey(y.name) === ndKey(title)), name = title;
      if (x && !await ask({ title: 'Replace “' + title + '”?', input: false, ok: 'Replace', msg: 'This sub topic already has a page in ' + s.name + ' › ' + t.name + '. Replace it with these MCQs? Cancel keeps both.' })) {
        let n = 2; while (t.subs.some(y => ndKey(y.name) === ndKey(title + ' (' + n + ')'))) n++; name = title + ' (' + n + ')'; x = null;
      }
      if (!x) t.subs.push(x = { id: uid(), name, locked: true, status: 'not_started', done: [] });
      x.locked = true; x.v = Date.now();
      const html = p.html != null ? p.html : JSON.stringify({ nd: 1, subject: s.name, topic: t.name, title: name, notes: p.notes, mcqs: p.mcqs });
      await api('savePage', { id: x.id, html, v: x.v }); made.push({ s, x });
    }
    await persist(); toast(made.length === 1 ? 'Added to ' + made[0].s.name : made.length + ' pages added'); adm = { pages: [], idx: 0, ready: false };
    go(made.length === 1 ? '/v/' + made[0].x.id : '/s/' + made[0].s.id);
  } catch (e) { toast('Failed: ' + e.message); }
}
async function viewAdmin() {
  if (role === 'user') return go('/learn');
  await admLoad();
  const last = tree.subjects[0];
  const cards = ADM_BUILTIN.map(b => ({ id: b.k, title: b.title, desc: b.desc, text: admText(b.k), mod: admPr.over[b.k] != null, built: true }))
    .concat(admPr.extra.map(e => ({ id: e.id, title: e.title, desc: e.desc || 'Your own prompt. The app adds the MCQ format and rules for you.', text: e.text, extra: true })));
  app.innerHTML = `<div class="wrap">
    <button class="back" data-a="adminBack">← Home</button><h1 class="t">Admin</h1>
    <div class="sec">1 · Where to add<em>choose first</em></div>
    <div class="adgrid">
      <label>Subject</label>${admSel('ds', tree.subjects, last ? last.id : '', '＋ New subject…')}<input id="dsn" placeholder="New subject name" style="display:none" maxlength="80">
      <label>Topic</label><select id="dt"></select><input id="dtn" placeholder="New topic name" style="display:none" maxlength="80">
      <label>Sub topic</label><select id="dx"></select><input id="dxn" placeholder="New sub topic name" style="display:none" maxlength="80">
    </div>
    <div class="sec">2 · The file</div>
    <textarea class="code" id="atx" style="height:24dvh" spellcheck="false" placeholder="Paste Gemini’s reply here (JSON), or choose a .json file…"></textarea>
    <div class="row" style="justify-content:flex-start;gap:8px;margin:8px 0"><button class="btn ghost" id="afb">Choose file</button><button class="btn big" id="apb" style="flex:1">Preview</button><input type="file" id="afi" accept=".json,.txt,.html,.htm,application/json,text/*" hidden></div>
    <div id="apv"></div>
    <div class="sec">AI prompts<em>${cards.length}</em></div>
    <div class="label" style="margin:0 2px 8px">Copy the prompt, paste it in Gemini with your MCQ PDF, then paste the reply above. Gemini never picks the subject or topic: you choose it in step 1.</div>
    ${cards.map(c => `<div class="card adp"><div class="nm"><b>${esc(c.title)}</b>${c.mod ? ' <span class="chip ok" style="cursor:default">edited</span>' : ''}<small>${esc(c.desc)}</small></div>
      <details><summary>Show prompt</summary><pre class="adcode">${esc(c.extra ? ND_PROMPTS.custom(c.text) : c.text)}</pre></details>
      <div class="row" style="justify-content:flex-start;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn ghost mini" data-pa="copy" data-id="${c.id}">Copy</button><button class="btn ghost mini" data-pa="edit" data-id="${c.id}">Edit</button>${c.mod ? `<button class="btn ghost mini" data-pa="reset" data-id="${c.id}">Reset</button>` : ''}${c.extra ? `<button class="btn danger mini" data-pa="del" data-id="${c.id}">Delete</button>` : ''}</div></div>`).join('')}
    <button class="add" data-pa="new">+ Write my own prompt</button></div>`;
  admFillTopics(); adm.fname = '';
  $q(app, '#ds').onchange = () => { admFillTopics(); adm.ready = false; admPaint(); };
  $q(app, '#dt').onchange = () => { admFillSubs(); adm.ready = false; admPaint(); };
  $q(app, '#dx').onchange = admSubNew;
  $q(app, '#afb').onclick = () => $q(app, '#afi').click();
  $q(app, '#afi').onchange = async e => { const f = e.target.files[0]; if (!f) return; adm.fname = f.name; $q(app, '#atx').value = await f.text(); admPreview(); };
  $q(app, '#apb').onclick = admPreview;
  app.querySelectorAll('[data-pa]').forEach(b => b.onclick = async () => {
    const a = b.dataset.pa, id = b.dataset.id, ex = admPr.extra.find(x => x.id === id);
    if (a === 'copy') return admCopy(ex ? ND_PROMPTS.custom(ex.text) : admText(id));
    if (a === 'edit') {
      const bi = ADM_BUILTIN.find(x => x.k === id);
      const v = await admPromptForm(ex ? 'Edit my prompt' : 'Edit “' + bi.title + '” prompt', ex ? { name: ex.title, desc: ex.desc, text: ex.text, label: 'Your instruction (write what you want the AI to do)' } : { noTitle: true, text: admText(id), label: 'Full prompt (a rich example of the format is included)' });
      if (!v) return; if (ex) Object.assign(ex, { title: v.name || ex.title, desc: v.desc, text: v.text }); else admPr.over[id] = v.text;
    } else if (a === 'reset') delete admPr.over[id];
    else if (a === 'del') { if (!await ask({ title: 'Delete prompt?', input: false, ok: 'Delete', danger: true })) return; admPr.extra = admPr.extra.filter(x => x.id !== id); }
    else if (a === 'new') {
      const v = await admPromptForm('New prompt', { name: '', desc: '', text: '', label: 'Your instruction, for example: make 20 hard MCQs from page 3' });
      if (!v) return; admPr.extra.push({ id: uid(), title: v.name || 'My prompt', desc: v.desc, text: v.text });
    }
    await admSave(); const y = scrollY; viewAdmin().then(() => scrollTo(0, y));
  });
}
{ const o = actions.ndCopy;   // the Home screen's “Copy AI prompt” buttons use your edited prompts too
  actions.ndCopy = async kind => { await admLoad(); const x = admPr.extra.find(e => e.id === kind); if (admPr.over[kind] != null) return admCopy(admPr.over[kind]); if (x) return admCopy(ND_PROMPTS.custom(x.text)); return o(kind); }; }

/* ================= (5) VISUAL EDITOR: no code, B / I / U, 5 colours, highlighter ================= */
const ED_C = [[229, 72, 77], [240, 140, 0], [47, 158, 68], [28, 126, 214], [156, 54, 181]];
const ED_H = [[255, 212, 59], [105, 219, 124], [255, 135, 195]];
const edNear = (css, pal) => { const m = String(css || '').match(/[\d.]+/g); if (!m || m.length < 3) return -1; let bi = -1, bd = 1e9; pal.forEach((c, i) => { const d = (c[0] - m[0]) ** 2 + (c[1] - m[1]) ** 2 + (c[2] - m[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bd < 9000 ? bi : -1; };
function edSer(root) {   // editor HTML -> the app's safe text format
  let out = '';
  root.childNodes.forEach(n => {
    if (n.nodeType === 3) { out += n.nodeValue.replace(/\u00a0/g, ' ').replace(/\u200b/g, ''); return; }
    if (n.nodeType !== 1) return;
    const t = n.tagName;
    if (t === 'BR') { out += '\n'; return; }
    if (t === 'DIV' || t === 'P') { const s = edSer(n); if (out && !out.endsWith('\n')) out += '\n'; out += s; return; }
    let s = edSer(n); if (!s) return;
    const st = n.style || {}, cl = [];
    const fc = t === 'FONT' ? n.getAttribute('color') : st.color;
    const ci = fc ? (fc[0] === '#' ? edNear('rgb(' + [1, 3, 5].map(i => parseInt(fc.substr(i, 2), 16)).join(',') + ')', ED_C) : edNear(fc, ED_C)) : -1;
    const hi = st.backgroundColor ? edNear(st.backgroundColor, ED_H) : -1;
    const kc = (n.className && n.className.match && n.className.match(/\b(c[1-5])\b/)) || [], kh = (n.className && n.className.match && n.className.match(/\b(h[1-3])\b/)) || [];
    if (kc[1]) cl.push(kc[1]); else if (ci >= 0) cl.push('c' + (ci + 1));
    if (kh[1]) cl.push(kh[1]); else if (hi >= 0) cl.push('h' + (hi + 1));
    if (/underline/.test(st.textDecoration || st.textDecorationLine || '') || t === 'U') s = '<u>' + s + '</u>';
    if (t === 'I' || t === 'EM' || st.fontStyle === 'italic') s = '<i>' + s + '</i>';
    if (t === 'B' || t === 'STRONG' || /bold|[6-9]00/.test(st.fontWeight || '')) s = n.classList.contains('red') ? '**' + s + '**' : '<b>' + s + '</b>';
    if (cl.length) s = '<span class="' + cl.join(' ') + '">' + s + '</span>';
    out += s;
  });
  return out;
}
const edVal = el => edSer(el).replace(/\n+$/, '').trim();
const ce = (cls, html, ph) => `<div class="ced ${cls}" contenteditable="true" data-ph="${ph || ''}">${html}</div>`;
const edLi = (t, subs) => `<li>${ce('li', ndTxt(t))}<ul class="edsub">${(subs || []).map(x => `<li>${ce('li', ndTxt(x))}</li>`).join('')}</ul></li>`;
function edSec(s) {
  const pts = s.points ? `<ul class="edpts" data-f="points">${s.points.map(p => typeof p === 'string' ? edLi(p) : edLi(p.t, p.sub)).join('')}</ul>` : '';
  const tb = s.table ? `<div style="overflow-x:auto"><table class="edtb" data-f="table">${s.table.head.length ? `<tr data-head>${s.table.head.map(h => `<th>${ce('', ndTxt(h))}</th>`).join('')}</tr>` : ''}${s.table.rows.map(r => `<tr>${r.map(c => `<td>${ce('', ndTxt(c))}</td>`).join('')}</tr>`).join('')}</table></div><button class="btn ghost mini" data-op="row">+ row</button>` : '';
  return `<div class="edsec"><div class="edsh"><span>${s.points ? 'Bullets' : s.table ? 'Table' : s.pre ? 'Plain block' : 'Text'}</span><span><button class="ic" data-op="up">▲</button><button class="ic" data-op="dn">▼</button><button class="ic" data-op="del">✕</button></span></div>
    ${ce('h', ndTxt(s.h || ''), 'Heading (optional)')}${s.text != null ? ce('p', ndTxt(s.text), 'Write here…') : ''}${s.pre != null ? `<textarea class="edpre" spellcheck="false">${esc(s.pre)}</textarea>` : ''}${pts}${tb}</div>`;
}
const edMcq = m => `<div class="edmq"><div class="edsh"><span>MCQ</span><button class="ic" data-op="delq">✕</button></div>
  <textarea class="q" placeholder="Question" rows="2">${esc(m.q || '')}</textarea>
  ${m.o.map((o, i) => `<label class="edopt"><input type="radio" name="r${uid()}" ${i === m.a ? 'checked' : ''}><input class="o" value="${esc(o)}" placeholder="Option"></label>`).join('')}
  <textarea class="e" placeholder="Why this answer is right (optional)" rows="2">${esc(m.e || '')}</textarea></div>`;
function edRead(root, base) {
  const notes = [...root.querySelectorAll('.edsec')].map(sec => {
    const r = {}, h = edVal($q(sec, '.ced.h')); if (h) r.h = h;
    const p = $q(sec, '.ced.p'); if (p) r.text = edVal(p);
    const pre = $q(sec, '.edpre'); if (pre) r.pre = pre.value;
    const ul = $q(sec, '.edpts'); if (ul) r.points = [...ul.children].map(li => { const t = edVal($q(li, '.ced')), sub = [...li.querySelectorAll('.edsub .ced')].map(edVal).filter(Boolean); return sub.length ? { t, sub } : t; }).filter(x => typeof x === 'string' ? x : x.t);
    const tb = $q(sec, '.edtb'); if (tb) { const rows = [...tb.rows], hd = rows.filter(x => x.hasAttribute('data-head')), bd = rows.filter(x => !x.hasAttribute('data-head')); r.table = { head: hd[0] ? [...hd[0].cells].map(c => edVal($q(c, '.ced'))) : [], rows: bd.map(x => [...x.cells].map(c => edVal($q(c, '.ced')))) }; }
    return r;
  });
  const mcqs = [...root.querySelectorAll('.edmq')].map(c => { const os = [...c.querySelectorAll('.edopt')]; return { q: $q(c, '.q').value.trim(), o: os.map(x => $q(x, '.o').value.trim()), a: Math.max(0, os.findIndex(x => $q(x, 'input[type=radio]').checked)), e: $q(c, '.e').value.trim() }; }).filter(m => m.q);
  return { nd: 1, subject: base.subject, topic: base.topic, title: base.title, notes, mcqs };
}
const edOrig = viewEditor; let edRaw = false;
viewEditor = async function (id) {
  const f = ctxOf(id); if (!f) return go('/');
  if (edRaw || !f.x.locked) { edRaw = false; return edOrig(id); }
  app.innerHTML = `<div class="wrap"><div class="boot" style="padding-top:30vh"><div class="orb"></div>Loading…</div></div>`;
  let html = ''; try { html = await loadPage(id); } catch (e) { toast(e.message); }
  if (!isNd(html)) return edOrig(id);
  let base; try { base = ndNorm(JSON.parse(html), 1); } catch { return edOrig(id); }
  const back = f.x.locked ? 'viewSub' : 'backSubject';
  app.innerHTML = `<div class="edwin"><div class="edtop"><button class="btn ghost mini" id="ecx">Cancel</button><span class="nm">${esc(f.x.name)}</span><button class="btn ghost mini" id="epv">Preview</button><button class="btn mini" id="esv">Save</button></div>
    <div class="edtools" id="etl"><button data-c="bold" title="Bold"><b>B</b></button><button data-c="italic" title="Italic"><i>I</i></button><button data-c="underline" title="Underline"><u>U</u></button><i class="sep"></i>
    ${ED_C.map((c, i) => `<button class="dot" data-fg="${i}" style="--c:rgb(${c})" title="Colour"></button>`).join('')}<i class="sep"></i>
    ${ED_H.map((c, i) => `<button class="hl" data-bg="${i}" style="--c:rgba(${c},.55)" title="Highlighter">A</button>`).join('')}<i class="sep"></i><button data-c="removeFormat" title="Clear formatting">Tx</button></div>
    <div class="edbody" id="eb">
    <div id="esecs">${base.notes.map(edSec).join('')}</div>
    <div class="row" style="justify-content:flex-start;gap:8px;margin:10px 0;flex-wrap:wrap"></div>
    <div class="sec">MCQs<em id="emn">${base.mcqs.length}</em></div><div id="emq">${base.mcqs.map(edMcq).join('')}</div>
    <button class="btn ghost mini" data-add="mcq">+ MCQ</button>
    <div class="label" style="margin:18px 2px">Formatting in MCQs: <b>**bold**</b>, <b>&lt;i&gt;italic&lt;/i&gt;</b>, <b>&lt;u&gt;underline&lt;/u&gt;</b>, <b>\`code\`</b>, and a JavaScript block between <b>\`\`\`js</b> and <b>\`\`\`</b>. Maths: <b>$x^2$</b>. Press Preview to see it drawn. <a href="#" id="eraw" style="color:var(--blue,#1cb0f6)">Open code view</a></div></div></div>`;
  const body = $q(app, '#eb'); let dirty = false;
  body.addEventListener('input', () => { dirty = true; });
  const ex = (c, v) => { document.execCommand('styleWithCSS', false, /foreColor|hiliteColor/.test(c)); document.execCommand(c, false, v); dirty = true; };
  $q(app, '#etl').addEventListener('mousedown', e => e.preventDefault());   // keep the text selection while tapping tools
  $q(app, '#etl').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) ex(b.dataset.c); else if (b.dataset.fg) ex('foreColor', 'rgb(' + ED_C[+b.dataset.fg] + ')');
    else if (b.dataset.fg === '0' || b.hasAttribute('data-fg')) ex('foreColor', 'rgb(' + ED_C[+b.dataset.fg] + ')');
    else if (b.hasAttribute('data-bg')) ex('hiliteColor', 'rgba(' + ED_H[+b.dataset.bg] + ',.5)');
  });
  body.addEventListener('keydown', e => {
    const el = e.target.closest && e.target.closest('.ced'); if (!el) return;
    const li = el.closest('li');
    if (e.key === 'Enter' && !e.shiftKey && li) {   // new bullet
      e.preventDefault(); const sub = !!li.parentElement.classList.contains('edsub');
      const n = document.createElement('li'); n.innerHTML = sub ? ce('li', '') : ce('li', '') + '<ul class="edsub"></ul>'; li.after(n); $q(n, '.ced').focus(); dirty = true;
    } else if (e.key === 'Enter' && !el.classList.contains('p')) e.preventDefault();   // headings and cells stay one line
    else if (e.key === 'Enter' && el.classList.contains('p')) { e.preventDefault(); document.execCommand('insertLineBreak'); }
    else if (e.key === 'Backspace' && li && !el.textContent && li.parentElement.children.length > 1) {
      e.preventDefault(); const pv = li.previousElementSibling || li.nextElementSibling; li.remove(); const c = pv && pv.querySelector('.ced'); if (c) { c.focus(); getSelection().selectAllChildren(c); getSelection().collapseToEnd(); } dirty = true;
    } else if (e.key === 'Tab' && li) {   // Tab = make it a sub point, Shift+Tab = bring it back
      e.preventDefault(); const sub = li.parentElement.classList.contains('edsub');
      if (!e.shiftKey && !sub && li.previousElementSibling && !$q(li, '.edsub').children.length) { const u = $q(li.previousElementSibling, '.edsub'); $q(li, '.edsub').remove(); u.append(li); }
      else if (e.shiftKey && sub) { const par = li.parentElement.parentElement; li.insertAdjacentHTML('beforeend', '<ul class="edsub"></ul>'); par.after(li); }
      $q(li, '.ced').focus(); dirty = true;
    }
  });
  body.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });   // paste as plain text
  body.addEventListener('click', async e => {
    const b = e.target.closest('[data-op],[data-add]'); if (!b) return;
    const sec = b.closest('.edsec');
    if (b.dataset.add === 'text') $q(app, '#esecs').insertAdjacentHTML('beforeend', edSec({ h: '', text: '' }));
    else if (b.dataset.add === 'points') $q(app, '#esecs').insertAdjacentHTML('beforeend', edSec({ h: '', points: [''] }));
    else if (b.dataset.add === 'mcq') { $q(app, '#emq').insertAdjacentHTML('beforeend', edMcq({ q: '', o: ['', '', '', ''], a: 0, e: '' })); }
    else if (b.dataset.op === 'up' && sec.previousElementSibling) sec.previousElementSibling.before(sec);
    else if (b.dataset.op === 'dn' && sec.nextElementSibling) sec.nextElementSibling.after(sec);
    else if (b.dataset.op === 'row') { const tb = $q(sec, '.edtb'), n = tb.rows[tb.rows.length - 1].cells.length; tb.insertAdjacentHTML('beforeend', `<tr>${'<td>' + ce('', '') + '</td>'.repeat(1)}${('<td>' + ce('', '') + '</td>').repeat(n - 1)}</tr>`); }
    else if (b.dataset.op === 'del') { if (!await ask({ title: 'Delete this block?', input: false, ok: 'Delete', danger: true })) return; sec.remove(); }
    else if (b.dataset.op === 'delq') { if (!await ask({ title: 'Delete this MCQ?', input: false, ok: 'Delete', danger: true })) return; b.closest('.edmq').remove(); }
    dirty = true;
  });
  const build = () => edRead(app, base);
  $q(app, '#ecx').onclick = async () => { if (dirty && !await ask({ title: 'Discard changes?', input: false, ok: 'Discard', danger: true })) return; go(viewPath(id)); };
  $q(app, '#eraw').onclick = e => { e.preventDefault(); edRaw = true; route(); };
  $q(app, '#epv').onclick = () => {
    const m = adModal(`<div class="row" style="margin:0 0 8px"><b>Preview</b><button class="btn ghost mini" id="mc">Close</button></div><iframe class="pv" id="pf" sandbox="allow-scripts allow-popups allow-forms allow-modals" style="height:70dvh"></iframe>`, true);
    cur = { id, frame: 'pf', prog: {}, save: false }; $q(m, '#pf').srcdoc = wrap(JSON.stringify(build())); $q(m, '#mc').onclick = () => m.remove();
  };
  $q(app, '#esv').onclick = async () => {
    let d; try { d = ndNorm(build(), 1); } catch (er) { return toast(er.message); }
    try { f.x.v = Date.now(); await api('savePage', { id, html: JSON.stringify(d), v: f.x.v }); f.x.locked = true; await api('saveTree', { tree }); dirty = false; toast('Saved'); go(viewPath(id)); }
    catch (er) { toast('Failed: ' + er.message); }
  };
};


/* ================= ADMIN BUTTON: add notes, backup, restore, log out ================= */
actions.adminMenu = () => {
  const m = adModal(`<h3 style="text-align:center">Admin</h3><div class="seg" style="flex-direction:column;margin:0;gap:8px">
    <button class="btn" data-k="add" style="width:100%;padding:14px">Add MCQs · preview &amp; prompt</button>
    <div class="label" style="margin:8px 2px 0">Data</div>
    <button class="btn ghost" data-k="backup" style="width:100%;padding:13px">Backup (full notes or one subject)</button>
    <button class="btn ghost" data-k="restore" style="width:100%;padding:13px">Restore from backup file</button>
    <button class="btn danger" data-k="out" style="width:100%;padding:13px">Log out</button>
    <button class="btn ghost" data-k="" style="width:100%;padding:13px">Close</button></div>`);
  m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k; m.remove();
    if (k === 'add') actions.adminOpen();
    else if (k === 'backup') actions.backupMenu(); else if (k === 'restore') actions.restore(); else if (k === 'out') actions.logout();
  });
};
