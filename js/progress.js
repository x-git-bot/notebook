/* ---------- streak flame, point graph, leagues, subject grid with pictures ---------- */
const NS = 'http://www.w3.org/2000/svg';

/* ===== points: 1 MCQ answered = 1 point, kept per day ===== */
let pts = null, ptsP = null, ptsT = null, ptsOk = false, ptsTry = 0;
const ptsLoad = () => ptsP || (ptsP = (async () => {
  let s = null; try { s = (await api('getProgress', { id: 'points' })).data || {}; } catch {}
  const l = ((await idbGet('pts')) || {}).d || {}, d = { ...(s || {}) }; let up = false;
  for (const k in l) if (l[k] > (d[k] || 0)) { d[k] = l[k]; up = true; }   // never lose points made offline
  pts = d; ptsOk = s !== null; idbSet('pts', { d });
  if (ptsOk && up) api('saveProgress', { id: 'points', data: d }).catch(() => {});
  if (!ptsOk) ptsP = null;   // not signed in / offline: try again later; until then points are kept on this phone only
  return d;
})());
async function ptAdd() {
  const d = await ptsLoad(), k = today(); d[k] = (d[k] || 0) + 1; idbSet('pts', { d });
  if (!ptsOk) return;
  clearTimeout(ptsT); ptsT = setTimeout(() => { ptsT = null; api('saveProgress', { id: 'points', data: d }).catch(() => {}); }, 2500);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden' || !ptsT || !pts) return;
  clearTimeout(ptsT); ptsT = null; queue('saveProgress', { id: 'points', data: pts });
  fetch(apiBase + '/api/notes', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'x-token': pass }, body: JSON.stringify({ action: 'saveProgress', id: 'points', data: pts }) }).catch(() => {});
});
const ptsTotal = () => Object.values(pts || {}).reduce((a, b) => a + (+b || 0), 0);

