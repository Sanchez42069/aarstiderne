import { h, back, share, today } from './util.js';
import { LOCATIONS } from '../data.js';
import { labelData } from '../scanlogin.js';
import { toSVG, encode128 } from '../code128.js';

let sizeOpen = false;
const clampMM = (v, d) => { const n = Math.round(Number(v)); return n >= 20 && n <= 200 ? n : d; };

export function currentDrink(state) {
  return state.drinks.find(d => d.kcode === state.label.drink) || state.drinks[0] || null;
}

function setPageSize(w, h) {
  let el = document.getElementById('page-size');
  if (!el) { el = document.createElement('style'); el.id = 'page-size'; document.head.append(el); }
  el.textContent = `@page{size:${w}mm ${h}mm;margin:0}@media print{.label{width:${w}mm!important;height:${h}mm!important;padding:${(h*0.06).toFixed(1)}mm ${(w*0.04).toFixed(1)}mm!important}.lb-code svg{height:${(h*0.42).toFixed(1)}mm!important;width:100%!important;aspect-ratio:auto!important}.lb-k{font-size:${(h*0.15).toFixed(1)}mm!important}.lb-name{font-size:${(h*0.075).toFixed(1)}mm!important}.lb-foot{font-size:${(h*0.07).toFixed(1)}mm!important}}`;
}

function drawCanvas(drink, location, date, w, hmm) {
  const pxmm = 12; // ~300 dpi
  const c = document.createElement('canvas');
  c.width = w * pxmm; c.height = hmm * pxmm;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#000';
  const pad = 4 * pxmm;
  const widths = encode128(labelData(drink.kcode));
  const modules = widths.reduce((a, b) => a + b, 0);
  const mod = Math.max(1, Math.floor((c.width - pad * 2) / modules));
  let x = Math.round((c.width - modules * mod) / 2);
  const bh = c.height * 0.38;
  widths.forEach((wd, i) => { if (i % 2 === 0) g.fillRect(x, pad, wd * mod, bh); x += wd * mod; });
  const font = (px, wt = 700) => `${wt} ${px}px -apple-system, Helvetica, Arial, sans-serif`;
  let y = pad + bh + c.height * 0.14;
  g.font = font(c.height * 0.14); g.textAlign = 'center'; g.fillText(drink.kcode, c.width / 2, y);
  y += c.height * 0.12;
  g.font = font(c.height * 0.075, 500); g.fillText(drink.name, c.width / 2, y, c.width - pad * 2);
  g.font = font(c.height * 0.07, 600);
  g.textAlign = 'left'; g.fillText(date, pad, c.height - pad * 0.8);
  g.textAlign = 'right'; g.fillText(location, c.width - pad, c.height - pad * 0.8);
  return c;
}

export function renderLabel(root, { state, update, getState }) {
  const drink = currentDrink(state);
  const L = state.label;
  const w = clampMM(L.w, 100), hh = clampMM(L.h, 50);
  setPageSize(w, hh);

  const sel = h('select', { id: 'drink', onchange: e => update(s => ({ ...s, label: { ...s.label, drink: e.target.value } })) },
    state.drinks.map(d => h('option', { value: d.kcode, selected: drink && d.kcode === drink.kcode }, `${d.name} – ${d.kcode}`)));
  const loc = h('select', { id: 'loc', onchange: e => update(s => ({ ...s, label: { ...s.label, location: e.target.value } })) },
    LOCATIONS.map(l => h('option', { value: l, selected: l === L.location }, l)));
  const size = (key, label, d) => {
    const inp = h('input', { id: 'sz-' + key, inputmode: 'numeric', value: L[key] });
    inp.addEventListener('change', () => update(s => ({ ...s, label: { ...s.label, [key]: clampMM(inp.value, d) } })));
    return h('div', {}, h('label', { class: 'f', for: 'sz-' + key }, label), inp);
  };

  const date = today();
  const label = drink
    ? h('div', { class: 'label', style: `aspect-ratio:${w}/${hh};max-width:${w * 3.78}px;--r:${(hh / w).toFixed(4)}` },
        h('div', { class: 'lb-code', html: toSVG(labelData(drink.kcode), { height: 60 }) }),
        h('div', { class: 'lb-k' }, drink.kcode),
        h('div', { class: 'lb-name' }, drink.name),
        h('div', { class: 'lb-foot' }, h('span', {}, date), h('span', {}, L.location)))
    : h('p', { class: 'muted' }, 'Drikkelisten er tom. Tilføj en drikkevare først.');

  const shareImg = () => {
    const d = currentDrink(getState()); if (!d) return;
    const c = drawCanvas(d, getState().label.location, date, w, hh);
    c.toBlob(b => share(new File([b], `etiket-${d.kcode}.png`, { type: 'image/png' })), 'image/png');
  };

  root.append(
    back('#/', 'Forside'),
    h('h1', {}, 'Etiketgenerator'),
    h('label', { class: 'f', for: 'drink' }, 'Drikkevare'), sel,
    h('label', { class: 'f', for: 'loc' }, 'Lokation'), loc,
    h('div', { class: 'preview' }, label),
    drink ? h('div', { class: 'stack' },
      h('button', { type: 'button', class: 'primary', onclick: () => window.print() }, 'Print'),
      h('button', { type: 'button', onclick: shareImg }, 'Del som billede')) : null,
    h('details', { open: sizeOpen, ontoggle: e => { sizeOpen = e.target.open; } }, h('summary', {}, `Etiketstørrelse (${w} × ${hh} mm)`),
      h('div', { class: 'row2' }, size('w', 'Bredde, mm', 100), size('h', 'Højde, mm', 50))),
    h('p', {}, h('a', { href: '#/drinks', class: 'btn' }, 'Rediger drikkeliste')),
  );
}
