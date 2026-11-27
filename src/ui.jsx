import { COLORS } from './data';

export function Avatar({ member, size = 40 }) {
  const c = COLORS[member.colorIndex ?? 0] ?? COLORS[0];
  return (
    <span className="avatar" style={{ width: size, height: size, background: c.bg, color: c.fg, fontSize: size * 0.4 }} aria-hidden="true">
      {(member.name || '?').trim().charAt(0).toUpperCase()}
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

export function Segmented({ value, options, onChange }) {
  return (
    <div className="segmented" role="tablist">
      {options.map(([v, label]) => (
        <button key={v} role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{label}</button>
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
  };
  return map[e?.code] || e?.message || 'Niečo sa pokazilo. Skúste to znova.';
}