/* ===== leagues ===== */
const LG = [
  { n: 'Stone', lo: 0, c: ['#9a9a9a', '#5c5c5c'], s: 5 }, { n: 'Bronze', lo: 100, c: ['#d9a283', '#94654b'], s: 5 },
  { n: 'Silver', lo: 400, c: ['#d3dcea', '#7f8da6'], s: 5 }, { n: 'Gold', lo: 1000, c: ['#ffdc55', '#cc9512'], s: 6 },
  { n: 'Diamond', lo: 2500, c: ['#b4a7f5', '#6553b8'], s: 6 }, { n: 'Infinity', lo: 5000, c: ['#4aa8ff', '#1257d1'], s: 6, inf: 1 }
];
const lgOf = p => { let i = 0; LG.forEach((l, k) => { if (p >= l.lo) i = k; }); return i; };
const poly = (n, r, rot = -90) => Array.from({ length: n }, (_, i) => { const a = (rot + i * 360 / n) * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; });
const pts2s = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
let bid = 0;
function badge(i, px, locked) {
  const L = LG[i], id = 'lg' + (++bid), o = poly(L.s, 46), m = poly(L.s, 34), tri = m.map((p, k) => `<polygon points="50,50 ${pts2s([p, m[(k + 1) % m.length]])}" fill="${k % 2 ? '#000' : '#fff'}" opacity="${k % 2 ? .10 : .12}"/>`).join('');
  return `<svg viewBox="0 0 100 100" width="${px}" height="${px}" class="bdg ${locked ? 'lock' : ''}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.c[0]}"/><stop offset="1" stop-color="${L.c[1]}"/></linearGradient>
    ${L.inf ? `<linearGradient id="${id}i" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff4fd8"/><stop offset="1" stop-color="#6ee7ff"/></linearGradient>` : ''}</defs>
    <polygon points="${pts2s(o)}" fill="url(#${id})" stroke="${L.c[1]}" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="${pts2s(m)}" fill="#fff" opacity=".22"/>${L.inf ? '' : tri}
    ${L.inf ? `<path d="M30 50c0-8 7-11 12-6.5L58 56c5 4.5 12 1.5 12-6s-7-10.5-12-6.5L42 56c-5 4.5-12 1.5-12-6z" fill="none" stroke="url(#${id}i)" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg>`;
}

/* ===== streak ===== */
const gHist = () => studyLog.goalHist || (studyLog.goalHist = []);   // [[fromDate, hours]] so a new goal never breaks old days
const gOn = d => { let g = null; gHist().forEach(([f, h]) => { if (f <= d) g = h; }); return g != null ? g : (gHist()[0] ? gHist()[0][1] : Number(studyLog.ideal) > 0 ? Number(studyLog.ideal) : 2); };
const gToday = () => gOn(today());
const hDay = d => Number((studyLog.days || {})[d]) || 0;
const hit = d => hDay(d) >= gOn(d) - 1e-9 && hDay(d) > 0;
function streakInfo() {
  let d = today(), n = 0; if (!hit(d)) d = addDays(d, -1);
  while (hit(d)) { n++; d = addDays(d, -1); }
  const ks = Object.keys(studyLog.days || {}).filter(hit).sort(); let best = 0, run = 0, prev = '';
  ks.forEach(k => { run = prev && addDays(prev, 1) === k ? run + 1 : 1; best = Math.max(best, run); prev = k; });
  return { n, best: Math.max(best, n), done: hit(today()) };
}
const fmtH = h => { const m = Math.round(h * 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60 ? m % 60 + 'm' : ''}`.trim() : m + 'm'; };
const flame = (px, on) => `<svg viewBox="0 0 64 80" width="${px}" height="${px * 1.25}" class="flame ${on ? 'on' : ''}"><defs><linearGradient id="fl${px}${on ? 1 : 0}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${on ? '#ffd54a' : '#8d8d8d'}"/><stop offset=".55" stop-color="${on ? '#ff9a1f' : '#6a6a6a'}"/><stop offset="1" stop-color="${on ? '#ff4d2e' : '#4c4c4c'}"/></linearGradient></defs>
  <path d="M32 3c3 14 20 22 20 42a20 20 0 0 1-40 0c0-9 4-15 9-20 0 7 3 11 7 12-3-13 0-24 4-34z" fill="url(#fl${px}${on ? 1 : 0})"/>
  <path d="M32 38c2 8 11 12 11 22a11 11 0 0 1-22 0c0-6 3-9 6-12 0 4 2 6 4 6-1-6 0-12 1-16z" fill="${on ? '#fff3b0' : '#9a9a9a'}" opacity=".9"/></svg>`;
const progStrip = () => {
  if (!ptsP && Date.now() - ptsTry > 30000) { ptsTry = Date.now(); ptsLoad().then(() => { const e = document.querySelector('.pstrip'); if (e) e.outerHTML = progStrip(); }); }
  const st = streakInfo(), li = lgOf(ptsTotal());
  return `<div class="pstrip"><button class="pchip" data-a="progOpen" data-id="streak">${flame(22, st.done)}<span><b>${st.n}</b> day streak</span></button>
  <button class="pchip" data-a="progOpen" data-id="league">${badge(li, 26)}<span><b>${ptsTotal()}</b> pts · ${LG[li].n}</span></button></div>`; };

/* ===== bar chart (week / month / year) ===== */
const mon = d => { const x = new Date(d + 'T00:00'); return addDays(d, -((x.getDay() + 6) % 7)); };
function series(src, range, off) {
  const t = today(), [Y, M] = t.split('-').map(Number); let items = [], title = '';
  if (range === 'week') { const s = addDays(mon(t), off * 7); items = Array.from({ length: 7 }, (_, i) => { const d = addDays(s, i); return { l: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i], v: src(d), d }; }); title = fmt(s) + ' – ' + fmt(addDays(s, 6)); }
  else if (range === 'month') { const f = new Date(Y, M - 1 + off, 1), n = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(); items = Array.from({ length: n }, (_, i) => { const d = ymd(new Date(f.getFullYear(), f.getMonth(), i + 1)); return { l: (i + 1) % 5 === 0 || i === 0 ? i + 1 : '', v: src(d), d }; }); title = f.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
  else { const y = Y + off; items = Array.from({ length: 12 }, (_, m) => { let v = 0; for (let d = 1; d <= 31; d++) { const x = new Date(y, m, d); if (x.getMonth() === m) v += src(ymd(x)); } return { l: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'][m], v }; }); title = String(y); }
  return { items, title, total: items.reduce((a, b) => a + b.v, 0) };
}
function bars(items, o) {
  const W = 340, H = 170, pl = 30, pb = 20, pt = 10, w = W - pl - 6, h = H - pb - pt;
  let mx = Math.max(...items.map(i => i.v), o.goal || 0, o.min || 1); mx = o.int ? Math.ceil(mx / 4) * 4 || 4 : Math.ceil(mx * 4) / 4;
  const bw = w / items.length, g = items.length > 12 ? 2 : 8;
  const yt = [0, .5, 1].map(f => { const y = pt + h - f * h, v = mx * f; return `<line x1="${pl}" x2="${W - 6}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="1"/><text x="${pl - 5}" y="${y + 3.5}" text-anchor="end" font-size="10" fill="var(--mu)">${o.int ? Math.round(v) : +v.toFixed(1)}</text>`; }).join('');
  const b = items.map((it, i) => { const bh = it.v / mx * h, x = pl + i * bw + g / 2, ok = o.goal && it.v >= o.goal - 1e-9;
    return `<rect x="${x.toFixed(1)}" y="${(pt + h - bh).toFixed(1)}" width="${Math.max(2, bw - g).toFixed(1)}" height="${Math.max(it.v > 0 ? 2 : 0, bh).toFixed(1)}" rx="${Math.min(5, (bw - g) / 2)}" fill="${ok ? '#111111' : o.col}"/><text x="${(x + (bw - g) / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="10" fill="var(--mu)">${it.l}</text>`; }).join('');
  const gl = o.goal ? `<line x1="${pl}" x2="${W - 6}" y1="${pt + h - o.goal / mx * h}" y2="${pt + h - o.goal / mx * h}" stroke="#111111" stroke-width="1.5" stroke-dasharray="5 4"/>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">${yt}${b}${gl}</svg>`;
}

/* ===== the Progress screen ===== */
let pg = { tab: 'streak', range: 'week', off: 0, graph: false, lg: -1 }, tick = null;
const tStart = () => +localStorage.getItem('nn_tstart') || 0;
async function saveLogNow() { try { await api('saveLog', { log: studyLog }); } catch (e) { toast('Not saved: ' + e.message); } }
async function addHours(h, d0) {
  if (!(h > 0)) return; const days = studyLog.days || (studyLog.days = {}); let d = d0 || today();
  days[d] = Math.round(((+days[d] || 0) + h) * 1000) / 1000; await saveLogNow();
}
function rangeTabs(tab) { return `<div class="seg pgseg">${['week', 'month', 'year'].map(r => `<button class="${pg.range === r ? 'on' : ''}" data-a="pgRange" data-id="${r}">${r[0].toUpperCase() + r.slice(1)}</button>`).join('')}</div>
  <div class="pgnav"><button class="ic" data-a="pgOff" data-id="-1">‹</button><b>${series(() => 0, pg.range, pg.off).title}</b><button class="ic" data-a="pgOff" data-id="1" ${pg.off >= 0 ? 'disabled' : ''}>›</button></div>`; }
function viewProg(tab) {
  if (role === 'user') return go('/learn');
  if (tab && ['streak', 'points', 'league'].includes(tab)) pg.tab = tab;
  ptsLoad().then(() => { if (location.hash.startsWith('#/prog')) paintProg(); });
  paintProg();
}
function paintProg() {
  clearInterval(tick); const y = scrollY;
  const tabs = `<div class="seg pgseg">${[['streak', 'Streak'], ['points', 'Points'], ['league', 'League']].map(([k, l]) => `<button class="${pg.tab === k ? 'on' : ''}" data-a="pgTab" data-id="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (pg.tab === 'streak') body = paintStreak(); else if (pg.tab === 'points') body = paintPoints(); else body = paintLeague();
  app.innerHTML = `<div class="wrap"><button class="back" data-a="home">← Home</button><h1 class="t">Progress</h1>${tabs}${body}</div>`;
  scrollTo(0, y);
  if (pg.tab === 'streak') { const e = document.getElementById('tclk'); if (e) tick = setInterval(() => { if (!document.getElementById('tclk')) return clearInterval(tick); document.getElementById('tclk').textContent = clk(); }, 1000); }
  if (pg.tab === 'league') { const s = app.querySelector('.lgrow .sel'); if (s) s.scrollIntoView({ inline: 'center', block: 'nearest' }); }
}
const clk = () => { const s = Math.max(0, Math.floor((Date.now() - tStart()) / 1000)); return [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(pad).join(':'); };
function paintStreak() {
  const st = streakInfo(), g = gToday(), td = hDay(today()) + (tStart() ? (Date.now() - tStart()) / 36e5 : 0), f = Math.min(1, td / g);
  const wk = Array.from({ length: 7 }, (_, i) => { const d = addDays(mon(today()), i), on = hit(d), fut = d > today(); return `<div class="wd ${on ? 'on' : ''} ${d === today() ? 'now' : ''} ${fut ? 'fut' : ''}"><span>${'MTWTFSS'[i]}</span>${flame(18, on)}</div>`; }).join('');
  const sr = series(d => hDay(d), pg.range, pg.off);
  return `<div class="pgcard flamecard">${flame(92, st.done)}<div class="big">${st.n}</div><div class="mu">day streak${st.done ? '' : st.n ? ' · study today to keep it' : ' · reach your goal today to start'}</div><div class="mu sm">Best: ${st.best} day${st.best === 1 ? '' : 's'}</div></div>
    <div class="pgcard"><div class="row" style="margin:0"><b>Today</b><span class="mu">${fmtH(td)} / ${fmtH(g)}</span></div><div class="meter pgm"><i class="${f >= 1 ? 'ok' : ''}" style="--f:${f.toFixed(3)}"></i></div>
      <div class="week">${wk}</div>
      <div class="row" style="margin:12px 0 0;gap:8px">${tStart() ? `<button class="btn big" style="flex:1" data-a="tStop">■ Stop <span id="tclk">${clk()}</span></button>` : `<button class="btn big" style="flex:1" data-a="tStart">▶ Start studying</button>`}<button class="btn ghost" data-a="tAdd">+ Add time</button></div></div>
    <div class="pgcard"><div class="row" style="margin:0"><div><b>Ideal study time</b><div class="mu sm">Reach it each day to keep the flame</div></div><button class="btn ghost mini" data-a="setGoal">${fmtH(g)} / day · Edit</button></div></div>
    <button class="btn ghost" style="width:100%;margin:2px 0 10px" data-a="pgGraph">${pg.graph ? 'Hide graph' : '📊 Show study graph'}</button>
    ${pg.graph ? `<div class="pgcard">${rangeTabs()}${bars(sr.items.map(i => ({ ...i, v: i.v })), { col: '#9e1017', goal: pg.range === 'year' ? 0 : g })}<div class="mu sm" style="text-align:center">Total ${fmtH(sr.total)}${pg.range === 'year' ? '' : ' · green bar = goal reached'}</div></div>` : ''}`;
}
function paintPoints() {
  const sr = series(d => +((pts || {})[d]) || 0, pg.range, pg.off), tot = ptsTotal(), li = lgOf(tot);
  return `<div class="pgcard"><div class="row" style="margin:0;align-items:center"><div class="row" style="gap:10px;margin:0;justify-content:flex-start">${badge(li, 44)}<div><b style="font-size:22px">${tot}</b> <span class="mu">total points</span><div class="mu sm">${LG[li].n} League · 1 MCQ solved = 1 point</div></div></div></div></div>
    <div class="pgcard">${rangeTabs()}${bars(sr.items, { col: '#d71921', int: true, min: 4 })}<div class="mu sm" style="text-align:center">${sr.total} point${sr.total === 1 ? '' : 's'} in this ${pg.range}</div></div>`;
}
function paintLeague() {
  const tot = ptsTotal(), me = lgOf(tot), s = pg.lg < 0 ? me : pg.lg, L = LG[s], nx = LG[s + 1], lo = L.lo, hi = nx ? nx.lo : null;
  const f = hi ? Math.max(0, Math.min(1, (tot - lo) / (hi - lo))) : tot >= lo ? 1 : 0;
  const mid = hi ? Math.round((lo + hi) / 2) : '';
  const row = LG.map((l, i) => `<button class="lgb ${i === s ? 'sel' : ''}" data-a="lgPick" data-id="${i}">${badge(i, i === s ? 96 : 50, i > me)}</button>`).join('');
  const msg = s > me ? `${L.lo - tot} more points to unlock` : s === me ? (nx ? `${nx.lo - tot} points to ${nx.n}` : 'Top league reached') : 'League completed';
  return `<div class="pgcard lgcard" style="--lc:${L.c[1]}"><div class="lgrow">${row}</div><div class="lgname">${L.n} League</div>
    <div class="lgbar"><i style="width:${(f * 100).toFixed(1)}%"></i>${tot >= lo || s === me ? `<span class="pill" style="left:clamp(0%,${(f * 100).toFixed(1)}%,calc(100% - 78px))">⭐ ${tot}</span>` : ''}${hi ? `<span class="shield ${f >= .5 ? 'on' : ''}">${'🛡'}</span>` : ''}</div>
    <div class="lgnum"><span>${lo}</span><span>${mid}</span><span>${hi || '∞'}</span></div><div class="mu sm" style="text-align:center;margin-top:10px">${msg}</div></div>
    <div class="pgcard"><b>All leagues</b>${LG.map((l, i) => `<div class="lgl ${i <= me ? '' : 'dim'}">${badge(i, 30, i > me)}<span>${l.n}</span><em>${l.lo}${i < LG.length - 1 ? '–' + (LG[i + 1].lo - 1) : '+'} pts</em></div>`).join('')}</div>`;
}
Object.assign(actions, {
  progOpen: id => { pg.tab = id || 'streak'; go('/prog/' + pg.tab); },
  pgTab: id => { pg.tab = id; pg.off = 0; paintProg(); }, pgRange: id => { pg.range = id; pg.off = 0; paintProg(); },
  pgOff: id => { pg.off = Math.min(0, pg.off + +id); paintProg(); }, pgGraph: () => { pg.graph = !pg.graph; paintProg(); },
  lgPick: id => { pg.lg = +id; paintProg(); },
  tStart: () => { localStorage.setItem('nn_tstart', String(Date.now())); paintProg(); },
  async tStop() {
    const s = tStart(); if (!s) return; localStorage.removeItem('nn_tstart');
    let a = s; while (ymd(new Date(a)) !== today()) { const d = ymd(new Date(a)), end = new Date(a); end.setHours(24, 0, 0, 0); await addHours((end - a) / 36e5, d); a = +end; }
    await addHours((Date.now() - a) / 36e5); toast('Study time saved'); paintProg();
  },
  async tAdd() {
    const v = await ask({ title: 'Add study time', value: '30', type: 'number', ok: 'Add', msg: 'Minutes you studied today.' }); if (!v) return;
    const m = parseFloat(v); if (!(m > 0 && m <= 1440)) return toast('Enter minutes, 1 to 1440'); await addHours(m / 60); paintProg();
  },
  async setGoal() {
    const v = await ask({ title: 'Ideal study time per day', value: String(gToday()), type: 'number', ok: 'Save', msg: 'Hours per day, for example 2 or 1.5. Past days keep the goal they had.' }); if (!v) return;
    const h = parseFloat(v); if (!(h > 0 && h <= 24)) return toast('Enter hours, for example 2'); const hist = gHist(), t = today(), l = hist[hist.length - 1];
    if (l && l[0] === t) l[1] = h; else hist.push([t, h]); studyLog.ideal = h; await saveLogNow(); paintProg();
  }
});

/* ===== subject grid with pictures ===== */
const simg = new Map();
const simgGet = async sid => {
  if (simg.has(sid)) return simg.get(sid);
  let v = ((await idbGet('simg:' + sid)) || {}).img || '';
  if (!v && navigator.onLine) { try { v = (await api('getProgress', { id: 'si_' + sid })).data.img || ''; if (v) idbSet('simg:' + sid, { img: v }); } catch {} }
  simg.set(sid, v); return v;
};
function subjCards() {
  let n = 0;
  return tree.subjects.map(s => {
    const tc = s.topics.length, dn = s.topics.filter(topicDone).length, ids = subIdsOfSubject(s), pd = s.topics.reduce((c, t) => c + doneN(t), 0), f = ids.length ? pd / ids.length : 0;
    return `<div class="scard drag-item" style="--n:${n++};--h:${tileOf(s.name)}" data-type="subject" data-a="openSubject" data-id="${s.id}">
      <div class="sph">${esc(Array.from(s.name.trim())[0] || '?').toUpperCase()}</div><img class="simg" alt="" data-sid="${s.id}" hidden>
      <div class="sshade"></div>
      <div class="stop"><button class="ic grip" data-a="noop">${ic('grip')}</button><span><button class="ic" data-a="rowEdit" data-kind="Subject" data-id="${s.id}">${ic('edit')}</button></span></div>
      <div class="sbot"><div class="snm">${esc(s.name)}</div>
        <div class="sst"><span>${tc} topic${tc === 1 ? '' : 's'}</span><span class="${dn ? 'okc' : ''}">${dn} done</span><span>${Math.round(f * 100)}%</span></div>
        <div class="meter sm2"><i class="${f >= 1 ? 'ok' : ''}" style="--f:${f.toFixed(3)}"></i></div></div></div>`;
  }).join('');
}
function subjImgsPaint() {
  app.querySelectorAll('img.simg[data-sid]').forEach(async im => { const v = await simgGet(im.dataset.sid); if (v && im.isConnected) { im.src = v; im.hidden = false; im.closest('.scard').classList.add('has'); } });
}
const subjPrompt = name => `Design a square 1:1 (1024 x 1024 px) course-card logo for a job-exam preparation app. The card is called “${name}”.

STYLE: modern, bold and friendly, like a premium exam-prep course banner. Flat with a soft-3D feel, rounded shapes, clean and uncluttered. Use ONE strong colour family for the whole card (for example deep blue, purple, emerald green, red, orange or warm yellow) as a smooth soft gradient, with a few large translucent circles or soft shapes in the corners for depth. Add one or two simple, large icons or illustrations related to “${name}” (for example a briefcase, books, a pen, a magnifying glass, a trophy, a building or a seal), partly faded into the background like a watermark.

TEXT: write “${name}” as the big main heading in heavy bold lettering, high contrast, placed in the upper-left or centre area, filling about 60% of the card width. If the name is in Bengali, write it in Bengali with a thick, clear Bengali font. Under the heading you may add one short, smaller subtitle line. Spell every letter correctly.

KEEP IT CLEAN: do NOT add a “Live” badge, a red dot, a button, a date, a price, a QR code, a watermark or any extra label. Do not draw a border or rounded corners: fill the full square edge to edge, because my app crops it into a rounded card itself.

SAFE AREA: keep the bottom 25% of the card free of text (background and soft shapes only), because my app shows a progress strip there.

If I ask for several subjects, keep exactly the same layout and style for each one and change only the colour, the icon and the text, so all my cards look like one set.`;
async function squareJpeg(file) {
  const bm = await createImageBitmap(file), k = Math.min(bm.width, bm.height), c = document.createElement('canvas'); c.width = c.height = 512;
  c.getContext('2d').drawImage(bm, (bm.width - k) / 2, (bm.height - k) / 2, k, k, 0, 0, 512, 512);
  let q = .85, u = c.toDataURL('image/jpeg', q); while (u.length > 330000 && q > .4) { q -= .1; u = c.toDataURL('image/jpeg', q); } return u;
}
actions.subjImg = async sid => {
  const s = findSubject(sid); if (!s) return; const has = await simgGet(sid);
  const m = adModal(`<h3 style="text-align:center">${esc(s.name)}</h3>
    <div class="spv">${has ? `<img src="${has}" alt="">` : '<span class="mu">No picture yet</span>'}</div>
        <div class="seg" style="flex-direction:column;margin:0;gap:8px"><button class="btn" id="p1" style="width:100%;padding:13px">${has ? 'Change picture' : 'Upload picture'}</button>
    <button class="btn ghost" id="p2" style="width:100%;padding:13px">Copy prompt</button>${has ? '<button class="btn danger" id="p3" style="width:100%;padding:13px">Remove picture</button>' : ''}<button class="btn ghost" id="p0" style="width:100%;padding:13px">Close</button></div>`);
  const save = async img => { simg.set(sid, img); idbSet('simg:' + sid, { img }); try { await api('saveProgress', { id: 'si_' + sid, data: img ? { img } : {} }); } catch (e) { toast('Saved on this phone, will sync: ' + e.message); } };
  $q(m, '#p0').onclick = () => m.remove();
  $q(m, '#p2').onclick = async () => { try { await navigator.clipboard.writeText(subjPrompt(s.name)); toast('Prompt copied'); } catch { toast('Copy failed'); } };
  const r = $q(m, '#p3'); if (r) r.onclick = async () => { m.remove(); await save(''); route(); };
  $q(m, '#p1').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = async () => { const f = i.files[0]; if (!f) return; try { const u = await squareJpeg(f); m.remove(); await save(u); toast('Picture saved'); route(); } catch { toast('Could not read that image'); } }; i.click(); };
};
