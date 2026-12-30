/* ---------- exam mode + wrong bank (progress id 'exam') ---------- */
let exData = null, exRun = null, exTimer = 0;
const DAY = 864e5;
const exSave = () => api('saveProgress', { id: 'exam', data: exData }).catch(e => toast('Save failed: ' + e.message));
const exMix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

async function exQuestions() {
  const all = tree.subjects.flatMap(s => s.topics.flatMap(t => t.subs.map(x => ({ s, t, x }))));
  const got = await Promise.all(all.map(async ({ s, t, x }) => {   // all at once, saved copy first
    const out = [];
    try {
      const h = await loadPage(x.id); if (!isNd(h)) return out;
      let p = (await idbGet('prog:' + x.id) || {}).data;
      if (!p) try { p = (await api('getProgress', { id: x.id })).data; } catch (e) {}
      p = p || {};
      for (const n of ndParse(h)) for (const m of n.mcqs) {
        const key = x.id + ':' + m.id;
        out.push({ ...m, key, sid: s.id, subject: s.name, tid: t.id, topic: t.name, xid: x.id, sub: x.name, fresh: (x.v || 0) > Date.now() - 7 * DAY, bad: !!(exData.bank[key] || (p[m.id] && p[m.id].w > 0)) });
      }
    } catch (e) { /* page not saved on this device */ }
    return out;
  }));
  return got.flat();
}

function exMath() {   // same KaTeX as the note pages
  const add = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  if (!document.querySelector('link[href="/katex/katex.min.css"]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="/katex/katex.min.css">');
  add('/katex/katex.min.js').then(() => add('/katex/contrib/auto-render.min.js').catch(() => add('/katex/auto-render.min.js'))).then(() => renderMathInElement(app, { throwOnError: false, delimiters: [['$$', '$$', true], ['\\[', '\\]', true], ['\\(', '\\)', false], ['$', '$', false]].map(([left, right, display]) => ({ left, right, display })) })).catch(() => {});
}

async function viewExam() {
  clearInterval(exTimer);
  app.innerHTML = '<div class="wrap"><h1 class="t">Exam</h1><p>Loading questions…</p></div>';
  try { exData = (await api('getProgress', { id: 'exam' })).data || {}; } catch (e) { exData = {}; }
  exData.bank = exData.bank || {}; exData.hist = exData.hist || [];
  const all = await exQuestions();
  if (location.hash === '#/exam') exHome(all);
}

function exHome(all) {
  const card = (id, name, n) => `<button class="ex-sq ${id}" data-m="${id}"><b>${name}</b><span>${n}</span></button>`;
  app.innerHTML = `<div class="wrap"><h1 class="t">Exam</h1><div class="ex-grid">${card('start', 'Start exam', all.length)}${card('week', 'Weekly exam', all.filter(q => q.fresh).length + ' new')}${card('bank', 'Wrong bank', all.filter(q => q.bad).length)}</div>
    ${exData.hist.length ? '<h3>Last results</h3>' + exData.hist.slice(-8).reverse().map(h => `<p class="ex-hist">${h.d}: <b>${h.score}/${h.total}</b><i><u style="width:${Math.max(0, Math.min(100, h.score / h.total * 100))}%"></u></i></p>`).join('') : ''}</div>`;
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => exPick(all, b.dataset.m));
}

function exPick(all, mode) {
  const src = mode === 'bank' ? all.filter(q => q.bad) : all;
  const group = (list, k) => [...list.reduce((m, q) => m.set(q[k], [...(m.get(q[k]) || []), q]), new Map()).values()];
  const box = (name, n, inner) => `<details class="ex-node"><summary><input type="checkbox" checked> ${esc(name)} <small>${n}</small></summary>${inner}</details>`;
  const list = l => mode === 'bank' ? l.map(q => `<p class="ex-q">${ndTxt(q.q)}<br><span class="ex-yes">${ndTxt(q.o[q.a])}</span></p>`).join('') : '';
  const html = group(src, 'sid').map(a => box(a[0].subject, a.length, group(a, 'tid').map(b => box(b[0].topic, b.length, group(b, 'xid').map(c => box(c[0].sub, c.length, `<i data-x="${esc(c[0].xid)}"></i>` + list(c))).join(''))).join(''))).join('');
  app.innerHTML = `<div class="wrap"><button class="back" id="exb">← Exam</button><h1 class="t">${{ start: 'Start exam', week: 'Weekly exam', bank: 'Wrong bank' }[mode]}</h1>
    <div class="ex-card">${html || 'No questions here yet.'}</div>
    <div class="ex-card">${[['exn', 'Questions', 50, 5, 1], ['exm', 'Minutes', 30, 5, 1], ['exneg', 'Minus per wrong', 0.5, 0.25, 0]].map(([id, l, v, st, min]) => `<div class="ex-step"><span>${l}</span><button data-st="${-st}" aria-label="Less">−</button><input id="${id}" type="number" value="${v}" min="${min}" step="${st}" aria-label="${l}"><button data-st="${st}" aria-label="More">+</button></div>`).join('')}
    <div class="ex-pre">${[[10, 6], [50, 30], [200, 120]].map(([n, m]) => `<button class="btn ghost mini" data-pre="${n},${m}">${n} Q · ${m} min</button>`).join('')}</div></div>
    <button class="btn" id="exgo">Start</button></div>`;
  app.querySelectorAll('.ex-node > summary input').forEach(c => c.onclick = e => {
    e.stopPropagation();
    c.closest('details').querySelectorAll('input').forEach(k => k.checked = c.checked);
    for (let d = c.closest('details').parentElement.closest('details'); d; d = d.parentElement.closest('details')) d.querySelector('input').checked = [...d.querySelectorAll('details input')].some(k => k.checked);
  });
  const val = id => +document.getElementById(id).value || 0;
  app.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const i = b.parentNode.querySelector('input'); i.value = Math.max(+i.min, +i.value + +b.dataset.st); });
  app.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { [document.getElementById('exn').value, document.getElementById('exm').value] = b.dataset.pre.split(','); });
  document.getElementById('exb').onclick = () => exHome(all);
  document.getElementById('exgo').onclick = () => {
    const on = new Set([...app.querySelectorAll('i[data-x]')].filter(i => i.closest('details').querySelector('input').checked).map(i => i.dataset.x));
    let p = exMix(src.filter(q => on.has(q.xid)));
    if (mode === 'week') p.sort((a, b) => (b.fresh * 2 + b.bad) - (a.fresh * 2 + a.bad));
    exStart(exMix(p.slice(0, val('exn'))), val('exm'), val('exneg'));
  };
  exMath();
}

