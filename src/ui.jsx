import { useState as useStateConfirm } from 'react';
import { COLORS } from './data';

export function Avatar({ member, size = 40 }) {
  const c = COLORS[member.colorIndex ?? 0] ?? COLORS[0];
  return (
    <span className="avatar" style={{ width: size, height: size, background: c.bg, color: c.fg, fontSize: size * 0.4 }} aria-hidden="true">
      {member.photo
        ? <img src={member.photo} alt="" width={size} height={size} />
        : (member.name || '?').trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function Sheet({ title, onClose, children }) {
  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <button className="sheet-dismiss" aria-label="Zavrieť" onClick={onClose} />
      <div className="sheet">
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Zavrieť" onClick={onClose}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Enter v textovom poli nemá omylom uložiť formulár (ukladá sa iba tlačidlom Uložiť).
export const blockEnter = (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); };

export function Segmented({ value, options, onChange }) {
  return (
    <div className="segmented" role="tablist">
      {options.map(([v, label]) => (
        <button key={v} type="button" role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  );
}

// Preklad chybových kódov Firebase do slovenčiny.
export function errorText(e) {
  const map = {
    'auth/invalid-credential': 'Nesprávne prihlasovacie údaje.',
    'auth/wrong-password': 'Nesprávne heslo.',
    'auth/user-not-found': 'Účet s týmto e-mailom neexistuje.',
    'auth/email-already-in-use': 'Účet s týmto e-mailom už existuje. Skúste sa prihlásiť.',
    'auth/weak-password': 'Heslo musí mať aspoň 6 znakov.',
    'auth/invalid-email': 'Neplatná e-mailová adresa.',
    'auth/too-many-requests': 'Príliš veľa pokusov. Skúste to o chvíľu znova.',
    'auth/network-request-failed': 'Chyba pripojenia. Skontrolujte internet.',
    'auth/popup-closed-by-user': 'Prihlásenie bolo zrušené.',
    'permission-denied': 'Na túto akciu nemáte oprávnenie.',
    'auth/operation-not-allowed': 'Tento spôsob prihlásenia ešte nie je zapnutý vo Firebase.',
    'auth/invalid-action-code': 'Odkaz je neplatný alebo už bol použitý. Pošlite si nový.',
    'auth/expired-action-code': 'Platnosť odkazu vypršala. Pošlite si nový.',
    'auth/quota-exceeded': 'Dnes sa už odoslalo príliš veľa e-mailov. Skúste to zajtra alebo sa prihláste inak.',
  };
  return map[e?.code] || e?.message || 'Niečo sa pokazilo. Skúste to znova.';
}

export const TYPES = {
  kruzok: { label: 'Krúžok', bg: '#CCFBF1', fg: '#115E59' },
  lekar: { label: 'Lekár', bg: '#FEE2E2', fg: '#991B1B' },
  praca: { label: 'Práca', bg: '#DBEAFE', fg: '#1E40AF' },
  ine: { label: 'Iné', bg: '#E3E7EF', fg: '#3A4252' },
};

export function AvatarStack({ ids, members, size = 26 }) {
  const list = ids.map((id) => members.find((m) => m.id === id)).filter(Boolean);
  return (
    <span className="avatar-stack" aria-label={list.map((m) => m.name).join(', ')} role="img">
      {list.map((m) => <span key={m.id} title={m.name}><Avatar member={m} size={size} /></span>)}
    </span>
  );
}

// Výber „pre koho“: kolieska s fotkou/iniciálou a menom, na začiatku „Všetci“
export function MemberChips({ members, selected, onToggle, onSetAll }) {
  const all = members.length > 1 && members.every((m) => selected.includes(m.id));
  // mená len vtedy, keď niekto nemá fotku (s fotkami sa všetci spoznajú)
  const names = !members.every((m) => m.photo);
  return (
    <div className={`face-pick ${names ? '' : 'no-names'}`} role="group">
      {onSetAll && members.length > 1 && (
        <button type="button" className={`fp ${all ? 'on' : ''}`} aria-pressed={all} aria-label="Všetci" title="Všetci" onClick={() => onSetAll(!all)}>
          <span className="fp-ring"><span className="avatar fp-all" style={{ width: 44, height: 44 }} aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.2" /><circle cx="17" cy="9.5" r="2.4" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M14.5 19a4 4 0 0 1 6.5-3.1" /></svg>
          </span>{all && <span className="fp-check"><CheckMark /></span>}</span>
          {names && <span className="fp-name">Všetci</span>}
        </button>
      )}
      {members.map((m) => {
        const on = selected.includes(m.id);
        return (
          <button key={m.id} type="button" className={`fp ${on ? 'on' : ''}`} aria-pressed={on} aria-label={m.name} title={m.name} onClick={() => onToggle(m.id)}>
            <span className="fp-ring"><Avatar member={m} size={40} />{on && <span className="fp-check"><CheckMark /></span>}</span>
            {names && <span className="fp-name">{m.name}</span>}
          </button>
        );
      })}
    </div>
  );
}

export const CheckMark = () => (
  <svg className="check-mark" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);

export function TypeTag({ type }) {
  const t = TYPES[type] || TYPES.ine;
  return <span className="tag" style={{ background: t.bg, color: t.fg }}>{t.label}</span>;
}

// Tlačidlo s potvrdením na druhý klik (namiesto vyskakovacieho okna).
export function ConfirmButton({ label, confirmLabel, onConfirm, className = 'btn danger' }) {
  const [armed, setArmed] = useStateConfirm(false);
  return (
    <button type="button" className={className} onClick={() => (armed ? onConfirm() : setArmed(true))} onBlur={() => setArmed(false)}>
      {armed ? confirmLabel : label}
    </button>
  );
}

/* global __APP_VERSION__, __BUILD_DATE__ */
export function VersionInfo() {
  return <p className="version">Verzia {__APP_VERSION__} · {__BUILD_DATE__}</p>;
}

// Text s klikateľnými odkazmi (https://…, www.…), zachová riadky
const URL_RE = /(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi;
export function LinkedText({ text, className = '' }) {
  if (!text) return null;
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    let url = m[0];
    const trail = url.match(/[.,;:!?)\]]+$/);
    if (trail) url = url.slice(0, -trail[0].length);
    if (m.index > last) parts.push(text.slice(last, m.index));
    const href = /^https?:/i.test(url) ? url : `https://${url}`;
    parts.push(<a key={m.index} href={href} target="_blank" rel="noopener noreferrer">{url}</a>);
    last = m.index + url.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <div className={`linked-text ${className}`}>{parts}</div>;
}

export const hasLink = (t) => /https?:\/\/|www\./i.test(t || '');
export const noteFlag = (o) => (o?.note ? (hasLink(o.note) ? ' 🔗' : ' 📝') : '');

// Popis a odkazy – zbalené, kým nie je potrebné
export function NoteField({ value, onChange }) {
  const [open, setOpen] = useStateConfirm(Boolean(value));
  if (!open) {
    return (
      <button type="button" className="note-toggle" onClick={() => setOpen(true)}>＋ Pridať popis alebo odkaz</button>
    );
  }
  return (
    <label className="field">Popis a odkazy <span className="muted small">(nepovinné)</span>
      <textarea rows={3} maxLength={2000} value={value} autoFocus={!value} onChange={(e) => onChange(e.target.value)}
        placeholder="napr. adresa, čo priniesť, odkaz https://…" />
    </label>
  );
}

// Pripomienka: null = bez, číslo = minúty vopred (0 = v čase)
const REMIND_PRESETS = [0, 15, 60, 1440];
export const remindText = (m) => {
  if (m === null || m === undefined) return '';
  if (m === 0) return 'v čase začiatku';
  if (m % 1440 === 0) return m === 1440 ? '1 deň vopred' : `${m / 1440} ${m / 1440 < 5 ? 'dni' : 'dní'} vopred`;
  if (m % 60 === 0) return m === 60 ? '1 hodinu vopred' : `${m / 60} ${m / 60 < 5 ? 'hodiny' : 'hodín'} vopred`;
  return `${m} minút vopred`;
};
export function ReminderField({ value, onChange, hint }) {
  const custom = value !== null && value !== undefined && !REMIND_PRESETS.includes(value);
  const [mode, setMode] = useStateConfirm(custom ? 'custom' : value === null || value === undefined ? '' : String(value));
  const unitOf = (m) => (m % 1440 === 0 ? 1440 : m % 60 === 0 ? 60 : 1);
  const [unit, setUnit] = useStateConfirm(custom ? unitOf(value) : 60);
  const [num, setNum] = useStateConfirm(custom ? String(value / unitOf(value)) : '2');
  const apply = (n, u) => { const x = Math.round(Number(n)); onChange(x > 0 ? Math.min(x * u, 30 * 1440) : null); };
  return (
    <div className="field-group">
      <label className="field remind-field">🔔 Pripomienka
        <select value={mode} onChange={(e) => {
          const v = e.target.value; setMode(v);
          if (v === '') onChange(null); else if (v === 'custom') apply(num, unit); else onChange(Number(v));
        }}>
          <option value="">Bez pripomienky</option>
          <option value="0">V čase začiatku</option>
          <option value="15">15 minút vopred</option>
          <option value="60">1 hodinu vopred</option>
          <option value="1440">1 deň vopred</option>
          <option value="custom">Vlastné…</option>
        </select>
      </label>
      {mode === 'custom' && (
        <div className="row-fields remind-custom">
          <input type="number" inputMode="numeric" min="1" max="999" value={num} aria-label="Počet"
            onChange={(e) => { setNum(e.target.value); apply(e.target.value, unit); }} />
          <select value={unit} aria-label="Jednotka" onChange={(e) => { const u = Number(e.target.value); setUnit(u); apply(num, u); }}>
            <option value={1}>minút vopred</option>
            <option value={60}>hodín vopred</option>
            <option value={1440}>dní vopred</option>
          </select>
        </div>
      )}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}
