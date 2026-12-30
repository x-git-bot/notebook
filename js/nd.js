/* ===== AI notes: paste JSON from Gemini -> filed automatically -> drawn by ONE shared engine =====
   Pages saved as JSON (not HTML) are rendered here every time they open, so a design or
   bug fix in this file updates every note at once. Old HTML pages keep working unchanged. */
const ND_CSS = "/* ===== 1. THEME + FONT (dark / light follows the app) - leave as is ===== */\n:root{--bg:#0f1114;--card:#16181c;--line:#2a2d34;--tx:#e9e7e2;--mu:#8f939b;--red:#e5766f;--green:#6cc496;color-scheme:dark}\n:root[data-theme=light]{--bg:#f4f5f7;--card:#ffffff;--line:#e2e5ea;--tx:#14181d;--mu:#646d78;--red:#c4413a;--green:#1f8657;color-scheme:light}\n@media (prefers-color-scheme:light){:root:not([data-theme]){--bg:#f4f5f7;--card:#ffffff;--line:#e2e5ea;--tx:#14181d;--mu:#646d78;--red:#c4413a;--green:#1f8657;color-scheme:light}}\n*{box-sizing:border-box}\n.qt{margin:4px 0 10px}.q b,.ex b{font-weight:900}.q i,.ex i{font-style:italic}.q u,.ex u{text-decoration:underline;text-underline-offset:3px}code{font:12.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:rgba(127,127,127,.18);padding:1px 5px;border-radius:6px}.cv{margin:8px 0;border:1px solid #2b3140;border-radius:12px;overflow:hidden;background:#0f1520;text-align:left;font-weight:400}.cvh{display:flex;justify-content:space-between;align-items:center;padding:5px 10px;background:#192132;color:#8b98b3;font:700 10px/1 system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase}.cvc{background:none;border:1px solid #33405a;color:#aab6d0;border-radius:8px;padding:4px 9px;font:700 10px system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase}.cv pre{margin:0;padding:12px 14px;overflow-x:auto;white-space:pre;tab-size:2;-webkit-overflow-scrolling:touch}.cv code{background:none;padding:0;color:#d7dff0;font-size:13px;line-height:1.6;border-radius:0}.tk-c{color:#6b7893;font-style:italic}.tk-s{color:#a5e075}.tk-n{color:#f0a860}.tk-k{color:#c792ea}.tk-f{color:#7fb8ff}.q button.opt .cv{margin:6px 0 0;pointer-events:none}.q button.opt code{font-weight:700}\nbody{margin:0;background:var(--bg);color:var(--tx);font-family:'Instrument Sans','Noto Sans Bengali',system-ui,sans-serif;font-size:15px;line-height:1.7}\nmain{max-width:720px;margin:0 auto;padding:0 14px 70px}\nh1,h2{font-family:'Schibsted Grotesk','Noto Sans Bengali',sans-serif;font-weight:700;letter-spacing:-.02em;line-height:1.3;margin:0 0 10px}\nh1{font-size:26px}h2{font-size:18px}\nh3{font-family:'Instrument Sans','Noto Sans Bengali',sans-serif;font-weight:600;font-size:15px;margin:0 0 6px}\n.label,.tab{font-family:'Instrument Sans','Noto Sans Bengali',sans-serif;font-weight:700}\n.label{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--mu)}\n.red{color:var(--red)}.green{color:var(--green)}\nheader{padding:18px 0 4px}\n.note,.q{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:10px 0}\n.note li{margin:4px 0}.note table{border-collapse:collapse;width:100%}\n.note td,.note th{border:1px solid var(--line);padding:6px 8px;text-align:left}\n.q p{margin:4px 0 10px}\n.q button.opt{display:block;width:100%;text-align:left;margin:6px 0;padding:11px 14px;background:var(--bg);color:var(--tx);border:1px solid var(--line);border-radius:10px;font:inherit}\n.q button.right{background:var(--green);border-color:var(--green);color:#fff}\n.q button.wrong{background:var(--red);border-color:var(--red);color:#fff}\n.ex{margin-top:8px;color:var(--mu);border-top:1px dashed var(--line);padding-top:8px}\n.bar{position:sticky;top:0;z-index:5;background:var(--bg);display:flex;gap:6px;align-items:center;padding:10px 0;margin-top:22px;border-bottom:1px solid var(--line)}\n.tab{background:none;border:1px solid var(--line);color:var(--tx);border-radius:999px;padding:8px 12px;font-size:11px;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}\n.tab.on{background:var(--tx);color:var(--bg);border-color:var(--tx)}\n.tab.rs{margin-left:auto;color:var(--mu)}\n";
const ND_ENGINE = "if(!window.NP){window.NP=(function(){var s={};return{data:function(){return s},record:function(id,ok,p){var a=s[id]||(s[id]={c:0,w:0});ok?a.c++:a.w++;a.last=ok;a.p=p},patch:function(it){it.forEach(function(x){var a=s[x.id]||(s[x.id]={c:0,w:0});Object.assign(a,x.set||{});(x.del||[]).forEach(function(k){delete a[k]})})},reset:function(){s={}},onReady:function(f){f()}}})()}\nconst $=s=>document.querySelector(s);const SEC=35;\nconst E=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');\nconst KW=/^(?:break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|function|if|import|in|instanceof|let|new|of|return|super|switch|this|throw|try|typeof|var|void|while|with|yield|async|await|static|get|set)$/;\nconst LIT=/^(?:true|false|null|undefined|NaN|Infinity)$/;\nfunction hl(c){var o='',i=0,n=c.length,m;while(i<n){var ch=c[i],t=c.slice(i);\n  if(m=/^\\/\\/[^\\n]*/.exec(t)){o+='<span class=\"tk-c\">'+E(m[0])+'</span>';i+=m[0].length}\n  else if(m=/^\\/\\*[\\s\\S]*?(?:\\*\\/|$)/.exec(t)){o+='<span class=\"tk-c\">'+E(m[0])+'</span>';i+=m[0].length}\n  else if(m=/^(?:'(?:\\\\.|[^'\\\\\\n])*'?|\"(?:\\\\.|[^\"\\\\\\n])*\"?|`(?:\\\\.|[^`\\\\])*`?)/.exec(t)){o+='<span class=\"tk-s\">'+E(m[0])+'</span>';i+=m[0].length}\n  else if(m=/^(?:0[xX][0-9a-fA-F]+|\\d+\\.?\\d*(?:[eE][+-]?\\d+)?|\\.\\d+)/.exec(t)){o+='<span class=\"tk-n\">'+E(m[0])+'</span>';i+=m[0].length}\n  else if(m=/^[A-Za-z_$][\\w$]*/.exec(t)){var w=m[0],nx=t.slice(w.length).match(/^\\s*\\(/);o+=KW.test(w)?'<span class=\"tk-k\">'+w+'</span>':LIT.test(w)?'<span class=\"tk-n\">'+w+'</span>':nx?'<span class=\"tk-f\">'+w+'</span>':w;i+=w.length}\n  else{o+=E(ch);i++}}\n  return o}\n/* text markup: **bold**, <b> <i> <u> <br>, `inline code`, ```js fenced code``` */\nfunction inl(s){return E(s).replace(/`([^`\\n]+)`/g,function(_,c){return '<code>'+c+'</code>'})\n  .replace(/\\*\\*(.+?)\\*\\*/g,'<b>$1</b>').replace(/&lt;(\\/?)(b|i|u|sub|sup)&gt;/g,'<$1$2>').replace(/&lt;br\\s*\\/?&gt;/g,'<br>').replace(/\\n/g,'<br>')}\nfunction codeBox(code,lang){code=code.replace(/^\\n+|\\s+$/g,'');var l=(lang||'').toLowerCase(),js=!l||/^(js|javascript|jsx|ts|typescript|node|json)$/.test(l);\n  return '<div class=\"cv\"><div class=\"cvh\"><span>'+(js?'JavaScript':E(lang))+'</span><button type=\"button\" class=\"cvc\" data-copy=\"1\">Copy</button></div><pre><code>'+(js?hl(code):E(code))+'</code></pre></div>'}\nfunction F(s,block){s=String(s==null?'':s);if(s.indexOf('```')<0)return inl(s);\n  var out='',re=/```([A-Za-z0-9+#_-]*)[ \\t]*\\n?([\\s\\S]*?)(?:```|$)/g,last=0,m;\n  while(m=re.exec(s)){out+=inl(s.slice(last,m.index).replace(/\\n$/,''));out+=codeBox(m[2],m[1]);last=re.lastIndex}\n  return out+inl(s.slice(last).replace(/^\\n/,''))}\n\nlet filter='all',ex=null,tm=null;\nconst D=()=>NP.data(),done=x=>!!x&&typeof x.last==='boolean',byId=id=>MCQS.find(x=>x.id===id);\nconst fmt=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)};\nfunction counts(){var d=D(),r=0,w=0,s=0;MCQS.forEach(m=>{var x=d[m.id];if(x&&x.last===true)r++;else if(x&&x.last===false)w++;if(x&&x.s)s++});return{r:r,w:w,s:s,t:MCQS.length}}\nfunction bar(){var c=counts(),t=(f,l,n)=>'<button class=\"tab '+(filter===f?'on':'')+'\" data-f=\"'+f+'\">'+l+' '+n+'</button>',a='';\n  if(filter==='wrong'&&c.w)a='<button class=\"tab go\" data-exam=\"wrong\">Take exam \u00b7 '+c.w+'</button><button class=\"tab\" data-unwrong=\"1\">Move wrong back to list</button>';\n  else if(filter==='star'&&c.s)a='<button class=\"tab go\" data-exam=\"star\">Take exam \u00b7 '+c.s+'</button>';\n  else if(filter==='all')a='<button class=\"tab go\" data-exam=\"all\">Take exam \u00b7 '+c.t+'</button>';\n  $('#bar').innerHTML=t('right','Right',c.r)+t('wrong','Wrong',c.w)+t('star','\u2605',c.s)+t('all','Total',c.t)+'<button class=\"tab rs\" data-reset=\"1\">Reset</button><button class=\"tab rs\" data-shuf=\"1\">Shuffle</button>'+(a?'<div class=\"acts\">'+a+'</div>':'')}\nconst starBtn=(id,on)=>'<button class=\"star'+(on?' on':'')+'\" data-star=\"'+id+'\" aria-label=\"Star\">'+(on?'\u2605':'\u2606')+'</button>';\nfunction render(){if(ex)return renderEx();var d=D();bar();\n  var list=MCQS.filter(m=>{var x=d[m.id];return filter==='all'||(filter==='right'&&x&&x.last===true)||(filter==='wrong'&&x&&x.last===false)||(filter==='star'&&x&&x.s)});\n  $('#qs').innerHTML=list.map(m=>{var r=d[m.id],ans=done(r)&&filter!=='wrong';\n    return '<div class=\"q\" '+(ans?'data-done=1':'')+'><div class=\"label\"><span>Q'+(MCQS.indexOf(m)+1)+(r&&(r.c||r.w)?' \u00b7 '+r.c+' right \u00b7 '+r.w+' wrong':'')+'</span>'+starBtn(m.id,r&&r.s)+'</div><div class=\"qt\">'+F(m.q)+'</div>'+m.o.map((o,j)=>'<button class=\"opt '+(ans?(j===m.a?'right':(j===r.p&&!r.last?'wrong':'')):'')+'\" data-q=\"'+m.id+'\" data-j=\"'+j+'\">'+F(o)+'</button>').join('')+'<div class=\"ex\" '+(ans?'':'hidden')+'>'+F(m.e||'')+'</div></div>'}).join('')||'<p class=\"label\">Nothing here yet</p>'}\nfunction startEx(ids){if(!ids.length)return;ex={ids:ids.slice(),ans:{},t0:Date.now(),end:Date.now()+ids.length*SEC*1000,res:null};clearInterval(tm);tm=setInterval(tickEx,500);renderEx();scrollTo(0,0);document.body.scrollIntoView()}\nfunction tickEx(){if(!ex||ex.res){clearInterval(tm);return}var left=(ex.end-Date.now())/1000,el=$('#tmr');if(el){el.textContent=fmt(left);el.classList.toggle('low',left<=30)}if(left<=0)submitEx(true)}\nfunction renderEx(){if(ex.res)return renderRes();\n  $('#bar').innerHTML='<div class=\"exh\"><div class=\"tmr\" id=\"tmr\">'+fmt((ex.end-Date.now())/1000)+'</div><div class=\"exi\"><span><b id=\"anc\">'+Object.keys(ex.ans).length+'</b>/'+ex.ids.length+' answered</span><small>Right +1 \u00b7 Wrong \u22120.5 \u00b7 '+SEC+'s per MCQ</small></div><button class=\"tab go\" data-submit=\"1\">Submit</button></div>';\n  $('#qs').innerHTML=ex.ids.map((id,i)=>{var m=byId(id),d=D()[id];return '<div class=\"q\"><div class=\"label\"><span>Q'+(i+1)+'</span>'+starBtn(id,d&&d.s)+'</div><div class=\"qt\">'+F(m.q)+'</div>'+m.o.map((o,j)=>'<button class=\"opt '+(ex.ans[id]===j?'sel':'')+'\" data-xq=\"'+id+'\" data-j=\"'+j+'\">'+F(o)+'</button>').join('')+'</div>'}).join('')+'<div class=\"exf\"><button class=\"tab go\" data-submit=\"1\">Submit exam</button><button class=\"tab\" data-quit=\"1\">Quit</button></div>'}\nfunction submitEx(auto){if(!ex||ex.res)return;var n=ex.ids.length,un=n-Object.keys(ex.ans).length;\n  if(!auto&&un&&!confirm(un+' unanswered. Submit anyway?'))return;\n  clearInterval(tm);var r=0,w=0;ex.ids.forEach(id=>{var m=byId(id),a=ex.ans[id];if(a===undefined)return;var ok=a===m.a;ok?r++:w++;NP.record(id,ok,a)});\n  var score=r-0.5*w;ex.res={r:r,w:w,s:n-r-w,score:score,pct:Math.max(0,score)/n*100,used:Math.min(n*SEC,Math.round((Date.now()-ex.t0)/1000))};renderEx();scrollTo(0,0)}\nfunction remark(p){return p>=90?['Outstanding!','You have mastered this set.']:p>=75?['Great work','Just a few more to polish.']:p>=60?['Good effort','Review the wrong ones and try again.']:p>=40?['Keep practising','Revise your notes, then retake the wrong ones.']:['Needs more work','Do not give up. Read the summary again and retry.']}\nfunction renderRes(){var x=ex.res,rm=remark(x.pct),redo=ex.ids.filter(id=>ex.ans[id]!==byId(id).a);\n  $('#bar').innerHTML='<div class=\"exh\"><div class=\"exi\"><b>Exam result</b></div></div>';\n  $('#qs').innerHTML='<div class=\"res\"><div class=\"pct\">'+Math.round(x.pct)+'%</div><h2>'+rm[0]+'</h2><p>'+rm[1]+'</p><div class=\"rg\"><span><b class=\"g\">'+x.r+'</b>Right</span><span><b class=\"r\">'+x.w+'</b>Wrong</span><span><b>'+x.s+'</b>Skipped</span><span><b>'+x.score.toFixed(1)+'</b>of '+ex.ids.length+'</span></div><small class=\"label\">Time '+fmt(x.used)+' of '+fmt(ex.ids.length*SEC)+'</small><div class=\"exf\">'+(redo.length?'<button class=\"tab go\" data-retake=\"1\">Retake missed \u00b7 '+redo.length+'</button>':'')+'<button class=\"tab\" data-quit=\"1\">Back to list</button></div></div>'+\n  ex.ids.map((id,i)=>{var m=byId(id),a=ex.ans[id],d=D()[id];return '<div class=\"q\" data-done=1><div class=\"label\"><span>Q'+(i+1)+(a===undefined?' \u00b7 skipped':a===m.a?' \u00b7 right':' \u00b7 wrong')+'</span>'+starBtn(id,d&&d.s)+'</div><div class=\"qt\">'+F(m.q)+'</div>'+m.o.map((o,j)=>'<button class=\"opt '+(j===m.a?'right':(j===a?'wrong':''))+'\" disabled>'+F(o)+'</button>').join('')+'<div class=\"ex\">'+F(m.e||'')+'</div></div>'}).join('')}\ndocument.addEventListener('click',e=>{var T=e.target,b;\n  if(b=T.closest('[data-copy]')){e.stopPropagation();var c=b.closest('.cv').querySelector('code').textContent,done=()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1200)};try{navigator.clipboard.writeText(c).then(done,()=>{})}catch(x){}return}\n  if(b=T.closest('[data-star]')){var id=b.dataset.star,on=!(D()[id]&&D()[id].s);NP.patch([{id:id,set:{s:on}}]);document.querySelectorAll('[data-star=\"'+id+'\"]').forEach(x=>{x.classList.toggle('on',on);x.textContent=on?'\u2605':'\u2606'});if(!ex)bar();return}\n  if(b=T.closest('[data-xq]')){var id=b.dataset.xq,j=+b.dataset.j;if(ex.ans[id]===j)delete ex.ans[id];else ex.ans[id]=j;b.parentNode.querySelectorAll('.opt').forEach((x,k)=>x.classList.toggle('sel',ex.ans[id]===k));$('#anc').textContent=Object.keys(ex.ans).length;return}\n  if(T.closest('[data-submit]'))return submitEx(false);\n  if(T.closest('[data-quit]')){if(ex&&!ex.res&&!confirm('Quit the exam? Your answers will be lost.'))return;clearInterval(tm);ex=null;render();return scrollTo(0,0)}\n  if(T.closest('[data-retake]')){return startEx(ex.ids.filter(id=>ex.ans[id]!==byId(id).a))}\n  if(T.closest('[data-shuf]')){MCQS.sort(function(){return Math.random()-.5});return render()}\n  if(b=T.closest('[data-exam]')){var k=b.dataset.exam,d=D();return startEx(MCQS.filter(m=>{var x=d[m.id];return k==='all'||(k==='wrong'&&x&&x.last===false)||(k==='star'&&x&&x.s)}).map(m=>m.id))}\n  if(T.closest('[data-unwrong]')){var d=D(),it=MCQS.filter(m=>d[m.id]&&d[m.id].last===false).map(m=>({id:m.id,del:['last','p']}));NP.patch(it);filter='all';return render()}\n  var t=T.closest('[data-f]');if(t){filter=t.dataset.f;return render()}\n  if(T.closest('[data-reset]')){if(NP.reset)NP.reset();return render()}\n  b=T.closest('button[data-q]');if(!b||ex)return;var card=b.closest('.q');if(card.dataset.done)return;\n  var m=byId(b.dataset.q),j=+b.dataset.j,ok=j===m.a;card.dataset.done=1;NP.record(m.id,ok,j);\n  card.querySelectorAll('button.opt').forEach((x,k)=>{if(k===m.a)x.classList.add('right');else if(k===j)x.classList.add('wrong')});\n  card.querySelector('.ex').hidden=false;bar()});\nNP.onReady(()=>{render();if(ex)return;var f=document.querySelector('.q:not([data-done])');if(filter==='all'&&f&&Object.keys(NP.data()).length)f.scrollIntoView({block:'center'})});\n";
const ND_FONTS = "https://fonts.googleapis.com/css2?family=Nunito:wght@500..900&family=Noto+Sans+Bengali:wght@400..700&display=swap";

