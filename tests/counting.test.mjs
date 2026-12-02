import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState } from '../app/js/store.js';
import { setVal, step, setDone, progress, totals, eurSplit, checks, resetCounts, getVal } from '../app/js/counting.js';

test('decrement floors', () => {
  let s = defaultState();
  s = step(s, 'g08u', 0, 'eps', -1);
  assert.equal(getVal(s, 'g08u', 0, 'eps'), null);
  s = step(s, 'g08u', 0, 'eps', +1);
  assert.equal(getVal(s, 'g08u', 0, 'eps'), 1);
  s = step(s, 'g08u', 0, 'eps', -1);
  assert.equal(getVal(s, 'g08u', 0, 'eps'), 0);
  s = step(s, 'g08u', 0, 'eps', -1);
  assert.equal(getVal(s, 'g08u', 0, 'eps'), 0);
});
test('does not mutate input', () => {
  const s = defaultState(); setVal(s, 'g08u', 0, 'eps', 5);
  assert.deepEqual(s.counts, {});
});
test('empty totals are null', () => {
  const t = totals(defaultState());
  assert.deepEqual(Object.values(t), [null,null,null,null,null,null]);
});
test('totals sum aisles, 0 counts as counted', () => {
  let s = defaultState();
  s = setVal(s, 'g08u', 0, 'eps', 3);
  s = setVal(s, 'g10l', 2, 'eps', 0);
  s = setVal(s, 'g10l', 2, 'halfeur', 0);
  const t = totals(s);
  assert.equal(t.eps, 3); assert.equal(t.halfeur, 0); assert.equal(t.eur, null);
});
test('crates add to trækasse and eur totals', () => {
  let s = defaultState();
  s = setVal(s, 'g09u', 1, 'stor', 1);
  s.crates.stor.kasse = 2;
  s.crates.lille.eur = 1; s.crates.mellem.eur = 2;
  assert.equal(totals(s).stor, 3);
  assert.deepEqual(eurSplit(s), { fromAisles: null, fromCrates: 3 });
  assert.equal(totals(s).eur, 3);
  s = setVal(s, 'g08u', 0, 'eur', 4);
  assert.equal(totals(s).eur, 7);
});
test('checks', () => {
  let s = defaultState();
  s = setDone(s, 'g08u', 0, true);
  s = setVal(s, 'g08u', 1, 'eps', 1001);
  assert.deepEqual(checks(s), { doneWithoutValues: 1, over1000: 1 });
  s = setVal(s, 'g08u', 0, 'eps', 0);
  assert.equal(checks(s).doneWithoutValues, 0);
});
test('progress', () => {
  let s = setDone(defaultState(), 'g11l', 7, true);
  const p = progress(s);
  assert.equal(p.total, 59); assert.equal(p.done, 1);
  assert.deepEqual(p.bySide.g11l, { done: 1, total: 8 });
  s = setDone(s, 'g11l', 7, false);
  assert.equal(progress(s).done, 0);
});
test('resetCounts keeps drinks and login', () => {
  let s = defaultState();
  s.drinks.push({ name: 'X', kcode: 'K1' }); s.login.num = '7';
  s = setVal(s, 'g08u', 0, 'eps', 3); s.crates.stor.eur = 1; s.other.haandfilm = 2;
  const r = resetCounts(s);
  assert.deepEqual(r.counts, {}); assert.equal(r.crates.stor.eur, null); assert.equal(r.other.haandfilm, null);
  assert.equal(r.drinks.length, 8); assert.equal(r.login.num, '7');
});
