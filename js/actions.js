/* ---------- actions ---------- */
const actions = {
  nav: id => go(id === 'home' ? '/' : id === 'routine' ? '/routine' : id === 'habits' ? '/habits' : id === 'weekly' ? '/wk' : id === 'deadline' ? '/dl' : id === 'shelf' ? '/shelf' : '/'),
  toggleTopic: id => { colSet.has(id) ? colSet.delete(id) : colSet.add(id); saveCol(); route(); },
  colAll: id => { findSubject(id).topics.forEach(t => colSet.add(t.id)); saveCol(); route(); },
  expAll: id => { findSubject(id).topics.forEach(t => colSet.delete(t.id)); saveCol(); route(); },
  async stAddTl() {
    const v = await stForm('New timeline', [{ ph: 'Title (e.g. French Revolution)' }, { ph: 'Date (e.g. 2 Dec, 2026 or 1789-1799)' }]); if (!v) return;
    const nt = { id: uid(), name: v[0], date: v[1], steps: [] }; stg.tl.push(nt); stSel = nt.id; try { localStorage.setItem('nn_stsel', nt.id); } catch {} paintStg(); await saveStg();
  },
  async stEditTl(id) {
    const { t } = stFind(id); if (!t) return;
    const v = await stForm('Edit timeline', [{ ph: 'Title', value: t.name }, { ph: 'Date', value: t.date }]); if (!v) return;
    t.name = v[0]; t.date = v[1]; paintStg(); await saveStg();
  },
  async stDelTl(id) {
    const { t } = stFind(id); if (!t) return;
    if (!await ask({ title: 'Delete timeline?', input: false, ok: 'Delete', danger: true, msg: `“${t.name}” and its ${t.steps.length} step${t.steps.length === 1 ? '' : 's'} will be removed.` })) return;
    stg.tl = stg.tl.filter(x => x.id !== id); paintStg(); await saveStg();
  },
  async stAddStep(id) {
    const { t } = stFind(id); if (!t) return;
    const v = await stForm('New step', [{ ph: 'Step (e.g. Fall of the Bastille)' }, { ph: 'Date or time (e.g. 14 Jul 1789)' }]); if (!v) return;
    t.steps.push({ id: uid(), t: v[0], d: v[1], s: 0 }); paintStg(); await saveStg();
  },
  async stEditStep(id, d) {
    const { t, x } = stFind(id, d.sid); if (!x) return;
    const v = await stForm('Edit step', [{ ph: 'Step', value: x.t }, { ph: 'Date or time', value: x.d }], true); if (!v) return;
    if (v === 'del') t.steps = t.steps.filter(y => y !== x); else { x.t = v[0]; x.d = v[1]; }
    paintStg(); await saveStg();
  },
  stCycle(id, d) {
    const { x } = stFind(id, d.sid); if (!x) return;
    x.s = ((x.s || 0) + 1) % 3; if (x.s === 2) x.ct = Date.now(); else delete x.ct; paintStg(); saveStg();
  },
  async stJs() {
    const add = await stJsModal(); if (!add) return;
    stg.tl.push(...add); paintStg(); toast(`Added ${add.length} timeline${add.length === 1 ? '' : 's'}`); await saveStg();
  },
  toggleEdit() {
    editing = !editing; document.body.classList.toggle('editing', editing);
    document.querySelectorAll('[data-a="toggleEdit"]').forEach(b => { b.textContent = editing ? 'Done' : 'Edit'; b.classList.toggle('on', editing); });
    if (!editing) syncNow(false);   // one Edit button: pressing Done saves and merges with the server
  },
  rowEdit(id, d) {
    const k = ROWK[d.kind]; if (!k) return;
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="box" style="max-width:300px"><div class="seg" style="flex-direction:column;margin:0">
      <button class="btn ghost" id="r1" style="width:100%;padding:14px">${k[2]}</button>
      ${d.kind === 'Subject' ? '<button class="btn ghost" id="r3" style="width:100%;padding:14px">Change picture</button>' : ''}
      <button class="btn danger" id="r2" style="width:100%;padding:14px">Delete</button>
      <button class="btn ghost" id="r0" style="width:100%;padding:14px">Cancel</button></div></div>`;
    document.body.appendChild(m);
    const close = () => m.remove();
    m.querySelector('#r0').onclick = close;
    m.querySelector('#r1').onclick = () => { close(); actions[k[0]](id, d); };
    m.querySelector('#r2').onclick = () => { close(); actions[k[1]](id, d); };
    const r3 = m.querySelector('#r3'); if (r3) r3.onclick = () => { close(); actions.subjImg(id); };
    m.onclick = e => { if (e.target === m) close(); };
  },
  stMenu() { stMenu = !stMenu; paintStg(); },
  stPick(id) { stSel = id; stMenu = false; try { localStorage.setItem('nn_stsel', id); } catch {} paintStg(); },
  stPdf(id) { const { t } = stFind(id); if (t) stPdf(t); },
  syncNow: () => syncNow(false),
  theme: () => { localStorage.setItem('nn_theme', resolvedTheme() === 'light' ? 'dark' : 'light'); applyTheme(); route(); },
  noop: () => {},
  restore() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const file = inp.files[0]; if (!file) return;
      let b; try { b = JSON.parse(await file.text()); } catch { return toast('Not a valid backup'); }
      if (!b.tree || !Array.isArray(b.tree.subjects)) return toast('Not a valid backup');
      if (!await ask({ title: 'Restore this backup?', input: false, ok: 'Restore', danger: true, msg: 'This replaces your current subjects, pages and prompts with the backup.' })) return;
      toast('Restoring…');
      try {
        tree = b.tree; normTree(); prompts = b.prompts || []; if (b.log) studyLog = b.log;
        for (const [id, html] of Object.entries(b.pages || {})) { const v = Date.now(), hit = findSub(id); if (hit) hit.x.v = v; await api('savePage', { id, html, v }); }
        await api('saveTree', { tree }); await api('savePrompts', { prompts }); if (b.log) await api('saveLog', { log: studyLog }); for (const k of ['weekly', 'strategy', 'cycles', 'points']) if (b[k] && Object.keys(b[k]).length) await api('saveProgress', { id: k, data: b[k] }); toast('Restored'); route();
      } catch (e) { toast('Failed: ' + e.message); }
    };
    inp.click();
  },
  prefetch: () => prefetchAll(),
  viewSub: id => go(viewPath(id)),
  editSub: id => go('/e/' + id),
  async setStatus(id) {
    const { x } = findSub(id); x.status = x.status === 'completed' ? 'incomplete' : 'completed';
    await persist(); route();
  },
  async addPrompt() {
    const v = await askForm('New prompt', [{ label: 'Title' }, { label: 'Prompt text', ta: true }]); if (!v) return;
    prompts.push({ id: uid(), title: v[0], text: v[1] }); await savePrompts(); route();
  },
  async editPrompt(id) {
    const p = prompts.find(x => x.id === id); const v = await askForm('Edit prompt', [{ label: 'Title', value: p.title }, { label: 'Prompt text', ta: true, value: p.text }]); if (!v) return;
    p.title = v[0]; p.text = v[1]; await savePrompts(); route();
  },
  async delPrompt(id) {
    if (!await ask({ title: 'Delete prompt?', input: false, ok: 'Delete', danger: true })) return;
    prompts = prompts.filter(x => x.id !== id); await savePrompts(); route();
  },
  async copyPrompt(id) {
    try { await navigator.clipboard.writeText(prompts.find(x => x.id === id).text); toast('Copied'); } catch { toast('Copy failed'); }
  },
  async copyPromptTpl(id) {
    try { const tpl = await (await fetch('/template.html')).text(); await navigator.clipboard.writeText(prompts.find(x => x.id === id).text + '\n\nTEMPLATE:\n' + tpl + '\n\nMY NOTES:\n'); toast('Copied with template'); } catch { toast('Copy failed'); }
  },
  async dlSubject(sid) {
    const s = findSubject(sid); toast('Preparing download…');
    try {
      const pages = await fetchPages(s.topics.flatMap(t => t.subs));
      const D = { name: s.name, topics: s.topics.map(t => ({ name: t.name, subs: t.subs.map(x => ({ name: x.name, html: isNd(pages[x.id]) ? renderNd(pages[x.id], true) : (pages[x.id] || '') })) })) };
      const doc = EXPORT.split('__TITLE__').join(esc(s.name)).replace('__DATA__', () => JSON.stringify(D).replace(/</g, '\\u003c'));
      saveFile(new Blob([doc], { type: 'text/html' }), s.name + '.html');
    } catch (e) { toast('Failed: ' + e.message); }
  },
  async backup() {
    toast('Preparing backup…');
    try {
      const pages = await fetchPages(tree.subjects.flatMap(s => s.topics.flatMap(t => t.subs)).concat(tree.routine && tree.routine.locked ? [{ id: 'routine', locked: true }] : []));
      const extra = {}; for (const k of ['weekly', 'strategy', 'cycles']) extra[k] = (await api('getProgress', { id: k })).data;
      saveFile(new Blob([JSON.stringify({ ...extra, exported: new Date().toISOString(), tree, pages, prompts, log: studyLog }, null, 1)], { type: 'application/json' }), 'notes-backup-' + today() + '.json');
    } catch (e) { toast('Failed: ' + e.message); }
  },
  home: () => go('/'),
  rev: () => go('/r'),
  selDay: id => { cal.sel = id; viewRev(); },
  prevM: () => { cal.m = new Date(cal.m.getFullYear(), cal.m.getMonth() - 1, 1); viewRev(); },
  nextM: () => { cal.m = new Date(cal.m.getFullYear(), cal.m.getMonth() + 1, 1); viewRev(); },
  async toggleRev(id, d) {
    const x = findSub(id).x, a = x.done || (x.done = []), i = a.indexOf(d.due);
    i < 0 ? a.push(d.due) : a.splice(i, 1); await persist(); viewRev();
  },
  async setDate(id) {
    const { x } = findSub(id);
    const v = await ask({ title: 'Study date', type: 'date', value: x.date || today(), ok: 'Save', msg: 'Revisions are scheduled at +1, 3, 7, 21 and 45 days from this date.' });
    if (!v) return;
    x.date = v; x.done = (x.done || []).filter(d => INT.some(n => addDays(v, n) === d)); await persist(); route();
  },
  async resetProg(id) {
    if (!await ask({ title: 'Reset MCQ progress?', input: false, ok: 'Reset', danger: true, msg: 'Correct/wrong history for this page will be cleared.' })) return;
    await api('saveProgress', { id, data: {} }); const hit = findSub(id); if (hit) hit.x.stats = null; await persist(); route();
  },
  async logout() {
    if (!await ask({ title: 'Lock the app?', input: false, ok: 'Lock', msg: 'You will need your password to open it again.' })) return;
    await flushOutbox().catch(() => {}); localStorage.removeItem('nn_tok'); localStorage.setItem('nn_locked', '1'); pass = ''; viewLogin();   // the salted hash stays so the phone can unlock offline
  },
  openSubject: id => go('/s/' + id),
  backSubject: id => go(id ? '/s/' + id : '/routine'),
  openSub: id => { const f = findSub(id); go((f.x.locked ? '/v/' : '/e/') + id); },

  async addSubject() {
    const n = await ask({ title: 'New subject', ok: 'Add' }); if (!n) return;
    tree.subjects.push({ id: uid(), name: n, topics: [] }); await persist(); route();
  },
  async renSubject(id) {
    const s = findSubject(id); const n = await ask({ title: 'Rename subject', value: s.name, ok: 'Save' });
    if (n) { s.name = n; await persist(); route(); }
  },
  async delSubject(id) {
    const s = findSubject(id);
    if (!await ask({ title: 'Delete subject?', input: false, ok: 'Delete', danger: true, msg: `“${s.name}” and everything inside it will be removed.` })) return;
    const ids = subIdsOfSubject(s), fl = s.topics.flatMap(filesOf);
    tree.subjects = tree.subjects.filter(x => x.id !== id);
    await persist(); api('deletePages', { ids }).catch(() => {}); dropFiles(fl); route();
  },

  async addTopic(sid) {
    const n = await ask({ title: 'New topic', ok: 'Add' }); if (!n) return;
    findSubject(sid).topics.push({ id: uid(), name: n, subs: [] }); await persist(); route();
  },
  async renTopic(id) {
    const { t } = findTopic(id); const n = await ask({ title: 'Rename topic', value: t.name, ok: 'Save' });
    if (n) { t.name = n; await persist(); route(); }
  },
  async delTopic(id) {
    const { s, t } = findTopic(id);
    if (!await ask({ title: 'Delete topic?', input: false, ok: 'Delete', danger: true, msg: `“${t.name}” and its sub topics will be removed.` })) return;
    const ids = subIdsOfTopic(t), fl = filesOf(t); s.topics = s.topics.filter(x => x.id !== id);
    await persist(); api('deletePages', { ids }).catch(() => {}); dropFiles(fl); route();
  },

  async addSub(tid) {
    const n = await ask({ title: 'New sub topic', ok: 'Add' }); if (!n) return;
    findTopic(tid).t.subs.push({ id: uid(), name: n, locked: false, status: 'not_started', done: [] }); await persist(); route();
  },
  async renSub(id) {
    const { x } = findSub(id); const n = await ask({ title: 'Rename sub topic', value: x.name, ok: 'Save' });
    if (n) { x.name = n; await persist(); route(); }
  },
  async delSub(id) {
    const { t, x } = findSub(id);
    if (!await ask({ title: 'Delete sub topic?', input: false, ok: 'Delete', danger: true, msg: `“${x.name}” and its HTML will be removed.` })) return;
    t.subs = t.subs.filter(y => y.id !== id);
    await persist(); api('deletePages', { ids: [id] }).catch(() => {}); route();
  },
  async unlock(id) {
    const { x } = findSub(id);
    if (!await ask({ title: 'Unlock to edit?', input: false, ok: 'Unlock', msg: 'This lets you replace the HTML again. Save to lock it once more.' })) return;
    x.locked = false; await persist(); go('/e/' + id);
  }
};

Object.assign(actions, NDACTIONS);

app.addEventListener('click', e => {
  if (Date.now() < noClick) return;
  const el = e.target.closest('[data-a]'); if (!el) return;
  e.stopPropagation();
  const fn = actions[el.dataset.a]; if (fn) fn(el.dataset.id, el.dataset);
});

/* ---------- router ---------- */
let lastHash = null, enterT = null, firstRun = true;

