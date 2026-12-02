import { LOGIN_PREFIXES, BARCODE_PREFIX } from './data.js';

export function sanitizeNum(input) {
  return String(input ?? '').replace(/\D/g, '').slice(0, 2);
}
export function userCode(prefix, num) {
  if (!LOGIN_PREFIXES.includes(prefix)) return null;
  if (!/^\d{1,2}$/.test(String(num ?? ''))) return null;
  return prefix + String(parseInt(num, 10));
}
export function labelData(kcode) {
  return BARCODE_PREFIX + kcode;
}
