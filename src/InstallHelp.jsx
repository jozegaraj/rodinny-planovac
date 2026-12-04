import { useEffect, useState } from 'react';
import { Sheet } from './ui.jsx';
import { IPhoneGuide } from './IPhoneGuide.jsx';

// Android/Chrome: udalosť príde skoro po načítaní, odchytíme ju hneď
let deferred = null;
const listeners = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; listeners.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { deferred = null; listeners.forEach((f) => f()); });
}

const HIDE_KEY = 'instalaciaSkryta';
const ua = () => (typeof navigator !== 'undefined' ? navigator.userAgent : '');
export const isIOS = () => /iPhone|iPad|iPod/.test(ua()) || (/Macintosh/.test(ua()) && navigator.maxTouchPoints > 1);
export const isMobile = () => isIOS() || /Android/.test(ua());
export const isInstalled = () =>
  (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches) || navigator.standalone === true;
const inAppBrowser = () => /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/.test(ua());

function useDeferred() {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((n) => n + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  return deferred;
}

export function InstallSheet({ onClose }) {
  return <Sheet title={isIOS() ? 'Rodinný plánovač na iPhone' : 'Pridať aplikáciu do telefónu'} onClose={onClose}><InstallPanel onDone={onClose} /></Sheet>;
}

export function InstallPanel({ onDone }) {
  const prompt = useDeferred();
  const ios = isIOS();
  if (ios) return <IPhoneGuide />;
  const install = async () => {
    if (!prompt) return;
    prompt.prompt();
    try { await prompt.userChoice; } catch { /* nevadí */ }
    deferred = null;
    onDone?.();
  };
  return (
    <div className="stack-sm">
      <p className="muted">Aplikácia bude mať vlastnú ikonu na ploche a otvorí sa ako bežná aplikácia, bez lišty prehliadača.</p>
      {inAppBrowser() && (
        <p className="invite-note">Najprv otvorte túto stránku v prehliadači ({ios ? 'Safari' : 'Chrome'}): v menu vpravo hore zvoľte „Otvoriť v prehliadači“.</p>
      )}
      {!ios && prompt && (
        <button type="button" className="btn primary" onClick={install}>Nainštalovať</button>
      )}
      {(
        <ol className="install-steps">
          {prompt && <li className="muted">Ak tlačidlo nefunguje, postupujte takto:</li>}
          <li>Otvorte stránku v <b>Chrome</b>.</li>
          <li>Ťuknite na menu <b>⋮</b> vpravo hore.</li>
          <li>Zvoľte <b>Inštalovať aplikáciu</b> alebo <b>Pridať na plochu</b> a potvrďte.</li>
          <li>Rodinný plánovač nájdete na ploche, zostanete prihlásení.</li>
        </ol>
      )}
    </div>
  );
}

// Karta v kalendári – len v mobile, len v prehliadači, kým ju niekto nezavrie
export function InstallCard() {
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(HIDE_KEY) === '1'; } catch { return false; } });
  const [open, setOpen] = useState(false);
  if (hidden || !isMobile() || isInstalled()) return null;
  const hide = () => { try { localStorage.setItem(HIDE_KEY, '1'); } catch { /* nevadí */ } setHidden(true); };
  return (
    <>
      <div className="install-card">
        <div>
          <b>Pridajte si aplikáciu do telefónu</b>
          <p className="small">{isIOS() ? 'Na iPhone fungujú upozornenia len v aplikácii pridanej na plochu.' : 'Bude po ruke na ploche ako bežná aplikácia.'}</p>
        </div>
        <div className="install-actions">
          <button type="button" className="btn primary small" onClick={() => setOpen(true)}>Ako na to</button>
          <button type="button" className="btn secondary small" onClick={hide}>Teraz nie</button>
        </div>
      </div>
      {open && <InstallSheet onClose={() => setOpen(false)} />}
    </>
  );
}
