import { useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { COLORS, USERNAME_RE, PIN_RE, addChild, createAccessForChild, setCanCreateTasks } from '../data';
import { Avatar, Sheet, errorText } from '../ui.jsx';

function roleText(m) {
  if (m.role === 'parent') return 'Rodič';
  return m.uid ? `Dieťa · prihlasuje sa ako ${m.username}` : 'Dieťa · bez vlastného účtu';
}

function AccessFields({ username, setUsername, pin, setPin }) {
  return (
    <>
      <label className="field">Prihlasovacie meno
        <input autoCapitalize="none" required value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} placeholder="napr. ema.novak" />
        <span className="hint">3 – 24 znakov: malé písmená bez diakritiky, číslice, bodka, pomlčka.</span>
      </label>
      <label className="field">PIN (6 číslic)
        <input inputMode="numeric" required maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
      </label>
    </>
  );
}

function validAccess(username, pin) {
  if (!USERNAME_RE.test(username)) return 'Prihlasovacie meno nemá správny tvar.';
  if (!PIN_RE.test(pin)) return 'PIN musí mať presne 6 číslic.';
  return '';
}

export default function Family({ profile, family, members, me }) {
  const isParent = me?.role === 'parent';
  const [sheet, setSheet] = useState(null); // 'add' | member (vytvorenie prístupu)
  const [name, setName] = useState('');
  const [withAccount, setWithAccount] = useState(false);
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  const flash = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); };
  const open = (s) => { setSheet(s); setName(''); setWithAccount(false); setUsername(''); setPin(''); setErr(''); };

  const saveChild = async (ev) => {
    ev.preventDefault();
    if (withAccount) { const v = validAccess(username, pin); if (v) { setErr(v); return; } }
    setBusy(true); setErr('');
    try {
      await addChild(profile.familyId, { name: name.trim(), withAccount, username, pin, colorIndex: members.length % COLORS.length });
      setSheet(null);
      flash(withAccount ? `${name.trim()} sa môže prihlásiť menom ${username} a PIN kódom.` : `${name.trim()} pridaný(á) do rodiny.`);
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };

  const saveAccess = async (ev) => {
    ev.preventDefault();
    const v = validAccess(username, pin); if (v) { setErr(v); return; }
    setBusy(true); setErr('');
    try {
      await createAccessForChild(profile.familyId, sheet, username, pin);
      flash(`${sheet.name} sa môže prihlásiť menom ${username} a PIN kódom.`);
      setSheet(null);
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };

  const share = async () => {
    const text = `Pripoj sa k našej rodine v aplikácii Rodinný plánovač: ${location.origin}${import.meta.env.BASE_URL} – kód rodiny: ${family.inviteCode}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Rodinný plánovač', text });
      else { await navigator.clipboard.writeText(text); flash('Pozvánka skopírovaná do schránky.'); }
    } catch { /* zrušené používateľom */ }
  };

  return (
    <div className="stack">
      <p className="section-title">{members.length} {members.length === 1 ? 'člen' : members.length < 5 ? 'členovia' : 'členov'}</p>

      {members.map((m) => (
        <div key={m.id} className="card member">
          <div className="member-row">
            <Avatar member={m} size={44} />
            <div className="grow">
              <strong>{m.name}{m.id === profile.memberId ? ' (vy)' : ''}</strong>
              <span className="muted small">{roleText(m)}</span>
            </div>
          </div>
          {isParent && m.role === 'child' && m.uid && (
            <button className="switch-row" role="switch" aria-checked={!!m.canCreateTasks}
              onClick={() => setCanCreateTasks(profile.familyId, m.id, !m.canCreateTasks).catch((e) => flash(errorText(e)))}>
              <span>Môže zadávať nové úlohy</span>
              <span className={`switch ${m.canCreateTasks ? 'on' : ''}`}><span /></span>
            </button>
          )}
          {isParent && m.role === 'child' && !m.uid && (
            <button className="btn dashed" onClick={() => open(m)}>Vytvoriť prístup (meno + PIN)</button>
          )}
        </div>
      ))}

      {isParent && (
        <>
          <button className="btn secondary" onClick={() => open('add')}>Pridať dieťa</button>
          {family?.inviteCode && (
            <div className="card stack-sm">
              <strong>Pozvať druhého rodiča</strong>
              <p className="muted small">Druhý rodič sa zaregistruje a pri vstupe zadá kód rodiny.</p>
              <div className="code-row">
                <span className="code">{family.inviteCode}</span>
                <button className="btn primary small" onClick={share}>Poslať pozvánku</button>
              </div>
            </div>
          )}
        </>
      )}

      <button className="link center" onClick={() => signOut(auth)}>Odhlásiť sa</button>

      {sheet === 'add' && (
        <Sheet title="Pridať dieťa" onClose={() => setSheet(null)}>
          <form className="stack" onSubmit={saveChild}>
            <label className="field">Meno
              <input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="napr. Ema" />
            </label>
            <button type="button" className="switch-row" role="switch" aria-checked={withAccount} onClick={() => setWithAccount(!withAccount)}>
              <span>Vytvoriť vlastný prístup do aplikácie</span>
              <span className={`switch ${withAccount ? 'on' : ''}`}><span /></span>
            </button>
            {withAccount && <AccessFields username={username} setUsername={setUsername} pin={pin} setPin={setPin} />}
            {!withAccount && <p className="muted small">Úlohy a udalosti mu môžete priraďovať aj bez vlastného prístupu. Prístup sa dá vytvoriť kedykoľvek neskôr.</p>}
            {err && <p className="error" role="alert">{err}</p>}
            <button className="btn primary" disabled={busy}>Uložiť</button>
          </form>
        </Sheet>
      )}

      {sheet && sheet !== 'add' && (
        <Sheet title={`Prístup pre: ${sheet.name}`} onClose={() => setSheet(null)}>
          <form className="stack" onSubmit={saveAccess}>
            <AccessFields username={username} setUsername={setUsername} pin={pin} setPin={setPin} />
            {err && <p className="error" role="alert">{err}</p>}
            <button className="btn primary" disabled={busy}>Vytvoriť prístup</button>
          </form>
        </Sheet>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
