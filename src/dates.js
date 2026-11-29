// Práca s dátumami a opakovaním. Dátumy sú reťazce 'YYYY-MM-DD' v miestnom čase.

export const DAY_SHORT = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];
export const DAY_LONG = ['pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota', 'nedeľa'];
const DAY_EVERY = ['každý pondelok', 'každý utorok', 'každú stredu', 'každý štvrtok', 'každý piatok', 'každú sobotu', 'každú nedeľu'];
const MONTH_GEN = ['januára', 'februára', 'marca', 'apríla', 'mája', 'júna', 'júla', 'augusta', 'septembra', 'októbra', 'novembra', 'decembra'];

const pad = (n) => String(n).padStart(2, '0');
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const todayKey = () => toKey(new Date());
export const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
export const diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
// 0 = pondelok … 6 = nedeľa
export const weekday = (k) => (fromKey(k).getDay() + 6) % 7;
export const weekStart = (k) => addDays(k, -weekday(k));
export const rangeKeys = (from, count) => Array.from({ length: count }, (_, i) => addDays(from, i));

export function formatDay(k, today = todayKey(), withYear = false) {
  const d = fromKey(k);
  const base = `${DAY_LONG[weekday(k)]} ${d.getDate()}. ${MONTH_GEN[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ''}`;
  if (k === today) return `Dnes · ${base}`;
  if (k === addDays(today, 1)) return `Zajtra · ${base}`;
  if (k === addDays(today, -1)) return `Včera · ${base}`;
  return base.charAt(0).toUpperCase() + base.slice(1);
}
export const shortDate = (k) => { const d = fromKey(k); return `${d.getDate()}. ${d.getMonth() + 1}.`; };
export function formatWeek(start) {
  const end = addDays(start, 6);
  const a = fromKey(start), b = fromKey(end);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()}. – ${b.getDate()}. ${MONTH_GEN[b.getMonth()]}`
    : `${a.getDate()}. ${MONTH_GEN[a.getMonth()]} – ${b.getDate()}. ${MONTH_GEN[b.getMonth()]}`;
}

function repeatBase(repeat) {
  if (repeat.freq === 'daily') return 'každý deň';
  if (repeat.freq === 'dates') { const n = (repeat.dates || []).length; return `vo vybrané dni (${n} ${n === 1 ? 'termín' : n < 5 ? 'termíny' : 'termínov'})`; }
  const days = [...(repeat.days || [])].sort();
  if (days.length === 1) return DAY_EVERY[days[0]];
  if (days.length === 7) return 'každý deň';
  return days.map((d) => DAY_SHORT[d]).join(', ');
}
export function repeatText(repeat) {
  if (!repeat) return '';
  const base = repeatBase(repeat);
  if (!repeat.until) return base;
  const u = fromKey(repeat.until);
  return `${base}, do ${u.getDate()}. ${u.getMonth() + 1}. ${u.getFullYear()}`;
}

const inPause = (k, pauses = []) => pauses.some((p) => k >= p.from && k <= p.to);
export const activePause = (ev, today = todayKey()) => (ev.pauses || []).find((p) => p.to >= today) || null;

// Rozvinie udalosti do konkrétnych výskytov v rozsahu [from, to] (vrátane).
export function expandEvents(events, from, to) {
  const out = [];
  for (const ev of events) {
    const ex = ev.exceptions || {};
    const push = (origDate) => {
      const e = ex[origDate];
      if (e?.cancelled) return;
      const date = e?.date || origDate;
      if (date < from || date > to) return;
      out.push({ ...ev, key: `${ev.id}_${origDate}`, origDate, date, start: e?.start || ev.start, end: e?.end || ev.end, moved: Boolean(e?.date || e?.start) });
    };
    if (!ev.repeat) {
      const last = ev.endDate && ev.endDate > ev.date ? ev.endDate : ev.date;
      if (last === ev.date) { push(ev.date); continue; }
      // viacdňová udalosť: jeden výskyt pre každý deň
      const total = diffDays(ev.date, last) + 1;
      for (let k = ev.date > from ? ev.date : from; k <= last && k <= to; k = addDays(k, 1)) {
        const index = diffDays(ev.date, k) + 1;
        const middle = index > 1 && index < total;
        out.push({
          ...ev, key: `${ev.id}_${k}`, origDate: ev.date, date: k, span: { index, total }, evStart: ev.start, evEnd: ev.end,
          start: ev.allDay || middle || index > 1 ? '' : ev.start, end: ev.allDay || index < total ? '' : ev.end, moved: false,
        });
      }
      continue;
    }
    // výskyty posunuté do rozsahu z dátumu mimo neho
    for (const [orig, e] of Object.entries(ex)) {
      if (e?.date && (orig < from || orig > to) && e.date >= from && e.date <= to && !inPause(orig, ev.pauses)) push(orig);
    }
    if (ev.repeat.freq === 'dates') {
      for (const d of ev.repeat.dates || []) if (d >= from && d <= to && !inPause(d, ev.pauses)) push(d);
      continue;
    }
    const last = ev.repeat.until && ev.repeat.until < to ? ev.repeat.until : to;
    let k = ev.date > from ? ev.date : from;
    for (; k <= last; k = addDays(k, 1)) {
      if (inPause(k, ev.pauses)) continue;
      const ok = ev.repeat.freq === 'daily' || (ev.repeat.days || []).includes(weekday(k));
      if (ok) push(k);
    }
  }
  return out.sort((a, b) => (a.date === b.date ? (a.start || '').localeCompare(b.start || '') : a.date.localeCompare(b.date)));
}

// Aktuálny výskyt úlohy: pri opakovanej úlohe posledný termín do dneška, ktorý nie je splnený,
// inak najbližší budúci. Vráti { date, done }.
export function taskOccurrence(task, today = todayKey()) {
  const done = task.completions || {};
  if (!task.repeat) return { date: task.due, done: Boolean(done[task.due]) };
  const step = task.repeat.freq === 'daily' ? 1 : 7;
  if (task.due >= today) return { date: task.due, done: Boolean(done[task.due]) };
  const n = Math.floor(diffDays(task.due, today) / step);
  const cur = addDays(task.due, n * step);
  // posledné 4 termíny do dneška; zmeškaný sa ukáže, len ak po ňom nebol žiadny splnený
  const recent = [3, 2, 1, 0].map((i) => addDays(cur, -i * step)).filter((k) => k >= task.due);
  let lastDone = -1;
  recent.forEach((k, i) => { if (done[k]) lastDone = i; });
  const pending = recent.slice(lastDone + 1);
  if (pending.length) return { date: pending[0], done: false };
  const next = addDays(cur, step);
  return { date: next, done: Boolean(done[next]), prevDone: cur };
}

// Čas výskytu na zobrazenie: [hlavný riadok, vedľajší riadok]
export function occTime(o) {
  if (o.span) {
    if (o.allDay) return ['celý deň', ''];
    if (o.span.index === 1) return [o.start, 'začiatok'];
    if (o.span.index === o.span.total) return ['do', o.end];
    return ['celý deň', ''];
  }
  if (o.allDay) return ['celý deň', ''];
  return [o.start, o.end];
}

export const occTitle = (o) => (o.span ? `${o.title} · deň ${o.span.index} z ${o.span.total}` : o.title);

// Udalosť cez polnoc (napr. nočná služba 22:00–6:00): koniec je skôr ako začiatok
export const overnight = (o) => Boolean(o && !o.allDay && !o.span && o.start && o.end && o.end < o.start);
