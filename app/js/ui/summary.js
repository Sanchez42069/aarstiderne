import { h, back, share } from './util.js';
import { TYPES, OTHER_TYPES } from '../data.js';
import { totals, eurSplit, checks, progress, resetCounts } from '../counting.js';
import { toCSV } from '../export.js';

const fmt = v => (v === null || v === undefined) ? '–' : v.toLocaleString('da-DK');

export function renderSummary(root, { state, update, getState }) {
  const t = totals(state), e = eurSplit(state), c = checks(state), p = progress(state);
  const started = p.done > 0 || Object.values(t).some(v => v !== null);
  const kv = (label, value, attrs = {}) => h('div', { class: 'kv' }, h('span', {}, label), h('strong', attrs, value));

  const other = OTHER_TYPES.map(o => {
    const id = `o-${o.id}`;
    const inp = h('input', { id, inputmode: 'numeric', pattern: '[0-9]*', value: state.other[o.id] ?? '', placeholder: '–' });
    inp.addEventListener('input', () => {
      const raw = inp.value.replace(/\D/g, '');
      if (raw !== inp.value) inp.value = raw;
      update(s => ({ ...s, other: { ...s.other, [o.id]: raw === '' ? null : Number(raw) } }), false);
    });
    return h('div', { class: 'kv in' }, h('label', { for: id }, o.name, h('small', {}, o.varenr)), inp);
  });

  const exportCsv = () => {
    const d = new Date();
    const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    share(new File([toCSV(getState())], `emballage-hal1-${stamp}.csv`, { type: 'text/csv' }));
  };
  const reset = () => {
    if (confirm('Nulstil hele optællingen? Alle tal og Færdig-markeringer slettes. Drikkeliste og scanner-login bevares.')) update(s => resetCounts(s));
  };

  root.append(
    back('#/', 'Forside'),
    h('h1', {}, 'Samlet oversigt'),
    started ? h('p', { class: 'banner' }, 'Tallene ligger kun på denne telefon. Husk at eksportere, når du er færdig.') : null,
    h('p', { class: 'muted' }, `Hal 1 · ${p.done} af ${p.total} rækker færdige`),
    h('section', { class: 'panel' },
      TYPES.map(x => kv(x.name, fmt(t[x.id]), { 'data-total': x.id }))),
    h('h2', {}, 'EUR-paller fordelt'),
    h('section', { class: 'panel' },
      kv('Fra gangene', fmt(e.fromAisles)), kv('Fra trækasser', fmt(e.fromCrates))),
    h('h2', {}, 'Øvrig emballage'),
    h('section', { class: 'panel' }, other),
    h('h2', {}, 'Fejltjek'),
    h('section', { class: 'panel' },
      kv('Færdige rækker uden tal', String(c.doneWithoutValues), { 'data-check': 'doneWithoutValues', class: c.doneWithoutValues ? 'flag' : 'okv' }),
      kv('Tal over 1.000 (tjek dem)', String(c.over1000), { 'data-check': 'over1000', class: c.over1000 ? 'flag' : 'okv' })),
    h('div', { class: 'stack' },
      h('button', { type: 'button', class: 'primary', onclick: exportCsv }, 'Eksportér (CSV)'),
      h('button', { type: 'button', class: 'danger', onclick: reset }, 'Nulstil optælling')),
  );
}
