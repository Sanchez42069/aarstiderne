import { h, back } from './util.js';
import { KCODE_RE } from '../data.js';

export const normKcode = k => String(k ?? '').trim().toUpperCase();
export const validKcode = k => KCODE_RE.test(k);

export function renderDrinks(root, { state, update }) {
  let editing = null;
  const name = h('input', { id: 'd-name', autocomplete: 'off', placeholder: 'Appelsinjuice 750 ml' });
  const kcode = h('input', { id: 'd-k', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'K745' });
  const err = h('p', { class: 'err', role: 'alert' });
  const submit = h('button', { type: 'submit', class: 'primary' }, 'Tilføj');
  [name, kcode].forEach(i => i.addEventListener('input', () => { err.textContent = ''; }));

  const form = h('form', { class: 'drink-form', novalidate: true }, h('h2', {}, 'Ny drikkevare'),
    h('label', { class: 'f', for: 'd-name' }, 'Navn'), name,
    h('label', { class: 'f', for: 'd-k' }, 'K-kode'), kcode, err,
    h('div', { class: 'stack' }, submit));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const n = name.value.trim(), k = normKcode(kcode.value);
    if (!n) { err.textContent = 'Skriv et navn.'; return; }
    if (!validKcode(k)) { err.textContent = 'Kun bogstaver og tal i K-koden (A–Z, 0–9).'; return; }
    if (state.drinks.some(d => d.kcode === k && d.kcode !== editing)) { err.textContent = `K-koden ${k} findes allerede.`; return; }
    update(s => {
      const drinks = editing ? s.drinks.map(d => d.kcode === editing ? { name: n, kcode: k } : d) : [...s.drinks, { name: n, kcode: k }];
      const label = s.label.drink === editing ? { ...s.label, drink: k } : s.label;
      return { ...s, drinks, label };
    });
  });

  const remove = d => {
    if (!confirm(`Slet ${d.name} (${d.kcode}) fra listen?`)) return;
    update(s => {
      const drinks = s.drinks.filter(x => x.kcode !== d.kcode);
      const label = s.label.drink === d.kcode ? { ...s.label, drink: drinks[0]?.kcode ?? '' } : s.label;
      return { ...s, drinks, label };
    });
  };
  const edit = d => {
    editing = d.kcode; name.value = d.name; kcode.value = d.kcode;
    form.querySelector('h2').textContent = 'Ret drikkevare'; submit.textContent = 'Gem';
    name.focus();
  };

  root.append(
    back('#/label', 'Etiketgenerator'),
    h('h1', {}, 'Drikkeliste'),
    h('ul', { class: 'panel drinks' }, state.drinks.map(d => h('li', { class: 'kv' },
      h('span', {}, d.name, h('small', {}, d.kcode)),
      h('span', { class: 'acts' },
        h('button', { type: 'button', 'aria-label': `Ret ${d.name}`, onclick: () => edit(d) }, 'Ret'),
        h('button', { type: 'button', class: 'danger', 'aria-label': `Slet ${d.name}`, onclick: () => remove(d) }, 'Slet'))))),
    form,
  );
}
