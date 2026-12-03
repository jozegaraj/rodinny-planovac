// Večerný prehľad: krátke vygenerované zhrnutie zajtrajška z pravidiel a pripravených viet.
// Vety sa striedajú (výber podľa dátumu a člena), aby sa správa neopakovala každý večer rovnako.
import { weekday, addDays } from '../../src/dates.js';
import { holidayOn } from '../../src/sviatky.js';
import { schoolHolidayOn } from '../../src/prazdniny.js';
import { DEFAULT_TYPES } from '../../src/eventTypes.js';

const firstName = (m) => (m?.name || '').split(' ')[0];
const listNames = (arr) => (arr.length <= 1 ? arr.join('') : `${arr.slice(0, -1).join(', ')} a ${arr.at(-1)}`);
const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const numWord = (n) => ['nula', 'jedna', 'dve', 'tri', 'štyri', 'päť'][n] || String(n);
const short = (hm) => (hm || '').replace(/^0(\d)/, '$1');
const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
const pick = (arr, seed) => arr.at(seed % arr.length);

// odkaz na celý prehľad – tiež sa strieda
const CTA = [
  'Viac v prehľade zajtrajšieho dňa.',
  'Celý deň nájdete po ťuknutí.',
  'Podrobnosti ukáže prehľad zajtrajška.',
  'Ťuknite a pozrite sa, čo všetko vás čaká.',
  'Kto, kde a kedy – všetko v aplikácii.',
  'Celý plán je pripravený v kalendári.',
];

const CTA_EMPTY = [
  'Ak pribudne niečo nové, nájdete to v kalendári.',
  'Kalendár je pripravený na nové plány.',
];

/**
 * Zostaví { title, body } pre zajtrajšok.
 * ev: výskyty udalostí na zajtra (už vyfiltrované pre čitateľa), tasks: úlohy na zajtra,
 * cels: oslavy [{name, kind:'birthday'|'nameday'}], members: {id: m}, readerId, tomorrow 'YYYY-MM-DD'
 * Vráti null, ak niet o čom písať.
 */
