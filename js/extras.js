/* ---------- password for Edit and Admin, haptics, home animation ---------- */
let adminUntil = 0;
const UNLOCK_MS = 10 * 60 * 1000;   // ask again after 10 minutes

async function checkAdmin(pw) {
  try { return (await loginApi(pw)).role === 'admin'; }
  catch (e) {
    if (e.auth || e.server) { toast(e.message); return false; }
    const a = await idbGet('auth');   // offline: compare with the saved admin login
    return !!(a && a.role === 'admin' && a.hash && (await pbk(pw, new Uint8Array(a.salt))) === a.hash);
  }
}
async function needAdmin() { return role !== 'user'; }
['toggleEdit', 'adminMenu', 'adminView', 'editSub', 'unlock'].forEach(k => {
  const fn = actions[k]; if (!fn) return;
  actions[k] = async (...args) => {
    if ((k === 'toggleEdit' && editing) || await needAdmin()) return fn(...args);
  };
});
// the same check if the admin or editor screen is opened any other way
const openAdmin = viewAdmin, openEditor = viewEditor;
viewAdmin = async (...a) => (await needAdmin()) ? openAdmin(...a) : go('/');
viewEditor = async (...a) => (await needAdmin()) ? openEditor(...a) : go('/');

const isHome = h => ['', '#', '#/', '#/home', '#/learn'].includes(h);
let prevHash = location.hash;
window.addEventListener('hashchange', () => {
  const to = isHome(location.hash), from = isHome(prevHash);
  prevHash = location.hash;
  if (to === from) return;
  app.classList.remove('to-home', 'from-home');
  void app.offsetWidth;
  app.classList.add(to ? 'to-home' : 'from-home');
});
app.addEventListener('animationend', e => { if (e.target === app) app.classList.remove('to-home', 'from-home'); });
