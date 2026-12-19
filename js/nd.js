/* ===== AI notes: paste JSON from Gemini -> filed automatically -> drawn by ONE shared engine =====
   Pages saved as JSON (not HTML) are rendered here every time they open, so a design or
   bug fix in this file updates every note at once. Old HTML pages keep working unchanged. */
const ND_CSS = "/* ===== 1. THEME + FONT (dark / light follows the app) - leave as is ===== */\n:root{--bg:#0f1114;--card:#16181c;--line:#2a2d34;--tx:#e9e7e2;--mu:#8f939b;--red:#e5766f;--green:#6cc496;color-scheme:dark}\n:root[data-theme=light]{--bg:#f4f5f7;--card:#ffffff;--line:#e2e5ea;--tx:#14181d;--mu:#646d78;--red:#c4413a;--green:#1f8657;color-scheme:light}\n@media (prefers-color-scheme:light){:root:not([data-theme]){--bg:#f4f5f7;--card:#ffffff;--line:#e2e5ea;--tx:#14181d;--mu:#646d78;--red:#c4413a;--green:#1f8657;color-scheme:light}}\n*{box-sizing:border-box}\nbody{margin:0;background:var(--bg);color:var(--tx);font-family:'Instrument Sans','Noto Sans Bengali',system-ui,sans-serif;font-size:15px;line-height:1.7}\nmain{max-width:720px;margin:0 auto;padding:0 14px 70px}\nh1,h2{font-family:'Schibsted Grotesk','Noto Sans Bengali',sans-serif;font-weight:700;letter-spacing:-.02em;line-height:1.3;margin:0 0 10px}\nh1{font-size:26px}h2{font-size:18px}\nh3{font-family:'Instrument Sans','Noto Sans Bengali',sans-serif;font-weight:600;font-size:15px;margin:0 0 6px}\n.label,.tab{font-family:'Instrument Sans','Noto Sans Bengali',sans-serif;font-weight:700}\n.label{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--mu)}\n.red{color:var(--red)}.green{color:var(--green)}\nheader{padding:18px 0 4px}\n.note,.q{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:10px 0}\n.note li{margin:4px 0}.note table{border-collapse:collapse;width:100%}\n.note td,.note th{border:1px solid var(--line);padding:6px 8px;text-align:left}\n.q p{margin:4px 0 10px}\n.q button.opt{display:block;width:100%;text-align:left;margin:6px 0;padding:11px 14px;background:var(--bg);color:var(--tx);border:1px solid var(--line);border-radius:10px;font:inherit}\n.q button.right{background:var(--green);border-color:var(--green);color:#fff}\n.q button.wrong{background:var(--red);border-color:var(--red);color:#fff}\n.ex{margin-top:8px;color:var(--mu);border-top:1px dashed var(--line);padding-top:8px}\n.bar{position:sticky;top:0;z-index:5;background:var(--bg);display:flex;gap:6px;align-items:center;padding:10px 0;margin-top:22px;border-bottom:1px solid var(--line)}\n.tab{background:none;border:1px solid var(--line);color:var(--tx);border-radius:999px;padding:8px 12px;font-size:11px;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}\n.tab.on{background:var(--tx);color:var(--bg);border-color:var(--tx)}\n.tab.rs{margin-left:auto;color:var(--mu)}\n";
const ND_ENGINE = "if(!window.NP){window.NP=(function(){var s={};return{data:function(){return s},record:function(id,ok,p){var a=s[id]||(s[id]={c:0,w:0});ok?a.c++:a.w++;a.last=ok;a.p=p},reset:function(){s={}},onReady:function(f){f()}}})()}\nconst $=s=>document.querySelector(s); let filter='all';\nfunction counts(){const d=NP.data();let r=0,w=0;MCQS.forEach(m=>{const x=d[m.id];if(x&&x.last===true)r++;else if(x&&x.last===false)w++});return{r:r,w:w,t:MCQS.length}}\nfunction bar(){const c=counts(),t=(f,l,n)=>`<button class=\"tab ${filter===f?'on':''}\" data-f=\"${f}\">${l} ${n}</button>`;\n  $('#bar').innerHTML=t('right','Right',c.r)+t('wrong','Wrong',c.w)+t('all','Total',c.t)+'<button class=\"tab rs\" data-reset=\"1\">Reset</button>'}\nfunction render(){const d=NP.data();bar();\n  const list=MCQS.filter(m=>{const x=d[m.id];return filter==='all'||(filter==='right'&&x&&x.last===true)||(filter==='wrong'&&x&&x.last===false)});\n  $('#qs').innerHTML=list.map(m=>{const r=d[m.id],ans=r&&filter!=='wrong';\n    return `<div class=\"q\" ${ans?'data-done=1':''}><div class=\"label\">Q${MCQS.indexOf(m)+1}${r?` \u00b7 ${r.c} right \u00b7 ${r.w} wrong`:''}</div><p>${m.q}</p>${m.o.map((o,j)=>`<button class=\"opt ${ans?(j===m.a?'right':(j===r.p&&!r.last?'wrong':'')):''}\" data-q=\"${m.id}\" data-j=\"${j}\">${o}</button>`).join('')}<div class=\"ex\" ${ans?'':'hidden'}>${m.e||''}</div></div>`}).join('')||'<p class=\"label\">Nothing here yet</p>'}\ndocument.addEventListener('click',e=>{\n  const t=e.target.closest('[data-f]');if(t){filter=t.dataset.f;return render()}\n  if(e.target.closest('[data-reset]')){if(NP.reset)NP.reset();return render()}\n  const b=e.target.closest('button[data-q]');if(!b)return;const card=b.closest('.q');if(card.dataset.done)return;\n  const m=MCQS.find(x=>x.id===b.dataset.q),j=+b.dataset.j,ok=j===m.a;card.dataset.done=1;NP.record(m.id,ok,j);\n  card.querySelectorAll('button.opt').forEach((x,k)=>{if(k===m.a)x.classList.add('right');else if(k===j)x.classList.add('wrong')});\n  card.querySelector('.ex').hidden=false;bar()});\nNP.onReady(()=>{render();const f=document.querySelector('.q:not([data-done])');if(filter==='all'&&f&&Object.keys(NP.data()).length)f.scrollIntoView({block:'center'})});";
const ND_FONTS = "https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@500..800&family=Instrument+Sans:wght@400..700&family=Noto+Sans+Bengali:wght@400..700&display=swap";

