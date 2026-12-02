import { h } from './util.js';
import { progress } from '../counting.js';

const item = (href, ic, t, s, extra) => h('li', {}, h('a', { href, 'aria-label': t },
  h('span', { class: 'ic', 'aria-hidden': 'true' }, ic),
  h('span', { class: 't' }, t, h('span', { class: 's' }, s), extra || null),
  h('span', { class: 'chev', 'aria-hidden': 'true' })));

export function renderHome(root, { state }) {
  const p = progress(state);
  const pct = Math.round((p.done / p.total) * 100);
  const drinks = state.drinks.length;
  root.append(
    h('h1', {}, 'Hal 1 · tørrevare'),
    h('ul', { class: 'menu' },
      item('#/count', '#', 'Optælling', `${p.done} af ${p.total} rækker`,
        h('span', { class: 'meter', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${pct}%` }))),
      item('#/summary', 'Σ', 'Samlet oversigt', 'Totaler, fejltjek og eksport'),
      item('#/label', 'K', 'Etiketgenerator', `${drinks} drikkevarer`),
      item('#/login', '▮▮', 'Scanner-login', 'Stregkoder til håndscanneren'),
    ),
  );
}
