import { useMemo } from 'react';
import { expandEvents, rangeKeys, weekStart, addDays, diffDays, todayKey, formatDay, formatWeek, repeatText, DAY_SHORT, fromKey, occTime, occTitle } from '../dates';
import { Avatar, AvatarStack, Segmented, TypeTag } from '../ui.jsx';
import { celebrationsWeek } from '../celebrations.js';

const CelebIcon = ({ kind }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'birthday'
      ? <><path d="M4 21h16v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z" /><path d="M4 16c2 1.5 4 1.5 5.3 0 1.4-1.5 4-1.5 5.4 0 1.3 1.5 3.3 1.5 5.3 0" /><path d="M12 11V7" /><path d="M12 3.5c.8.9 1 1.8 0 2.6-1-.8-.8-1.7 0-2.6z" /></>
      : <><circle cx="12" cy="9" r="3" /><path d="M12 3v3M12 12v3M6 9h3M15 9h3M7.8 4.8l2 2M14.2 11.2l2 2M16.2 4.8l-2 2M9.8 11.2l-2 2" /><path d="M12 15v6M9 19c1-1.5 2-2 3-2s2 .5 3 2" /></>}
  </svg>
);

const visible = (ids, selected) => ids.some((id) => selected.includes(id));

export function taskOnDate(t, k) {
  if (k < t.due) return false;
  if (!t.repeat) return t.due === k;
  if (t.repeat.freq === 'daily') return true;
  return diffDays(t.due, k) % 7 === 0;
}

const Chevron = ({ dir }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

export default function Calendar({ events, tasks, members, selected, view, setView, day, setDay, onOpenEvent, onToggleTask, canToggle }) {
  const today = todayKey();
  const ws = weekStart(day);
  const week = rangeKeys(ws, 7);

  const occ = useMemo(
    () => expandEvents(events.filter((e) => visible(e.assignees || [], selected)), ws, addDays(ws, 6)),
    [events, selected, ws],
  );
  const cels = useMemo(() => celebrationsWeek(members.filter((m) => selected.includes(m.id)), ws), [members, selected, ws]);
  const dayCels = (k) => cels.filter((c) => c.date === k);
  const dayTasks = (k) => tasks.filter((t) => visible(t.assignees || [], selected) && taskOnDate(t, k));

  const dayItems = occ.filter((o) => o.date === day);
  const tasksToday = dayTasks(day);

  return (
    <div className="stack">
      <Segmented value={view} onChange={setView} options={[['day', 'Deň'], ['week', 'Týždeň']]} />

      <div className="week-nav">
        <button className="icon-btn" aria-label="Predchádzajúci týždeň" onClick={() => setDay(addDays(day, -7))}><Chevron dir="left" /></button>
        <span className="week-label">{formatWeek(ws)}</span>
        <button className="icon-btn" aria-label="Nasledujúci týždeň" onClick={() => setDay(addDays(day, 7))}><Chevron dir="right" /></button>
        {day !== today && (
          <button className="link today-link" onClick={() => setDay(today)}>Dnes</button>
        )}
      </div>

      {view === 'day' && (
        <>
          <div className="day-strip">
            {week.map((k, i) => {
              const has = occ.some((o) => o.date === k) || dayTasks(k).length > 0 || dayCels(k).length > 0;
              return (
                <button key={k} className={`day-cell ${k === day ? 'on' : ''} ${k === today ? 'today' : ''}`} onClick={() => setDay(k)} aria-label={formatDay(k, today)} aria-pressed={k === day}>
                  <span className="dc-label">{DAY_SHORT[i]}</span>
                  <span className="dc-date">{fromKey(k).getDate()}</span>
                  <span className={`dc-dot ${has ? 'has' : ''}`} />
                </button>
              );
            })}
          </div>

          <p className="section-title">{formatDay(day, today)}</p>

          {dayCels(day).map((c) => (
            <div key={c.key} className={`card celeb-card ${c.kind}`}>
              <span className="celeb-icon"><CelebIcon kind={c.kind} /></span>
              <div className="grow"><strong>{c.label}</strong>{c.sub && <span className="muted small">{c.sub}</span>}</div>
              <Avatar member={c.member} size={32} />
            </div>
          ))}

          {dayItems.length === 0 && tasksToday.length === 0 && dayCels(day).length === 0 && (
            <div className="card empty-small">Pre vybraných členov nie je v tento deň nič naplánované.</div>
          )}

          {dayItems.map((o) => (
            <button key={o.key} className="card event-card" onClick={() => onOpenEvent(o)}>
              <div className="ev-time"><strong>{occTime(o)[0]}</strong><span className="muted small">{occTime(o)[1]}</span></div>
              <div className="grow">
                <strong className="ev-title">{occTitle(o)}</strong>
                <div className="ev-meta">
                  <TypeTag type={o.type} />
                  {o.repeat && <span className="muted small">{repeatText(o.repeat)}</span>}
                  {o.moved && <span className="muted small">presunuté</span>}
                  <span className="push-right"><AvatarStack ids={o.assignees} members={members} /></span>
                </div>
              </div>
            </button>
          ))}

          {tasksToday.length > 0 && (
            <>
              <p className="section-title small-title">Úlohy</p>
              {tasksToday.map((t) => {
                const done = Boolean(t.completions?.[day]);
                return (
                  <div key={t.id} className="card task-row">
                    <button className={`check ${done ? 'on' : ''}`} disabled={!canToggle(t)} aria-pressed={done}
                      aria-label={`${done ? 'Označiť ako nesplnenú' : 'Označiť ako splnenú'}: ${t.title}`} onClick={() => onToggleTask(t, day, !done)}>
                      <span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg></span>
                    </button>
                    <span className={`grow task-title ${done ? 'done' : ''}`}>{t.title}</span>
                    <AvatarStack ids={t.assignees} members={members} />
                  </div>
                );
              })}
            </>
          )}
        </>
      )}

      {view === 'week' && (
        <div className="stack-sm">
          {week.map((k, i) => {
            const items = occ.filter((o) => o.date === k);
            const tc = dayTasks(k).length;
            return (
              <button key={k} className={`card week-row ${k === today ? 'today' : ''}`} onClick={() => { setDay(k); setView('day'); }}>
                <div className="wr-day"><span className="muted small">{DAY_SHORT[i]}</span><strong>{fromKey(k).getDate()}</strong></div>
                <div className="grow wr-items">
                  {items.length === 0 && tc === 0 && dayCels(k).length === 0 && <span className="muted small">Voľno</span>}
                  {dayCels(k).map((c) => (
                    <span key={c.key} className={`wr-item celeb ${c.kind}`}><span className="wr-text"><CelebIcon kind={c.kind} /> {c.label}{c.sub ? ` (${c.sub})` : ''}</span></span>
                  ))}
                  {items.map((o) => (
                    <span key={o.key} className="wr-item"><span className="wr-text"><b>{occTime(o)[0] === 'do' ? `do ${o.end}` : occTime(o)[0]}</b> {occTitle(o)}</span><AvatarStack ids={o.assignees} members={members} size={20} /></span>
                  ))}
                  {tc > 0 && <span className="muted small">{tc === 1 ? '1 úloha' : tc < 5 ? `${tc} úlohy` : `${tc} úloh`}</span>}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
