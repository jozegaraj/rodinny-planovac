// Štátne sviatky a dni pracovného pokoja v SR podľa zákona č. 241/1993 Z. z.
// (overené na slov-lex.sk, znenie účinné od 29. 10. 2026)
// Pri zmene zákona treba upraviť zoznamy nižšie, najmä NOT_OFF_IN_YEAR.

const pad = (n) => String(n).padStart(2, '0');

// Pevné dátumy: [MM-DD, názov, je deň pracovného pokoja]
const FIXED = [
  ['01-01', 'Deň vzniku Slovenskej republiky', true],
  ['01-06', 'Zjavenie Pána (Traja králi)', true],
  ['05-01', 'Sviatok práce', true],
  ['05-08', 'Deň víťazstva nad fašizmom', true],
  ['07-05', 'Sviatok svätého Cyrila a Metoda', true],
  ['08-29', 'Výročie Slovenského národného povstania', true],
  ['09-01', 'Deň Ústavy Slovenskej republiky', false], // § 2 ods. 3
  ['09-15', 'Sedembolestná Panna Mária', true],
  ['10-28', 'Deň vzniku samostatného česko-slovenského štátu', false], // § 2 ods. 3
  ['11-01', 'Sviatok Všetkých svätých', true],
  ['11-17', 'Deň boja za slobodu a demokraciu', false], // § 2 ods. 3
  ['12-24', 'Štedrý deň', true],
  ['12-25', 'Prvý sviatok vianočný', true],
  ['12-26', 'Druhý sviatok vianočný', true],
];

// Prechodné ustanovenia: v daných rokoch tieto sviatky nie sú dňami pracovného pokoja
const NOT_OFF_IN_YEAR = {
  2026: ['05-08', '09-15'], // § 4b
};

// Veľkonočná nedeľa (gregoriánsky kalendár)
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}

const cache = new Map();
function yearMap(y) {
  if (cache.has(y)) return cache.get(y);
  const map = new Map();
  const notOff = NOT_OFF_IN_YEAR[y] || [];
  for (const [md, name, off] of FIXED) map.set(`${y}-${md}`, { name, off: off && !notOff.includes(md) });
  const e = easter(y);
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fri = new Date(e); fri.setDate(e.getDate() - 2);
  const mon = new Date(e); mon.setDate(e.getDate() + 1);
  map.set(key(fri), { name: 'Veľký piatok', off: true });
  map.set(key(mon), { name: 'Veľkonočný pondelok', off: true });
  cache.set(y, map);
  return map;
}

// 'YYYY-MM-DD' -> { name, off } | null
export const holidayOn = (k) => yearMap(Number(k.slice(0, 4))).get(k) || null;
export const isDayOff = (k) => Boolean(holidayOn(k)?.off);
