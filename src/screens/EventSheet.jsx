import { useState } from 'react';
import { cancelOccurrence, moveOccurrence, restoreOccurrence, pauseEvent, resumeEvent, deleteEvent } from '../data';
import { formatDay, repeatText, activePause, shortDate, todayKey, addDays, diffDays, DAY_SHORT, weekday, overnight } from '../dates';
import { Sheet, AvatarStack, TypeTag, ConfirmButton, blockEnter, errorText, LinkedText } from '../ui.jsx';

export default function EventSheet({ familyId, occ, isParent, members, onClose, onDone, onEdit }) {
  const [mode, setMode] = useState(null); // 'move' | 'pause'
  const multi = Boolean(occ.span);
  const [date, setDate] = useState(multi ? occ.origDate : occ.date);
  const [endDate, setEndDate] = useState(occ.endDate || '');
  const [start, setStart] = useState(multi ? occ.evStart : occ.start);
  const [end, setEnd] = useState(multi ? occ.evEnd : occ.end);
  const dayShort = (k) => `${DAY_SHORT[weekday(k)]} ${shortDate(k)}`;
  const changeStartDate = (v) => { if (multi) setEndDate(addDays(v, diffDays(date, endDate))); setDate(v); };
  const today = todayKey();
  const [from, setFrom] = useState(today > occ.date ? today : occ.date);
  const [to, setTo] = useState(addDays(today > occ.date ? today : occ.date, 30));
  const [err, setErr] = useState('');
  const pause = activePause(occ, today);

  const run = async (fn, msg) => {
    setErr('');
    try { await fn(); onDone(msg); } catch (e) { setErr(errorText(e)); }
  };

  return (
    <Sheet title={occ.title} onClose={onClose}>
      <div className="stack">
        <div className="detail-list">
          <div><TypeTag type={occ.type} />{occ.moved && <span className="muted small"> · presunutý termín</span>}</div>
          {multi
            ? <div><strong>{dayShort(occ.origDate)} – {dayShort(occ.endDate)}</strong>{occ.allDay ? ' · celé dni' : `, začiatok ${occ.evStart}, koniec ${occ.evEnd}`}<div className="muted small">Dnes zobrazený deň {occ.span.index} z {occ.span.total}</div></div>
            : <div><strong>{formatDay(occ.date, today)}</strong>{occ.allDay ? ' · celý deň' : `, ${occ.start} – ${occ.end}${overnight(occ) ? ' nasledujúceho dňa' : ''}`}</div>}
          {occ.repeat && <div className="muted">Opakuje sa: {repeatText(occ.repeat)}</div>}
          {occ.remind !== undefined && occ.remind !== null && (
            <div className="muted">🔔 {occ.remind === 0 ? 'bez pripomienky' : occ.remind === 'day' ? 'pripomienka deň vopred o 18:00' : `pripomienka ${occ.remind < 60 ? `${occ.remind} minút` : occ.remind === 60 ? '1 hodinu' : `${occ.remind / 60} hodiny`} vopred`}</div>
          )}
          {pause && <div className="pause-note">Pozastavené {shortDate(pause.from)} – {shortDate(pause.to)}</div>}
          {occ.note && <LinkedText text={occ.note} className="task-note" />}
          <div className="member-line"><AvatarStack ids={occ.assignees} members={members} /> <span className="muted small">{occ.assignees.map((id) => members.find((m) => m.id === id)?.name).filter(Boolean).join(', ')}</span></div>
        </div>

        {isParent && mode === null && (
          <div className="stack-sm">
            {occ.repeat?.freq === 'dates' && <button className="btn secondary" onClick={() => onEdit(occ.id)}>Pridať alebo odobrať dni</button>}
            <button className="btn secondary" onClick={() => onEdit(occ.id)}>{occ.repeat ? 'Upraviť celú sériu' : 'Upraviť udalosť'}</button>
            <button className="btn secondary" onClick={() => setMode('move')}>{occ.repeat ? 'Presunúť tento termín' : 'Presunúť alebo zmeniť termín'}</button>
            {occ.moved && occ.repeat && (
              <button className="btn secondary" onClick={() => run(() => restoreOccurrence(familyId, occ, occ.origDate), 'Pôvodný termín obnovený.')}>Vrátiť pôvodný termín</button>
            )}
            {occ.repeat && (pause
              ? <button className="btn secondary" onClick={() => run(() => resumeEvent(familyId, occ, today), 'Opakovanie obnovené.')}>Zrušiť pozastavenie</button>
              : <button className="btn secondary" onClick={() => setMode('pause')}>Pozastaviť opakovanie</button>)}
            {occ.repeat && (
              <ConfirmButton className="btn secondary" label="Zrušiť len tento termín" confirmLabel="Naozaj zrušiť tento termín?"
                onConfirm={() => run(() => cancelOccurrence(familyId, occ, occ.origDate), 'Termín zrušený.')} />
            )}
            <ConfirmButton label={occ.repeat ? 'Zmazať celú sériu' : 'Zmazať udalosť'} confirmLabel="Naozaj zmazať? Kliknite znova."
              onConfirm={() => run(() => deleteEvent(familyId, occ), 'Udalosť zmazaná.')} />
          </div>
        )}

        {mode === 'move' && (
          <form className="stack" onKeyDown={blockEnter} onSubmit={(e) => {
            e.preventDefault();
            if (multi && endDate <= date) { setErr('Koniec musí byť po dátume začiatku.'); return; }
            if (!multi && !occ.allDay && end === start) { setErr('Začiatok a koniec nemôžu byť rovnaké.'); return; }
            run(() => moveOccurrence(familyId, occ, occ.origDate, { date, start, end, endDate: multi ? endDate : undefined }), 'Termín presunutý.');
          }}>
            <div className="row-fields">
              <label className="field grow-field">{multi ? 'Od dátumu' : 'Nový dátum'}<input type="date" required value={date} onChange={(e) => changeStartDate(e.target.value)} /></label>
              {multi && <label className="field grow-field">Do dátumu<input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} /></label>}
            </div>
            {!occ.allDay && (
              <div className="row-fields">
                <label className="field grow-field">{multi ? 'Začiatok (prvý deň)' : 'Od'}<input type="time" required value={start} onChange={(e) => setStart(e.target.value)} /></label>
                <label className="field grow-field">{multi ? 'Koniec (posledný deň)' : 'Do'}<input type="time" required value={end} onChange={(e) => setEnd(e.target.value)} /></label>
              </div>
            )}
            {occ.repeat && <p className="muted small">Zmení sa iba tento jeden termín, ostatné ostávajú.</p>}
            <div className="row-buttons"><button type="button" className="btn secondary" onClick={() => setMode(null)}>Späť</button><button className="btn primary">Uložiť</button></div>
          </form>
        )}

        {mode === 'pause' && (
          <form className="stack" onKeyDown={blockEnter} onSubmit={(e) => { e.preventDefault(); if (to < from) { setErr('Koniec pozastavenia musí byť po začiatku.'); return; } run(() => pauseEvent(familyId, occ, from, to), 'Opakovanie pozastavené.'); }}>
            <div className="row-fields">
              <label className="field grow-field">Od<input type="date" required value={from} onChange={(e) => setFrom(e.target.value)} /></label>
              <label className="field grow-field">Do<input type="date" required value={to} onChange={(e) => setTo(e.target.value)} /></label>
            </div>
            <p className="muted small">Počas pozastavenia sa termíny nezobrazia. Potom sa opakovanie obnoví samo.</p>
            <div className="row-buttons"><button type="button" className="btn secondary" onClick={() => setMode(null)}>Späť</button><button className="btn primary">Pozastaviť</button></div>
          </form>
        )}

        {err && <p className="error" role="alert">{err}</p>}
      </div>
    </Sheet>
  );
}
