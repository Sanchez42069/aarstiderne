import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SIDES, TYPES, OTHER_TYPES, DEFAULT_DRINKS, LOCATIONS, BARCODE_PREFIX, LOGIN_PREFIXES } from '../app/js/data.js';

test('59 rows split 5,5,9,10,13,9,8', () => {
  assert.deepEqual(SIDES.map(s => s.rows.length), [5,5,9,10,13,9,8]);
  assert.equal(SIDES.reduce((a,s)=>a+s.rows.length,0), 59);
  assert.deepEqual(SIDES.map(s=>s.id), ['g08u','g09u','g09l','g10u','g10l','g11u','g11l']);
  assert.equal(SIDES[0].rows[0], '08-01 til 08-09');
  assert.equal(SIDES[2].rows[0], '09-10');
});
test('types in spec order with varenr', () => {
  assert.deepEqual(TYPES.map(t=>t.varenr), ['191003','193001','193002','196011','196012','196013']);
  assert.deepEqual(TYPES.map(t=>t.id), ['eps','eur','halfeur','stor','mellem','lille']);
  assert.equal(OTHER_TYPES.length, 5);
});
test('drinks, locations, constants', () => {
  assert.equal(DEFAULT_DRINKS.length, 7);
  assert.equal(DEFAULT_DRINKS.find(d=>d.kcode==='K530').name, 'Cal Valls Lemonade 750 ml');
  assert.deepEqual(LOCATIONS, ['A_BARRIT','A_STAMHOLM','A_AARHUS','A_HVIDOVRE']);
  assert.equal(BARCODE_PREFIX, '70260066');
  assert.deepEqual(LOGIN_PREFIXES, ['SCAN','JBK','VIK']);
});
