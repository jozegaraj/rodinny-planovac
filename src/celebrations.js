// Narodeniny a meniny členov rodiny.
import MENINY from './meniny.js';
import { fromKey, rangeKeys } from './dates.js';

const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Meniny podľa slovenského kalendára: vráti 'MM-DD' alebo null.
export function namedayFor(name) {
  const first = (name || '').trim().split(/\s+/)[0];
  if (!first) return null;
  const exact = first.toLocaleLowerCase('sk');
  const loose = strip(first);
  let fallback = null;
  for (const [md, names] of Object.entries(MENINY)) {
    for (const n of names) {
      if (n.toLocaleLowerCase('sk') === exact) return md;
      if (!fallback && strip(n) === loose) fallback = md;
    }
  }
  return fallback;
}

// Meniny člena: vlastné nastavenie má prednosť pred kalendárom. 'none' = bez menín.
export function memberNameday(m) {
  if (m.nameday === 'none') return null;
  if (m.nameday) return m.nameday;
  return namedayFor(m.namedayName || m.name);
}

// Všetky mená z kalendára (na našepkávanie), zoradené podľa abecedy.
export const ALL_NAMES = [...new Set(Object.values(MENINY).flat())].sort((a, b) => a.localeCompare(b, 'sk'));

export const mdText = (md) => { const [mm, dd] = md.split('-').map(Number); return `${dd}. ${mm}.`; };
export const namesOn = (md) => MENINY[md] || [];

const ageText = (n) => (n === 1 ? '1 rok' : n >= 2 && n <= 4 ? `${n} roky` : `${n} rokov`);

// Oslavy v daných dňoch (zoznam kľúčov 'YYYY-MM-DD').
export function celebrationsIn(members, keys) {
  const out = [];
  for (const k of keys) {
    const d = fromKey(k);
    const md = k.slice(5);
    const leap = new Date(d.getFullYear(), 1, 29).getMonth() === 1;
    for (const m of members) {
      if (m.birthday) {
        const bmd = m.birthday.slice(5);
        // narodeniny 29. 2. sa v neprestupnom roku oslavujú 28. 2.
        if (bmd === md || (!leap && bmd === '02-29' && md === '02-28')) {
          const age = d.getFullYear() - Number(m.birthday.slice(0, 4));
          out.push({ key: `b_${m.id}_${k}`, kind: 'birthday', date: k, member: m, label: `Narodeniny – ${m.name}`, sub: age > 0 ? ageText(age) : '' });
        }
      }
      const nd = memberNameday(m);
      if (nd && (nd === md || (!leap && nd === '02-29' && md === '02-28'))) {
        out.push({ key: `n_${m.id}_${k}`, kind: 'nameday', date: k, member: m, label: `Meniny – ${m.name}`, sub: '' });
      }
    }
  }
  return out;
}

export const celebrationsWeek = (members, start) => celebrationsIn(members, rangeKeys(start, 7));
