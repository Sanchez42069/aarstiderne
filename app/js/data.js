export const SIDES = [
  { id: 'g08u', name: 'Gang 08 · Ulige', rows: ['08-01 til 08-09','08-13 til 08-21','08-25 til 08-41','08-51 til 08-67','08-75 til 08-89'] },
  { id: 'g09u', name: 'Gang 09 · Ulige', rows: ['09-05 til 09-09','09-13 til 09-21','09-25 til 09-33','09-37 til 09-45','09-49 til 09-57'] },
  { id: 'g09l', name: 'Gang 09 · Lige', rows: ['09-10','09-14 til 09-22','09-26 til 09-34','09-38 til 09-46','09-50 til 09-58','09-62 til 09-66','09-68 til 09-72','09-74 til 09-78','09-80 til 09-84'] },
  { id: 'g10u', name: 'Gang 10 · Ulige', rows: ['10-01 til 10-09','10-13 til 10-21','10-25 til 10-33','10-37 til 10-45','10-49 til 10-57','10-61 til 10-69','10-73 til 10-81','10-85 til 10-93','11-01 til 11-05','11-07 til 11-11'] },
  { id: 'g10l', name: 'Gang 10 · Lige', rows: ['10-00 til 10-08','10-12 til 10-20','10-24 til 10-32','10-36 til 10-44','10-48 til 10-56','10-60 til 10-68','10-72 til 10-80','10-84 til 10-92','11-00 til 11-04','11-06 til 11-10','11-12 til 11-16','11-18 til 11-22','11-24 til 11-28'] },
  { id: 'g11u', name: 'Gang 11 · Ulige', rows: ['11-29 til 11-33','11-35 til 11-39','11-41 til 11-45','11-47 til 11-51','11-53 til 11-57','11-59 til 11-63','11-65 til 11-69','11-71 til 11-75','11-77 til 11-79'] },
  { id: 'g11l', name: 'Gang 11 · Lige', rows: ['11-30 til 11-34','11-36 til 11-40','11-42 til 11-46','11-48 til 11-52','11-54 til 11-58','11-60 til 11-64','11-66 til 11-70','11-72 til 11-76'] },
];

export const TYPES = [
  { id: 'eps', name: 'EPS-kasse', varenr: '191003' },
  { id: 'eur', name: 'EUR-palle (1/1)', varenr: '193001' },
  { id: 'halfeur', name: '½ EUR-palle', varenr: '193002' },
  { id: 'stor', name: 'Stor trækasse', varenr: '196011' },
  { id: 'mellem', name: 'Mellem trækasse', varenr: '196012' },
  { id: 'lille', name: 'Lille trækasse', varenr: '196013' },
];

export const OTHER_TYPES = [
  { id: 'haandfilm', name: 'Håndfilm 45 cm Måltid', varenr: '196004' },
  { id: 'label6080', name: 'Frost/p.nr/kva. label 60x80', varenr: '196095' },
  { id: 'label6060', name: 'Frost/p.nr/kva label 60x60 Ø40', varenr: '196096' },
  { id: 'pose340', name: 'Klodsbundspose 220x120x340 mm', varenr: '196226' },
  { id: 'pose430', name: 'Klodsbundspose 220x120x430 mm', varenr: '196276' },
];

export const CRATE_SIZES = [
  { id: 'lille', name: 'Lille' },
  { id: 'mellem', name: 'Mellem' },
  { id: 'stor', name: 'Stor' },
];

export const DEFAULT_DRINKS = [
  { name: 'Pink grapefrugtsaft 50 cl', kcode: 'K532' },
  { name: 'Klementinjuice 750 ml', kcode: 'K744' },
  { name: 'Appelsinjuice 750 ml', kcode: 'K745' },
  { name: 'Æblejuice m/brud 0,75 L', kcode: 'K539' },
  { name: 'Cal Valls Lemonade 750 ml', kcode: 'K530' },
  { name: 'Æblemost, sydhavsøerne 750 ml', kcode: 'K740' },
  { name: 'Hvidvin Olcaviana Blanc', kcode: 'K527' },
];

export const LOCATIONS = ['A_BARRIT', 'A_STAMHOLM', 'A_AARHUS', 'A_HVIDOVRE'];
export const BARCODE_PREFIX = '70260066';
export const LOGIN_PREFIXES = ['SCAN', 'JBK', 'VIK'];
export const TOTAL_ROWS = SIDES.reduce((a, s) => a + s.rows.length, 0);
export const KCODE_RE = /^[A-Z0-9]{1,20}$/;
export const PASS_RE = /^[\x20-\x7e]{1,20}$/;
