// Školské prázdniny (ZŠ a SŠ) podľa MŠVVaM SR – Príloha 1, termíny 2026/2027 a 2027/2028
// https://www.minedu.sk/priloha-1-terminy-skolskych-prazdnin-20262027-a-20272028/
// Netýka sa materských škôl. Nový školský rok treba doplniť, keď ho ministerstvo zverejní (do 31. mája).

export const KRAJE = [
  ['BA', 'Bratislavský'], ['TT', 'Trnavský'], ['NR', 'Nitriansky'], ['TN', 'Trenčiansky'],
  ['ZA', 'Žilinský'], ['BB', 'Banskobystrický'], ['PO', 'Prešovský'], ['KE', 'Košický'],
];

const ZAPAD = ['BA', 'NR', 'TT'], STRED = ['BB', 'ZA', 'TN'], VYCHOD = ['KE', 'PO'];

// kraje: null = celé Slovensko
const PRAZDNINY = [
  // 2026/2027
  { from: '2026-10-29', to: '2026-10-30', name: 'Jesenné prázdniny', kraje: null },
  { from: '2026-12-23', to: '2027-01-07', name: 'Vianočné prázdniny', kraje: null },
  { from: '2027-02-01', to: '2027-02-01', name: 'Polročné prázdniny', kraje: null },
  { from: '2027-02-15', to: '2027-02-19', name: 'Jarné prázdniny', kraje: STRED },
  { from: '2027-02-22', to: '2027-02-26', name: 'Jarné prázdniny', kraje: VYCHOD },
  { from: '2027-03-01', to: '2027-03-05', name: 'Jarné prázdniny', kraje: ZAPAD },
  { from: '2027-03-25', to: '2027-03-30', name: 'Veľkonočné prázdniny', kraje: null },
  { from: '2027-07-01', to: '2027-08-31', name: 'Letné prázdniny', kraje: null },
  // 2027/2028
  { from: '2027-10-28', to: '2027-10-29', name: 'Jesenné prázdniny', kraje: null },
  { from: '2027-12-23', to: '2028-01-07', name: 'Vianočné prázdniny', kraje: null },
  { from: '2028-02-04', to: '2028-02-04', name: 'Polročné prázdniny', kraje: null },
  { from: '2028-02-21', to: '2028-02-25', name: 'Jarné prázdniny', kraje: VYCHOD },
  { from: '2028-02-28', to: '2028-03-03', name: 'Jarné prázdniny', kraje: ZAPAD },
  { from: '2028-03-06', to: '2028-03-10', name: 'Jarné prázdniny', kraje: STRED },
  { from: '2028-04-13', to: '2028-04-18', name: 'Veľkonočné prázdniny', kraje: null },
  { from: '2028-07-03', to: '2028-09-01', name: 'Letné prázdniny', kraje: null },
];

// 'YYYY-MM-DD' + kraj -> { name, from, to, first, last } | null (bez kraja sa prázdniny neukazujú)
export function schoolHolidayOn(k, kraj) {
  if (!kraj) return null;
  const p = PRAZDNINY.find((x) => k >= x.from && k <= x.to && (!x.kraje || x.kraje.includes(kraj)));
  return p ? { ...p, first: k === p.from, last: k === p.to } : null;
}
