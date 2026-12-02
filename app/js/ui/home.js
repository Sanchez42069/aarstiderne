import { h } from './util.js';
import { progress } from '../counting.js';

const ICONS = {
  count: '<path d="M5 6h14M5 12h14M5 18h9"/>',
  summary: '<path d="M5 19V11M12 19V5M19 19v-6"/>',
  label: '<path d="M4 4h9l7 7-9 9-7-7z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
  login: '<path d="M4 5v14M7 5v14M10 5v14M14 5v14M16 5v14M20 5v14"/>',
};
const icon = name => h('span', { class: 'dot', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>` });

const item = (href, ic, t, s, extra) => h('li', {}, h('a', { href, 'aria-label': t },
  icon(ic),
  h('span', { class: 't' }, t, s ? h('span', { class: 's' }, s) : null, extra || null),
  h('span', { class: 'chev', 'aria-hidden': 'true' })));

export function renderHome(root, { state }) {
  const p = progress(state);
  const pct = Math.round((p.done / p.total) * 100);
  root.append(
    h('ul', { class: 'cards' },
      item('#/count', 'count', 'Optælling', `Hal 1 · ${p.done} af ${p.total} rækker`,
        h('span', { class: 'meter', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${pct}%` }))),
      item('#/summary', 'summary', 'Samlet oversigt', 'Totaler, fejltjek og eksport'),
      item('#/label', 'label', 'Etiketgenerator', `${state.drinks.length} drikkevarer`),
      item('#/login', 'login', 'Scanner-login', 'Stregkoder til håndscanneren'),
    ),
  );
}
