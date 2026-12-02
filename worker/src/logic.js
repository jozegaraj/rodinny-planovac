// Výpočet, komu a čo poslať. Čisté funkcie bez siete – dajú sa testovať.
import { expandEvents, addDays, weekday, diffDays, DAY_LONG } from '../../src/dates.js';
import { celebrationsIn } from '../../src/celebrations.js';
import { generateDigest } from './digest.js';

export const TZ = 'Europe/Bratislava';

// Časť dátumu a času v Bratislave pre daný okamih (ms)
export function local(ms) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { key: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
}

// 'YYYY-MM-DD' + 'HH:MM' v Bratislave -> okamih v ms
export function toMs(key, hm) {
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
  if (min < 60) return `Za ${min} minút`;
  if (min === 60) return 'Za hodinu';
  return `Za ${min / 60} hodiny`;
}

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
  const occ = expandEvents(family.events, addDays(today, -1), addDays(today, 2));
  const inWindow = (t) => t > fromMs && t <= nowMs;

  for (const n of family.notify) {
    const tokens = Object.values(n.tokens || {}).map((x) => x.t).filter(Boolean);
    if (!tokens.length || !family.members[n.memberId]) continue;
    const me = family.members[n.memberId];
    const scope = me.role === 'child' ? 'mine' : n.scope || 'kids';
    const set = relevant(scope, n.memberId, family.members);

    // 1) pripomienka pred udalosťou (nastavenie pri udalosti má prednosť pred osobným)
    for (const o of occ) {
      if (!touches(o.assignees, set) || (o.span && o.span.index > 1)) continue;
      const r = o.remind === undefined || o.remind === null ? n.before : o.remind; // číslo minút, 0 = nie, 'day' = deň vopred
      if (!r) continue;
      let at; let head;
      if (r === 'day') {
        at = toMs(addDays(o.date, -1), '18:00');
        head = 'Zajtra';
      } else {
        if (o.allDay || !o.start) continue;
        at = toMs(o.date, o.start) - Number(r) * 60000;
        head = beforeText(Number(r));
      }
      if (!inWindow(at)) continue;
      const who = names(o.assignees, family.members);
      const time = o.allDay || !o.start ? 'celý deň' : o.end && !o.span ? `${shortHm(o.start)}–${shortHm(o.end)}` : shortHm(o.start);
      out.push({
        memberId: n.memberId, tokens,
        title: `${head}: ${o.title}`,
        body: [time, who].filter(Boolean).join(' · ') + (o.note ? `\n${o.note.split('\n')[0].slice(0, 80)}` : ''),
        tag: `pred-${o.key}`,
        url: `./?den=${o.date}`,
      });
    }

    // 2) večerný prehľad na zajtra
    if (n.digest && inWindow(toMs(today, n.digest))) {
      const ev = occ.filter((o) => o.date === tomorrow && touches(o.assignees, set))
        .sort((a, b) => (a.allDay ? '' : a.start || '').localeCompare(b.allDay ? '' : b.start || ''));
      const ts = tasksOn(family.tasks, tomorrow).filter((t) => touches(t.assignees, set));
      if (n.digestStyle !== 'full') {
        const cels = celebrationsIn(Object.entries(family.members).map(([id, m]) => ({ ...m, id })), [tomorrow])
          .map((c) => ({ kind: c.kind, name: (c.member.name || '').split(' ')[0] }));
        const g = generateDigest({ ev, tasks: ts, cels, members: family.members, readerId: n.memberId, tomorrow });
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
