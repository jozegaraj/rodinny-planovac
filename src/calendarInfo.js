// Spoločné pre aplikáciu aj server: sviatky a školské prázdniny podľa krajiny rodiny.
import { holidayOn as skHoliday } from './sviatky.js';
import { schoolHolidayOn as skSchool } from './prazdniny.js';

// data = odpoveď z /sviatky ({ holidays: {k: {name, off}}, school: [{from, to, name}] }) pre krajinu ≠ SK
export function makeCal({ country = 'SK', region = '', data = null, second = null, secondData = null } = {}) {
  const foreign = country && country !== 'SK';
  const holidayOn = (k) => (foreign ? data?.holidays?.[k] || null : skHoliday(k));
  const schoolOn = (k) => {
    if (!foreign) return skSchool(k, region);
    const p = (data?.school || []).find((x) => k >= x.from && k <= x.to);
    return p ? { ...p, first: k === p.from, last: k === p.to } : null;
  };
  // druhá krajina: len informácia (bez červeného čísla)
  const secondOn = (k) => {
    if (!second || second === country) return null;
    const h = second === 'SK' ? skHoliday(k) : secondData?.holidays?.[k];
    return h && h.off ? h : null;
  };
  return { country, region, holidayOn, schoolOn, secondOn, secondFlag: flagOf(second), secondName: countryName(second, 'locative') };
}

export const flagOf = (code) => (code && /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : '');
export function countryName(code, form) {
  if (!code) return '';
  const loc = { SK: 'na Slovensku', CZ: 'v Česku', CH: 'vo Švajčiarsku', AT: 'v Rakúsku', DE: 'v Nemecku', HU: 'v Maďarsku', PL: 'v Poľsku' };
  if (form === 'locative' && loc[code]) return loc[code];
  try { const n = new Intl.DisplayNames(['sk'], { type: 'region' }).of(code); return form === 'locative' ? `(${n})` : n; } catch { return code; }
}
