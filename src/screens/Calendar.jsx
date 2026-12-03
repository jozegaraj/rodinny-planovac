import { useEffect, useMemo, useRef, useState } from 'react';
import { expandEvents, rangeKeys, weekStart, addDays, diffDays, todayKey, formatDay, DAY_SHORT, fromKey, occTitle, weekday, overnight, shortDate } from '../dates';
import { AvatarStack, noteFlag } from '../ui.jsx';
import { celebrationsIn } from '../celebrations.js';
import { makeCal } from '../calendarInfo.js';

const MONTHS = ['Január', 'Február', 'Marec', 'Apríl', 'Máj', 'Jún', 'Júl', 'August', 'September', 'Október', 'November', 'December'];
const TYPE_COLOR = { kruzok: '#0D9488', lekar: '#DC2626', praca: '#2563EB', ine: '#64748B' };

const visible = (ids, selected) => ids.some((id) => selected.includes(id));
const pad = (n) => String(n).padStart(2, '0');
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const TYPE_ORDER = ['kruzok', 'lekar', 'praca', 'ine'];
const shortRange = (a, b) => { const x = fromKey(a), y = fromKey(b); return `${x.getDate()}. ${x.getMonth() + 1}. – ${y.getDate()}. ${y.getMonth() + 1}.`; };

export function taskOnDate(t, k) {
  if (k < t.due) return false;
  if (!t.repeat) return t.due === k;
  if (t.repeat.freq === 'daily') return true;
  return diffDays(t.due, k) % 7 === 0;
}

// celodenná položka: celý deň, alebo prostredný deň viacdňovej udalosti
const isAllDay = (o) => o.allDay || (o.span && o.span.index > 1 && o.span.index < o.span.total);
const timeLabel = (o) => {
  if (o.span && o.span.index === 1) return `od ${o.start}`;
  if (o.span && o.span.index === o.span.total) return `do ${o.end}`;
  return `${o.start}–${o.end}${overnight(o) ? '⁺¹' : ''}`;
};
const sortKey = (o) => o.start || o.end || '';

const CelebIcon = ({ kind }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'birthday'
      ? <><path d="M4 21h16v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z" /><path d="M4 16c2 1.5 4 1.5 5.3 0 1.4-1.5 4-1.5 5.4 0 1.3 1.5 3.3 1.5 5.3 0" /><path d="M12 11V7" /></>
      : <><circle cx="12" cy="9" r="3" /><path d="M12 3v3M12 12v3M6 9h3M15 9h3" /><path d="M12 15v6M9 19c1-1.5 2-2 3-2s2 .5 3 2" /></>}
  </svg>
);
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);

// Program jedného dňa: Celý deň / Program / Úlohy (denný aj mesačný prehľad)
const isWeekend = (k) => weekday(k) >= 5;

const HolIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></svg>
);

