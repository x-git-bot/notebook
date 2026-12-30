/* ---------- exam mode + wrong bank (progress id 'exam') ---------- */
let exData = null, exRun = null, exTimer = 0;
const EX_GAP = [1, 3, 7, 21], DAY = 864e5;
const exSave = () => api('saveProgress', { id: 'exam', data: exData }).catch(e => toast('Save failed: ' + e.message));
const exMix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const exDue = q => { const b = exData.bank[q.key]; return b && b.due && b.due <= today(); };
const exAfter = n => ymd(new Date(Date.now() + n * DAY));

async function exQuestions() {
  const out = [];
  for (const s of tree.subjects) for (const t of s.topics) for (const x of t.subs) {
    if (!x.locked) continue;
    try {
      const h = await loadPage(x.id); if (!isNd(h)) continue;
      for (const n of ndParse(h)) for (const m of n.mcqs) out.push({ ...m, key: x.id + ':' + m.id, sid: s.id, subject: s.name, topic: t.name, fresh: (x.v || 0) > Date.now() - 7 * DAY });
    } catch (e) { /* page not saved on this device */ }
  }
  return out;
}

async function viewExam() {
  clearInterval(exTimer);
  app.innerHTML = '<div class="wrap"><h1 class="t">Exam</h1><p>Loading questions…</p></div>';
  try { const j = await api('getProgress', { id: 'exam' }); exData = j.data || {}; } catch (e) { exData = {}; }
  exData.bank = exData.bank || {}; exData.hist = exData.hist || [];
  const all = await exQuestions();
  if (location.hash !== '#/exam') return;
  const due = all.filter(exDue), flagged = all.filter(q => (exData.bank[q.key] || {}).flag);
  const subs = tree.subjects.filter(s => all.some(q => q.sid === s.id));
  const seen = {}, issues = [];
  for (const q of all) {
    if (new Set(q.o).size < q.o.length) issues.push(q.subject + ': repeated option in “' + q.q + '”');
    if (seen[q.q]) issues.push(q.subject + ': duplicate question “' + q.q + '”'); seen[q.q] = 1;
  }
  flagged.forEach(q => issues.push(q.subject + ': reported “' + q.q + '”'));
  app.innerHTML = `<div class="wrap"><h1 class="t">Exam</h1>
    <p>${all.length} MCQs · ${due.length} due in wrong bank</p>
    <div class="ex-card"><b>Subjects</b>${subs.map(s => `<label><input type="checkbox" class="exs" value="${esc(s.id)}" checked> ${esc(s.name)}</label>`).join('')}
    <label>Questions <input id="exn" type="number" value="50" min="1"></label>
    <label>Minutes <input id="exm" type="number" value="30" min="1"></label>
    <label>Minus per wrong <input id="exneg" type="number" value="0.5" step="0.25" min="0"></label></div>
    <button class="btn" id="exgo">Start exam</button>
    <button class="btn ghost" id="exweek">Weekly exam</button>
    <button class="btn ghost" id="exbank">Wrong bank (${due.length})</button>
    ${exData.hist.length ? '<h3>Last results</h3>' + exData.hist.slice(-8).reverse().map(h => `<p>${h.d}: <b>${h.score}/${h.total}</b></p>`).join('') : ''}
    ${issues.length ? `<details><summary>Check questions (${issues.length})</summary>${issues.slice(0, 40).map(i => `<p>${esc(i)}</p>`).join('')}</details>` : ''}</div>`;
  const val = id => +document.getElementById(id).value || 0;
  const pool = () => { const on = [...document.querySelectorAll('.exs:checked')].map(c => c.value); return all.filter(q => on.includes(q.sid)); };
  document.getElementById('exgo').onclick = () => exStart(exMix(pool()).slice(0, val('exn')), val('exm'), val('exneg'));
  document.getElementById('exbank').onclick = () => exStart(exMix(due), val('exm'), val('exneg'));
  document.getElementById('exweek').onclick = () => {
    const p = pool(), n = val('exn'), picked = new Set();
    const take = (list, k) => exMix(list.filter(q => !picked.has(q.key))).slice(0, Math.max(0, k)).forEach(q => picked.add(q.key));
    take(p.filter(q => q.fresh), Math.round(n * .6));
    take(p.filter(exDue), Math.round(n * .25));
    take(p.filter(q => !q.fresh), n - picked.size);
    take(p, n - picked.size);
    exStart(exMix(p.filter(q => picked.has(q.key))), val('exm'), val('exneg'));
  };
}

