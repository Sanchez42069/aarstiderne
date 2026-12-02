import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState } from '../app/js/store.js';
import { setVal } from '../app/js/counting.js';
import { toCSV, csvField } from '../app/js/export.js';

test('empty state layout', () => {
  const lines = toCSV(defaultState()).split('\r\n');
  assert.ok(lines[0].startsWith('﻿'));
  assert.equal(lines[0], '﻿Emballagetype;Varenummer;I alt');
  assert.equal(lines[1], 'EPS-kasse;191003;');
  assert.equal(lines[6], 'Lille trækasse;196013;');
  assert.equal(lines[7], '');
  assert.equal(lines[8], 'EUR-paller fra gangene;;');
  assert.equal(lines[9], 'EUR-paller fra trækasser;;');
  assert.equal(lines[10], '');
  assert.equal(lines[11], 'Håndfilm 45 cm Måltid;196004;');
  assert.equal(lines.length, 16);
});
test('zero is written as 0', () => {
  let s = setVal(defaultState(), 'g08u', 0, 'eps', 0);
  s.other.pose430 = 12;
  const csv = toCSV(s);
  assert.match(csv, /EPS-kasse;191003;0\r\n/);
  assert.match(csv, /Klodsbundspose 220x120x430 mm;196276;12/);
});
test('quotes commas', () => {
  assert.equal(csvField('a;b'), '"a;b"');
  assert.equal(csvField('say "hi"'), '"say ""hi"""');
  assert.equal(csvField('a,b'), '"a,b"');
  assert.equal(csvField('plain'), 'plain');
});
