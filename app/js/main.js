import { loadState, saveState } from './store.js';
import { renderHome } from './ui/home.js';
import { renderLogin } from './ui/login.js';
import { renderSides, renderRows, renderRow, renderCrates } from './ui/count.js';
import { renderSummary } from './ui/summary.js';
import { SIDES } from './data.js';
import { renderLabel } from './ui/label.js';
import { renderDrinks } from './ui/drinks.js';

let state = loadState();
let cleanup = null;
const root = document.getElementById('app');
const barTitle = document.getElementById('bar-title');
// views may pass arrays and null/false placeholders; flatten and drop them
root.append = (...nodes) => Element.prototype.append.apply(root, nodes.flat(Infinity).filter(n => n !== null && n !== undefined && n !== false));

export const getState = () => state;

export function update(fn, rerender = true) {
  state = fn(state);
  saveState(state);
  if (rerender) render();
  return state;
}
const go = hash => { location.hash = hash; };

const routes = [
  [/^$/, renderHome, ''],
  [/^login$/, renderLogin, 'Scanner-login'],
  [/^count$/, renderSides, 'Optælling'],
  [/^count\/crates$/, renderCrates, 'Trækasser og paller'],
  [/^count\/(g\d\d[ul])\/(\d+)$/, renderRow, ([id]) => SIDES.find(s => s.id === id)?.name || ''],
  [/^count\/(g\d\d[ul])$/, renderRows, ([id]) => SIDES.find(s => s.id === id)?.name || ''],
  [/^summary$/, renderSummary, 'Samlet oversigt'],
  [/^label$/, renderLabel, 'Etiketgenerator'],
  [/^drinks$/, renderDrinks, 'Drikkeliste'],
];
export function addRoute(re, fn, title) { routes.push([re, fn, title]); }

export function render() {
  const path = location.hash.replace(/^#\/?/, '');
  const hit = routes.find(([re]) => re.test(path)) || routes[0];
  const params = path.match(hit[0])?.slice(1) || [];
  const scrollY = root.dataset.path === path ? window.scrollY : 0;
  try { cleanup?.(); } catch {}
  root.replaceChildren();
  root.dataset.path = path;
  barTitle.textContent = typeof hit[2] === 'function' ? hit[2](params, state) : hit[2];
  try {
    cleanup = hit[1](root, { state, update, go, params, getState }) || null;
  } catch (err) {
    console.error(err);
    cleanup = null;
    root.replaceChildren();
    const h1 = document.createElement('h1'); h1.textContent = 'Siden kunne ikke vises';
    const a = document.createElement('a'); a.href = '#/'; a.className = 'btn'; a.textContent = 'Gå til forside';
    root.append(h1, a);
  }
  window.scrollTo(0, scrollY);
}

window.addEventListener('hashchange', render);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && root.dataset.path === 'login') render(); });
render();

if ('serviceWorker' in navigator) {
  // Når en ny version er installeret, genindlæses siden én gang, så den nye kode bruges med det samme.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}
try { navigator.storage?.persist?.(); } catch {}
