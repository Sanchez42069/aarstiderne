import { h, back } from './util.js';
import { SIDES, TYPES, CRATE_SIZES } from '../data.js';
import { getRow, getVal, setVal, step, setDone, progress } from '../counting.js';

const sideById = id => SIDES.find(s => s.id === id);
const fmt = v => (v === null || v === undefined) ? '–' : String(v);

export function renderSides(root, { state }) {
  const p = progress(state);
  const crateCount = Object.values(state.crates).flatMap(c => [c.eur, c.kasse]).filter(v => v !== null).length;
  root.append(
    back('#/', 'Forside'),
    h('h1', {}, 'Optælling'),
    h('p', { class: 'muted' }, `Hal 1 · ${p.done} af ${p.total} rækker færdige. Tom = ikke optalt, 0 = ingen.`),
    h('ul', { class: 'cards' },
      SIDES.map(s => {
        const b = p.bySide[s.id];
        const full = b.done === b.total;
        return h('li', {}, h('a', { href: `#/count/${s.id}`, 'aria-label': s.name },
          h('span', { class: 'dot num' + (full ? ' ok' : ''), 'aria-hidden': 'true' }, s.name.slice(5, 7)),
          h('span', { class: 't' }, s.name, h('span', { class: 's' }, `${b.done} af ${b.total} rækker`)),
          h('span', { class: 'chev', 'aria-hidden': 'true' })));
      }),
      h('li', {}, h('a', { href: '#/count/crates', 'aria-label': 'Trækasser og paller' },
        h('span', { class: 'dot num', 'aria-hidden': 'true' }, 'TK'),
        h('span', { class: 't' }, 'Trækasser og paller', h('span', { class: 's' }, `${crateCount} af 6 felter udfyldt`)),
        h('span', { class: 'chev', 'aria-hidden': 'true' }))),
    ),
  );
}

export function renderRows(root, { state, params }) {
  const side = sideById(params[0]);
  if (!side) { location.hash = '#/count'; return; }
  root.append(
    back('#/count', 'Alle gange'),
    h('h1', {}, side.name),
    h('ul', { class: 'cards rows' }, side.rows.map((r, i) => {
      const row = getRow(state, side.id, i);
      const n = TYPES.filter(t => getVal(state, side.id, i, t.id) !== null).length;
      return h('li', {}, h('a', { href: `#/count/${side.id}/${i}`, 'aria-label': r },
        h('span', { class: 'dot num' + (row.done ? ' ok' : ''), 'aria-hidden': 'true' }, row.done ? '✓' : String(i + 1)),
        h('span', { class: 't' }, r, h('span', { class: 's' }, row.done ? 'Færdig' : n ? `${n} af 6 talt` : 'Mangler')),
        h('span', { class: 'chev', 'aria-hidden': 'true' })));
    })),
  );
}

export function renderRow(root, { state, update, go, params, getState }) {
  const side = sideById(params[0]);
  const idx = Number(params[1]);
  if (!side || !(idx >= 0 && idx < side.rows.length)) { go('#/count'); return; }
  const row = getRow(state, side.id, idx);
  const [from, to] = side.rows[idx].split(' til ');

  const line = t => {
    const valBtn = v => {
      const b = h('button', { type: 'button', class: 'val' + (v > 1000 ? ' hi' : '') + (v === null ? ' none' : ''), 'aria-label': `${t.name} antal` }, fmt(v));
      b.addEventListener('click', () => edit(b));
      return b;
    };
    const edit = btn => {
      const cur = getVal(getState(), side.id, idx, t.id);
      const inp = h('input', { class: 'val-in', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '6', 'aria-label': `Antal ${t.name}`, value: cur ?? '' });
      let done = false;
      const save = () => {
        const raw = inp.value.replace(/\D/g, '').slice(0, 6);
        if (raw !== inp.value) inp.value = raw;
        update(s => setVal(s, side.id, idx, t.id, raw === '' ? null : Number(raw)), false);
      };
      const finish = () => {
        if (done) return; done = true;
        save();
        inp.replaceWith(valBtn(getVal(getState(), side.id, idx, t.id)));
      };
      inp.addEventListener('input', save);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); finish(); } });
      inp.addEventListener('blur', finish);
      btn.replaceWith(inp); inp.focus(); inp.select();
    };
    return h('div', { class: 'line' },
      h('span', { class: 'name' }, t.name),
      h('button', { type: 'button', class: 'step', 'aria-label': `Træk én fra ${t.name}`, onclick: () => update(s => step(s, side.id, idx, t.id, -1)) }, '−'),
      valBtn(getVal(state, side.id, idx, t.id)),
      h('button', { type: 'button', class: 'step', 'aria-label': `Læg én til ${t.name}`, onclick: () => update(s => step(s, side.id, idx, t.id, +1)) }, '+'));
  };

  const last = idx === side.rows.length - 1;
  const next = () => {
    update(s => setDone(s, side.id, idx, true), false);
    go(last ? `#/count/${side.id}` : `#/count/${side.id}/${idx + 1}`);
  };

  root.append(
    back(`#/count/${side.id}`, side.name),
    h('div', { class: 'sign' + (row.done ? ' done' : '') },
      h('span', { class: 'from' }, from), to ? h('span', { class: 'to' }, 'til ' + to) : null),
    h('p', { class: 'muted pos' }, `Række ${idx + 1} af ${side.rows.length}`, row.done ? h('strong', { class: 'tag-done' }, 'Færdig') : null),
    h('div', { class: 'lines' }, TYPES.map(line)),
    h('p', { class: 'muted hint' }, 'Række: fra pæl til pæl = 3 buffer- eller EUR-pallepladser.'),
    h('div', { class: 'actions' },
      h('button', { type: 'button', onclick: () => go(idx > 0 ? `#/count/${side.id}/${idx - 1}` : `#/count/${side.id}`) }, 'Forrige'),
      h('button', { type: 'button', class: 'go', onclick: next }, 'Færdig, næste')),
    row.done ? h('button', { type: 'button', class: 'undo', onclick: () => update(s => setDone(s, side.id, idx, false)) }, 'Ikke færdig') : null,
  );
}

export function renderCrates(root, { state, update }) {
  const field = (size, key, label) => {
    const id = `cr-${size.id}-${key}`;
    const v = state.crates[size.id][key];
    const inp = h('input', { id, inputmode: 'numeric', pattern: '[0-9]*', value: v ?? '', placeholder: '–', 'aria-label': label });
    inp.addEventListener('input', () => {
      const raw = inp.value.replace(/\D/g, '');
      if (raw !== inp.value) inp.value = raw;
      update(s => { const n = structuredClone(s); n.crates[size.id][key] = raw === '' ? null : Number(raw); return n; }, false);
    });
    return h('div', {}, h('label', { class: 'f', for: id }, key === 'eur' ? 'EUR-paller' : 'Trækasser'), inp);
  };
  root.append(
    back('#/count', 'Alle gange'),
    h('h1', {}, 'Trækasser og paller'),
    h('p', { class: 'muted' }, 'Skriv antal paller og kasser hver for sig. Tom = ikke optalt, 0 = ingen.'),
    ...CRATE_SIZES.map(size => h('section', { class: 'crate' },
      h('h2', {}, size.name),
      h('div', { class: 'row2' }, field(size, 'eur', `${size.name} EUR-paller`), field(size, 'kasse', `${size.name} trækasser`)))),
  );
}
