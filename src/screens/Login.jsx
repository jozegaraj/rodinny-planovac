import { useEffect, useState } from 'react';
import {
  GoogleAuthProvider, signInWithPopup, signInWithRedirect,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail,
  sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink,
} from 'firebase/auth';

const LINK_EMAIL_KEY = 'prihlasenieOdkazomEmail';
const appUrl = () => `${location.origin}${import.meta.env.BASE_URL}`;
import { auth, childEmail } from '../firebase';
import { Segmented, VersionInfo, errorText } from '../ui.jsx';

export default function Login() {
  const [who, setWho] = useState('parent');
  const [mode, setMode] = useState('link'); // link | login | register
  const [linkReturn, setLinkReturn] = useState(() => (auth ? isSignInWithEmailLink(auth, location.href) : false));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const run = async (fn) => {
    setBusy(true); setErr(''); setMsg('');
    try { await fn(); } catch (e) {
      const hint = e?.code === 'auth/invalid-credential' && who === 'parent' && mode === 'login' ? ' Ak ešte nemáte účet, zvoľte „Nový účet“.' : '';
      setErr(errorText(e) + hint);
    } finally { setBusy(false); }
  };

  const google = () => run(async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, provider);
      } else throw e;
    }
  });

  // Návrat z odkazu v e-maile: dokončí prihlásenie.
  const finishLink = (addr) => run(async () => {
    await signInWithEmailLink(auth, addr.trim(), location.href);
    try { localStorage.removeItem(LINK_EMAIL_KEY); } catch { /* nevadí */ }
    history.replaceState(null, '', appUrl());
  });
  useEffect(() => {
    if (!linkReturn) return;
    let saved = null;
    try { saved = localStorage.getItem(LINK_EMAIL_KEY); } catch { /* nevadí */ }
    if (saved) finishLink(saved);
    // inak (odkaz otvorený na inom zariadení) sa opýtame na e-mail nižšie
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sendLink = (ev) => {
    ev.preventDefault();
    run(async () => {
      await sendSignInLinkToEmail(auth, email.trim(), { url: appUrl(), handleCodeInApp: true });
      try { localStorage.setItem(LINK_EMAIL_KEY, email.trim()); } catch { /* nevadí */ }
      setMsg(`Poslali sme prihlasovací odkaz na ${email.trim()}. Otvorte e-mail na tomto zariadení a kliknite na odkaz. Ak správu nevidíte, pozrite aj do priečinka Spam.`);
    });
  };

  const submitEmail = (ev) => {
    ev.preventDefault();
    run(() => (mode === 'login'
      ? signInWithEmailAndPassword(auth, email.trim(), password)
      : createUserWithEmailAndPassword(auth, email.trim(), password)));
  };

  const reset = () => {
    if (!email.trim()) { setErr('Najprv vyplňte e-mail.'); return; }
    run(async () => { await sendPasswordResetEmail(auth, email.trim()); setMsg('Poslali sme vám e-mail na obnovenie hesla.'); });
  };

  const submitChild = (ev) => {
    ev.preventDefault();
    run(() => signInWithEmailAndPassword(auth, childEmail(username), pin));
  };

  if (linkReturn) {
    return (
      <div className="center-screen">
        <form className="card narrow stack" onSubmit={(e) => { e.preventDefault(); finishLink(email); }}>
          <h1>Dokončenie prihlásenia</h1>
          <p className="muted">{busy ? 'Prihlasujem…' : 'Pre istotu zadajte e-mail, na ktorý prišiel prihlasovací odkaz.'}</p>
          {!busy && (
            <label className="field">E-mail
              <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          )}
          {err && <p className="error" role="alert">{err}</p>}
          {!busy && <button className="btn primary">Prihlásiť sa</button>}
          <button type="button" className="link center" onClick={() => { history.replaceState(null, '', appUrl()); setLinkReturn(false); setErr(''); }}>Späť na prihlásenie</button>
        </form>
      </div>
    );
  }

  return (
    <div className="center-screen">
      <div className="card narrow stack">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="56" height="56" />
          <h1>Rodinný plánovač</h1>
          <p className="muted">Kalendár, úlohy a krúžky celej rodiny na jednom mieste.</p>
        </div>

        <Segmented value={who} onChange={(v) => { setWho(v); setErr(''); }} options={[['parent', 'Som rodič'], ['child', 'Som dieťa']]} />

        {who === 'parent' ? (
          <>
            <button className="btn secondary" onClick={google} disabled={busy}>
              <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
              Pokračovať cez Google
            </button>
            <div className="divider"><span>alebo e-mailom</span></div>
            <Segmented value={mode} onChange={(v) => { setMode(v); setErr(''); setMsg(''); }} options={[['link', 'Bez hesla'], ['login', 'S heslom'], ['register', 'Nový účet']]} />
            {mode === 'link' && (
              <form className="stack" onSubmit={sendLink}>
                <p className="muted small">Pošleme vám e-mail s odkazom. Kliknutím naň sa prihlásite, heslo netreba. Funguje aj ako registrácia.</p>
                <label className="field">E-mail
                  <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <button className="btn primary" disabled={busy}>Poslať prihlasovací odkaz</button>
              </form>
            )}
            {mode === 'register' && <p className="muted small">Zadajte e-mail a vymyslite si heslo pre túto aplikáciu (aspoň 6 znakov). Nemusí byť rovnaké ako heslo k e-mailu.</p>}
            {mode !== 'link' && <form className="stack" onSubmit={submitEmail}>
              <label className="field">E-mail
                <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="field">Heslo
                <input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <button className="btn primary" disabled={busy}>{mode === 'login' ? 'Prihlásiť sa' : 'Vytvoriť účet'}</button>
            </form>}
            {mode === 'login' && <button className="link center" onClick={reset}>Zabudnuté heslo</button>}
          </>
        ) : (
          <form className="stack" onSubmit={submitChild}>
            <p className="muted small">Prihlasovacie meno a PIN ti nastaví rodič v časti Rodina.</p>
            <label className="field">Prihlasovacie meno
              <input autoCapitalize="none" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
            </label>
            <label className="field">PIN (6 číslic)
              <input type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="current-password" required value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
            </label>
            <button className="btn primary" disabled={busy}>Prihlásiť sa</button>
          </form>
        )}

        {err && <p className="error" role="alert">{err}</p>}
        {msg && <p className="ok" role="status">{msg}</p>}
        <VersionInfo />
      </div>
    </div>
  );
}