const isNd = h => typeof h === 'string' && /^\s*\{\s*"nd"\s*:/.test(h);
const ndTxt = s => esc(s == null ? '' : s).replace(/\*\*(.+?)\*\*/g, '<b class="red">$1</b>').replace(/\n/g, '<br>');
const ndHash = s => { let h = 5381; for (const c of String(s)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

/* ---- read whatever Gemini sent: strips ``` fences and chatter, repairs small JSON slips ---- */
function ndExtract(text) {
  const s = String(text || '').replace(/^\uFEFF/, '').replace(/```[a-zA-Z]*/g, '');
  const i = s.search(/[\[{]/); if (i < 0) throw new Error('No note data found in what you pasted.');
  let depth = 0, inStr = false, esc_ = false, end = -1;
  for (let k = i; k < s.length; k++) {
    const c = s[k];
    if (inStr) { if (esc_) esc_ = false; else if (c === '\\') esc_ = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (depth === 0) { end = k; break; } }
  }
  if (end < 0) throw new Error('The reply looks cut off. Ask Gemini to "continue" or send fewer pages at a time.');
  return s.slice(i, end + 1);
}
function ndJson(text) {
  const raw = ndExtract(text);
  try { return JSON.parse(raw); } catch (e1) {
    let out = '', inStr = false, esc_ = false;
    for (const c of raw) {
      if (inStr) {
        if (esc_) { esc_ = false; out += c; continue; }
        if (c === '\\') { esc_ = true; out += c; continue; }
        if (c === '"') { inStr = false; out += c; continue; }
        if (c === '\n') { out += '\\n'; continue; }
        if (c === '\r') continue;
        if (c === '\t') { out += '\\t'; continue; }
        out += c;
      } else {
        if (c === '"') inStr = true;
        if (c === '}' || c === ']') out = out.replace(/,\s*$/, '');
        out += c;
      }
    }
    try { return JSON.parse(out); }
    catch (e2) { throw new Error('Gemini’s JSON has a mistake (' + e1.message.slice(0, 80) + '). Reply to Gemini: "Return valid JSON only. Do not use double quote characters inside text."'); }
  }
}

/* ---- check + clean one note ---- */
function ndNorm(o, n) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('Item ' + n + ' is not a note object.');
  const str = v => (v == null ? '' : String(v)).trim();
  const title = str(o.title || o.name) || 'Untitled note';
  const secs = Array.isArray(o.notes) ? o.notes : Array.isArray(o.sections) ? o.sections : [];
  const notes = secs.map(s => {
    if (typeof s === 'string') return { text: s };
    const r = {}; if (s.h || s.heading || s.title) r.h = str(s.h || s.heading || s.title);
    if (s.text) r.text = str(s.text);
    if (s.pre) r.pre = String(s.pre);
    const pts = s.points || s.bullets;
    if (Array.isArray(pts)) r.points = pts.map(p => typeof p === 'string' ? p : { t: str(p.t || p.text), sub: (p.sub || []).map(str) }).filter(p => typeof p === 'string' ? p.trim() : p.t);
    if (s.table && Array.isArray(s.table.rows)) r.table = { head: (s.table.head || []).map(str), rows: s.table.rows.map(row => row.map(str)) };
    return r;
  }).filter(s => s.h || s.text || s.pre || (s.points && s.points.length) || s.table);
  const seen = {}, bad = [];
  const mcqs = (Array.isArray(o.mcqs) ? o.mcqs : Array.isArray(o.mcq) ? o.mcq : []).map((m, i) => {
    const q = str(m.q || m.question), opts = (m.o || m.options || []).map(str);
    let a = m.a != null ? m.a : m.answer;
    if (typeof a === 'string') { const L = a.trim().toUpperCase(); a = /^[A-F]$/.test(L) ? L.charCodeAt(0) - 65 : /^\d+$/.test(L) ? +L : opts.indexOf(a.trim()); }
    if (!q || opts.length < 2 || !Number.isInteger(a) || a < 0 || a >= opts.length) { bad.push(i + 1); return null; }
    let id = 'q' + ndHash(q); if (seen[id]) id += '_' + (++seen[id]); else seen[id] = 1;   // id comes from the question text, so progress survives re-pasting
    return { id, q, o: opts, a, e: str(m.e || m.explanation) };
  }).filter(Boolean);
  if (bad.length) throw new Error('“' + title + '”: MCQ ' + bad.slice(0, 6).join(', ') + ' is missing a question, options or a valid answer letter.');
  if (!notes.length && !mcqs.length) throw new Error('“' + title + '” has no notes and no MCQs.');
  return { nd: 1, subject: str(o.subject) || 'Inbox', topic: str(o.topic) || 'New', title, notes, mcqs };
}
function ndParse(text) {
  let v = ndJson(text);
  if (v && !Array.isArray(v) && Array.isArray(v.pages)) v = v.pages;
  const list = Array.isArray(v) ? v : [v];
  if (!list.length) throw new Error('Nothing to add.');
  return list.map((o, i) => ndNorm(o, i + 1));
}

/* ---- draw one note page (called every time a JSON page is opened, previewed or exported) ---- */
function ndSection(s) {
  const li = p => typeof p === 'string' ? `<li>${ndTxt(p)}</li>` : `<li>${ndTxt(p.t)}${p.sub && p.sub.length ? `<ul>${p.sub.map(x => `<li>${ndTxt(x)}</li>`).join('')}</ul>` : ''}</li>`;
  const tb = s.table ? `<div style="overflow-x:auto"><table>${s.table.head.length ? `<tr>${s.table.head.map(h => `<th>${ndTxt(h)}</th>`).join('')}</tr>` : ''}${s.table.rows.map(r => `<tr>${r.map(c => `<td>${ndTxt(c)}</td>`).join('')}</tr>`).join('')}</table></div>` : '';
  return `<section class="note">${s.h ? `<h2>${ndTxt(s.h)}</h2>` : ''}${s.text ? `<p>${ndTxt(s.text)}</p>` : ''}${s.pre ? `<pre style="white-space:pre-wrap;font:inherit;margin:0">${esc(s.pre)}</pre>` : ''}${s.points && s.points.length ? `<ul>${s.points.map(li).join('')}</ul>` : ''}${tb}</section>`;
}
function renderNd(str) {
  let d; try { d = ndNorm(JSON.parse(str), 1); } catch (e) { return `<p style="font-family:sans-serif;padding:20px;color:#c4413a">This note could not be drawn: ${esc(e.message)}<br>Open Edit to fix the data.</p>`; }
  const quiz = d.mcqs.length ? `<div class="bar" id="bar"></div><div id="qs"></div>` : '';
  const script = d.mcqs.length ? `<script>const MCQS=${JSON.stringify(d.mcqs).replace(/</g, '\\u003c')};\n${ND_ENGINE}<\/script>` : '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(d.title)}</title><link href="${ND_FONTS}" rel="stylesheet"><style>${ND_CSS}</style></head><body><main><header><div class="label">${esc(d.subject)} › ${esc(d.topic)}</div><h1>${esc(d.title)}<span class="red">.</span></h1></header>${d.notes.map(ndSection).join('')}${quiz}</main>${script}</body></html>`;
}

/* ---- the AI prompts (existing subject/topic names are added so Gemini files things consistently) ---- */
const ND_SCHEMA = `{
  "nd": 1,
  "subject": "Subject name",
  "topic": "Topic / chapter group",
  "title": "This page's title",
  "notes": [
    { "h": "Heading", "points": ["short fact with **key exam word** marked", { "t": "point with sub points", "sub": ["detail", "detail"] }] },
    { "h": "Heading", "text": "A paragraph if bullets do not fit." },
    { "h": "Heading", "table": { "head": ["Column 1", "Column 2"], "rows": [["a", "b"], ["c", "d"]] } }
  ],
  "mcqs": [
    { "q": "Question text", "o": ["Option A", "Option B", "Option C", "Option D"], "a": "B", "e": "Short reason why B is right" }
  ]
}`;
const ND_RULES = `Rules:
- Reply with ONLY the JSON (one object, or a JSON array of objects if I give several chapters). No explanation, no markdown fences.
- Keep the original language (Bengali stays Bengali). Never invent facts that are not in my material.
- Wrap key exam words, names, dates and numbers in **double asterisks**; the app shows them in red.
- "a" is the letter of the correct option (A, B, C or D).
- Do not use double quote characters inside any text; use ‘single curly quotes’ instead. Write line breaks as \\n.
- "subject", "topic" and "title" must be short. Use the same subject and topic names for every page of the same book or chapter.`;
function ndTreeHint() {
  const rows = []; tree.subjects.forEach(s => s.topics.forEach(t => rows.push(s.name + ' › ' + t.name)));
  return rows.length ? `\n\nMy existing subjects › topics (reuse these exact names when the material belongs there, otherwise make a new short name):\n${rows.slice(0, 60).join('\n')}` : '';
}
const ND_PROMPTS = {
  smart: () => `Turn the study material I give you (photos, PDF pages or text) into JSON for my notes app.\n\nUse exactly this shape:\n${ND_SCHEMA}\n\n${ND_RULES}\n- "notes": a clear bullet summary of ALL the information, grouped under headings. Do not drop any fact.\n- "mcqs": copy EVERY MCQ that appears in the material exactly as written (question, options in the original order, the correct answer). If there are none, use an empty list. Do not invent MCQs.${ndTreeHint()}\n\nMy material:\n`,
  exact: () => `Copy the handwritten or printed notes I give you into JSON for my notes app, EXACTLY as written.\n\nUse exactly this shape:\n${ND_SCHEMA}\n\n${ND_RULES}\n- Do NOT summarize, shorten, reorder, merge or hide anything. Every line I wrote must appear. Fix only real mistakes (spelling or a wrong calculation) and tell me nothing outside the JSON.\n- Put each written line as its own item in "points". For worked maths or formulas, use {"h": "...", "pre": "lines exactly as written"}.\n- Include "mcqs" only if the material has MCQs; copy them exactly.${ndTreeHint()}\n\nMy material:\n`
};

/* ---- file the notes into Subject > Topic > Sub topic, creating what is missing ---- */
const ndKey = s => String(s).trim().toLowerCase();
async function ndImport(text) {
  const notes = ndParse(text), made = [];
  for (const d of notes) {
    let s = tree.subjects.find(x => ndKey(x.name) === ndKey(d.subject)); if (!s) tree.subjects.push(s = { id: uid(), name: d.subject, topics: [] });
    let t = s.topics.find(x => ndKey(x.name) === ndKey(d.topic)); if (!t) s.topics.push(t = { id: uid(), name: d.topic, subs: [] });
    let x = t.subs.find(y => ndKey(y.name) === ndKey(d.title)), name = d.title;
    if (x && !await ask({ title: 'Replace “' + d.title + '”?', input: false, ok: 'Replace', msg: 'This page already exists in ' + s.name + ' › ' + t.name + '. Replace its content? Cancel keeps both. Your MCQ history for unchanged questions is kept.' })) {
      let n = 2; while (t.subs.some(y => ndKey(y.name) === ndKey(d.title + ' (' + n + ')'))) n++;
      name = d.title + ' (' + n + ')'; x = null;
    }
    if (!x) t.subs.push(x = { id: uid(), name, locked: true, status: 'not_started', done: [] });
    x.locked = true; x.v = Date.now();
    await api('savePage', { id: x.id, html: JSON.stringify({ nd: 1, subject: d.subject, topic: d.topic, title: name, notes: d.notes, mcqs: d.mcqs }), v: x.v });
    made.push({ s, t, x, d });
  }
  await persist();
  const last = made[made.length - 1];
  toast(made.length === 1 ? `Filed: ${last.s.name} › ${last.t.name} › ${last.x.name}` : `Filed ${made.length} pages`);
  go(made.length === 1 ? '/v/' + last.x.id : '/s/' + made[0].s.id);
}
function ndModal(prefill, err) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box"><h3>Paste note from AI</h3><p>Paste Gemini’s reply here.</p>
      <textarea class="code" id="ndt" style="height:34dvh" spellcheck="false" placeholder="{ &quot;nd&quot;: 1, ..."></textarea>
      <div class="err" id="nde" style="margin-top:8px"></div>
      <div class="row"><button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">Add to notes</button></div></div>`;
    document.body.appendChild(d);
    const ta = d.querySelector('#ndt'), er = d.querySelector('#nde'); ta.value = prefill || ''; er.textContent = err || ''; ta.focus();
    const close = v => { d.remove(); res(v); };
    d.querySelector('#mc').onclick = () => close(null);
    d.querySelector('#mo').onclick = async () => {
      const v = ta.value.trim(); if (!v) return;
      try { ndParse(v); close(v); } catch (e) { er.textContent = e.message; }
    };
  });
}
const NDACTIONS = {
  async ndPaste() {
    let txt = ''; try { txt = (await navigator.clipboard.readText()) || ''; } catch {}
    let ok = false, err = '';
    if (txt.trim()) {
      try { ndParse(txt); ok = true; }
      catch (e) { err = /[\[{]/.test(txt) ? e.message : ''; }   // no braces = ordinary text, not a failed paste
    }
    if (!ok) txt = await ndModal(/[\[{]/.test(txt) ? txt : '', err);
    if (!txt) return;
    try { await ndImport(txt); } catch (e) { toast(e.message); }
  },
  async ndCopy(kind) {
    try { await navigator.clipboard.writeText(ND_PROMPTS[kind === 'exact' ? 'exact' : 'smart']()); toast('Prompt copied. Paste it in Gemini with your photo.'); }
    catch { toast('Copy failed'); }
  }
};
