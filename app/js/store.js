import { DEFAULT_DRINKS, OTHER_TYPES, CRATE_SIZES, LOCATIONS, SIDES, TYPES, LOGIN_PREFIXES, KCODE_RE, PASS_RE } from './data.js';

export const STORAGE_KEY = 'lager-app';

export function defaultState() {
  return {
    v: 1,
    counts: {},
    crates: Object.fromEntries(CRATE_SIZES.map(c => [c.id, { eur: null, kasse: null }])),
    other: Object.fromEntries(OTHER_TYPES.map(o => [o.id, null])),
    drinks: DEFAULT_DRINKS.map(d => ({ ...d })),
    label: { drink: DEFAULT_DRINKS[0].kcode, location: LOCATIONS[0], w: 100, h: 50 },
    login: { prefix: 'SCAN', num: '', pass: '0000' },
  };
}

const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const count = v => (Number.isInteger(v) && v >= 0) ? v : null;
const mm = (v, d) => (Number.isInteger(v) && v >= 20 && v <= 200) ? v : d;

function cleanCounts(raw) {
  const out = {};
  if (!isObj(raw)) return out;
  for (const side of SIDES) {
    const rows = raw[side.id];
    if (!isObj(rows)) continue;
    for (const [k, row] of Object.entries(rows)) {
      const i = Number(k);
      if (!Number.isInteger(i) || i < 0 || i >= side.rows.length || !isObj(row)) continue;
      const vals = {};
      if (isObj(row.vals)) for (const t of TYPES) if (t.id in row.vals) vals[t.id] = count(row.vals[t.id]);
      (out[side.id] ??= {})[i] = { done: row.done === true, vals };
    }
  }
  return out;
}

export function loadState(storage = globalThis.localStorage) {
  const d = defaultState();
  let saved;
  try { saved = JSON.parse(storage?.getItem(STORAGE_KEY)); } catch { return d; }
  if (!isObj(saved) || saved.v !== 1) return d;
  const crates = Object.fromEntries(Object.keys(d.crates).map(k => {
    const c = isObj(saved.crates?.[k]) ? saved.crates[k] : {};
    return [k, { eur: count(c.eur), kasse: count(c.kasse) }];
  }));
  const other = Object.fromEntries(Object.keys(d.other).map(k => [k, count(isObj(saved.other) ? saved.other[k] : null)]));
  const drinks = Array.isArray(saved.drinks)
    ? saved.drinks.filter(x => isObj(x) && typeof x.kcode === 'string' && KCODE_RE.test(x.kcode) && x.name !== null && x.name !== undefined && String(x.name).trim())
        .map(x => ({ name: String(x.name), kcode: x.kcode }))
    : d.drinks;
  const lb = isObj(saved.label) ? saved.label : {};
  const lg = isObj(saved.login) ? saved.login : {};
  return {
    v: 1,
    counts: cleanCounts(saved.counts),
    crates,
    other,
    drinks,
    label: {
      drink: typeof lb.drink === 'string' ? lb.drink : d.label.drink,
      location: LOCATIONS.includes(lb.location) ? lb.location : d.label.location,
      w: mm(lb.w, d.label.w),
      h: mm(lb.h, d.label.h),
    },
    login: {
      prefix: LOGIN_PREFIXES.includes(lg.prefix) ? lg.prefix : d.login.prefix,
      num: typeof lg.num === 'string' && /^\d{0,2}$/.test(lg.num) ? lg.num : d.login.num,
      pass: typeof lg.pass === 'string' && PASS_RE.test(lg.pass) ? lg.pass : d.login.pass,
    },
  };
}

export function saveState(s, storage = globalThis.localStorage) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* lagring fuld eller utilgængelig */ }
}
