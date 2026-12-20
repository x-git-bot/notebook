/* ---------- learner panel (Duolingo-style path) + profile ---------- */
const allSubs = () => tree.subjects.flatMap(s => s.topics.flatMap(t => t.subs.map(x => ({ s, t, x }))));
function learnStats() {
  const l = allSubs(); let right = 0, wrong = 0, done = 0;
  l.forEach(({ x }) => { if (x.stats) { right += x.stats.c || 0; wrong += x.stats.w || 0; } if (x.status === 'completed') done++; });
  return { xp: right * 10, right, wrong, done, total: l.filter(o => o.x.locked).length, acc: right + wrong ? Math.round(right * 100 / (right + wrong)) : 0 };
}
const statChips = () => { const st = learnStats(); return `<div class="chips"><span class="gchip fire">${ic('flame')}<b>${st.done}</b></span><span class="gchip xp"><i>XP</i><b>${st.xp}</b></span></div>`; };

function viewLearn() {
  app.dataset.ok = '1';
  const subs = tree.subjects;
  if (!subs.find(s => s.id === learnSel)) learnSel = (subs[0] || {}).id || '';
  const s = subs.find(x => x.id === learnSel);
  const chips = subs.map(x => `<button class="course ${x.id === learnSel ? 'on' : ''}" data-a="pickCourse" data-id="${x.id}"><span class="cdot" style="background:${tileOf(x.name)}">${esc(Array.from(x.name.trim())[0] || '?').toUpperCase()}</span>${esc(x.name)}</button>`).join('');
  let path = '', unit = 0, current = true;
  if (s) s.topics.forEach(t => {
    unit++;
    const ready = t.subs.filter(x => x.locked), n = ready.length, dn = ready.filter(x => x.status === 'completed').length;
    const nodes = t.subs.map((x, i) => {
      const off = [0, 46, 70, 46, 0, -46, -70, -46][i % 8];
      const state = !x.locked ? 'soon' : x.status === 'completed' ? 'done' : current ? 'now' : 'ready';
      if (state === 'now') current = false;
      const click = state === 'soon' ? '' : `data-a="openLesson" data-id="${x.id}"`;
      const sc = x.stats && (x.stats.c + x.stats.w) ? `${x.stats.c} ✓ · ${x.stats.w} ✗` : '';
      return `<div class="pnode" style="--off:${off}px"><button class="node ${state}" ${click} ${state === 'soon' ? 'disabled' : ''}>${state === 'now' ? '<em class="start">START</em>' : ''}<span class="ring">${state === 'done' ? ic('chk') : state === 'soon' ? ic('lock') : ic('star')}</span></button><div class="ncap">${esc(x.name)}${sc ? `<small>${sc}</small>` : ''}</div></div>`;
    }).join('');
    const files = (t.files || []).map(f => `<button class="resrc" data-a="openFile" data-id="${f.id}"><span class="fico">${f.mime === 'application/pdf' ? 'PDF' : 'IMG'}</span>${esc(f.name)}</button>`).join('');
    path += `<section class="unit"><div class="ubanner"><div><small>UNIT ${unit}${n ? ` · ${dn}/${n}` : ''}</small><h3>${esc(t.name)}</h3></div><div class="ubar"><i style="width:${n ? Math.round(dn * 100 / n) : 0}%"></i></div></div>
      <div class="ppath">${nodes || '<div class="empty" style="padding:18px">Lessons coming soon</div>'}</div>${files ? `<div class="resrcs"><small>Resources</small>${files}</div>` : ''}</section>`;
  });
  app.innerHTML = `<div class="learn"><header class="lhead"><div class="logo">${markSvg()}<span>Job Insights</span></div>${statChips()}</header>
    <div class="courses">${chips}</div>
    ${role === 'admin' ? `<button class="back" style="margin:6px 0" data-a="adminView">← Back to admin panel</button>` : ''}
    ${s ? (s.topics.length ? path : '<div class="empty">No units in this course yet.</div>') : '<div class="empty">No courses yet.<br>Your teacher is preparing the first lessons.</div>'}</div>`;
  setOff();
}

function viewMe() {
  app.dataset.ok = '1';
  const st = learnStats(), pct = st.total ? Math.round(st.done * 100 / st.total) : 0;
  app.innerHTML = `<div class="wrap me"><div class="top"><div class="logo">${markSvg()}<span>Profile</span></div>${topCtl()}</div>
    <div class="hero-me"><div class="avatar">${markSvg()}</div><h1 class="t">Learner</h1><p class="label">${esc(greet())} · keep your streak going</p></div>
    <div class="statgrid">
      <div class="sg"><b>${st.xp}</b><span>Total XP</span></div><div class="sg"><b>${st.done}</b><span>Lessons done</span></div>
      <div class="sg"><b>${st.acc}%</b><span>Accuracy</span></div><div class="sg"><b>${st.right}</b><span>Right answers</span></div></div>
    <div class="sec">Course progress</div>
    <div class="card" style="padding:16px"><div class="ubar big"><i style="width:${pct}%"></i></div><p class="label" style="margin:10px 0 0">${st.done} of ${st.total} lessons complete (${pct}%)</p></div></div>`;
  setOff();
}
