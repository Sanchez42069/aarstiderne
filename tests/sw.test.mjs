import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const APP = new URL('../app/', import.meta.url).pathname;
const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [relative(APP, join(d, f))]);

test('service worker precaches every app file', () => {
  const src = readFileSync(join(APP, 'sw.js'), 'utf8');
  const list = JSON.parse(src.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  const files = walk(APP).filter(f => f !== 'sw.js').map(f => './' + f.split('\\').join('/'));
  assert.deepEqual([...list].filter(f => f !== './').sort(), files.sort());
  assert.ok(list.includes('./'));
});
