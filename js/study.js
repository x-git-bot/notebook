/* ---------- study time tab: manual hours + heatmap ---------- */
let slSel = '', hmEdit = false, hmDraft = null;
const slDays = () => studyLog.days || (studyLog.days = {});
const slIdeal = () => Number(studyLog.ideal) > 0 ? Number(studyLog.ideal) : 6;
const slH = h => (Math.round(h * 100) / 100) + 'h';
function slColor(h, ideal) {
  if (h <= 0) return 'hsl(4 70% 52%)';
  if (h >= ideal) return 'hsl(140 60% 38%)';
  const r = h / ideal; return `hsl(${Math.round(22 + r * 90)} 75% ${Math.round(50 - r * 8)}%)`;
}
function viewStudyTab() {
  const oh = document.getElementById('hmw'), osl = oh ? oh.scrollLeft : null, oy = window.scrollY;
  const days = hmEdit ? hmDraft : slDays(), ideal = slIdeal(), td = today(), sel = slSel || td;
  const keys = Object.keys(days).sort(), start = keys[0] && keys[0] < td ? keys[0] : td;
  const end = new Date(td + 'T00:00:00'), first = new Date(end); first.setDate(first.getDate() - (52 * 7 + end.getDay()));
  const fd = d => { const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0'); return `${y}-${m}-${dd}`; };
  let cells = '', months = '', lastM = -1, col = 0;
  for (let d = new Date(first), i = 0; d <= new Date(end.getFullYear(), end.getMonth(), end.getDate() + (6 - end.getDay())); d.setDate(d.getDate() + 1), i++) {
    const k = fd(d), fut = k > td, h = Number(days[k]) || 0, tracked = (hmEdit || k >= start) && !fut;
    if (d.getDay() === 0) { col++; const m = d.getMonth(); months += `<span>${m !== lastM ? d.toLocaleDateString('en-GB', { month: 'short' }) : ''}</span>`; lastM = m; }
    cells += `<i data-a="slPick" data-id="${k}" class="${tracked ? 'd' : ''} ${fut ? 'fu' : ''} ${k === sel ? 'sel' : ''}" title="${k}: ${slH(h)}" ${tracked ? `style="background:${slColor(h, ideal)}"` : ''}></i>`;
  }
  const last7 = [...Array(7)].map((_, i) => { const d = new Date(end); d.setDate(d.getDate() - i); return Number(days[fd(d)]) || 0; });
  let streak = 0; for (let d = new Date(end); ; d.setDate(d.getDate() - 1)) { const h = Number(days[fd(d)]) || 0; if (h >= ideal) streak++; else if (fd(d) === td) continue; else break; }
  app.innerHTML = `<div class="wrap"><div class="top"><h1 class="t" style="margin:0">Study time</h1></div>
    <div class="stg"><div><b>${slH(Number(days[td]) || 0)}</b><span>Today</span></div><div><b>${slH(last7.reduce((a, b) => a + b, 0))}</b><span>Last 7 days</span></div><div><b>${streak}d</b><span>Goal streak</span></div></div>
    <div class="card"><div class="hm-bar"><b>${hmEdit ? 'Editing heatmap' : 'Heatmap'}</b>${hmEdit ? '<span><button class="btn ghost sm" data-a="hmCancel">Cancel</button> <button class="btn sm" data-a="hmSave">Save</button></span>' : '<button class="btn ghost sm" data-a="hmEdit">Edit</button>'}</div>
      ${hmEdit ? `<div class="hm-ed"><div class="label">${sel}</div><div class="fld"><button class="btn ghost sm" data-a="hmAdj" data-id="-0.5">−0.5</button><input type="number" id="stE" min="0" max="24" step="0.25" inputmode="decimal" placeholder="Hours" value="${days[sel] != null ? days[sel] : ''}"><button class="btn ghost sm" data-a="hmAdj" data-id="0.5">+0.5</button></div><div class="row" style="justify-content:flex-start;margin:10px 0 12px"><button class="btn sm" data-a="hmSet">Apply</button><button class="btn ghost sm" data-a="hmClr">Clear day</button></div></div>` : ''}
      <div class="hm-wrap" id="hmw"><div class="hm-m">${months}</div><div class="hm">${cells}</div></div>
      <div class="lg"><span>0h</span><i style="background:${slColor(0, ideal)}"></i><i style="background:${slColor(ideal * .25, ideal)}"></i><i style="background:${slColor(ideal * .6, ideal)}"></i><i style="background:${slColor(ideal, ideal)}"></i><span>≥ ${slH(ideal)}</span></div></div>
    <div class="sec">Log hours</div>
    <div class="card"><div class="label">Date</div>
      <div class="fld"><input type="date" id="stD" value="${sel}" max="${td}"><input type="number" id="stH" min="0" max="24" step="0.25" inputmode="decimal" placeholder="Hours" value="${days[sel] != null ? days[sel] : ''}"></div>
      <div class="row" style="justify-content:flex-start;margin-top:12px"><button class="btn" data-a="slSave">Save</button><button class="btn ghost" data-a="slClear">Clear day</button></div></div>
    <div class="sec">Ideal study time</div>
    <div class="card"><div class="label">Hours per day that count as a green day</div>
      <div class="fld"><input type="number" id="stI" min="0.25" max="24" step="0.25" inputmode="decimal" value="${ideal}"><button class="btn" data-a="slIdeal">Set</button></div></div></div>`;
  const hw = document.getElementById('hmw'); if (hw) hw.scrollLeft = osl != null ? osl : hw.scrollWidth; if (osl != null) window.scrollTo(0, oy);
  const dI = document.getElementById('stD'); dI.onchange = () => { slSel = dI.value || td; viewStudyTab(); };
}
const saveSL = () => api('saveLog', { log: studyLog }).catch(e => toast('Save failed: ' + e.message));
Object.assign(actions, {
  slPick: id => { if (hmEdit && id > today()) return; slSel = id; viewStudyTab(); },
  hmEdit() { hmDraft = JSON.parse(JSON.stringify(slDays())); hmEdit = true; viewStudyTab(); },
  hmCancel() { hmEdit = false; hmDraft = null; viewStudyTab(); },
  async hmSave() { studyLog.days = hmDraft; hmEdit = false; hmDraft = null; await saveSL(); toast('Heatmap saved'); viewStudyTab(); },
  hmSet() { const h = parseFloat(document.getElementById('stE').value); if (isNaN(h) || h < 0 || h > 24) return toast('Enter hours between 0 and 24'); hmDraft[slSel || today()] = Math.round(h * 100) / 100; viewStudyTab(); },
  hmAdj(d) { const k = slSel || today(), h = Math.min(24, Math.max(0, (Number(hmDraft[k]) || 0) + Number(d))); hmDraft[k] = h; viewStudyTab(); },
  hmClr() { delete hmDraft[slSel || today()]; viewStudyTab(); },
  async slSave() {
    const d = document.getElementById('stD').value, h = parseFloat(document.getElementById('stH').value);
    if (!d || isNaN(h) || h < 0 || h > 24) return toast('Enter hours between 0 and 24');
    slDays()[d] = Math.round(h * 100) / 100; slSel = d; await saveSL(); toast('Saved'); viewStudyTab();
  },
  async slClear() { const d = document.getElementById('stD').value; delete slDays()[d]; await saveSL(); viewStudyTab(); },
  async slIdeal() {
    const v = parseFloat(document.getElementById('stI').value);
    if (!(v > 0 && v <= 24)) return toast('Enter hours between 0 and 24');
    studyLog.ideal = v; await saveSL(); toast('Ideal time set'); viewStudyTab();
  }
});

/* ---------- deadlines tab ---------- */
const dlList = () => studyLog.deadlines || (studyLog.deadlines = []);
const DL_REM = [[0, 'No reminder'], [10, '10 min before'], [60, '1 hour before'], [1440, '1 day before'], [4320, '3 days before']];
const dlDue = d => d.date ? new Date(d.date + 'T' + (d.time || '23:59')).getTime() : null;
const dlOpen = new Set();
let dlOrder = localStorage.getItem('nn_dlsort') || 'asc';
function dlLeft(ms) {
  const a = Math.abs(ms), m = Math.floor(a / 60000), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60;
  const t = d ? `${d}d ${h}h` : h ? `${h}h ${mi}m` : `${mi}m`;
  return ms <= 0 ? 'Overdue ' + t : t + ' left';
}
// Countdown badge: days (or hours on the last day) with a colour for urgency.
function dlBadge(ms, exam) {
  if (ms <= 0) return '<b>!</b><small>Overdue</small>';
  const h = Math.ceil(ms / 36e5), n = h > 24 ? Math.ceil(ms / 864e5) : h, u = h > 24 ? (n === 1 ? 'day' : 'days') : (n === 1 ? 'hour' : 'hours');
  return `<b>${n}</b><small>${exam ? 'exam in ' + u : u + ' left'}</small>`;
}
const dlTone = (ms, exam) => ms <= 0 ? 'over' : exam ? 'exam' : ms <= 7 * 864e5 ? 'soon' : 'later';
function dlForm(id) {
  const e = dlList().find(x => x.id === id) || {};
  const opts = DL_REM.map(r => `<option value="${r[0]}"
    ${r[0] === (e.rem || 0) ? 'selected' : ''}>${r[1]}</option>`).join('');
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box">
      <h3>${id ? 'Edit deadline' : 'New deadline'}</h3>
      <input id="dlT" placeholder="Title" maxlength="80"
        value="${esc(e.title || '')}">
      <div class="fld"><input type="date" id="dlD"
        value="${e.date || ''}"><input type="time" id="dlM"
        value="${e.time || ''}"></div>
      <label class="mu sm">Exam date<input type="date" id="dlX" value="${e.exam || ''}"></label>
      <div class="fld"><button type="button" class="btn ghost mini" id="dlC">No date</button></div>
      <div class="fld"><select id="dlR">${opts}</select></div>
      <div class="dl-pay">${[['', 'None'], ['pending', 'Pending'], ['paid', 'Done']].map(([v, l]) => `<button type="button" data-pay="${v}" aria-pressed="${(e.pay || '') === v}">${l}</button>`).join('')}</div>
      <div class="fld"><select id="dlP" hidden><option value="">No payment</option><option value="pending" ${e.pay === 'pending' ? 'selected' : ''}>Payment pending</option><option value="paid" ${e.pay === 'paid' ? 'selected' : ''}>Payment done</option></select><input id="dlA" placeholder="Amount (optional)" maxlength="20" value="${esc(e.amt || '')}"></div>
      ${(e.files || []).length ? `<div class="dlrm">${e.files.map(f => `<div class="dlf" data-fid="${f.id}"><span class="fico">${f.mime === 'application/pdf' ? 'PDF' : 'IMG'}</span><div class="nm">${esc(f.name)}</div><button class="btn ghost mini" data-rm="${f.id}">Remove</button></div>`).join('')}</div>` : ''}
      <div class="row"><button class="btn ghost" id="mc">Cancel</button>
      <button class="btn" id="mo">${id ? 'Update' : 'Add'}</button></div></div>`;
    document.body.appendChild(d);
    const q = k => d.querySelector(k), close = v => { d.remove(); res(v); };
    d.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => { q('#dlP').value = b.dataset.pay; d.querySelectorAll('[data-pay]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    q('#mc').onclick = () => close(null);
    q('#dlC').onclick = () => { q('#dlD').value = ''; q('#dlM').value = ''; };
    d.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const r = b.closest('.dlf'); r.classList.toggle('gone'); b.textContent = r.classList.contains('gone') ? 'Undo' : 'Remove'; });
    d.onclick = ev => { if (ev.target === d) close(null); };
    q('#mo').onclick = () => {
      const title = q('#dlT').value.trim(), date = q('#dlD').value;
      if (!title) return toast('Add a title');
      const rem = date ? +q('#dlR').value : 0;
      if (rem && window.Notification && Notification.permission === 'default') {
        try { Notification.requestPermission(); } catch {}
      }
      close({ title, exam: q('#dlX').value, date, time: date ? q('#dlM').value : '', rem, pay: q('#dlP').value, amt: q('#dlA').value.trim(), fired: false, rm: [...d.querySelectorAll('.dlf.gone')].map(x => x.dataset.fid) });
    };
    if (!id) q('#dlT').focus();
  });
}
const dlFiles = d => (d.files || []).length ? `<div class="dlfs">${d.files.map(f => `<div class="dlf"><span class="fico">${f.mime === 'application/pdf' ? 'PDF' : 'IMG'}</span><div class="nm" data-a="openFile" data-id="${f.id}">${esc(f.name)}<small>${f.url ? 'Google Drive' : fmtSize(f.size)}</small></div>${f.url ? '' : `<button class="btn ghost mini" data-a="dlFile" data-id="${f.id}">Download</button>`}</div>`).join('')}</div>` : '';
async function dlUpload(did, list) {
  const d = dlList().find(x => x.id === did); if (!d) return;
  if (!navigator.onLine) return toast('Connect to the internet to add files');
  let ok = 0;
  for (const file of list) {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf && !/^image\//.test(file.type)) { toast('Only PDF or images: ' + file.name); continue; }
    const blob = isPdf ? file : await shrinkImg(file);
    if (blob.size > FMAX) { toast(file.name + ' is over 20 MB'); continue; }
    const id = uid(), n = Math.max(1, Math.ceil(blob.size / CH));
    try {
      for (let i = 0; i < n; i++) { upMsg(`Uploading ${file.name} ${Math.round(i / n * 100)}%`); await putChunk(id, i, (await b64(blob.slice(i * CH, (i + 1) * CH))).split(',')[1]); }
    } catch (e) { upEnd(); toast('Upload failed: ' + e.message); dropFiles([{ id, n }]); continue; }
    const mime = isPdf ? 'application/pdf' : (blob.type || file.type);
    const name = blob === file ? file.name : file.name.replace(/\.[^.]+$/, '') + '.jpg';
    (d.files || (d.files = [])).push({ id, name, mime, size: blob.size, n });
    await idbSet('file:' + id, { blob: new Blob([blob], { type: mime }) });
    await saveSL(); ok++;
  }
  upEnd(); if (ok) { toast(ok === 1 ? 'File added' : ok + ' files added'); if (location.hash === '#/dl') viewDeadlines(); }
}
const dlCls = ms => ms <= 0 ? 'bad' : 'ok';
const dlD = v => v ? new Date(v + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' }) : '—';
const payChip = d => d.pay ? `<span class="chip pay ${d.pay === 'paid' ? 'ok' : 'late'}">${d.pay === 'paid' ? 'Paid' : 'Pending'}${d.amt ? ' · ' + esc(d.amt) : ''}</span>` : '';
let dlAdm = [];
async function dlShared() {
  try { const l = (await api('getShared', { id: 'deadlines' })).data.list || []; if (JSON.stringify(l) !== JSON.stringify(dlAdm)) { dlAdm = l; if (location.hash === '#/dl') viewDeadlines(); } } catch {}
}
function viewDeadlines() {
  if (role === 'user') dlShared();
  const adm = role === 'user' ? dlAdm.map(d => ({ ...d, adm: true, pay: d.pay ? (studyLog.mypay || {})[d.id] || 'pending' : '' })) : [];
  const now = Date.now(), rank = d => { const m = dlDue(d); return m === null ? 2 : m - now <= 0 ? 1 : 0; };
  const list = [...adm, ...dlList()].sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? (dlOrder === 'asc' ? dlDue(a) - dlDue(b) : dlDue(b) - dlDue(a)) : rank(a) === 1 ? dlDue(b) - dlDue(a) : 0));
  const rows = list.map(d => {
    const due = dlDue(d), ms = due === null ? null : due - now, r = DL_REM.find(x => x[0] === d.rem), open = dlOpen.has(d.id), nf = (d.files || []).length;
    const when = due === null ? 'No date' : new Date(d.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + (d.time ? ' · ' + d.time : '');
    const xm = d.exam ? new Date(d.exam + 'T23:59:59').getTime() : 0, ux = ms !== null && ms <= 0 && xm > now;
    return `<div class="card dlc ${open ? 'open' : ''}"><button type="button" class="dl-h" data-a="dlToggle" data-id="${d.id}"><div class="dl-t"><div class="nm">${esc(d.title)}</div><div class="dl-cols"><span>${payChip(d) || '—'}</span><span>Apply by<b>${dlD(d.date)}</b></span><span>Exam<b>${dlD(d.exam)}</b></span></div></div>${ms === null ? '' : `<div class="left dl-badge ${dlTone(ux ? xm - now : ms, ux)}" data-due="${ux ? xm : due}" ${ux ? 'data-x="1"' : ''}>${dlBadge(ux ? xm - now : ms, ux)}</div>`}<svg class="dl-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>
    ${open ? `<div class="dl-b"><div class="dl-kv"><span>Application deadline</span><b>${when}</b></div><div class="dl-kv"><span>Exam date</span><b>${dlD(d.exam)}</b></div>${d.pay ? `<div class="dl-kv"><span>Payment</span><b>${payChip(d)}</b></div>` : ''}${r && r[0] && due !== null ? `<div class="dl-kv"><span>Reminder</span><b>${r[1]}</b></div>` : ''}${d.adm ? (d.pay ? `<button class="btn ghost mini" data-a="dlMyPay" data-id="${d.id}">${d.pay === 'paid' ? 'Mark pending' : 'I have paid'}</button>` : '') : `${dlFiles(d)}<div class="row" style="justify-content:flex-start;gap:8px"><button class="btn ghost mini" data-a="dlEdit" data-id="${d.id}">Edit</button><button class="btn ghost mini" data-a="dlAttach" data-id="${d.id}">Upload</button><button class="btn ghost mini" data-a="dlDel" data-id="${d.id}" style="color:var(--red)">Delete</button></div>`}</div>` : ''}</div>`;
  }).join('');
  app.innerHTML = `<div class="wrap"><div class="top"><h1 class="t" style="margin:0">Deadlines</h1></div>
    <button class="add" style="margin-top:0" data-a="dlAdd">+ Add deadline</button>
    <div class="sec">All<em>${list.length}</em><span style="margin-left:auto"><button class="btn ghost mini" data-a="dlSort">${dlOrder === 'asc' ? 'Soonest first ↑' : 'Latest first ↓'}</button></span></div>
    ${rows || '<div class="empty">No deadlines yet.</div>'}</div>`;
}
function dlTick() {
  const now = Date.now();
  document.querySelectorAll('.left[data-due]').forEach(el => { const ms = +el.dataset.due - now; el.innerHTML = dlBadge(ms, el.dataset.x); el.className = 'left dl-badge ' + dlTone(ms, el.dataset.x); });
  let ch = false;
  dlList().forEach(d => {
    const due = dlDue(d); if (!d.rem || d.fired || due === null) return;
    if (now >= due - d.rem * 60000 && now < due + 86400000) {
      d.fired = true; ch = true; const msg = `${d.title} · ${dlLeft(due - now)}`; toast('⏰ ' + msg);
      try { if (window.Notification && Notification.permission === 'granted') { navigator.serviceWorker && navigator.serviceWorker.ready ? navigator.serviceWorker.ready.then(r => r.showNotification('Deadline', { body: msg, icon: '/icons/icon-192.png' })) : new Notification('Deadline', { body: msg }); } } catch {}
    }
  });
  if (ch) saveSL();
}
setInterval(() => { if (pass) dlTick(); }, 30000);
Object.assign(actions, {
  async dlAdd(id) {
    const v = await dlForm(id); if (!v) return;
    const l = dlList(), o = l.find(x => x.id === id);
    const rm = v.rm || []; delete v.rm;
    if (o) { Object.assign(o, v); if (rm.length) { const gone = (o.files || []).filter(f => rm.includes(f.id)); o.files = (o.files || []).filter(f => !rm.includes(f.id)); dropFiles(gone.map(f => ({ id: f.id, n: f.n }))); } } else l.push({ id: uid(), ...v });
    await saveSL(); toast('Saved'); viewDeadlines(); dlTick();
  },
  dlEdit: id => actions.dlAdd(id),
  async dlMyPay(id) { const m = studyLog.mypay || (studyLog.mypay = {}); m[id] = m[id] === 'paid' ? 'pending' : 'paid'; await saveSL(); viewDeadlines(); },
  async dlPay(id) { const o = dlList().find(x => x.id === id); if (!o) return; o.pay = o.pay === 'paid' ? 'pending' : 'paid'; await saveSL(); viewDeadlines(); },
  dlToggle: id => { dlOpen.has(id) ? dlOpen.delete(id) : dlOpen.add(id); viewDeadlines(); },
  async dlAttach(id) {
    const url = String(await ask({ title: 'Google Drive link', ok: 'Next', msg: 'In Drive: Share → Copy link, then paste it here.' }) || '').trim();
    if (!url) return;
    if (!/^https:\/\/(drive|docs)\.google\.com\//.test(url)) return toast('That is not a Google Drive link');
    const name = await ask({ title: 'PDF name', ok: 'Add' }), d = dlList().find(x => x.id === id); if (!name || !d) return;
    (d.files || (d.files = [])).push({ id: uid(), name, mime: 'application/pdf', url, size: 0, n: 0 });
    await saveSL(); viewDeadlines();
  },
  async dlDel(id) { if (!await ask({ title: 'Delete deadline?', input: false, ok: 'Delete', danger: true })) return; { const o = dlList().find(x => x.id === id); if (o && o.files) dropFiles(o.files.map(f => ({ id: f.id, n: f.n }))); } studyLog.deadlines = dlList().filter(x => x.id !== id); await saveSL(); viewDeadlines(); },
  dlSort: () => { dlOrder = dlOrder === 'asc' ? 'desc' : 'asc'; localStorage.setItem('nn_dlsort', dlOrder); viewDeadlines(); }
});
