import { useEffect, useState } from 'react';
import {
  GoogleAuthProvider, signInWithPopup, signInWithRedirect,
  signInWithEmailAndPassword, sendPasswordResetEmail,
  sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink,
} from 'firebase/auth';
import { auth, childEmail } from '../firebase';
import { VersionInfo, errorText } from '../ui.jsx';
import { isIOS } from '../InstallHelp.jsx';
import { IPhoneLoginCard, IPhoneEmailLinkNote } from '../IPhoneGuide.jsx';
import { getInviteCode, getInviteFamily, toFamily } from '../invite.js';

const LINK_EMAIL_KEY = 'prihlasenieOdkazomEmail';
const appUrl = () => `${location.origin}${import.meta.env.BASE_URL}`;

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
);
const MailIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
);
const BackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);

export default function Login() {
  const [step, setStep] = useState('home'); // home | email | password | child
  const [linkReturn, setLinkReturn] = useState(() => (auth ? isSignInWithEmailLink(auth, location.href) : false));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const go = (s) => { setStep(s); setErr(''); setMsg(''); setSent(false); };

  const run = async (fn, hint = '') => {
    setBusy(true); setErr(''); setMsg('');
    try { await fn(); } catch (e) {
      setErr(e?.code === 'ios/popup'
        ? 'Okno Google sa neotvorilo. Skúste to znova, prípadne sa prihláste e-mailom a heslom.'
        : errorText(e) + (e?.code === 'auth/invalid-credential' ? hint : ''));
    } finally { setBusy(false); }
  };

  const google = () => run(async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
        // Safari na iPhone blokuje prihlásenie presmerovaním na inú doménu, preto tam ponúkneme inú cestu.
        if (isIOS()) throw Object.assign(new Error(), { code: 'ios/popup' });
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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sendLink = (ev) => {
    ev.preventDefault();
    run(async () => {
      const kod = getInviteCode();
      await sendSignInLinkToEmail(auth, email.trim(), { url: appUrl() + (kod ? `?kod=${kod}` : ''), handleCodeInApp: true });
      try { localStorage.setItem(LINK_EMAIL_KEY, email.trim()); } catch { /* nevadí */ }
      setSent(true);
    });
  };

  const submitPassword = (ev) => {
    ev.preventDefault();
    run(() => signInWithEmailAndPassword(auth, email.trim(), password), ' Ak heslo nemáte, vráťte sa a pokračujte e-mailom bez hesla.');
  };

  const reset = () => {
    if (!email.trim()) { setErr('Najprv vyplňte e-mail.'); return; }
    run(async () => { await sendPasswordResetEmail(auth, email.trim()); setMsg('Poslali sme vám e-mail na obnovenie hesla.'); });
  };

  const submitChild = (ev) => {
    ev.preventDefault();
    run(() => signInWithEmailAndPassword(auth, childEmail(username), pin));
  };

  const Back = ({ to = 'home' }) => (
    <button type="button" className="back-link" onClick={() => go(to)}><BackIcon />Späť</button>
  );
  const feedback = (
    <>
      {err && <p className="error" role="alert">{err}</p>}
      {msg && <p className="ok" role="status">{msg}</p>}
    </>
  );

  // Návrat z odkazu otvoreného na inom zariadení
  if (linkReturn) {
    return (
      <div className="center-screen">
        <form className="card narrow login-card" onSubmit={(e) => { e.preventDefault(); finishLink(email); }}>
          <h1>Dokončenie prihlásenia</h1>
          <p className="muted">{busy ? 'Prihlasujem…' : 'Zadajte e-mail, na ktorý prišiel prihlasovací odkaz.'}</p>
          {!busy && (
            <label className="field">E-mail
              <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          )}
          {feedback}
          {!busy && <button className="btn primary">Prihlásiť sa</button>}
          <button type="button" className="link center" onClick={() => { history.replaceState(null, '', appUrl()); setLinkReturn(false); setErr(''); }}>Späť na prihlásenie</button>
        </form>
      </div>
    );
  }

  return (
    <div className="center-screen">
      <div className="card narrow login-card">
        {step === 'home' && (
          <>
            <div className="brand">
              <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="60" height="60" />
              <h1>Rodinný plánovač</h1>
              <p className="muted">Kalendár, úlohy a krúžky celej rodiny na jednom mieste.</p>
            </div>
            <div className="login-actions">
              <button className="btn secondary big" onClick={google} disabled={busy}><GoogleIcon />Pokračovať cez Google</button>
              <button className="btn primary big" onClick={() => go('email')}><MailIcon />Pokračovať e-mailom</button>
            </div>
            {getInviteCode()
              ? <p className="invite-note">Máte pozvánku {toFamily(getInviteFamily())}. Prihláste sa a hneď sa k nej pripojíte.</p>
              : <p className="muted small center-text">Ak ešte nemáte účet, vytvorí sa automaticky.</p>}
            {feedback}
            <IPhoneLoginCard />
            <div className="login-foot">
              <button className="link center" onClick={() => go('child')}>Som dieťa – prihlásiť sa menom a PIN</button>
              <VersionInfo />
            </div>
          </>
        )}

        {step === 'email' && (
          <>
            <Back />
            <h1>Pokračovať e-mailom</h1>
            <IPhoneEmailLinkNote onPassword={() => go('password')} />
            {!sent ? (
              <form className="stack" onSubmit={sendLink}>
                <p className="muted">Pošleme vám odkaz, ktorým sa prihlásite bez hesla. Ak účet ešte nemáte, vytvorí sa sám.</p>
                <label className="field">E-mail
                  <input type="email" autoComplete="email" inputMode="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="meno@gmail.com" />
                </label>
                <button className="btn primary big" disabled={busy}>{busy ? 'Posielam…' : 'Poslať odkaz'}</button>
              </form>
            ) : (
              <div className="sent-box" role="status">
                <MailIcon />
                <p><strong>Odkaz je na ceste.</strong> Otvorte e-mail <strong>{email.trim()}</strong> na tomto zariadení a kliknite na odkaz. Ak správu nevidíte, pozrite aj do priečinka Spam.</p>
                <button type="button" className="link" onClick={() => setSent(false)}>Poslať znova alebo zmeniť e-mail</button>
              </div>
            )}
            {feedback}
            <div className="login-foot">
              <button className="link center" onClick={() => go('password')}>Mám heslo – prihlásiť sa heslom</button>
            </div>
          </>
        )}

        {step === 'password' && (
          <>
            <Back to="email" />
            <h1>Prihlásenie heslom</h1>
            <form className="stack" onSubmit={submitPassword}>
              <label className="field">E-mail
                <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="field">Heslo
                <input type="password" autoComplete="current-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <button className="btn primary big" disabled={busy}>Prihlásiť sa</button>
            </form>
            {feedback}
            <button className="link center" onClick={reset}>Zabudnuté heslo</button>
          </>
        )}

        {step === 'child' && (
          <>
            <Back />
            <h1>Prihlásenie pre deti</h1>
            <form className="stack" onSubmit={submitChild}>
              <p className="muted">Prihlasovacie meno a PIN ti nastaví rodič.</p>
              <label className="field">Prihlasovacie meno
                <input autoCapitalize="none" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="napr. ema.novak" />
              </label>
              <label className="field">PIN (6 číslic)
                <input className="pin-input" type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="current-password" required value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
              </label>
              <button className="btn primary big" disabled={busy}>Prihlásiť sa</button>
            </form>
            {feedback}
          </>
        )}
      </div>
    </div>
  );
}