export function generateDigest({ ev, tasks, cels, members, readerId, tomorrow, region, cal, types }) {
  // špeciálne vety len pre nezmenené predvolené typy; ostatné typy všeobecne
  const std = (id) => !types || (types.find((t) => t.id === id)?.label === DEFAULT_TYPES.find((t) => t.id === id)?.label);
  const holOf = cal?.holidayOn || ((k) => holidayOn(k));
  const offWord = !cal || cal.country === 'SK' ? 'deň pracovného pokoja' : 'deň voľna';
  const schOf = cal?.schoolOn || ((k) => schoolHolidayOn(k, region));
  const seed = hash(`${tomorrow}|${readerId}`);
  const facts = []; // { p: priorita, t: [nadpisy], b: [vety do textu] }
  const timed = ev.filter((o) => !o.allDay && o.start && !(o.span && o.span.index > 1));
  const hol = holOf(tomorrow);
  const wd = weekday(tomorrow);
  const total = ev.length + tasks.length;

  // sviatok / víkend
  if (hol?.off) facts.push({ p: 90, t: ['Zajtra je sviatok', 'Zajtra sa oddychuje – je sviatok'], b: [`${hol.name} – ${offWord}.`, `Zajtra je ${hol.name}, deň voľna.`] });
  else if (hol) facts.push({ p: 30, t: ['Zajtra je štátny sviatok'], b: [`${hol.name} (pracovný deň).`] });

  // školské prázdniny (podľa kraja rodiny)
  const sch = schOf(tomorrow);
  // koniec prázdnin: posledný deň prázdnin bol v posledných 3 dňoch (cez víkend) a zajtra je pracovný deň
  const schEnded = [1, 2, 3].map((i) => schOf(addDays(tomorrow, -i))).find((x) => x?.last);
  const skName = /prázdniny/i.test(sch?.name || '');
  if (sch?.first) facts.push({ p: 92, t: skName ? [`Zajtra začínajú ${sch.name.toLowerCase()} 🎒`, `Od zajtra ${sch.name.toLowerCase()} 🎒`] : ['Od zajtra školské prázdniny 🎒', 'Zajtra začínajú prázdniny 🎒'], b: [`${sch.name}${skName ? ' potrvajú' : ':'} do ${Number(sch.to.slice(8))}. ${Number(sch.to.slice(5, 7))}.`, sch.from === sch.to ? 'Deti majú zajtra voľno.' : `Voľno do ${Number(sch.to.slice(8))}. ${Number(sch.to.slice(5, 7))}.`] });
  else if (schEnded && !sch && wd <= 4 && !hol?.off) facts.push({ p: 85, t: ['Zajtra sa ide opäť do školy', 'Koniec prázdnin, zajtra škola'], b: ['Prázdniny sa skončili – pripravte tašky do školy.', 'Zajtra je opäť vyučovanie.'] });

  // oslavy
  const bd = cels.filter((c) => c.kind === 'birthday').map((c) => c.name);
  const nd = cels.filter((c) => c.kind === 'nameday').map((c) => c.name);
  if (bd.length) facts.push({ p: 95, t: ['Zajtra sa oslavuje! 🎂', 'Zajtra sú narodeniny 🎂'], b: [`Narodeniny má ${listNames(bd)} 🎂`, `${listNames(bd)} ${bd.length > 1 ? 'oslavujú' : 'oslavuje'} narodeniny 🎂`] });
  if (nd.length) facts.push({ p: 80, t: ['Zajtra sa oslavuje 🎉', 'Zajtra sú meniny 🎉'], b: [`Meniny má ${listNames(nd)} 🎉`, `Nezabudnite: meniny má ${listNames(nd)} 🎉`] });

  // prázdny deň
  if (!total) {
    if (!facts.length) return null; // niet čo hlásiť
    if (schEnded && !sch) facts.push({ p: 10, t: [], b: ['Inak je kalendár prázdny.'] }); else
    facts.push({ p: 10, t: ['Zajtra máte voľno'], b: ['V kalendári nič nie je – ideálny deň nič neplánovať.', 'Žiadne povinnosti, len voľný čas.'] });
  }

  // prekrývajúce sa udalosti jedného člena
  const clash = [];
  for (let i = 0; i < timed.length; i++) for (let j = i + 1; j < timed.length; j++) {
    const a = timed[i], b = timed[j];
    if (!a.end || !b.end || a.end < a.start || b.end < b.start) continue;
    const both = (a.assignees || []).filter((x) => (b.assignees || []).includes(x));
    if (both.length && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end)) clash.push({ who: firstName(members[both[0]]), at: short(a.start > b.start ? a.start : b.start) });
  }
  if (clash.length) facts.push({ p: 100, t: ['Pozor, zajtra sa niečo prekrýva', 'Zajtra treba vyriešiť kolíziu'], b: [`O ${clash[0].at} má ${clash[0].who} dve veci naraz.`, `${clash[0].who} má o ${clash[0].at} prekrývajúce sa udalosti.`] });

  // skoré ráno
  const first = timed.map((o) => o.start).sort()[0];
  if (first && first < '08:00') facts.push({ p: 70, t: ['Zajtra skoro vstávať', 'Zajtra sa začína zavčasu', 'Budík si nastavte skôr'], b: [`Prvá vec už o ${short(first)}.`, `Deň sa začína o ${short(first)}.`] });

  // rozloženie dňa
  const morning = timed.filter((o) => o.start < '12:00').length;
  const afternoon = timed.filter((o) => o.start >= '12:00' && o.start < '18:00').length;
  const evening = timed.filter((o) => o.start >= '18:00').length;
  if (total >= 5) facts.push({ p: 60, t: ['Zajtra vás čaká nabitý deň', 'Zajtra bude rušno', 'Zajtrajšok bude akčný'], b: [`V pláne je ${total} ${plural(total, 'vec', 'veci', 'vecí')}.`, `Spolu ${total} ${plural(total, 'udalosť či úloha', 'udalosti a úlohy', 'udalostí a úloh')}.`] });
  else if (afternoon >= 3) facts.push({ p: 55, t: ['Zajtra nabité popoludnie', 'Zajtra rušné poobedie'], b: [`Poobede ${numWord(afternoon)} ${plural(afternoon, 'vec', 'veci', 'vecí')} za sebou.`] });
  else if (total === 1) facts.push({ p: 20, t: ['Zajtra pokojný deň', 'Zajtra v pohode'], b: ['V pláne je len jedna vec.', 'Čaká vás iba jedna povinnosť.'] });
  else if (total > 1 && morning === 0 && afternoon + evening > 0) facts.push({ p: 15, t: ['Zajtra voľné dopoludnie'], b: ['Program sa začína až poobede.', 'Ráno je voľné, veci prídu poobede.'] });
  else if (total > 1) facts.push({ p: 12, t: ['Zajtra bežný deň', 'Zajtra zvládnuteľný deň'], b: [`V pláne ${numWord(total)} ${plural(total, 'vec', 'veci', 'vecí')}.`] });

  // typy udalostí
  const kruzky = std('kruzok') ? ev.filter((o) => o.type === 'kruzok').length : 0;
  if (kruzky >= 2) facts.push({ p: 40, t: ['Zajtra krúžkový deň', 'Zajtra je deň krúžkov'], b: [`${numWord(kruzky).replace(/^./, (c) => c.toUpperCase())} ${plural(kruzky, 'krúžok', 'krúžky', 'krúžkov')} v pláne.`, 'Pripravte tašky na krúžky.'] });
  else if (kruzky === 1) facts.push({ p: 18, t: [], b: ['Nechýba ani krúžok.', 'Ide sa aj na krúžok.'] });
  const praca = std('praca') ? ev.filter((o) => o.type === 'praca') : [];
  if (praca.length) { const who = [...new Set(praca.flatMap((o) => o.assignees || []).map((id) => firstName(members[id])))]; facts.push({ p: 16, t: [], b: [`${listNames(who)} ${who.length > 1 ? 'majú' : 'má'} zajtra aj prácu.`, `V pláne je aj práca (${listNames(who)}).`] }); }
  if (types) {
    const counts = {};
    for (const o of ev) if (o.type !== 'ine' && !(std(o.type) && ['kruzok', 'lekar', 'praca'].includes(o.type))) counts[o.type] = (counts[o.type] || 0) + 1;
    const parts = Object.entries(counts).map(([id, n]) => { const t = types.find((x) => x.id === id); return t ? `${t.label}${n > 1 ? ` (${n})` : ''}` : null; }).filter(Boolean);
    if (parts.length) facts.push({ p: 17, t: [], b: [`V pláne aj: ${parts.join(', ')}.`] });
  }
  if (std('lekar') && ev.some((o) => o.type === 'lekar')) facts.push({ p: 50, t: ['Zajtra aj k lekárovi'], b: ['Ide sa aj k lekárovi – nezabudnite kartičku poistenca.', 'V pláne je návšteva lekára.'] });

  // nočná / viacdňové
  const night = ev.find((o) => !o.allDay && o.start && o.end && o.end < o.start);
  if (night) { const who = firstName(members[(night.assignees || [])[0]]); facts.push({ p: 45, t: [`${who} ide zajtra na nočnú`], b: [`${who} má zajtra nočnú (${short(night.start)}–${short(night.end)}).`] }); }
  const ongoing = ev.find((o) => o.span && o.span.index > 1);
  if (ongoing) facts.push({ p: 25, t: [], b: [`Pokračuje ${ongoing.title} (deň ${ongoing.span.index} z ${ongoing.span.total}).`] });

  // úlohy
  if (tasks.length) facts.push({ p: 14, t: [], b: [`A ${plural(tasks.length, 'jedna úloha', `${numWord(tasks.length)} úlohy`, `${tasks.length} úloh`)} na odškrtnutie.`, `Na zozname ${plural(tasks.length, 'je jedna úloha', `sú ${numWord(tasks.length)} úlohy`, `je ${tasks.length} úloh`)}.`] });

  // piatok
  if (wd === 4 && !hol?.off) facts.push({ p: 8, t: [], b: ['Potom už víkend!', 'A potom víkend.'] });

  facts.sort((a, b) => b.p - a.p);
  const head = facts.find((f) => f.t.length) || { t: ['Zajtrajší deň'] };
  const rest = facts.filter((f) => f !== head).slice(0, 2);
  const title = pick(head.t, seed);
  const body = [head.b?.length ? pick(head.b, seed >> 3) : null, ...rest.map((f, i) => pick(f.b, seed >> (5 + i)))]
    .filter(Boolean).slice(0, 2).join(' ');
  return { title, body: `${body}\n${pick(total ? CTA : CTA_EMPTY, seed >> 11)}`.trim() };
}
