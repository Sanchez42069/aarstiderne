import { LOGIN_PREFIXES, BARCODE_PREFIX } from './data.js';

export function sanitizeNum(input) {
  return String(input ?? '').replace(/\D/g, '').slice(0, 2);
}
// SCAN og VIK bruger altid to cifre (SCAN04); JBK bruger intet foranstillet nul (JBK7)
const PAD2 = ['SCAN', 'VIK'];

export function userCode(prefix, num) {
  if (!LOGIN_PREFIXES.includes(prefix)) return null;
  if (!/^\d{1,2}$/.test(String(num ?? ''))) return null;
  const n = String(parseInt(num, 10));
  return prefix + (PAD2.includes(prefix) ? n.padStart(2, '0') : n);
}
export function labelData(kcode) {
  return BARCODE_PREFIX + kcode;
}
