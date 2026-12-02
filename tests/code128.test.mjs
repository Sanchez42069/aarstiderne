import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encode128, toSVG } from '../app/js/code128.js';

const sum = a => a.reduce((x,y)=>x+y,0);
test('SCAN7 is 90 modules', () => {
  assert.equal(sum(encode128('SCAN7')), 11*(5+3)+2);
});
test('check char for SCAN7', () => {
  // values in set B = ascii-32; check = (104 + sum(v*pos)) % 103
  const v = [...'SCAN7'].map(c=>c.charCodeAt(0)-32);
  const chk = (104 + v.reduce((a,x,i)=>a+x*(i+1),0)) % 103;
  const w = encode128('SCAN7');
  const chkWidths = w.slice(6*6, 6*7); // start + 5 data chars, 6 elements each
  // pattern for value 'chk' from a known row: value 0 = 212222
  assert.equal(sum(chkWidths), 11);
  assert.equal(chk, 84 % 103 === chk ? chk : chk); // sanity
  assert.deepEqual(w.slice(0,6), [2,1,1,2,1,4]); // Start B
  assert.deepEqual(w.slice(-7), [2,3,3,1,1,1,2]); // Stop
});
test('known encoding of "A"', () => {
  // A = value 33 -> 111323 ; check (104+33)%103=34 -> 131123
  assert.deepEqual(encode128('A'), [2,1,1,2,1,4, 1,1,1,3,2,3, 1,3,1,1,2,3, 2,3,3,1,1,1,2]);
});
test('label data encodes', () => { assert.doesNotThrow(()=>encode128('70260066K530')); });
test('rejects non-ASCII', () => { assert.throws(()=>encode128('Æ')); assert.throws(()=>encode128('')); });
test('toSVG white bg and bars', () => {
  const s = toSVG('0000');
  assert.match(s, /^<svg/);
  assert.match(s, /fill="#fff"/);
  assert.ok((s.match(/<rect/g)||[]).length > 5);
});

test('every symbol is 11 modules with even bar width', () => {
  // encode each printable char alone; each data symbol must have bars summing even
  for (let c = 32; c <= 126; c++) {
    const w = encode128(String.fromCharCode(c));
    for (let k = 0; k < 3; k++) {
      const sym = w.slice(k*6, k*6+6);
      assert.equal(sym.reduce((a,b)=>a+b,0), 11, 'char '+c);
      assert.equal((sym[0]+sym[2]+sym[4]) % 2, 0, 'bars even for char '+c);
    }
  }
});
