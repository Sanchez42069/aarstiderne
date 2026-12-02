import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeNum, userCode, labelData } from '../app/js/scanlogin.js';

test('user codes without leading zero', () => {
  assert.equal(userCode('SCAN', '7'), 'SCAN7');
  assert.equal(userCode('JBK', '12'), 'JBK12');
  assert.equal(userCode('VIK', '07'), 'VIK7');
  assert.equal(userCode('SCAN', '0'), 'SCAN0');
});
test('rejects empty, 3-digit and non-digit', () => {
  assert.equal(sanitizeNum('1a23'), '12');
  assert.equal(sanitizeNum('abc'), '');
  assert.equal(sanitizeNum(' 4 '), '4');
  assert.equal(userCode('SCAN', ''), null);
  assert.equal(userCode('FOO', '1'), null);
  assert.equal(userCode('SCAN', '123'), null);
});
test('label data', () => { assert.equal(labelData('K530'), '70260066K530'); });
