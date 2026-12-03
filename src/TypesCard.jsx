import { useState } from 'react';
import { Sheet, ConfirmButton, blockEnter, errorText } from './ui.jsx';
import { PALETTE, MAX_TYPES, normalizeTypes } from './eventTypes.js';
import { saveEventTypes, deleteEventType } from './data';

// Rodina → Typy udalostí: premenovanie, farba, pridanie, odstránenie
export default function TypesCard({ familyId, family, isParent, flash }) {
  const types = normalizeTypes(family.eventTypes);
  const [edit, setEdit] = useState(null); // { id?, label, color }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const openNew = () => {
    const used = new Set(types.map((t) => t.color));
    setErr(''); setEdit({ label: '', color: PALETTE.find((c) => !used.has(c)) || PALETTE[0] });
  };
  const save = async (e) => {
    e?.preventDefault();
    const label = edit.label.trim();
    if (!label) { setErr('Zadajte názov typu.'); return; }
    if (types.some((t) => t.label.toLowerCase() === label.toLowerCase() && t.id !== edit.id)) { setErr('Takýto typ už existuje.'); return; }
    setBusy(true); setErr('');
    try {
      const list = edit.id
        ? types.map((t) => (t.id === edit.id ? { ...t, label, color: edit.color } : t))
        : [...types.filter((t) => t.id !== 'ine'), { id: `t${Date.now().toString(36)}`, label, color: edit.color }, types.find((t) => t.id === 'ine')];
      await saveEventTypes(familyId, list);
      setEdit(null); flash?.('Typy udalostí uložené.');
    } catch (e2) { setErr(errorText(e2)); }
    setBusy(false);
  };
  const remove = async () => {
    setBusy(true); setErr('');
    try {
      const moved = await deleteEventType(familyId, types, edit.id);
      setEdit(null); flash?.(moved ? `Typ odstránený, ${moved} ${moved === 1 ? 'udalosť presunutá' : moved < 5 ? 'udalosti presunuté' : 'udalostí presunutých'} do „Iné“.` : 'Typ odstránený.');
    } catch (e2) { setErr(errorText(e2)); }
    setBusy(false);
  };

  return (
    <div className="card types-card">
      <div className="todo-head"><b>🏷️ Typy udalostí</b>
        {isParent && types.length < MAX_TYPES && <button type="button" className="link small" onClick={openNew}>＋ Pridať</button>}
      </div>
      <div className="types-list">
        {types.map((t) => (
          <button key={t.id} type="button" className="type-pill" disabled={!isParent} onClick={() => { setErr(''); setEdit({ ...t }); }}>
            <span className="type-dot" style={{ background: t.color }} />{t.label}
          </button>
        ))}
      </div>
      {isParent && <span className="hint">Ťuknutím typ premenujete alebo zmeníte farbu. Najviac {MAX_TYPES} typov.</span>}

      {edit && (
        <Sheet title={edit.id ? 'Upraviť typ' : 'Nový typ udalosti'} onClose={() => setEdit(null)}>
          <form className="stack" onSubmit={save} onKeyDown={blockEnter}>
            <label className="field">Názov
              <input autoFocus maxLength={16} value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} placeholder="napr. Škola, Šport, Návšteva" />
            </label>
            <div className="field-group">
              <span className="field-label">Farba</span>
              <div className="palette">
                {PALETTE.map((c) => {
                  const taken = types.some((t) => t.color === c && t.id !== edit.id);
                  return (
                    <button key={c} type="button" className={`swatch ${edit.color === c ? 'on' : ''}`} style={{ background: c, opacity: taken && edit.color !== c ? 0.35 : 1 }}
                      aria-label={taken ? 'Farba už použitá' : 'Farba'} aria-pressed={edit.color === c} onClick={() => setEdit({ ...edit, color: c })} />
                  );
                })}
              </div>
              <span className="hint">Bledšie farby už majú iné typy – radšej zvoľte inú, aby sa v kalendári dali rozlíšiť.</span>
            </div>
            {err && <p className="error" role="alert">{err}</p>}
            <button type="button" className="btn primary" disabled={busy} onClick={save}>Uložiť</button>
            {edit.id && edit.id !== 'ine' && (
              <ConfirmButton label="Odstrániť typ" confirmLabel="Naozaj odstrániť? Udalosti prejdú do „Iné“" onConfirm={remove} />
            )}
          </form>
        </Sheet>
      )}
    </div>
  );
}
