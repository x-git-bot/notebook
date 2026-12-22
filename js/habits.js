/* ---------- habits (progress id 'habits', separate for every user) ---------- */
let hb = null, hbEdit = false; const hbOpen = new Set();
const HB_T = { yes: 'Yes / No', num: 'Quantity', time: 'Time (minutes)', other: 'Other' };
const HB_F = { day: 'Daily', wd: 'Chosen weekdays', week: 'X times a week', every: 'Every N days' };
const hbSave = () => api('saveProgress', { id: 'habits', data: hb }).catch(e => toast('Save failed: ' + e.message));
const hbDow = d => new Date(d + 'T00:00:00').getDay();
const hbNeed = h => h.type === 'yes' ? 1 : Number(h.floor) || Number(h.target) || 1;
const hbDone = (h, d) => (h.log[d] || 0) >= hbNeed(h);
const hbDue = (h, d) => h.freq === 'wd' ? h.days.includes(hbDow(d)) : h.freq === 'every' ? Math.round((new Date(d) - new Date(h.from)) / 864e5) % (h.n || 1) === 0 : true;
function hbStreak(h) {
  let s = 0, d = today();
  if (h.freq === 'week') {
    d = addDays(d, -((hbDow(d) + 6) % 7));
    for (let w = 0; w < 260; w++, d = addDays(d, -7)) {
      const ok = [0, 1, 2, 3, 4, 5, 6].filter(i => hbDone(h, addDays(d, i))).length >= (h.n || 1);
      if (ok) s++; else if (w) break;
    }
    return s + ' wk';
  }
  for (let i = 0; i < 730; i++, d = addDays(d, -1)) {
    if (hbDone(h, d)) s++; else if (i && hbDue(h, d)) break;
  }
  return s;
}
function hbGraph(h) {
  const max = Math.max(Number(h.target) || 1, ...Object.values(h.log));
  return `<div class="hb-g">${Array.from({ length: 30 }, (_, i) => { const d = addDays(today(), i - 29), v = h.log[d] || 0; return `<i class="${hbDone(h, d) ? 'ok' : ''}" style="height:${Math.max(4, v / max * 100)}%" title="${d}: ${v}"></i>`; }).join('')}</div><small class="mu">Last 30 days</small>`;
}
function hbPaint() {
  const t = today();
  app.innerHTML = `<div class="wrap" id="hb"><div class="top"><h1 class="t" style="margin:0">Habits</h1><button class="btn ghost mini" data-h="edit">${hbEdit ? 'Done' : 'Edit'}</button></div>
  ${hb.list.map((h, i) => { const v = h.log[t] || 0; return `<div class="card hb"><div class="hb-r"><div class="hb-n"><b>${i + 1}. ${esc(h.name)}</b><span class="chip">${esc(h.area || 'General')}</span><span class="chip">🔥 ${hbStreak(h)}</span>${h.type === 'yes' ? '' : `<small class="mu">${v} / ${h.target || hbNeed(h)} ${esc(h.unit || '')}${h.floor ? ' · floor ' + h.floor : ''}</small>`}${hbDue(h, t) ? '' : '<small class="mu">not due today</small>'}</div>
    <button class="ic" data-h="graph" data-id="${h.id}" aria-label="Graph">${ic('chart')}</button><button class="hb-c ${hbDone(h, t) ? 'on' : ''}" data-h="tick" data-id="${h.id}" aria-label="Complete or undo">✓</button></div>
    ${hbOpen.has(h.id) ? hbGraph(h) : ''}${hbEdit ? `<div class="row" style="justify-content:flex-start;gap:8px"><button class="btn ghost mini" data-h="form" data-id="${h.id}">Edit</button><button class="btn ghost mini" data-h="del" data-id="${h.id}" style="color:var(--red)">Delete</button></div>` : ''}</div>`; }).join('') || '<div class="empty">No habits yet. Tap Edit, then Add habit.</div>'}
  ${hbEdit ? '<button class="add" data-h="form">+ Add habit</button>' : ''}</div>`;
}
async function viewHabits() {
  if (!hb) {
    app.innerHTML = '<div class="wrap"><div class="empty">Loading…</div></div>';
    try { const j = await api('getProgress', { id: 'habits' }); hb = j.data && j.data.list ? j.data : { list: [] }; }
    catch (e) { app.innerHTML = `<div class="wrap"><div class="empty">Could not load. ${esc(e.message)}</div></div>`; return; }
    if (location.hash !== '#/habits') return;
  }
  hbPaint();
}
function hbForm(h) {
  const v = h || { name: '', area: 'Health', type: 'yes', unit: '', target: '', floor: '', freq: 'day', days: [], n: 3 };
  const opt = o => Object.entries(o).map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
  const m = adModal(`<h3>${h ? 'Edit habit' : 'New habit'}</h3><input id="hN" placeholder="Habit name"><input id="hA" placeholder="Life area (Study, Health, Finance…)">
    <select id="hT">${opt(HB_T)}</select><input id="hU" placeholder="Unit (pages, litres, steps…)"><input id="hG" type="number" min="0" placeholder="Daily target"><input id="hL" type="number" min="0" placeholder="Floor: minimum on a bad day (optional)">
    <select id="hF">${opt(HB_F)}</select><div>${'Sun Mon Tue Wed Thu Fri Sat'.split(' ').map((d, i) => `<label style="margin-right:8px"><input type="checkbox" class="hD" value="${i}" ${v.days.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div><input id="hK" type="number" min="1" placeholder="N (for X a week / every N days)">
    <div class="row"><button class="btn ghost" id="hC">Cancel</button><button class="btn" id="hS">Save</button></div>`);
  const q = k => m.querySelector(k);
  [['#hN', v.name], ['#hA', v.area], ['#hT', v.type], ['#hU', v.unit], ['#hG', v.target], ['#hL', v.floor], ['#hF', v.freq], ['#hK', v.n]].forEach(([k, x]) => q(k).value = x);
  q('#hC').onclick = () => m.remove();
  q('#hS').onclick = async () => {
    const o = { name: q('#hN').value.trim(), area: q('#hA').value.trim(), type: q('#hT').value, unit: q('#hU').value.trim(), target: +q('#hG').value || '', floor: +q('#hL').value || '', freq: q('#hF').value, n: +q('#hK').value || 1, days: [...m.querySelectorAll('.hD:checked')].map(x => +x.value) };
    if (!o.name) return toast('Add a name');
    if (o.freq === 'wd' && !o.days.length) return toast('Choose at least one day');
    if (h) Object.assign(h, o); else hb.list.push({ id: uid(), from: today(), log: {}, ...o });
    m.remove(); await hbSave(); hbPaint();
  };
}
app.addEventListener('click', async e => {
  const el = e.target.closest('[data-h]'); if (!el || !el.closest('#hb')) return;
  const a = el.dataset.h, h = hb.list.find(x => x.id === el.dataset.id), t = today();
  if (a === 'edit') hbEdit = !hbEdit;
  if (a === 'graph') hbOpen.has(h.id) ? hbOpen.delete(h.id) : hbOpen.add(h.id);
  if (a === 'form') return hbForm(h);
  if (a === 'del') { if (!await ask({ title: 'Delete habit?', input: false, ok: 'Delete', danger: true })) return; hb.list = hb.list.filter(x => x !== h); await hbSave(); }
  if (a === 'tick') {
    if (hbDone(h, t)) delete h.log[t];
    else if (h.type === 'yes') h.log[t] = 1;
    else { const r = await askForm(h.name, [{ label: 'Total for today ' + (h.unit || ''), value: String(h.log[t] || h.target || hbNeed(h)) }]); if (!r) return; h.log[t] = Math.max(0, parseFloat(r[0]) || 0); }
    await hbSave();
  }
  hbPaint();
});
