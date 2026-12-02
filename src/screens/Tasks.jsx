import { useState } from 'react';
import { deleteTask } from '../data';
import { taskOccurrence, todayKey, formatDay, shortDate, addDays } from '../dates';

const DONE_DAYS = 7; // ako dlho sa ukazujú splnené úlohy
import { AvatarStack, Sheet, ConfirmButton, errorText, LinkedText } from '../ui.jsx';

const visible = (ids, selected) => ids.some((id) => selected.includes(id));
const plural = (n) => (n === 1 ? '1 nesplnená úloha' : n >= 2 && n <= 4 ? `${n} nesplnené úlohy` : `${n} nesplnených úloh`);

function TaskRow({ t, members, canToggle, onToggle, onOpen, today }) {
  const late = !t.occ.done && t.occ.date < today;
  const when = t.occ.date === today ? 'Dnes' : formatDay(t.occ.date, today);
  return (
    <div className="card task-row">
      <button className={`check ${t.occ.done ? 'on' : ''}`} disabled={!canToggle} aria-pressed={t.occ.done}
        aria-label={`${t.occ.done ? 'Označiť ako nesplnenú' : 'Označiť ako splnenú'}: ${t.title}`} onClick={() => onToggle(t, t.occ.date, !t.occ.done)}>
        <span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg></span>
      </button>
      <button className="grow task-body" onClick={() => onOpen(t)}>
        <span className={`task-title ${t.occ.done ? 'done' : ''}`}>{t.title}</span>
        <span className={`small ${late ? 'late' : 'muted'}`}>
          {when}{t.time ? ` ${t.time.replace(/^0(\d)/, '$1')}` : ''}{t.remind !== null && t.remind !== undefined && t.time ? ' 🔔' : ''}{t.repeat ? ` · ${t.repeat.freq === 'daily' ? 'každý deň' : 'každý týždeň'}` : ''}
          {t.occ.prevDone ? ` · minulý termín splnený` : ''}
          {t.note ? <span className="note-flag" aria-label={/https?:\/\/|www\./i.test(t.note) ? 'má odkaz' : 'má popis'}> · {/https?:\/\/|www\./i.test(t.note) ? '🔗 odkaz' : '📝 popis'}</span> : null}
        </span>
      </button>
      <AvatarStack ids={t.assignees} members={members} size={28} />
    </div>
  );
}

export default function Tasks({ familyId, tasks, members, selected, me, canToggle, onToggle, flash, onEdit }) {
  const today = todayKey();
  const [open, setOpen] = useState(null);
  const list = tasks
    .filter((t) => visible(t.assignees || [], selected))
    .map((t) => ({ ...t, occ: taskOccurrence(t, today) }))
    .sort((a, b) => a.occ.date.localeCompare(b.occ.date));

  const late = list.filter((t) => !t.occ.done && t.occ.date < today);
  const now = list.filter((t) => !t.occ.done && t.occ.date === today);
  const later = list.filter((t) => !t.occ.done && t.occ.date > today);
  const [showOld, setShowOld] = useState(false);
  const allDone = list.filter((t) => t.occ.done).reverse();
  const limit = addDays(today, -DONE_DAYS);
  const recentDone = allDone.filter((t) => t.occ.date >= limit);
  const olderDone = allDone.filter((t) => t.occ.date < limit);
  const done = showOld ? allDone : recentDone;
  const openCount = late.length + now.length + later.length;

  const canDelete = (t) => me.role === 'parent' || t.createdBy === me.id;
  const row = (t) => <TaskRow key={t.id} t={t} members={members} today={today} canToggle={canToggle(t)} onToggle={onToggle} onOpen={setOpen} />;

  return (
    <div className="stack">
      <p className="section-title">{plural(openCount)}</p>
      {list.length === 0 && <div className="card empty-small">Zatiaľ tu nie sú žiadne úlohy. Pridajte prvú tlačidlom +.</div>}
      {late.length > 0 && <><p className="group-title late">Po termíne</p>{late.map(row)}</>}
      {now.length > 0 && <><p className="group-title">Dnes</p>{now.map(row)}</>}
      {later.length > 0 && <><p className="group-title">Nadchádzajúce</p>{later.map(row)}</>}
      {done.length > 0 && <><p className="group-title">Splnené{showOld ? '' : ` za posledných ${DONE_DAYS} dní`}</p>{done.map(row)}</>}
      {olderDone.length > 0 && (
        <button className="link center" onClick={() => setShowOld(!showOld)}>
          {showOld ? 'Skryť staršie splnené' : `Zobraziť staršie splnené (${olderDone.length})`}
        </button>
      )}

      {open && (
        <Sheet title={open.title} onClose={() => setOpen(null)}>
          <div className="stack">
            <div className="detail-list">
              <div>Termín: <strong>{formatDay(open.due, today)}</strong></div>
              {open.repeat && <div className="muted">Opakuje sa {open.repeat.freq === 'daily' ? 'každý deň' : 'každý týždeň'}</div>}
              {open.repeat && Object.keys(open.completions || {}).length > 0 && (
                <div className="muted small">Splnené: {Object.keys(open.completions).sort().slice(-5).map(shortDate).join(', ')}</div>
              )}
              {open.note && <LinkedText text={open.note} className="task-note" />}
              <div className="member-line"><AvatarStack ids={open.assignees} members={members} /> <span className="muted small">{open.assignees.map((id) => members.find((m) => m.id === id)?.name).filter(Boolean).join(', ')}</span></div>
            </div>
            {me.role === 'parent' && (
              <button className="btn secondary" onClick={() => { const t = tasks.find((x) => x.id === open.id); setOpen(null); onEdit(t); }}>Upraviť úlohu</button>
            )}
            {canDelete(open) && (
              <ConfirmButton label="Zmazať úlohu" confirmLabel="Naozaj zmazať? Kliknite znova."
                onConfirm={async () => { try { await deleteTask(familyId, open.id); setOpen(null); flash('Úloha zmazaná.'); } catch (e) { flash(errorText(e)); } }} />
            )}
          </div>
        </Sheet>
      )}
    </div>
  );
}
