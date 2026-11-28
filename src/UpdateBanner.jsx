/* global __APP_VERSION__ */
import { useEffect, useState } from 'react';

// Pri otvorení aplikácie a pri návrate do nej skontroluje, či na serveri nie je novšia verzia.
export default function UpdateBanner() {
  const [next, setNext] = useState(null);

  useEffect(() => {
    const check = async () => {
      try {
        const r = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!r.ok) return;
        const v = await r.json();
        if (v.version && v.version !== __APP_VERSION__) setNext(v.version);
      } catch { /* bez pripojenia – nevadí */ }
    };
    check();
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    // pri otvorenej aplikácii kontrola každé 3 minúty
    const timer = setInterval(() => { if (document.visibilityState === 'visible') check(); }, 3 * 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', onVisible); clearInterval(timer); };
  }, []);

  if (!next) return null;
  return (
    <div className="update-banner" role="status">
      <span>Je dostupná nová verzia {next}</span>
      {/* iná adresa obíde uloženú (starú) kópiu stránky */}
      <button onClick={() => location.replace(`${import.meta.env.BASE_URL}?v=${next}`)}>Aktualizovať</button>
    </div>
  );
}
