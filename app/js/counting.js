import { SIDES, TYPES, TOTAL_ROWS } from './data.js';
import { defaultState } from './store.js';

const clone = s => structuredClone(s);

export function getRow(s, sideId, rowIdx) {
  return s.counts?.[sideId]?.[rowIdx] ?? { done: false, vals: {} };
}
export function getVal(s, sideId, rowIdx, typeId) {
  const v = getRow(s, sideId, rowIdx).vals[typeId];
  return v === undefined ? null : v;
}
function withRow(s, sideId, rowIdx, fn) {
  const n = clone(s);
  n.counts[sideId] ??= {};
  const row = n.counts[sideId][rowIdx] ?? { done: false, vals: {} };
  n.counts[sideId][rowIdx] = fn(row) ?? row;
  return n;
}
const norm = v => (v === null || v === '' || v === undefined || Number.isNaN(Number(v))) ? null : Math.max(0, Math.floor(Number(v)));

export function setVal(s, sideId, rowIdx, typeId, v) {
  return withRow(s, sideId, rowIdx, r => { r.vals[typeId] = norm(v); });
}
export function step(s, sideId, rowIdx, typeId, delta) {
  const cur = getVal(s, sideId, rowIdx, typeId);
  if (cur === null && delta < 0) return clone(s);
  return setVal(s, sideId, rowIdx, typeId, Math.max(0, (cur ?? 0) + delta));
}
export function setDone(s, sideId, rowIdx, done) {
  return withRow(s, sideId, rowIdx, r => { r.done = !!done; });
}

function allRows(s) {
  const out = [];
  for (const side of SIDES) side.rows.forEach((_, i) => out.push(getRow(s, side.id, i)));
  return out;
}
const addN = (a, b) => (b === null || b === undefined) ? a : (a ?? 0) + b;

export function progress(s) {
  const bySide = {};
  let done = 0;
  for (const side of SIDES) {
    const d = side.rows.filter((_, i) => getRow(s, side.id, i).done).length;
    bySide[side.id] = { done: d, total: side.rows.length };
    done += d;
  }
  return { done, total: TOTAL_ROWS, bySide };
}

export function eurSplit(s) {
  let fromAisles = null, fromCrates = null;
  for (const r of allRows(s)) fromAisles = addN(fromAisles, r.vals.eur);
  for (const c of Object.values(s.crates)) fromCrates = addN(fromCrates, c.eur);
  return { fromAisles, fromCrates };
}

export function totals(s) {
  const t = Object.fromEntries(TYPES.map(x => [x.id, null]));
  for (const r of allRows(s)) for (const x of TYPES) t[x.id] = addN(t[x.id], r.vals[x.id]);
  for (const size of ['lille', 'mellem', 'stor']) t[size] = addN(t[size], s.crates[size]?.kasse);
  t.eur = addN(t.eur, eurSplit(s).fromCrates);
  return t;
}

export function checks(s) {
  let doneWithoutValues = 0, over1000 = 0;
  for (const r of allRows(s)) {
    const vals = TYPES.map(x => r.vals[x.id]).filter(v => v !== null && v !== undefined);
    if (r.done && vals.length === 0) doneWithoutValues++;
    over1000 += vals.filter(v => v > 1000).length;
  }
  return { doneWithoutValues, over1000 };
}

export function resetCounts(s) {
  const d = defaultState();
  return { ...clone(s), counts: {}, crates: d.crates, other: d.other };
}