function exStart(list, mins, neg) {
  if (!list.length) return toast('No questions to ask');
  const run = exRun = { list, neg, ans: {}, flag: {}, i: 0, map: false, start: Date.now(), end: Date.now() + mins * 60000 };
  app.innerHTML = `<div class="wrap"><div class="ex-top"><button class="btn ghost mini" id="exmap">Question map</button><b id="exclock"></b><span id="excount"></span></div><div id="exbody"></div></div>`;
  const body = document.getElementById('exbody');
  const draw = () => {
    const i = run.i, q = list[i];
    document.getElementById('excount').textContent = (i + 1) + ' / ' + list.length;
    body.innerHTML = run.map
      ? `<div class="ex-map">${list.map((_, k) => `<button data-go="${k}" class="${run.flag[k] ? 'fl' : run.ans[k] != null ? 'an' : ''}">${k + 1}</button>`).join('')}</div><p>Blue = answered · Gold = flagged · ${list.length - Object.keys(run.ans).length} left</p><button class="btn ex-wide" data-sub="1">Submit exam</button>`
      : `<div class="ex-card"><p>${ndTxt(q.q)}</p>${q.o.map((o, k) => `<button class="ex-opt ${run.ans[i] === k ? 'sel' : ''}" aria-pressed="${run.ans[i] === k}" data-k="${k}">${ndTxt(o)}</button>`).join('')}<button class="btn ghost mini" data-fl="1">${run.flag[i] ? 'Remove flag' : 'Flag'}</button></div>
        <div class="ex-nav"><button class="btn ghost" data-go="${i - 1}" ${i ? '' : 'disabled'}>Prev</button>${i < list.length - 1 ? `<button class="btn" data-go="${i + 1}">Next</button>` : '<button class="btn" data-sub="1">Submit</button>'}</div>`;
    exMath();
  };
  document.getElementById('exmap').onclick = () => { run.map = !run.map; draw(); };
  body.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sub) {
      const left = list.length - Object.keys(run.ans).length;
      if (left && !await ask({ title: 'Submit exam?', input: false, ok: 'Submit', msg: left + ' not answered.' })) return;
      return exFinish(run);
    }
    if (b.dataset.k) { const k = +b.dataset.k; if (run.ans[run.i] === k) delete run.ans[run.i]; else run.ans[run.i] = k; }
    else if (b.dataset.fl) run.flag[run.i] = !run.flag[run.i];
    else if (b.dataset.go) { run.i = +b.dataset.go; run.map = false; window.scrollTo(0, 0); }
    draw();
  };
  window.scrollTo(0, 0); draw();
  clearInterval(exTimer);
  const tick = () => {
    const el = document.getElementById('exclock');
    if (!el || exRun !== run) return clearInterval(exTimer);
    const s = Math.max(0, Math.round((run.end - Date.now()) / 1000));
    el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    el.classList.toggle('low', s <= 60);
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
      return;
    }
    if (a != null) { wrong++; exData.bank[q.key] = { ...b, w: ((b && b.w) || 0) + 1 }; }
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
  window.scrollTo(0, 0); exMath();
  document.getElementById('exback').onclick = () => viewExam();
  const re = document.getElementById('exre'); if (re) re.onclick = () => exStart(exMix(bad.map(x => x.q)), Math.max(1, bad.length), run.neg);
  app.querySelectorAll('[data-i]').forEach(btn => btn.onclick = () => {
    const key = bad[btn.dataset.i].q.key, b = exData.bank[key] || (exData.bank[key] = {});
    if (btn.dataset.flag) b.flag = 1; else b.tag = btn.dataset.tag;
    exSave(); toast('Saved');
  });
}