const isNd = h => typeof h === 'string' && /^\s*\{\s*"nd"\s*:/.test(h);
/* text may hold **red bold** and a few safe tags written by the visual editor: <b> <i> <u> <br> <span class="c1-c5 / h1-h3"> */
const ndTxt = s => esc(s == null ? '' : s).replace(/\*\*(.+?)\*\*/g, '<b class="red">$1</b>')
  .replace(/&lt;(\/?)(b|i|u)&gt;/g, '<$1$2>').replace(/&lt;span class=&quot;((?:c[1-5]|h[1-3])(?: (?:c[1-5]|h[1-3]))?)&quot;&gt;/g, '<span class="$1">').replace(/&lt;\/span&gt;/g, '</span>').replace(/&lt;br\/?&gt;/g, '<br>').replace(/\n/g, '<br>');
const ND_RICH_CSS = '.c1{color:#e5484d}.c2{color:#f08c00}.c3{color:#2f9e44}.c4{color:#1c7ed6}.c5{color:#9c36b5}.h1{background:rgba(255,212,59,.5);border-radius:3px}.h2{background:rgba(105,219,124,.45);border-radius:3px}.h3{background:rgba(255,135,195,.45);border-radius:3px}u{text-underline-offset:2px}.katex{font-size:1.08em}.katex-display{overflow-x:auto;overflow-y:hidden;padding:2px 0}';
/* KaTeX is bundled in /katex (works offline). ext=true uses the CDN, for downloaded files. */
const KATEX_CDN = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
const katexHead = ext => { const b = ext ? KATEX_CDN : '/katex/'; return `<link rel="stylesheet" href="${b}katex.min.css"><script defer src="${b}katex.min.js"><\/script><script defer src="${b}contrib/auto-render.min.js"><\/script><script>(function(){var o={delimiters:[{left:"$$",right:"$$",display:true},{left:"\\\\[",right:"\\\\]",display:true},{left:"\\\\(",right:"\\\\)",display:false},{left:"$",right:"$",display:false}],throwOnError:false,ignoredTags:["script","noscript","style","textarea","pre","code","option"]},busy=0;function go(){if(busy||!window.renderMathInElement)return;busy=1;try{renderMathInElement(document.body,o)}catch(e){}setTimeout(function(){busy=0},0)}window.addEventListener("load",function(){go();new MutationObserver(function(){if(!busy)setTimeout(go,50)}).observe(document.body,{childList:true,subtree:true})});document.addEventListener("DOMContentLoaded",function(){setTimeout(go,300)})})()<\/script>`; };
const KATEX_HEAD = katexHead(false);
const ndHash = s => { let h = 5381; for (const c of String(s)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

/* ---- read whatever Gemini sent: strips ``` fences and chatter, repairs small JSON slips ---- */
function ndExtract(text) {
  const s = String(text || '').replace(/^\uFEFF/, '');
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
  const title = str(o.title || o.name) || 'MCQs';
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
  if (!notes.length && !mcqs.length) throw new Error('“' + title + '” has no MCQs.');
  return { nd: 1, subject: str(o.subject), topic: str(o.topic), title, notes, mcqs };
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
// Practice: one question, pick, Check, feedback sheet, lesson complete. Runs inside the note page.
function ndPractice() {
  var p = null, oldBar = bar, oldRender = render;
  var css = document.createElement('style');
  css.textContent = '.pbar{height:14px;background:var(--line);border-radius:99px;overflow:hidden;margin:8px 0 16px}.pbar i{display:block;height:100%;background:#58cc02;transition:width .6s}'
    + '.pbtn{display:block;width:100%;margin-top:12px;min-height:50px;border:0;border-bottom:4px solid #1899d6;border-radius:16px;background:#1cb0f6;color:#fff;font:900 15px Nunito,sans-serif;cursor:pointer}.pbtn:disabled{opacity:.4}'
    + '.psheet{position:fixed;left:0;right:0;bottom:0;z-index:30;padding:16px;max-height:55vh;overflow:auto;background:#d7ffb8;color:#245200}.psheet.no{background:#ffdfe0;color:#8f1414}.psheet h2{margin:0 0 4px}.ppad{height:55vh}';
  document.head.appendChild(css);
  bar = function () {
    oldBar();
    if (!p && !ex) document.querySelector('#bar').insertAdjacentHTML('beforeend', '<button class="tab go" data-prac="1">Practise</button>');
  };
  render = function () { return p && !ex ? draw() : oldRender(); };
  function start(ids) { if (!ids.length) return; p = { ids: ids, i: 0, sel: null, done: false, miss: [], t0: Date.now() }; draw(); scrollTo(0, 0); }
  function draw() {
    var box = document.querySelector('#qs'), n = p.ids.length;
    document.querySelector('#bar').innerHTML = '<button class="tab" data-pq="1">Close</button>';
    if (p.i >= n) {
      var right = n - p.miss.length;
      box.innerHTML = '<div class="res"><h2>Lesson complete!</h2><div class="rg"><span><b class="g">' + right + '</b>Right</span><span><b>' + Math.round(right / n * 100) + '%</b>Accuracy</span><span><b>' + fmt((Date.now() - p.t0) / 1000) + '</b>Time</span></div>'
        + (p.miss.length ? '<button class="pbtn" data-pm="1">Review ' + p.miss.length + ' mistakes</button>' : '') + '<button class="pbtn" data-pq="1">Continue</button></div>';
      return;
    }
    var m = byId(p.ids[p.i]), ok = p.sel === m.a;
    var opts = m.o.map(function (o, j) {
      var c = p.done ? (j === m.a ? 'right' : j === p.sel ? 'wrong' : '') : j === p.sel ? 'sel' : '';
      return '<button class="opt ' + c + '" data-pj="' + j + '">' + F(o) + '</button>';
    }).join('');
    box.innerHTML = '<div class="pbar"><i style="width:' + (p.i + (p.done ? 1 : 0)) / n * 100 + '%"></i></div><div class="q"><div class="qt">' + F(m.q) + '</div>' + opts + '</div>'
      + (p.done ? '<div class="ppad"></div><div class="psheet' + (ok ? '' : ' no') + '" role="status"><h2>' + (ok ? 'Excellent!' : 'Not quite') + '</h2>' + (ok ? '' : '<div>Correct answer: ' + F(m.o[m.a]) + '</div>') + '<div>' + F(m.e || '') + '</div><button class="pbtn" data-pn="1">' + (ok ? 'Continue' : 'Got it') + '</button></div>'
        : '<button class="pbtn" data-pc="1"' + (p.sel === null ? ' disabled' : '') + '>Check</button>');
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-prac],[data-pq],[data-pm],[data-pj],[data-pc],[data-pn]');
    if (!t) return;
    var d = t.dataset;
    if (d.prac) {
      var data = D();
      return start(MCQS.filter(function (m) { var x = data[m.id]; return filter === 'all' || (filter === 'star' && x && x.s) || (x && x.last === (filter === 'right') && filter !== 'star'); }).map(function (m) { return m.id; }));
    }
    if (d.pm) return start(p.miss);
    if (d.pq) { p = null; return oldRender(); }
    if (d.pj !== undefined) { if (p.done) return; p.sel = +d.pj; }
    if (d.pc) { var m = byId(p.ids[p.i]); p.done = true; if (p.sel !== m.a) p.miss.push(m.id); NP.record(m.id, p.sel === m.a, p.sel); }
    if (d.pn) { p.i++; p.sel = null; p.done = false; scrollTo(0, 0); }
    draw();
  });
  if (!ex) bar();
}
function renderNd(str, ext) {
  let d; try { d = ndNorm(JSON.parse(str), 1); } catch (e) { return `<p style="font-family:sans-serif;padding:20px;color:#c4413a">This note could not be drawn: ${esc(e.message)}<br>Open Edit to fix the data.</p>`; }
  const quiz = d.mcqs.length ? `<div class="bar" id="bar"></div><div id="qs"></div>` : '';
  const script = d.mcqs.length ? `<script>const MCQS=${JSON.stringify(d.mcqs).replace(/</g, '\\u003c')};\n${ND_ENGINE}\n;(${ndPractice})();<\/script>` : '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(d.title)}</title><link href="${ND_FONTS}" rel="stylesheet"><style>${ND_CSS}</style><style>${ND_RICH_CSS}#bar{flex-wrap:nowrap;overflow-x:auto}#bar .tab{white-space:nowrap;flex:none;padding-left:10px;padding-right:10px}</style><style id="duo"></style>${katexHead(ext)}</head><body><main><header>${d.subject || d.topic ? `<div class="label">${esc(d.subject)} › ${esc(d.topic)}</div>` : ''}<h1>${esc(d.title)}<span class="red">.</span></h1></header>${d.notes.map(ndSection).join('')}${quiz}</main>${script}</body></html>`;
}

/* ---- the AI prompt: MCQs only. Subject / topic / sub topic are chosen by hand in Admin, so the AI never names them ---- */
const ND_SCHEMA = `{
  "nd": 1,
  "title": "MCQs",
  "mcqs": [
    { "q": "Question text", "o": ["Option A", "Option B", "Option C", "Option D"], "a": "B", "e": "Short reason why B is right" },
    { "q": "What does this print?\\n\`\`\`js\\nconst a = [1, 2];\\nconsole.log(a.length);\\n\`\`\`", "o": ["1", "2", "\`undefined\`", "**Error**"], "a": "B", "e": "" }
  ]
}`;
const ND_RULES = `Rules:
- Reply with ONLY the JSON (one object, or a JSON array of objects if I give several files). No explanation, no markdown fences around it.
- Do NOT write "subject" or "topic". I choose where it is saved myself. "title" is just a short label.
- Copy every MCQ EXACTLY as it appears: same wording, same option order, same language (Bengali stays Bengali). Never skip, merge or rewrite a question. Never invent facts.
- "a" is the letter of the correct option (A, B, C or D). If the answer is not marked, work it out.
- FORMATTING MUST BE KEPT, inside "q", "o" and "e" (look at the PDF styling, not only the text):
  - bold text -> **bold**
  - italic text -> <i>italic</i>
  - underlined text -> <u>underlined</u>
  - bold + underlined -> **<u>text</u>** (nest them, do not skip one)
  - a line break inside a question -> \\n
  - Use these markers ONLY where the PDF really has that style. Do not add stars or tags anywhere else, and never leave stray * or _ characters.
- CODE (JavaScript or any code): put multi-line code in a fenced block inside the text: \`\`\`js\\n...code...\\n\`\`\` with \\n for every line break and keep the indentation. Put short code inside a sentence or option in single backticks, like \`console.log(x)\`. Do not bold or underline inside code.
- Inside JSON text use single quotes ' for strings in code and ‘curly quotes’ in normal sentences, so no double quote character appears inside any text. Every backslash must be doubled (\\\\).
- Write maths in LaTeX: $x^2$ inline, $$...$$ for display, backslashes doubled, for example $\\\\frac{a}{b}$.`;
const ND_HEAD = k => `Use exactly this shape:\n${ND_SCHEMA}\n\n${ND_RULES}\n${k}`;
const ND_PROMPTS = {
  mcq: () => `Extract the MCQs from the PDF / photos / text I give you into JSON for my MCQ app.\n\n` + ND_HEAD(`- "title": exactly "MCQs".\n- "mcqs": every MCQ in the material, in the original order, with its options and correct answer. Add a short reason in "e" only if the material has one (otherwise leave "e" as an empty string).\n- If the material has NO MCQs, write good exam-style MCQs that cover every key fact (up to 30), 4 options each.`) + `\n\nMy material:\n`,
  custom: t => `Turn the material I give you (photos, PDF pages or text) into MCQ JSON for my MCQ app, following MY INSTRUCTIONS below.\n\n` + ND_HEAD(`- Fill "mcqs" as my instructions say.\n\nMY INSTRUCTIONS:\n${t}`) + `\n\nMy material:\n`
};
ND_PROMPTS.exact = ND_PROMPTS.smart = ND_PROMPTS.mcq;
function ndAskText(title, hint) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="box"><h3>${esc(title)}</h3><p>${esc(hint)}</p><textarea class="code" id="cpt" style="height:26dvh" placeholder="Type anything you want the AI to do…"></textarea><div class="row"><button class="btn ghost" id="mc">Cancel</button><button class="btn" id="mo">Copy prompt</button></div></div>`;
    document.body.appendChild(d); const q = k => d.querySelector(k), close = v => { d.remove(); res(v); };
    q('#mc').onclick = () => close(''); d.onclick = e => { if (e.target === d) close(''); };
    q('#mo').onclick = () => { const v = q('#cpt').value.trim(); if (v) close(v); }; q('#cpt').focus();
  });
}

const ndKey = s => String(s).trim().toLowerCase();
const NDACTIONS = {
  async ndCopy(kind) {
    let p;
    if (kind === 'custom') { const t = await ndAskText('Custom AI prompt', 'Write what you want, for example: make 30 hard MCQs from page 3 only.'); if (!t) return; p = ND_PROMPTS.custom(t); }
    else p = (ND_PROMPTS[kind] || ND_PROMPTS.mcq)();
    try { await navigator.clipboard.writeText(p); toast('Prompt copied. Paste it in Gemini with your PDF.'); }
    catch { toast('Copy failed'); }
  }
};