function exStart(list, mins, neg) {
  if (!list.length) return toast('No questions to ask');
  const run = exRun = { list, neg, ans: {}, start: Date.now(), end: Date.now() + mins * 60000 };
  app.innerHTML = `<div class="wrap"><div class="ex-top"><b id="exclock"></b><button class="btn" id="exsub">Submit</button></div>
    ${list.map((q, i) => `<div class="ex-card"><p><b>${i + 1}.</b> ${ndTxt(q.q)}</p>${q.o.map((o, k) => `<label><input type="radio" name="ex${i}" value="${k}"> <span>${ndTxt(o)}</span></label>`).join('')}</div>`).join('')}</div>`;
  window.scrollTo(0, 0);
  app.querySelectorAll('input[type=radio]').forEach(r => r.onchange = () => { run.ans[r.name.slice(2)] = +r.value; });
  document.getElementById('exsub').onclick = async () => {
    const left = list.length - Object.keys(run.ans).length;
    if (left && !await ask({ title: 'Submit exam?', input: false, ok: 'Submit', msg: left + ' not answered.' })) return;
    exFinish(run);
  };
  clearInterval(exTimer);
  const tick = () => {
    const el = document.getElementById('exclock');
    if (!el || exRun !== run) return clearInterval(exTimer);
    const s = Math.max(0, Math.round((run.end - Date.now()) / 1000));
    el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    if (!s) exFinish(run);
  };
  exTimer = setInterval(tick, 1000); tick();
}

function exFinish(run) {
  if (exRun !== run || !document.getElementById('exclock')) return;
  exRun = null; clearInterval(exTimer);
  let right = 0, wrong = 0; const bad = [], weak = {};
  run.list.forEach((q, i) => {
    const a = run.ans[i], b = exData.bank[q.key];
    if (a === q.a) {
      right++;
      if (b && exDue(q)) { b.step++; if (b.step < EX_GAP.length) b.due = exAfter(EX_GAP[b.step]); else if (b.flag) b.due = ''; else delete exData.bank[q.key]; }
      return;
    }
    if (a != null) { wrong++; exData.bank[q.key] = { ...b, step: 0, due: exAfter(1) }; }
    bad.push({ q, a }); weak[q.topic] = (weak[q.topic] || 0) + 1;
  });
  const score = +(right - wrong * run.neg).toFixed(2), mins = Math.round((Date.now() - run.start) / 60000);
  exData.hist = exData.hist.concat({ d: today(), score, total: run.list.length }).slice(-60); exSave();
  app.innerHTML = `<div class="wrap"><h1 class="t">${score} / ${run.list.length}</h1>
    <p>${right} right · ${wrong} wrong · ${run.list.length - right - wrong} skipped · ${mins} min</p>
    <p><b>Weak topics:</b> ${Object.entries(weak).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t, n]) => esc(t) + ' (' + n + ')').join(', ') || 'none'}</p>
    ${bad.length ? '<button class="btn" id="exre">Retry wrong ones</button>' : ''}<button class="btn ghost" id="exback">Back</button>
    ${bad.map(({ q, a }, i) => `<div class="ex-card"><p>${ndTxt(q.q)}</p><p class="ex-no">Yours: ${a == null ? 'skipped' : ndTxt(q.o[a])}</p><p class="ex-yes">Correct: ${ndTxt(q.o[q.a])}</p>${q.e ? `<p>${ndTxt(q.e)}</p>` : ''}
      ${a == null ? '' : ['Didn’t know', 'Confused', 'Careless'].map(t => `<button class="btn ghost mini" data-i="${i}" data-tag="${t}">${t}</button>`).join('')}
      <button class="btn ghost mini" data-i="${i}" data-flag="1">Report answer</button></div>`).join('')}</div>`;
  window.scrollTo(0, 0);
  document.getElementById('exback').onclick = () => viewExam();
  const re = document.getElementById('exre'); if (re) re.onclick = () => exStart(exMix(bad.map(x => x.q)), Math.max(1, bad.length), run.neg);
  app.querySelectorAll('[data-i]').forEach(btn => btn.onclick = () => {
    const key = bad[btn.dataset.i].q.key, b = exData.bank[key] || (exData.bank[key] = { step: 0, due: '' });
    if (btn.dataset.flag) b.flag = 1; else b.tag = btn.dataset.tag;
    exSave(); toast('Saved');
  });
}
