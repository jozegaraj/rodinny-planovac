import { useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { createFamily, joinFamily } from '../data';
import { Segmented, errorText } from '../ui.jsx';
import { getInviteCode, getInviteFamily, clearInviteCode, toFamily } from '../invite.js';

export default function Onboarding({ user }) {
  const invited = getInviteCode();
  const [mode, setMode] = useState(invited ? 'join' : 'create');
  const [name, setName] = useState((user.displayName || '').split(' ')[0]);
  const [familyName, setFamilyName] = useState('');
  const [code, setCode] = useState(invited);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (ev) => {
    ev.preventDefault();
    setBusy(true); setErr('');
    try {
      if (mode === 'create') await createFamily(user, familyName.trim(), name.trim());
      else await joinFamily(user, code, name.trim());
      clearInviteCode();
    } catch (e) {
      setErr(errorText(e));
      setBusy(false);
    }
  };

  return (
    <div className="center-screen">
      <form className="card narrow stack" onSubmit={submit}>
        {mode === 'create' && (
          <div className="setup-progress-wrap"><div className="setup-progress"><span style={{ width: `${100 / 7}%` }} /></div><span className="muted small">Krok 1 z 7 · potom nastavíme krajinu, deti, upozornenia…</span></div>
        )}
        <h1>Vitajte!</h1>
        {invited
          ? <p className="invite-note">Máte pozvánku {toFamily(getInviteFamily())}. Kód je vyplnený, stačí zadať svoje meno a potvrdiť.</p>
          : <p className="muted">Založte novú rodinu, alebo sa pripojte k rodine, ktorú už založil druhý rodič.</p>}
        <Segmented value={mode} onChange={(v) => { setMode(v); setErr(''); }} options={[['create', 'Založiť rodinu'], ['join', 'Pripojiť sa']]} />
        <label className="field">Vaše meno
          <input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="napr. Jana" />
        </label>
        {mode === 'create' ? (
          <label className="field">Názov rodiny
            <input required maxLength={40} value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="napr. Novákovci" />
          </label>
        ) : (
          <label className="field">Kód rodiny
            <input required maxLength={6} autoCapitalize="characters" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="6 znakov, nájdete ho v časti Rodina" />
          </label>
        )}
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>{mode === 'create' ? 'Založiť rodinu' : 'Pripojiť sa k rodine'}</button>
        <button type="button" className="link" onClick={() => signOut(auth)}>Odhlásiť sa ({user.email})</button>
      </form>
    </div>
  );
}
