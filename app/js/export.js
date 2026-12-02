import { TYPES, OTHER_TYPES } from './data.js';
import { totals, eurSplit } from './counting.js';

export function csvField(v) {
  const s = v === null || v === undefined ? '' : String(v);
  return /[;",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
const line = (...f) => f.map(csvField).join(';');

export function toCSV(s) {
  const t = totals(s), e = eurSplit(s);
  const rows = [
    line('Emballagetype', 'Varenummer', 'I alt'),
    ...TYPES.map(x => line(x.name, x.varenr, t[x.id])),
    '',
    line('EUR-paller fra gangene', '', e.fromAisles),
    line('EUR-paller fra trækasser', '', e.fromCrates),
    '',
    ...OTHER_TYPES.map(o => line(o.name, o.varenr, s.other[o.id])),
  ];
  return '﻿' + rows.join('\r\n');
}
