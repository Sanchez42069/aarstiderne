import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeNum, userCode, labelData } from '../app/js/scanlogin.js';

test('SCAN and VIK pad to two digits', () => {
  assert.equal(userCode('SCAN', '4'), 'SCAN04');
  assert.equal(userCode('SCAN', '04'), 'SCAN04');
  assert.equal(userCode('SCAN', '12'), 'SCAN12');
  assert.equal(userCode('VIK', '7'), 'VIK07');
  assert.equal(userCode('VIK', '0'), 'VIK00');
});
test('JBK has no leading zero', () => {
  assert.equal(userCode('JBK', '7'), 'JBK7');
  assert.equal(userCode('JBK', '07'), 'JBK7');
  assert.equal(userCode('JBK', '12'), 'JBK12');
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
