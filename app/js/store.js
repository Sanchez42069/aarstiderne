import { DEFAULT_DRINKS, OTHER_TYPES, CRATE_SIZES, LOCATIONS } from './data.js';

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

const isObj = x => x && typeof x === 'object' && !Array.isArray(x);

export function loadState(storage = globalThis.localStorage) {
  const d = defaultState();
  let saved;
  try { saved = JSON.parse(storage?.getItem(STORAGE_KEY)); } catch { return d; }
  if (!isObj(saved) || saved.v !== 1) return d;
  return {
    v: 1,
    counts: isObj(saved.counts) ? saved.counts : d.counts,
    crates: Object.fromEntries(Object.keys(d.crates).map(k => [k, { ...d.crates[k], ...(isObj(saved.crates?.[k]) ? saved.crates[k] : {}) }])),
    other: { ...d.other, ...(isObj(saved.other) ? saved.other : {}) },
    drinks: Array.isArray(saved.drinks) ? saved.drinks.filter(x => isObj(x) && typeof x.kcode === 'string') : d.drinks,
    label: { ...d.label, ...(isObj(saved.label) ? saved.label : {}) },
    login: { ...d.login, ...(isObj(saved.login) ? saved.login : {}) },
  };
}

export function saveState(s, storage = globalThis.localStorage) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* lagring fuld eller utilgængelig */ }
}
