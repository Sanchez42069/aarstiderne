import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, loadState, saveState } from '../app/js/store.js';

const mem = (init) => { const m = new Map(init ? [['lager-app', init]] : []); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k,v) => m.set(k,String(v)) }; };

test('defaults', () => {
  const s = defaultState();
  assert.equal(s.v, 1);
  assert.equal(s.drinks.length, 7);
  assert.deepEqual(s.login, { prefix: 'SCAN', num: '', pass: '0000' });
  assert.deepEqual(s.label, { drink: 'K532', location: 'A_BARRIT', w: 100, h: 50 });
  assert.equal(s.crates.stor.kasse, null);
  assert.equal(s.other.haandfilm, null);
});
test('loads defaults on corrupt JSON', () => { assert.deepEqual(loadState(mem('{bad')), defaultState()); });
test('loads defaults when empty', () => { assert.deepEqual(loadState(mem()), defaultState()); });
test('unknown version gives defaults', () => { assert.deepEqual(loadState(mem(JSON.stringify({ v: 99, login: { prefix: 'VIK' } }))), defaultState()); });
test('round trip keeps login and counts', () => {
  const st = mem(); const s = defaultState();
  s.login = { prefix: 'JBK', num: '7', pass: '1234' };
  s.counts = { g08u: { 0: { done: true, vals: { eps: 3 } } } };
  saveState(s, st);
  const back = loadState(st);
  assert.deepEqual(back.login, s.login);
  assert.equal(back.counts.g08u[0].vals.eps, 3);
});
test('partial saved data merges over defaults', () => {
  const back = loadState(mem(JSON.stringify({ v: 1, login: { prefix: 'VIK', num: '3' } })));
  assert.equal(back.login.pass, '0000');
  assert.equal(back.login.prefix, 'VIK');
  assert.equal(back.drinks.length, 7);
});

test('sanitizes damaged nested data', () => {
  const bad = { v: 1,
    counts: { g08u: { 0: { done: true }, 1: { done: 'x', vals: { eps: -3, eur: 'abc', stor: 4, nope: 5 } }, 2: 'junk' }, zzz: { 0: { vals: { eps: 1 } } } },
    drinks: [{ name: 'Ok', kcode: 'K1' }, { name: 'Bad', kcode: 'Kø' }, { name: 5, kcode: 'K2' }, null],
    login: { prefix: 'XXX', num: 'abc', pass: 'pøl' },
    label: { w: 'huge', h: 5 },
    crates: { stor: { eur: -1, kasse: 'x' } },
    other: { haandfilm: 'x', pose430: 3 } };
  const s = loadState(mem(JSON.stringify(bad)));
  assert.deepEqual(s.counts, { g08u: { 0: { done: true, vals: {} }, 1: { done: false, vals: { eps: null, eur: null, stor: 4 } } } });
  assert.deepEqual(s.drinks, [{ name: 'Ok', kcode: 'K1' }, { name: '5', kcode: 'K2' }]);
  assert.deepEqual(s.login, { prefix: 'SCAN', num: '', pass: '0000' });
  assert.equal(s.label.w, 100); assert.equal(s.label.h, 50);
  assert.deepEqual(s.crates.stor, { eur: null, kasse: null });
  assert.equal(s.other.haandfilm, null); assert.equal(s.other.pose430, 3);
});
