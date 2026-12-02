import { h, back, keepAwake } from './util.js';
import { LOGIN_PREFIXES } from '../data.js';
import { sanitizeNum, userCode } from '../scanlogin.js';
import { toSVG } from '../code128.js';

function codeCard(label, value, textId, emptyText) {
  const card = h('div', { class: 'code' + (value ? '' : ' empty') },
    h('p', { class: 'k' }, label),
    value ? h('div', { class: 'barcode', html: toSVG(value, { height: 96 }) }) : null,
    h('div', { class: 'v', id: textId }, value || ''),
    value ? null : h('div', { class: 'v' }, emptyText));
  return card;
}

export function renderLogin(root, { state, update }) {
  keepAwake(true);
  const L = state.login;
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Præfiks' });
  const num = h('input', { id: 'num', class: 'bignum', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '2', autocomplete: 'off', value: L.num, placeholder: '7' });
  const pass = h('input', { id: 'pass', inputmode: 'numeric', autocomplete: 'off', value: L.pass });
  const codes = h('div', {});

  const draw = () => {
    const cur = state.login;
    seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === cur.prefix)));
    const u = userCode(cur.prefix, cur.num);
    codes.replaceChildren(
      codeCard('Bruger', u, 'user-code-text', 'Skriv et nummer'),
      cur.pass ? codeCard('Adgangskode', cur.pass, 'pass-code-text') : codeCard('Adgangskode', '', 'pass-code-text', 'Ingen adgangskode'),
    );
  };
  const set = patch => { state = update(s => ({ ...s, login: { ...s.login, ...patch } }), false); draw(); };

  LOGIN_PREFIXES.forEach(p => seg.append(h('button', { type: 'button', onclick: () => set({ prefix: p }) }, p)));
  num.addEventListener('input', () => {
    const clean = sanitizeNum(num.value);
    if (clean !== num.value) num.value = clean;
    set({ num: clean });
  });
  pass.addEventListener('input', () => {
    const clean = pass.value.replace(/[^\x20-\x7e]/g, '').slice(0, 20);
    if (clean !== pass.value) pass.value = clean;
    set({ pass: clean });
  });

  root.append(
    back('#/', 'Forside'),
    h('h1', {}, 'Scanner-login'),
    seg,
    h('label', { class: 'f', for: 'num' }, 'Nummer'),
    num,
    codes,
    h('details', {}, h('summary', {}, 'Ret adgangskode'), h('label', { class: 'f', for: 'pass' }, 'Adgangskode'), pass),
  );
  draw();
  return () => keepAwake(false);
}
