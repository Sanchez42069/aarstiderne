import { loadState, saveState } from './store.js';
import { renderHome } from './ui/home.js';
import { renderLogin } from './ui/login.js';

let state = loadState();
let cleanup = null;
const root = document.getElementById('app');
const barTitle = document.getElementById('bar-title');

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
  cleanup = hit[1](root, { state, update, go, params }) || null;
  window.scrollTo(0, scrollY);
}

window.addEventListener('hashchange', render);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && root.dataset.path === 'login') render(); });
render();
