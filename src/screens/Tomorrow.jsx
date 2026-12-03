import { useMemo } from 'react';
import { Sheet, Avatar, CheckMark, hasLink } from '../ui.jsx';
import { expandEvents, formatDay, todayKey } from '../dates';
import { celebrationsIn } from '../celebrations.js';
import { generateDigest } from '../../worker/src/digest.js';
import { taskOnDate } from './Calendar.jsx';

const TYPE_COLOR = { kruzok: '#0D9488', lekar: '#DC2626', praca: '#2563EB', ine: '#64748B' };
const short = (hm) => (hm || '').replace(/^0(\d)/, '$1');
const timeOf = (o) => (o.allDay || !o.start ? 'celý deň' : short(o.start));
const sortKey = (o) => (o.allDay || !o.start ? '' : o.start);

// prvý riadok popisu, ktorý nie je len odkaz – „čo nezabudnúť“
const prepLine = (note) => (note || '').split('\n').map((l) => l.trim()).find((l) => l && !/^(https?:\/\/|www\.)\S+$/i.test(l)) || '';

// Prehľad jedného dňa (zajtrajška): zhrnutie, program podľa ľudí, čo nezabudnúť
export default function Tomorrow({ day, events, tasks, members, region, onClose, onOpenDay, onOpenEvent, onToggleTask, canToggle }) {
  const byId = useMemo(() => Object.fromEntries(members.map((m) => [m.id, m])), [members]);
  const occ = useMemo(() => expandEvents(events, day, day).sort((a, b) => sortKey(a).localeCompare(sortKey(b))), [events, day]);
  const ts = useMemo(() => tasks.filter((t) => taskOnDate(t, day)), [tasks, day]);
  const cels = useMemo(() => celebrationsIn(members, [day]), [members, day]);
  const summary = useMemo(() => generateDigest({
    ev: occ, tasks: ts.filter((t) => !(t.completions || {})[day]),
    cels: cels.map((c) => ({ kind: c.kind, name: (c.member.name || '').split(' ')[0] })),
    members: byId, readerId: 'app', tomorrow: day, region,
  }), [occ, ts, cels, byId, day, region]);

  const people = members
    .map((m) => ({
      m,
      ev: occ.filter((o) => (o.assignees || []).includes(m.id)),
      ts: ts.filter((t) => (t.assignees || []).includes(m.id)),
    }))
    .filter((p) => p.ev.length || p.ts.length);
  const prep = occ.map((o) => ({ o, line: prepLine(o.note) })).filter((x) => x.line);
  const isTomorrow = day > todayKey();

  return (
    <Sheet title={isTomorrow ? `Zajtra · ${formatDay(day, '').replace(/^\S+/, (w) => w.toLowerCase())}` : formatDay(day, todayKey(), true)} onClose={onClose}>
      <div className="tm">
        {summary && (
          <div className="tm-hero">
            <b>{summary.title}</b>
            <p>{summary.body.split('\n')[0]}</p>
          </div>
        )}

        {people.length === 0 && <div className="card empty-small">Na tento deň nie je nič naplánované.</div>}
        {people.map(({ m, ev, ts: mts }) => (
          <section key={m.id} className="tm-person">
            <header><Avatar member={m} size={34} /><b>{m.name}</b><span className="muted small">{ev.length + mts.length} {ev.length + mts.length === 1 ? 'vec' : ev.length + mts.length < 5 ? 'veci' : 'vecí'}</span></header>
            {[...ev.map((o) => ({ k: sortKey(o) || '00:00', o })), ...mts.map((t) => ({ k: t.time || '99:99', t }))]
              .sort((a, b) => a.k.localeCompare(b.k))
              .map(({ o, t }) => (o ? (
                <button key={o.key} type="button" className="tm-row" onClick={() => onOpenEvent?.(o)}>
                  <span className="tm-time">{timeOf(o)}</span>
                  <span className="agenda-bar" style={{ background: TYPE_COLOR[o.type] || TYPE_COLOR.ine }} />
                  <span className="tm-title">{o.title}{o.note && hasLink(o.note) ? ' 🔗' : ''}{o.assignees.length > 1 ? <span className="muted small"> · aj {o.assignees.filter((x) => x !== m.id).map((x) => byId[x]?.name).filter(Boolean).join(', ')}</span> : null}</span>
                </button>
              ) : (() => {
                const done = Boolean((t.completions || {})[day]);
                return (
                  <div key={t.id} className="tm-row">
                    <span className="tm-time">{t.time ? short(t.time) : 'úloha'}</span>
                    <button type="button" className={`check ${done ? 'on' : ''}`} disabled={!canToggle?.(t)} aria-label={done ? 'Označiť ako nesplnené' : 'Označiť ako splnené'} onClick={() => onToggleTask?.(t, day)}><span><CheckMark /></span></button>
                    <span className={`tm-title ${done ? 'done' : ''}`}>{t.title}</span>
                  </div>
                );
              })()))}
          </section>
        ))}

        {prep.length > 0 && (
          <section className="tm-prep">
            <header><span aria-hidden="true">🎒</span><b>Nezabudnite</b></header>
            <ul>
              {prep.map(({ o, line }) => <li key={o.key}><b>{o.title}:</b> {line}</li>)}
            </ul>
          </section>
        )}

        <button type="button" className="btn secondary" onClick={() => onOpenDay?.(day)}>Otvoriť v kalendári</button>
      </div>
    </Sheet>
  );
}
