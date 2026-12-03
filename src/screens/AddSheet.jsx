import { useState } from 'react';
import { addTask, addEvent, updateTask, updateEvent } from '../data';
import { DAY_SHORT, weekday, addDays } from '../dates';
import DatesPicker from '../DatesPicker.jsx';
import { ReminderField } from '../ui.jsx';
import { Sheet, Segmented, MemberChips, CheckMark, blockEnter, errorText, NoteField } from '../ui.jsx';
import { getTypes, shade } from '../eventTypes.js';

const plusHour = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

// edit = { kind: 'task' | 'event', item } pri úprave existujúcej úlohy alebo udalosti
// defaultKind: čo sa predvolene pridáva; taskOnly: karta Úlohy pridáva iba úlohy
export default function AddSheet({ familyId, me, members, initialDate, onClose, onSaved, edit = null, defaultKind = 'task', taskOnly = false }) {
  const isParent = me.role === 'parent';
  const it = edit?.item || {};
  const ev = edit?.kind === 'event';
  const startDate = edit ? (ev ? it.date : it.due) : initialDate;
  const [kind, setKind] = useState(edit?.kind || (isParent && !taskOnly ? defaultKind : 'task'));
  const [title, setTitle] = useState(it.title || '');
  const [note, setNote] = useState(it.note || '');
  const [remind, setRemind] = useState(typeof it.remind === 'number' ? it.remind : null);
  const [taskTime, setTaskTime] = useState(it.time || '');
  const [type, setType] = useState(it.type || ''); // nová udalosť: typ nie je predvolený
  const [who, setWho] = useState(it.assignees || (isParent ? [] : [me.id]));
  const [date, setDate] = useState(startDate);
  const [start, setStart] = useState(it.start || '16:00');
  const [end, setEnd] = useState(it.end || '17:00');
  const [repeat, setRepeat] = useState(it.repeat?.freq || 'none'); // none | daily | weekly
  const [allDay, setAllDay] = useState(Boolean(it.allDay));
  const [multi, setMulti] = useState(Boolean(it.endDate));
  const [endDate, setEndDate] = useState(it.endDate || addDays(startDate, 2));
  const [days, setDays] = useState(it.repeat?.days || [weekday(startDate)]);
  const [until, setUntil] = useState(it.repeat?.until || '');
  const [dates, setDates] = useState(it.repeat?.dates || (startDate ? [startDate] : []));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const toggle = (list, setList, v) => setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const changeDate = (v) => {
    setDate(v);
    if (endDate <= v) setEndDate(addDays(v, 1));
    if (repeat === 'weekly' && days.length === 1) setDays([weekday(v)]);
  };

  const save = async (ev) => {
    ev.preventDefault();
    if (!title.trim()) { setErr('Doplňte názov.'); return; }
    if (kind === 'task' && remind !== null && !taskTime) { setErr('Pre pripomienku úlohy zadajte aj čas.'); return; }
    if (kind === 'event' && !type) { setErr(`Vyberte typ udalosti: ${getTypes().map((t) => t.label.toLowerCase()).join(', ')}.`); return; }
    if (!who.length) { setErr('Vyberte aspoň jedného člena rodiny.'); return; }
    const pickDates = kind === 'event' && repeat === 'dates';
    if (pickDates && !dates.length) { setErr('Označte v kalendári aspoň jeden deň.'); return; }
    if (!pickDates && !date) { setErr('Vyberte dátum.'); return; }
    if (kind === 'event' && multi && endDate <= date) { setErr('Koniec viacdňovej udalosti musí byť po dátume začiatku.'); return; }
    if (kind === 'event' && !allDay && !multi && end === start) { setErr('Začiatok a koniec nemôžu byť rovnaké.'); return; }
    if (repeat === 'weekly' && kind === 'event' && !days.length) { setErr('Vyberte aspoň jeden deň v týždni.'); return; }
    if (kind === 'event' && repeat !== 'none' && until && until < date) { setErr('Koniec série musí byť po začiatku.'); return; }
    setBusy(true); setErr('');
    try {
      if (kind === 'task') {
        const data = { title: title.trim(), note: note.trim() || null, time: taskTime || null, remind: taskTime ? remind : null, assignees: who, due: date, repeat: repeat === 'none' ? null : { freq: repeat } };
        if (edit) await updateTask(familyId, it.id, data);
        else await addTask(familyId, data, me.id);
      } else {
        // prvý výskyt opakovanej udalosti posunieme na najbližší vybraný deň
        let first = pickDates ? dates[0] : date;
        if (repeat === 'weekly') { while (!days.includes(weekday(first))) first = addDays(first, 1); }
        const data = {
          title: title.trim(), note: note.trim() || null, remind, type, assignees: who, date: first,
          endDate: multi ? endDate : null, allDay, start: allDay ? '' : start, end: allDay ? '' : end,
          repeat: pickDates ? { freq: 'dates', dates: [...new Set(dates)].sort() } : multi || repeat === 'none' ? null : {
            ...(repeat === 'daily' ? { freq: 'daily' } : { freq: 'weekly', days: [...days].sort() }),
            ...(until ? { until } : {}),
          },
        };
        if (edit) await updateEvent(familyId, it.id, data);
        else await addEvent(familyId, data, me.id);
      }
      const what = kind === 'task' ? 'Úloha' : 'Udalosť';
      onSaved(edit ? `${what} upravená.` : `${what} uložená.`, kind, kind === 'event' && repeat === 'dates' ? dates[0] : date);
    } catch (e) { setErr(errorText(e)); setBusy(false); }
  };

  return (
    <Sheet title={edit ? (kind === 'task' ? 'Upraviť úlohu' : 'Upraviť udalosť') : kind === 'task' ? 'Nová úloha' : 'Nová udalosť'} onClose={onClose}>
      <form className="stack" onKeyDown={blockEnter} onSubmit={save}>
        {edit && ev && it.repeat && <p className="muted small">Zmeny platia pre celú sériu. Presunuté alebo zrušené jednotlivé termíny ostávajú.</p>}
        {isParent && !edit && !taskOnly && <Segmented value={kind} onChange={(v) => { setKind(v); setRepeat('none'); }} options={[['event', 'Udalosť'], ['task', 'Úloha']]} />}

        <label className="field">Názov
          <input required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'task' ? 'napr. Vyniesť smeti' : 'napr. Plávanie'} />
        </label>

        <NoteField value={note} onChange={setNote} />

        {kind === 'event' && (
          <div className="field-group">
            <span className="field-label">Typ</span>
            <div className="chips type-chips">
              {getTypes().map((t) => (
                <button key={t.id} type="button" aria-pressed={type === t.id} className={`pick-chip ${type === t.id ? 'on' : ''}`}
                  style={type === t.id ? { background: shade(t.color, 0.15), color: '#fff', borderColor: shade(t.color, 0.15) } : undefined}
                  onClick={() => setType(t.id)}>
                  {type === t.id ? <CheckMark /> : <span className="type-dot" style={{ background: t.color }} />}{t.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {isParent && (
          <div className="field-group">
            <span className="field-label">Pre koho (aj viacerých)</span>
            <MemberChips members={members} selected={who} onToggle={(id) => toggle(who, setWho, id)} />
          </div>
        )}

        {kind === 'event' && repeat === 'dates' ? (
          <p className="muted small">Dni udalosti označíte nižšie v časti Opakovanie.</p>
        ) : (<>
        <div className="row-fields">
          <label className="field grow-field">{kind === 'task' ? 'Termín' : multi ? 'Od dátumu' : 'Dátum'}
            <input type="date" required value={date} onChange={(e) => changeDate(e.target.value)} />
          </label>
          {kind === 'task' && (
            <label className="field grow-field">Čas <span className="muted small">(nepovinné)</span>
              <input type="time" value={taskTime} onChange={(e) => setTaskTime(e.target.value)} />
            </label>
          )}
          {kind === 'event' && multi && (
            <label className="field grow-field">Do dátumu
              <input type="date" required min={addDays(date, 1)} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
          )}
        </div>
        {kind === 'event' && (
          <button type="button" className="note-toggle" onClick={() => { setMulti(!multi); setRepeat('none'); }}>
            {multi ? '✕ Len jeden deň' : '＋ Trvá viac dní (napr. tábor, dovolenka)'}
          </button>
        )}
        </>)}

        {kind === 'event' && (
          <div className="field-group">
            <span className="field-label">Čas</span>
            <Segmented value={allDay ? 'allday' : 'time'} onChange={(v) => setAllDay(v === 'allday')} options={[['time', 'Od – do'], ['allday', 'Celý deň']]} />
          </div>
        )}
        {kind === 'event' && !allDay && (
        <div className="row-fields">
              <label className="field grow-field">{multi ? 'Začiatok (prvý deň)' : 'Od'}
                <input type="time" required value={start} onChange={(e) => { setStart(e.target.value); if (!multi && end <= e.target.value) setEnd(plusHour(e.target.value)); }} />
              </label>
              <label className="field grow-field">{multi ? 'Koniec (posledný deň)' : 'Do'}
                <input type="time" required value={end} onChange={(e) => setEnd(e.target.value)} />
              </label>
        </div>
        )}
        {kind === 'event' && !allDay && !multi && end && start && end < start && (
          <p className="hint time-hint">Končí nasledujúci deň o {end} (napr. nočná služba).</p>
        )}
        {kind === 'task' && (
          <ReminderField value={remind} onChange={setRemind}
            hint={taskTime ? null : 'Pripomienka sa počíta od času úlohy – vyplňte ho vyššie.'} />
        )}
        {kind === 'event' && (
          <ReminderField value={remind} onChange={setRemind}
            hint={allDay ? 'Pri celodennej udalosti sa počíta od 8:00.' : multi ? 'Počíta sa od začiatku prvého dňa.' : null} />
        )}

        {!(kind === 'event' && multi) && <div className="field-group">
          <span className="field-label">Opakovanie</span>
          <Segmented value={repeat} onChange={(v) => { if (v === 'dates' && !dates.length && date) setDates([date]); setRepeat(v); }}
            options={kind === 'event'
              ? [['none', 'Nie'], ['weekly', 'Týždenne'], ['daily', 'Denne'], ['dates', 'Vybrané dni']]
              : [['none', 'Neopakuje sa'], ['weekly', 'Každý týždeň'], ['daily', 'Každý deň']]} />
          {kind === 'event' && repeat === 'dates' && (
            <>
              <DatesPicker value={dates} onChange={setDates} startMonth={dates[0] || date} />
              <span className="hint">Napr. služby v práci: označte všetky dni z rozpisu. Ďalšie dni doplníte neskôr cez „Pridať alebo odobrať dni“.</span>
            </>
          )}
          {kind === 'event' && repeat === 'weekly' && (
            <div className="day-picks" role="group" aria-label="Dni v týždni">
              {DAY_SHORT.map((d, i) => (
                <button key={d} type="button" aria-pressed={days.includes(i)} className={days.includes(i) ? 'on' : ''} onClick={() => toggle(days, setDays, i)}>{d}</button>
              ))}
            </div>
          )}
          {kind === 'event' && repeat !== 'none' && repeat !== 'dates' && (
            <label className="field">Koniec série (nepovinné)
              <input type="date" min={date} value={until} onChange={(e) => setUntil(e.target.value)} />
              <span className="hint">{until ? 'Posledný termín bude najneskôr v tento deň.' : 'Bez dátumu sa udalosť opakuje stále. Napr. krúžok do konca školského roka: 30. 6.'}</span>
            </label>
          )}
        </div>}

        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>{edit ? 'Uložiť zmeny' : 'Uložiť'}</button>
      </form>
    </Sheet>
  );
}
