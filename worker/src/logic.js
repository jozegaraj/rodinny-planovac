// Výpočet, komu a čo poslať. Čisté funkcie bez siete – dajú sa testovať.
import { expandEvents, addDays, weekday, diffDays, DAY_LONG } from '../../src/dates.js';
import { celebrationsIn } from '../../src/celebrations.js';
import { generateDigest } from './digest.js';

export const TZ = 'Europe/Bratislava';

// Časť dátumu a času v Bratislave pre daný okamih (ms)
// Formátovač vytvoríme raz – jeho vytváranie je drahé a Cloudflare zadarmo dáva len 10 ms výpočtu na beh.
const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function local(ms) {
  const p = Object.fromEntries(FMT.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { key: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
}

// 'YYYY-MM-DD' + 'HH:MM' v Bratislave -> okamih v ms
const toMsCache = new Map();
export function toMs(key, hm) {
  const k = key + hm;
  let v = toMsCache.get(k);
  if (v === undefined) { v = toMsRaw(key, hm); if (toMsCache.size > 5000) toMsCache.clear(); toMsCache.set(k, v); }
  return v;
}
function toMsRaw(key, hm) {
  const [y, m, d] = key.split('-').map(Number);
  const [h, mi] = hm.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const l = local(guess);
  const [ly, lm, ld] = l.key.split('-').map(Number);
  const [lh, lmi] = l.hm.split(':').map(Number);
  const offset = Date.UTC(ly, lm - 1, ld, lh, lmi) - guess;
  return guess - offset;
}

const shortHm = (hm) => (hm || '').replace(/^0(\d)/, '$1');
const names = (ids, members) => ids.map((id) => members[id]?.name).filter(Boolean).join(', ');

// Ktorých členov sa týkajú upozornenia daného človeka
function relevant(scope, memberId, members) {
  if (scope === 'family') return null; // všetci
  const ids = new Set([memberId]);
  if (scope === 'kids') for (const [id, m] of Object.entries(members)) if (m.role === 'child') ids.add(id);
  return ids;
}
const touches = (assignees, set) => !set || (assignees || []).some((a) => set.has(a));

function beforeText(min) {
  if (min === 0) return 'Teraz';
  if (min < 60) return `Za ${min} minút`;
  if (min === 60) return 'Za hodinu';
  if (min < 1440) { const h = Math.floor(min / 60), m = min % 60; return m ? `Za ${h} h ${m} min` : `Za ${h} ${h < 5 ? 'hodiny' : 'hodín'}`; }
  if (min === 1440) return 'Zajtra';
  const d = Math.round(min / 1440); return `O ${d} ${d < 5 ? 'dni' : 'dní'}`;
}
const hasRemind = (x) => typeof x.remind === 'number' && x.remind >= 0;

// Úlohy s termínom v daný deň (nesplnené)
function tasksOn(tasks, key) {
  return tasks.filter((t) => {
    if ((t.completions || {})[key]) return false;
    if (!t.repeat) return t.due === key;
    if (key < t.due) return false;
    return t.repeat.freq === 'daily' || diffDays(t.due, key) % 7 === 0;
  });
}

/**
 * family: { members: {id: member}, events: [], tasks: [], notify: [{ memberId, before, digest, scope, tokens: {h: {t}} }] }
 * Vráti zoznam správ { memberId, tokens: [token], title, body, tag }.
 */
export function computeMessages(family, fromMs, nowMs) {
  const out = [];
  const today = local(nowMs).key;
  const tomorrow = addDays(today, 1);
  // dosah pripomienok: najdlhšia nastavená pripomienka (max. 30 dní)
  const maxR = Math.max(0, ...family.events.filter(hasRemind).map((e) => e.remind), ...family.tasks.filter(hasRemind).map((t) => t.remind));
  const horizon = Math.min(31, Math.ceil(maxR / 1440) + 2);
  const occ = expandEvents(family.events, addDays(today, -1), addDays(today, horizon));
  const inWindow = (t) => t > fromMs && t <= nowMs;
  // čas pripomienky počítame raz pre každý výskyt, nie pre každého člena zvlášť (šetrí výpočet)
  const dueOcc = occ.filter((o) => hasRemind(o) && !(o.span && o.span.index > 1)
    && inWindow(toMs(o.date, o.allDay || !o.start ? '08:00' : o.start) - o.remind * 60000));
  const remindTasks = family.tasks.filter((t) => hasRemind(t) && t.time);
  const dueTasks = [];
  if (remindTasks.length) for (let i = 0; i <= horizon; i++) {
    const key = addDays(today, i);
    for (const t of tasksOn(remindTasks, key)) if (inWindow(toMs(key, t.time) - t.remind * 60000)) dueTasks.push({ t, key });
  }

  for (const n of family.notify) {
    const tokens = Object.values(n.tokens || {}).map((x) => x.t).filter(Boolean);
    if (!tokens.length || !family.members[n.memberId]) continue;
    const me = family.members[n.memberId];
    const scope = me.role === 'child' ? 'mine' : n.scope || 'kids';
    const set = relevant(scope, n.memberId, family.members);

    // 1) pripomienky nastavené pri udalosti
    for (const o of dueOcc) {
      if (!touches(o.assignees, set)) continue;
      const who = names(o.assignees, family.members);
      const time = o.allDay || !o.start ? 'celý deň' : o.end && !o.span ? `${shortHm(o.start)}–${shortHm(o.end)}` : shortHm(o.start);
      const when = o.remind >= 1440 ? `${DAY_LONG[weekday(o.date)]} ${Number(o.date.slice(8))}. ${Number(o.date.slice(5, 7))}. · ` : '';
      out.push({
        memberId: n.memberId, tokens,
        title: `${beforeText(o.remind)}: ${o.title}`,
        body: `${when}${[time, who].filter(Boolean).join(' · ')}` + (o.note ? `\n${o.note.split('\n')[0].slice(0, 80)}` : ''),
        tag: `pred-${o.key}`,
        url: `./?den=${o.date}`,
      });
    }

    // 1b) pripomienky nastavené pri úlohe (úloha musí mať čas)
    for (const { t, key } of dueTasks) {
      {
        if (!touches(t.assignees, set)) continue;
        const when = t.remind >= 1440 ? `${DAY_LONG[weekday(key)]} ${Number(key.slice(8))}. ${Number(key.slice(5, 7))}. · ` : '';
        out.push({
          memberId: n.memberId, tokens,
          title: `${beforeText(t.remind)}: ✓ ${t.title}`,
          body: `${when}úloha o ${shortHm(t.time)} · ${names(t.assignees, family.members)}` + (t.note ? `\n${t.note.split('\n')[0].slice(0, 80)}` : ''),
          tag: `uloha-${t.id}-${key}`,
          url: `./?den=${key}`,
        });
      }
    }

    // 2) večerný prehľad na zajtra
    if (n.digest && inWindow(toMs(today, n.digest))) {
      const ev = occ.filter((o) => o.date === tomorrow && touches(o.assignees, set))
        .sort((a, b) => (a.allDay ? '' : a.start || '').localeCompare(b.allDay ? '' : b.start || ''));
      const ts = tasksOn(family.tasks, tomorrow).filter((t) => touches(t.assignees, set));
      if (n.digestStyle !== 'full') {
        const cels = celebrationsIn(Object.entries(family.members).map(([id, m]) => ({ ...m, id })), [tomorrow])
          .map((c) => ({ kind: c.kind, name: (c.member.name || '').split(' ')[0] }));
        const g = generateDigest({ ev, tasks: ts, cels, members: family.members, readerId: n.memberId, tomorrow, region: family.region, cal: family.cal, types: family.types });
        if (g) out.push({ memberId: n.memberId, tokens, title: g.title, body: g.body, tag: `zajtra-${tomorrow}`, url: `./?den=${tomorrow}` });
      } else if (ev.length || ts.length) {
        const lines = [
          ...ev.map((o) => `${o.allDay || !o.start ? 'celý deň' : shortHm(o.start)} ${o.title}${set && set.size === 1 ? '' : ` – ${names(o.assignees, family.members)}`}`),
          ...ts.map((t) => `✓ ${t.title}${set && set.size === 1 ? '' : ` – ${names(t.assignees, family.members)}`}`),
        ];
        const [, mm, dd] = tomorrow.split('-').map(Number);
        out.push({
          memberId: n.memberId, tokens,
          title: `Zajtra (${DAY_LONG[weekday(tomorrow)]} ${dd}. ${mm}.): ${ev.length ? `${ev.length} ${ev.length === 1 ? 'udalosť' : ev.length < 5 ? 'udalosti' : 'udalostí'}` : ''}${ev.length && ts.length ? ', ' : ''}${ts.length ? `${ts.length} ${ts.length === 1 ? 'úloha' : ts.length < 5 ? 'úlohy' : 'úloh'}` : ''}`,
          body: lines.join('\n'),
          tag: `zajtra-${tomorrow}`,
          url: `./?den=${tomorrow}`,
        });
      }
    }
  }
  return out;
}
