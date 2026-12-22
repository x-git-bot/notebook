// Offline-first shell: the app opens with no internet. Notes data is cached in IndexedDB by index.html.
const CACHE = 'notes-shell-v47';   // change this number whenever you deploy new files
const SHELL = ['/', '/index.html', '/styles.css', '/duo.css', '/rb.css', '/js/merge.js', '/js/core.js', '/js/nd.js', '/js/tools.js', '/js/strategy.js', '/js/actions.js', '/js/study.js', '/js/learn.js', '/js/planner.js', '/js/files.js', '/js/admin.js', '/js/progress.js', '/js/extras.js', '/js/habits.js', '/admin.css', '/katex/katex.min.js', '/katex/katex.min.css', '/katex/contrib/auto-render.min.js', '/manifest.json', '/template.html', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon.svg', '/icons/apple-touch-icon.png'];
const KFONTS = ["/katex/fonts/KaTeX_AMS-Regular.woff2", "/katex/fonts/KaTeX_Caligraphic-Bold.woff2", "/katex/fonts/KaTeX_Caligraphic-Regular.woff2", "/katex/fonts/KaTeX_Fraktur-Bold.woff2", "/katex/fonts/KaTeX_Fraktur-Regular.woff2", "/katex/fonts/KaTeX_Main-Bold.woff2", "/katex/fonts/KaTeX_Main-BoldItalic.woff2", "/katex/fonts/KaTeX_Main-Italic.woff2", "/katex/fonts/KaTeX_Main-Regular.woff2", "/katex/fonts/KaTeX_Math-BoldItalic.woff2", "/katex/fonts/KaTeX_Math-Italic.woff2", "/katex/fonts/KaTeX_SansSerif-Bold.woff2", "/katex/fonts/KaTeX_SansSerif-Italic.woff2", "/katex/fonts/KaTeX_SansSerif-Regular.woff2", "/katex/fonts/KaTeX_Script-Regular.woff2", "/katex/fonts/KaTeX_Size1-Regular.woff2", "/katex/fonts/KaTeX_Size2-Regular.woff2", "/katex/fonts/KaTeX_Size3-Regular.woff2", "/katex/fonts/KaTeX_Size4-Regular.woff2", "/katex/fonts/KaTeX_Typewriter-Regular.woff2"];
const FONTS = /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.allSettled(SHELL.concat(KFONTS).map(u => c.add(new Request(u, { cache: 'reload' })))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.pathname.startsWith('/api/')) return;
  const store = r => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; };
  if (FONTS.test(u.hostname)) {           // fonts: cache once, reuse offline
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(store).catch(() => new Response('', { status: 504 }))));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {   // app files: cache first, refresh in background
    const net = fetch(req).then(store).catch(() => hit || caches.match('/index.html'));
    return hit || net;
  }));
});
