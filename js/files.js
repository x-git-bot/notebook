/* ---------- PDF and image files (chunks saved in Redis) ---------- */
const CH = 393216, FMAX = 20 * 1048576;   // 384 KB per chunk (a multiple of 3), 20 MB per file
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const filesOf = t => (t.files || []).map(f => ({ id: f.id, n: f.n }));
const dropFiles = l => {
  if (!l.length) return;
  l.forEach(f => idbSet('file:' + f.id, {}));
  api('deleteFiles', { files: l }).catch(() => {});
};
function findFile(id) {
  for (const s of tree.subjects) for (const t of s.topics) {
    const f = (t.files || []).find(x => x.id === id);
    if (f) return { s, t, f };
  }
  for (const d of dlList()) { const f = (d.files || []).find(x => x.id === id); if (f) return { s: null, t: d, f }; }
}
const fileNums = t => { const l = t.files || []; let m = 0; l.forEach(f => { if (f.no > m) m = f.no; }); l.forEach(f => { if (!f.no) f.no = ++m; }); return m; };   // every PDF in a topic keeps its own number 1, 2, 3…
function fileRows(t) {
  const l = t.files || []; if (!l.length) return ''; fileNums(t);
  const hide = colSet.has(t.id) ? ' style="display:none"' : '';
  return `<div class="subs files" data-box="file"${hide}>${l.map(f => `<div class="sub" data-a="openFile" data-id="${f.id}">
    <span class="fico">${f.mime === 'application/pdf' ? 'PDF' : 'IMG'} ${f.no}</span>
    <div class="nm">${esc(f.name)}<small><span>${f.url ? 'Google Drive' : fmtSize(f.size)}</span></small></div>
    ${f.url ? '' : `<button class="btn ghost mini" data-a="dlFile" data-id="${f.id}">Download</button>`}
    <button class="ic ted" data-a="rowEdit" data-kind="File" data-id="${f.id}">${ic('edit')}</button></div>`).join('')}</div>`;
}
let upEl = null;
const upMsg = m => {
  if (!upEl || !upEl.isConnected) { upEl = document.createElement('div'); upEl.className = 'toast'; document.body.appendChild(upEl); }
  upEl.textContent = m;
};
const upEnd = () => { if (upEl) upEl.remove(); upEl = null; };
async function shrinkImg(file) {
  if (file.size < 1.5 * 1048576 || /gif|svg/.test(file.type)) return file;
  try {
    const bm = await createImageBitmap(file), k = Math.min(1, 2400 / Math.max(bm.width, bm.height));
    const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bm, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88));
    return b && b.size < file.size ? b : file;
  } catch { return file; }
}
async function putChunk(id, i, data) {
  for (let k = 0; ; k++) {
    try { return await rawApi('putFileChunk', { id, i, data }, 40000); }
    catch (e) { if (e.auth || k >= 2) throw e; }
  }
}
async function uploadFiles(tid, list) {
  const hit = findTopic(tid); if (!hit) return;
  if (!navigator.onLine) return toast('Connect to the internet to add files');
  const t = hit.t; let ok = 0; fileNums(t);
  for (const file of list) {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) { toast('Only PDF files: ' + file.name); continue; }
    const blob = file;
    if (blob.size > FMAX) { toast(file.name + ' is over 20 MB'); continue; }
    const id = uid(), n = Math.max(1, Math.ceil(blob.size / CH));
    try {
      for (let i = 0; i < n; i++) {
        upMsg(`Uploading ${file.name} ${Math.round(i / n * 100)}%`);
        await putChunk(id, i, (await b64(blob.slice(i * CH, (i + 1) * CH))).split(',')[1]);
      }
    } catch (e) { upEnd(); toast('Upload failed: ' + e.message); dropFiles([{ id, n }]); continue; }
    const mime = isPdf ? 'application/pdf' : (blob.type || file.type);
    const name = blob === file ? file.name : file.name.replace(/\.[^.]+$/, '') + '.jpg';
    (t.files || (t.files = [])).push({ id, name, mime, size: blob.size, n, no: fileNums(t) + 1 });
    await idbSet('file:' + id, { blob: new Blob([blob], { type: mime }) });
    await persist(); ok++;
  }
  upEnd(); if (ok) { toast(ok === 1 ? 'File added' : ok + ' files added'); route(); }
}
async function loadFile(f, onp) {
  const c = await idbGet('file:' + f.id);
  if (c && c.blob) return c.blob;
  const parts = [];
  for (let i = 0; i < f.n; i++) {
    const j = await rawApi('getFileChunk', { id: f.id, i }, 40000);
    const bin = atob(j.data), u = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
    parts.push(u); if (onp) onp(Math.round((i + 1) / f.n * 100));
  }
  const blob = new Blob(parts, { type: f.mime });
  await idbSet('file:' + f.id, { blob });
  return blob;
}
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve();
  return new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
    s.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(); };
    s.onerror = () => no(new Error('PDF viewer could not load. Connect to the internet once.'));
    document.head.appendChild(s);
  });
}
let pdfCtl = null;
async function showPdf(box, blob) {
  await loadPdfJs();
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
  const v1 = (await doc.getPage(1)).getViewport({ scale: 1 });
  box.className = 'fview pdf';
  box.innerHTML = `<div class="pdfin">${Array.from({ length: doc.numPages }, (_, i) =>
    `<div class="pg" data-n="${i + 1}" style="aspect-ratio:${v1.width}/${v1.height}"></div>`).join('')}</div><div class="pgno" id="pgno">1 / ${doc.numPages}</div>`;
  const inner = box.firstChild, pages = [...inner.children].filter(x => x.classList.contains('pg')); let z = 1, tz = null;
  const MAXPX = 5e6;   // keep each page canvas small enough for phones
  const drop = d => { d._on = false; d._rt && d._rt.cancel && d._rt.cancel(); d._rt = null; d.querySelectorAll('canvas').forEach(c => { c.width = 0; c.remove(); }); };
  async function draw(d, force) {
    if (d._busy || (d._on && !force)) return; d._busy = true; d._on = true;
    try {
      const pg = await doc.getPage(+d.dataset.n), w = d.clientWidth || 1;
      let k = w / v1.width * Math.min(window.devicePixelRatio || 1, 2);
      const vp0 = pg.getViewport({ scale: k }); if (vp0.width * vp0.height > MAXPX) k *= Math.sqrt(MAXPX / (vp0.width * vp0.height));
      const vp = pg.getViewport({ scale: k });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      d._rt = pg.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp }); await d._rt.promise;
      if (!d._on) return;
      const old = [...d.querySelectorAll('canvas')]; d.appendChild(c);   // new picture goes on top first, then the old one is removed: no white flash
      old.forEach(o => { o.width = 0; o.remove(); });
    } catch { /* cancelled or failed: the page will retry when it scrolls into view */ if (!d.querySelector('canvas')) d._on = false; }
    finally { d._busy = false; }
  }
  const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) draw(e.target); }), { root: box, rootMargin: '1600px 0px' });
  const far = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) drop(e.target); }), { root: box, rootMargin: '5000px 0px' });
  pages.forEach(p => { near.observe(p); far.observe(p); });
  const pgno = box.querySelector('#pgno'), seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > 0.3) pgno.textContent = e.target.dataset.n + ' / ' + doc.numPages; }), { root: box, threshold: [0.3, 0.6] });
  pages.forEach(p => seen.observe(p));
  pdfCtl = { zoom: d => {
    z = Math.max(1, Math.min(3, z + d * 0.5)); inner.style.width = z * 100 + '%';   // instant: the existing pictures just scale
    clearTimeout(tz); tz = setTimeout(() => pages.forEach(p => { if (p._on) draw(p, true); }), 250);   // then redraw sharp, in place
  } };
}
function showImg(box, blob) {
  box.className = 'fview img';
  box.innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="">`;
  box.firstChild.onclick = () => box.classList.toggle('zoom');
}
async function viewFile(id) {
  const h = findFile(id); if (!h) return go('/');
  if (h.f.url) { window.open(h.f.url, '_blank', 'noopener'); return history.back(); }
  const { s, f } = h, pdf = f.mime === 'application/pdf'; pdfCtl = null;
  app.innerHTML = `<div class="vbar">
    ${s ? `<button class="ic" data-a="backSubject" data-id="${s.id}">${ic('back')}</button>` : `<button class="ic" data-a="dlBack">${ic('back')}</button>`}
    <span class="fvn">${f.no ? 'PDF ' + f.no + ' · ' : ''}${esc(f.name)}</span>
    ${pdf ? '<button class="btn ghost mini" data-a="pdfZoom" data-id="-1">−</button><button class="btn ghost mini" data-a="pdfZoom" data-id="1">+</button>' : ''}
    <button class="btn ghost mini" data-a="dlFile" data-id="${f.id}">Download</button></div>
    <div class="fview" id="fv"><div class="boot" style="padding-top:20vh"><div class="orb"></div><span id="fp">Loading…</span></div></div>`;
  const box = document.getElementById('fv');
  try {
    const blob = await loadFile(f, p => { const e = document.getElementById('fp'); if (e) e.textContent = 'Loading ' + p + '%'; });
    if (!box.isConnected) return;
    if (pdf) await showPdf(box, blob); else showImg(box, blob);
  } catch (e) {
    if (!box.isConnected) return;
    box.innerHTML = `<div class="empty">${esc(e.message === 'Offline' || /fetch|abort/i.test(e.message) ? 'Not saved on this phone yet. Connect to the internet to open it.' : e.message)}</div>`;
  }
}
// Android app: keep one copy in Documents/Job Insights and open it in the phone's PDF viewer (Drive PDF viewer etc.)
const FOLDER = 'Job Insights';
const nativePdf = () => { const P = window.Capacitor && Capacitor.Plugins; return IS_APP && P && P.Filesystem && P.FileOpener ? P : null; };
async function openOutside(f) {
  const P = nativePdf();
  const path = `${FOLDER}/${f.name.replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|#%]/g, '_').slice(0, 60)}-${f.id}.pdf`;
  try {
    let uri = '';
    for (const directory of ['DOCUMENTS', 'EXTERNAL']) {   // already saved: do not download again
      try { const st = await P.Filesystem.stat({ path, directory }); if (st.size === f.size) { uri = st.uri; break; } } catch {}
    }
    if (!uri) {
      const data = (await b64(await loadFile(f, p => upMsg('Saving ' + p + '%')))).split(',')[1];
      try { uri = (await P.Filesystem.writeFile({ path, data, directory: 'DOCUMENTS', recursive: true })).uri; }
      catch { uri = (await P.Filesystem.writeFile({ path, data, directory: 'EXTERNAL', recursive: true })).uri; }
    }
    upEnd();
    await P.FileOpener.open({ filePath: uri, contentType: 'application/pdf', openWithDefault: true });
  } catch (e) { upEnd(); toast('Could not open. Check internet and that a PDF viewer is installed.'); }
}
async function addDriveLink(tid) {
  const url = String(await ask({ title: 'Google Drive link', ok: 'Next', msg: 'In Drive: Share → Copy link, then paste it here.' }) || '').trim();
  if (!url) return;
  if (!/^https:\/\/(drive|docs)\.google\.com\//.test(url)) return toast('That is not a Google Drive link');
  const name = await ask({ title: 'PDF name', ok: 'Add' }); if (!name) return;
  const hit = findTopic(tid); if (!hit) return;
  const t = hit.t;
  (t.files || (t.files = [])).push({ id: uid(), name, mime: 'application/pdf', url, size: 0, n: 0, no: fileNums(t) + 1 });
  await persist(); toast('File added'); route();
}
function pickPdf(tid) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true;
  inp.accept = 'application/pdf';
  inp.onchange = () => { const l = [...inp.files]; if (l.length) uploadFiles(tid, l); };
  inp.click();
}
Object.assign(actions, {
  addFile(tid) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="box" style="max-width:300px"><div class="seg" style="flex-direction:column;margin:0">
      <button class="btn ghost" id="p1" style="width:100%;padding:14px">Upload from phone</button>
      <button class="btn ghost" id="p2" style="width:100%;padding:14px">Google Drive link</button>
      <button class="btn ghost" id="mc" style="width:100%;padding:14px">Cancel</button></div></div>`;
    document.body.appendChild(m);
    m.querySelector('#mc').onclick = () => m.remove();
    m.querySelector('#p1').onclick = () => { m.remove(); pickPdf(tid); };
    m.querySelector('#p2').onclick = () => { m.remove(); addDriveLink(tid); };
    m.onclick = e => { if (e.target === m) m.remove(); };
  },
  openFile(id) {
    const h = findFile(id); if (!h) return;
    if (h.f.url) return void window.open(h.f.url, '_blank', 'noopener');   // opens in Drive, nothing is saved
    if (h.f.mime === 'application/pdf' && nativePdf()) return void openOutside(h.f);
    go('/f/' + id);
  },
  dlBack: () => go('/dl'),
  pdfZoom: d => { if (pdfCtl) pdfCtl.zoom(+d); },
  async dlFile(id) {
    const h = findFile(id); if (!h) return;
    try { const b = await loadFile(h.f, p => upMsg('Preparing ' + p + '%')); upEnd(); await saveFile(b, h.f.name); }
    catch (e) { upEnd(); toast(e.message === 'Offline' ? 'Connect to the internet to download' : 'Could not download'); }
  },
  async renFile(id) {
    const h = findFile(id); if (!h) return;
    const n = await ask({ title: 'Rename file', value: h.f.name, ok: 'Save' });
    if (n) { h.f.name = n; await persist(); route(); }
  },
  async delFile(id) {
    const h = findFile(id); if (!h) return;
    if (!await ask({ title: 'Delete file?', input: false, ok: 'Delete', danger: true, msg: `“${h.f.name}” will be removed.` })) return;
    h.t.files = h.t.files.filter(x => x.id !== id);
    await persist(); dropFiles([{ id, n: h.f.n }]); route();
  }
});

/* ---------- phone back button (Android app) ---------- */
(function () {
  const A = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App;
  if (!A || !A.addListener) return;
  let last = 0;
  const atHome = () => ['', '#', '#/'].includes(location.hash);
  A.addListener('backButton', () => {
    const m = document.querySelector('.modal');
    if (m) { (m.querySelector('#mc') || m).click(); return; }
    if (!atHome()) {
      const b = app.querySelector('.back[data-a],.vbar .ic[data-a="backSubject"],.vbar .ic[data-a="dlBack"]');
      if (b) b.click(); else go('/');
      return;
    }
    if (Date.now() - last < 2000) { A.exitApp(); return; }
    last = Date.now(); toast('Press back again to exit');
  });
})();

addEventListener('online', async () => { await flushOutbox(); try { tree = (await api('getTree')).tree; normTree(); } catch {} prefetchAll(); });
addEventListener('offline', () => setOff());
if ('serviceWorker' in navigator && !LOCAL) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); });
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
(async () => {   // stay signed in: restore the saved token if the browser cleared localStorage
  if (!pass && !localStorage.getItem('nn_locked')) { const a = await idbGet('auth'); if (a && a.tok) { pass = a.tok; localStorage.setItem('nn_tok', pass); } }
  // one-time upgrade: older versions kept the password itself on this device. Swap it for a token, then delete it.
  const a0 = await idbGet('auth'), old = localStorage.getItem('nn_pass') || (a0 && a0.pass);
  if (old && (!LOCAL || apiBase)) {
    try { pass = (await loginApi(old)).token; localStorage.setItem('nn_tok', pass); await authSave(old, pass); localStorage.removeItem('nn_pass'); }
    catch (e) { if (e.auth) { localStorage.removeItem('nn_pass'); pass = ''; await idbSet('auth', {}); } else if (!pass) pass = 'pending-upgrade'; }   // offline: try again next start
  }
  (pass && (!LOCAL || apiBase)) ? boot() : viewLogin();
})();