function DayAgenda({ day, today, now, occ, cels, tasks, members, onOpenEvent, onToggleTask, canToggle, cal }) {
  const hol = cal.holidayOn(day);
  const sch = cal.schoolOn(day);
  const sec = cal.secondOn(day);
  const allDay = occ.filter(isAllDay);
  const timed = occ.filter((o) => !isAllDay(o)).sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const isToday = day === today;
  const past = (o) => isToday && o.end && !overnight(o) && !(o.span && o.span.index === 1) && o.end <= now;
  const lastPast = isToday ? timed.reduce((acc, o, i) => (past(o) ? i : acc), -1) : -1;
  const showNow = isToday && timed.length > 0;

  const holRow = hol && (
    <div className={`agenda-row hol-row ${hol.off ? 'off' : ''}`}>
      <span className="agenda-icon holiday"><HolIcon /></span>
      <span className="agenda-text"><b>{hol.name}</b><span className="muted"> · {hol.off ? (cal.country === 'SK' ? 'deň pracovného pokoja' : 'deň voľna') : (cal.country === 'SK' ? 'štátny sviatok, pracovný deň' : 'miestny sviatok, nie je zákonné voľno')}</span></span>
    </div>
  );
  const schRow = sch && (
    <div className="agenda-row">
      <span className="agenda-icon school" aria-hidden="true">🎒</span>
      <span className="agenda-text"><b>{sch.name}</b><span className="muted"> · {sch.from === sch.to ? 'jeden deň' : `${shortDate(sch.from)} – ${shortDate(sch.to)}`}</span></span>
    </div>
  );
  const secRow = sec && (
    <div className="agenda-row">
      <span className="agenda-icon second" aria-hidden="true">{cal.secondFlag || '🏳️'}</span>
      <span className="agenda-text"><span className="muted">{sec.name} · voľno {cal.secondName}</span></span>
    </div>
  );
  if (!occ.length && !cels.length && !tasks.length) {
    return (
      <>
        {(hol || sch || sec) && <><p className="agenda-title">Celý deň</p><div className="agenda-card">{holRow}{schRow}{secRow}</div></>}
        <div className="card empty-small">Pre vybraných členov nie je v tento deň nič naplánované.</div>
      </>
    );
  }

  const nowLine = <div className="now-line" key="now" aria-label={`Teraz ${now}`}><span>{now}</span><i /></div>;

  return (
    <>
      {(hol || sch || sec || cels.length > 0 || allDay.length > 0) && (
        <>
          <p className="agenda-title">Celý deň</p>
          <div className="agenda-card">
            {holRow}
            {schRow}
            {secRow}
            {cels.map((c) => (
              <div key={c.key} className="agenda-row">
                <span className={`agenda-icon ${c.kind}`}><CelebIcon kind={c.kind} /></span>
                <span className="agenda-text"><b>{c.label}</b>{c.sub && <span className="muted"> · {c.sub}</span>}</span>
                <AvatarStack ids={[c.member.id]} members={members} size={24} />
              </div>
            ))}
            {allDay.map((o) => (
              <button key={o.key} className="agenda-row" onClick={() => onOpenEvent(o)}>
                <span className="agenda-bar" style={{ background: TYPE_COLOR[o.type] || TYPE_COLOR.ine }} />
                <span className="agenda-text"><b>{o.title}{noteFlag(o)}</b>{o.span && <span className="muted"> · deň {o.span.index} z {o.span.total}</span>}</span>
                <AvatarStack ids={o.assignees} members={members} size={24} />
              </button>
            ))}
          </div>
        </>
      )}

      {timed.length > 0 && (
        <>
          <p className="agenda-title">Program</p>
          <div className="agenda-card">
            {showNow && lastPast === -1 && nowLine}
            {timed.map((o, i) => [
              <button key={o.key} className={`agenda-row ${past(o) ? 'past' : ''}`} onClick={() => onOpenEvent(o)}>
                <span className="agenda-bar" style={{ background: TYPE_COLOR[o.type] || TYPE_COLOR.ine }} />
                <span className="agenda-time">{timeLabel(o)}</span>
                <span className="agenda-text"><b>{occTitle(o)}{noteFlag(o)}</b>{o.moved && <span className="muted"> · presunuté</span>}</span>
                <AvatarStack ids={o.assignees} members={members} size={24} />
              </button>,
              showNow && i === lastPast ? nowLine : null,
            ])}
          </div>
        </>
      )}

      {tasks.length > 0 && (
        <>
          <p className="agenda-title">Úlohy</p>
          <div className="agenda-card">
            {tasks.map((t) => {
              const done = Boolean(t.completions?.[day]);
              return (
                <div key={t.id} className="agenda-row">
                  <button className={`mini-check ${done ? 'on' : ''}`} disabled={!canToggle(t)} aria-pressed={done}
                    aria-label={`${done ? 'Označiť ako nesplnenú' : 'Označiť ako splnenú'}: ${t.title}`} onClick={() => onToggleTask(t, day, !done)}>
                    <span><CheckIcon /></span>
                  </button>
                  <span className={`agenda-text ${done ? 'done' : ''}`}><b>{t.title}</b></span>
                  <AvatarStack ids={t.assignees} members={members} size={24} />
                </div>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

const norm = (t) => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const LIST_STEP = 60;

// Zoznam udalostí s vyhľadávaním a filtrom typu (rok dopredu, voliteľne rok dozadu)
const TYPE_LABEL = { lekar: 'Lekár', kruzok: 'Krúžok', praca: 'Práca', ine: 'Iné' };
export const matchesMark = (e, mark) => (!mark || ((mark.type === 'all' || e.type === mark.type) && (!mark.q || norm(e.title).includes(norm(mark.q.trim())))));

export function EventList({ events, selected, members, today, onOpenEvent, initial, onMark }) {
  const [q, setQ] = useState(initial?.q || '');
  const [type, setType] = useState(initial?.type || 'all');
  const [past, setPast] = useState(false);
  const [limit, setLimit] = useState(LIST_STEP);

  const items = useMemo(() => {
    const from = past ? addDays(today, -365) : today;
    const to = addDays(today, 365);
    const query = norm(q.trim());
    const list = expandEvents(
      events.filter((e) => visible(e.assignees || [], selected) && (type === 'all' || e.type === type) && (!query || norm(e.title).includes(query))),
      from, to,
    )
      // viacdňovú udalosť ukážeme raz (prvý zobrazený deň) s rozsahom dátumov
      .filter((o) => !o.span || o.span.index === 1 || o.date === from);
    if (!past) return list;
    // najprv nadchádzajúce (od najbližších), potom minulé (od najnovších)
    return [...list.filter((o) => o.date >= today), ...list.filter((o) => o.date < today).reverse()];
  }, [events, selected, type, q, past, today]);

  const shown = items.slice(0, limit);
  const groups = [];
  for (const o of shown) {
    const last = groups[groups.length - 1];
    if (last && last.date === o.date) last.items.push(o); else groups.push({ date: o.date, items: [o] });
  }
  const rangeText = (o) => {
    const a = fromKey(o.origDate), b = fromKey(o.endDate);
    return `${a.getDate()}. ${a.getMonth() + 1}. – ${b.getDate()}. ${b.getMonth() + 1}.`;
  };

  return (
    <div className="stack-sm">
      <label className="search-field">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(LIST_STEP); }} placeholder="Hľadať, napr. zubár" aria-label="Hľadať udalosť" />
      </label>
      {onMark && (type !== 'all' || q.trim()) && (
        <button type="button" className="btn primary small mark-btn" onClick={() => onMark({ q: q.trim(), type })}>
          📅 Vyznačiť v kalendári
        </button>
      )}
      <div className="chips">
        {[['all', 'Všetky'], ['lekar', 'Lekár'], ['kruzok', 'Krúžok'], ['praca', 'Práca'], ['ine', 'Iné']].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={type === k} className={`mini-chip ${type === k ? 'on' : ''}`} onClick={() => { setType(k); setLimit(LIST_STEP); }}>
            {k !== 'all' && <span className="type-dot" style={{ background: TYPE_COLOR[k] }} />}{l}
          </button>
        ))}
      </div>
      <div className="list-toggle">
        <button type="button" className={`mini-chip ${!past ? 'on' : ''}`} aria-pressed={!past} onClick={() => { setPast(false); setLimit(LIST_STEP); }}>Nadchádzajúce</button>
        <button type="button" className={`mini-chip ${past ? 'on' : ''}`} aria-pressed={past} onClick={() => { setPast(true); setLimit(LIST_STEP); }}>Aj minulé</button>
      </div>

      {items.length === 0 && <div className="card empty-small">Nič sme nenašli. Skúste iný text alebo typ.</div>}
      {items.length > 0 && <p className="muted small">{past ? 'Najbližší rok a minulý rok' : 'Najbližší rok'} · {items.length} {items.length === 1 ? 'termín' : items.length < 5 ? 'termíny' : 'termínov'}</p>}

      {groups.map((g, gi) => (
        <div key={g.date} className="stack-sm">
          {g.date < today && (gi === 0 || groups[gi - 1].date >= today) && <p className="group-title">Minulé</p>}
          <p className={`agenda-title ${g.date < today ? 'muted-title' : ''}`}>{formatDay(g.date, today)}</p>
          <div className="agenda-card">
            {g.items.map((o) => (
              <button key={o.key} className={`agenda-row ${o.date < today ? 'past' : ''}`} onClick={() => onOpenEvent(o)}>
                <span className="agenda-bar" style={{ background: TYPE_COLOR[o.type] || TYPE_COLOR.ine }} />
                <span className="agenda-time">{o.span ? (o.allDay ? 'viac dní' : `od ${o.evStart}`) : o.allDay ? 'celý deň' : timeLabel(o)}</span>
                <span className="agenda-text"><b>{o.title}{noteFlag(o)}</b>{o.span && <span className="muted"> · {rangeText(o)}</span>}</span>
                <AvatarStack ids={o.assignees} members={members} size={24} />
              </button>
            ))}
          </div>
        </div>
      ))}
      {items.length > limit && <button className="btn secondary" onClick={() => setLimit(limit + LIST_STEP)}>Zobraziť ďalšie</button>}
    </div>
  );
}

export default function Calendar({ events, tasks, members, selected, view, setView, day, setDay, onOpenEvent, onToggleTask, canToggle, mark, onClearMark, onEditMark, cal: calProp }) {
  const cal = calProp || makeCal();
  const today = todayKey();
  const [now, setNow] = useState(nowHM());
  useEffect(() => { const t = setInterval(() => setNow(nowHM()), 30000); return () => clearInterval(t); }, []);

  // rozsah dní podľa zobrazenia
  const d0 = fromKey(day);
  const monthStart = `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-01`;
  const gridStart = weekStart(monthStart);
  const daysInMonth = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  const gridDays = Math.ceil((diffDays(gridStart, monthStart) + daysInMonth) / 7) * 7;
  const ws = weekStart(day);
  const from = view === 'month' ? gridStart : ws;
  const count = view === 'month' ? gridDays : 7;
  const keys = useMemo(() => rangeKeys(from, count), [from, count]);
  const to = keys[keys.length - 1];

  const selMembers = useMemo(() => members.filter((m) => selected.includes(m.id)), [members, selected]);
  // „Vyznačiť v kalendári“: ukazujeme len udalosti zodpovedajúce hľadaniu
  const occ = useMemo(() => expandEvents(events.filter((e) => visible(e.assignees || [], selected) && matchesMark(e, mark)), from, to), [events, selected, from, to, mark]);
  const cels = useMemo(() => (mark ? [] : celebrationsIn(selMembers, keys)), [selMembers, keys, mark]);
  const occOn = (k) => occ.filter((o) => o.date === k);
  const celsOn = (k) => cels.filter((c) => c.date === k);
  const tasksOn = (k) => (mark ? [] : tasks.filter((t) => visible(t.assignees || [], selected) && taskOnDate(t, k)));
  const markColor = mark && mark.type !== 'all' ? TYPE_COLOR[mark.type] : 'var(--ink)';

  const step = (dir) => {
    if (view === 'month') {
      const n = new Date(d0.getFullYear(), d0.getMonth() + dir, 1);
      setDay(`${n.getFullYear()}-${pad(n.getMonth() + 1)}-01`);
    } else setDay(addDays(day, dir * 7));
  };
  // posun prstom: deň → o deň, týždeň → o týždeň, mesiac → o mesiac
  const [anim, setAnim] = useState({ n: 0, dir: 0 });
  const touch = useRef(null);
  const swipeTo = (dir) => {
    if (view === 'day') setDay(addDays(day, dir));
    else step(dir);
    setAnim((a) => ({ n: a.n + 1, dir }));
  };
  const onTouchStart = (e) => {
    if (e.touches.length !== 1 || e.target.closest('input, textarea, select, .no-swipe')) { touch.current = null; return; }
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY, at: Date.now() };
  };
  const onTouchEnd = (e) => {
    const s0 = touch.current; touch.current = null;
    if (!s0) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s0.x, dy = t.clientY - s0.y;
    if (Date.now() - s0.at < 700 && Math.abs(dx) > 60 && Math.abs(dx) > 1.8 * Math.abs(dy)) swipeTo(dx < 0 ? 1 : -1);
  };

  const label = view === 'month' ? `${MONTHS[d0.getMonth()]} ${d0.getFullYear()}` : shortRange(ws, addDays(ws, 6));

  const agenda = (
    <DayAgenda cal={cal} day={day} today={today} now={now} occ={occOn(day)} cels={celsOn(day)} tasks={tasksOn(day)}
      members={members} onOpenEvent={onOpenEvent} onToggleTask={onToggleTask} canToggle={canToggle} />
  );

  return (
    <div className="stack-sm cal" style={mark ? { "--mark": markColor } : undefined} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="cal-controls">
        <span className="cal-label">{view === 'month'
          ? <span className="cal-label-2"><b>{MONTHS[d0.getMonth()]}</b><small>{d0.getFullYear()}</small></span>
          : label}</span>
        <button type="button" className="today-btn" disabled={day === today} onClick={() => { setAnim((a) => ({ n: a.n + 1, dir: today > day ? 1 : -1 })); setDay(today); }}>Dnes</button>
        <div className="seg-small" role="tablist" aria-label="Zobrazenie">
          {[['day', 'Deň'], ['week', 'Týždeň'], ['month', 'Mesiac']].map(([v, l]) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{l}</button>
          ))}
        </div>
      </div>
      {mark && (
        <div className="mark-banner" style={{ '--mark': markColor }}>
          <button type="button" className="mark-text" onClick={onEditMark}>
            <span className="mark-dot" />Vyznačené: <b>{mark.type === 'all' ? 'všetky typy' : TYPE_LABEL[mark.type]}</b>{mark.q ? <> · „{mark.q}“</> : null}
            <span className="muted"> · {occ.filter((o) => !o.span || o.span.index === 1).filter((o) => view !== 'month' || o.date.startsWith(monthStart.slice(0, 7))).length} v zobrazení</span>
          </button>
          <button type="button" className="mark-x" aria-label="Zrušiť vyznačenie" onClick={onClearMark}>✕</button>
        </div>
      )}

      <div key={anim.n} className={`stack-sm ${anim.dir > 0 ? 'slide-l' : anim.dir < 0 ? 'slide-r' : ''}`}>
      {view === 'day' && (
        <>
          <div className="day-strip">
            {keys.map((k, i) => {
              const has = occOn(k).length > 0 || tasksOn(k).length > 0 || celsOn(k).length > 0;
              const cls = [k === today ? 'today' : '', k === day ? 'on' : '', k < today ? 'past' : '', cal.holidayOn(k)?.off ? 'holiday' : '', isWeekend(k) ? 'weekend' : '', cal.schoolOn(k) ? 'school' : ''].join(' ');
              return (
                <button key={k} className={`day-cell ${cls}`} onClick={() => setDay(k)} aria-label={formatDay(k, today)} aria-pressed={k === day}>
                  <span className="dc-label">{k === today ? 'Dnes' : DAY_SHORT[i]}</span>
                  <span className="dc-date">{fromKey(k).getDate()}</span>
                  <span className={`dc-dot ${has ? 'has' : ''}`} />
                </button>
              );
            })}
          </div>
          {day !== today && <p className="section-title">{formatDay(day, today, true)}</p>}
          {agenda}
        </>
      )}

      {view === 'week' && keys.map((k, i) => {
        const items = occOn(k).sort((a, b) => (isAllDay(a) === isAllDay(b) ? sortKey(a).localeCompare(sortKey(b)) : isAllDay(a) ? -1 : 1));
        const cs = celsOn(k);
        const tc = tasksOn(k).length;
        const hol = cal.holidayOn(k);
        const sch = cal.schoolOn(k);
        const cls = [k === today ? 'today' : k < today ? 'past' : '', hol?.off ? 'holiday' : '', isWeekend(k) ? 'weekend' : ''].join(' ');
        if (!items.length && !cs.length && !tc) {
          return (
            <button key={k} className={`week-empty ${cls}`} onClick={() => { setDay(k); setView('day'); }}>
              <span>{k === today ? 'Dnes' : DAY_SHORT[i]} {fromKey(k).getDate()}</span><span className={hol ? 'hol-name' : 'muted'}>{hol ? hol.name : sch ? `🎒 ${sch.name}` : 'Voľno'}</span>
            </button>
          );
        }
        return (
          <button key={k} className={`week-row2 ${cls}`} onClick={() => { setDay(k); setView('day'); }}>
            <div className="wr-day"><span className="wr-lbl">{k === today ? 'Dnes' : DAY_SHORT[i]}</span><strong>{fromKey(k).getDate()}</strong></div>
            <div className="wr-items">
              {sch && <span className="wr-line school"><span className="wr-text">🎒 {sch.name}</span></span>}
              {hol && <span className="wr-line hol"><span className="wr-text">{hol.name}{hol.off ? '' : ' (pracovný deň)'}</span></span>}
              {cs.map((c) => (
                <span key={c.key} className={`wr-line celeb ${c.kind}`}><span className="wr-text">{c.label}{c.sub ? ` (${c.sub})` : ''}</span><AvatarStack ids={[c.member.id]} members={members} size={20} /></span>
              ))}
              {items.map((o) => (
                <span key={o.key} className="wr-line"><b>{isAllDay(o) ? 'celý deň' : timeLabel(o).replace(/–.*/, '')}</b><span className="wr-text">{occTitle(o)}{noteFlag(o)}</span><AvatarStack ids={o.assignees} members={members} size={20} /></span>
              ))}
              {tc > 0 && <span className="task-badge">{tc === 1 ? '1 úloha' : tc < 5 ? `${tc} úlohy` : `${tc} úloh`}</span>}
            </div>
          </button>
        );
      })}

      {view === 'month' && (
        <>
          <div className="card month-card">
            <div className="month-head">{DAY_SHORT.map((d, i) => <span key={d} className={i >= 5 ? 'weekend' : ''}>{d}</span>)}</div>
            <div className="month-grid">
              {keys.map((k) => {
                const inMonth = k.slice(0, 7) === monthStart.slice(0, 7);
                if (!inMonth) return <span key={k} className="m-cell blank" aria-hidden="true" />;
                // víkend, ktorému chýba druhý deň v tomto mesiaci (1. je v nedeľu / posledný je v sobotu)
                const wkSolo = isWeekend(k) && addDays(k, weekday(k) === 5 ? 1 : -1).slice(0, 7) !== k.slice(0, 7);
                const os = occOn(k);
                const multi = os.find((o) => o.span);
                // každý typ, ktorý v ten deň je, dostane bodku; zvyšok doplníme do max. 3
                const types = os.filter((o) => !o.span).map((o) => (TYPE_ORDER.includes(o.type) ? o.type : 'ine')).sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b));
                const uniq = [...new Set(types)];
                const dots = [...uniq, ...types.filter((t, j) => types.indexOf(t) !== j)].slice(0, 3).sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b));
                const cls = [k === today ? 'today' : '', k === day ? 'on' : '', k < today ? 'past' : '', cal.holidayOn(k)?.off ? 'holiday' : '', isWeekend(k) ? 'weekend' : '', wkSolo ? 'wk-solo' : '', mark ? (os.length ? 'mark-hit' : 'mark-dim') : '', ...(() => { const sc = cal.schoolOn(k); return sc ? ['school', sc.first || weekday(k) === 0 ? 'school-first' : '', sc.last || weekday(k) === 6 ? 'school-last' : ''] : []; })()].join(' ');
                return (
                  <button key={k} className={`m-cell ${cls}`} onClick={() => setDay(k)} aria-label={formatDay(k, today)} aria-pressed={k === day}>
                    <span className="m-num">{fromKey(k).getDate()}</span>
                    <span className="m-dots">
                      {celsOn(k).length > 0 && <i className="celeb" />}
                      {dots.map((t, j) => <i key={j} className={t} />)}
                    </span>
                    {multi && <span className={`m-bar ${TYPE_ORDER.includes(multi.type) ? multi.type : 'ine'} ${multi.span.index === 1 ? 'first' : ''} ${multi.span.index === multi.span.total ? 'last' : ''}`} />}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="month-legend">
            <span><i className="kruzok" /> krúžok</span><span><i className="lekar" /> lekár</span><span><i className="praca" /> práca</span><span><i className="ine" /> iné</span><span><i className="celeb" /> narodeniny, meniny</span><span><i className="bar" /> viac dní (farba podľa typu)</span><span><b className="hol-num">12</b> {cal.country === 'SK' ? 'deň pracovného pokoja' : 'deň voľna'}</span>{(cal.country !== 'SK' || cal.region) && <span><i className="school-key" /> školské prázdniny</span>}
          </div>
          <p className="section-title">{formatDay(day, today, true)}</p>
          {agenda}
        </>
      )}
      </div>
    </div>
  );
}
