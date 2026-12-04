import { useState } from 'react';
import { Sheet } from './ui.jsx';
import { isIOS, isInstalled } from './InstallHelp.jsx';

// Postup len pre iPhone a iPad. Na Androide a počítači sa nič z tohto súboru nezobrazí.

const ua = () => (typeof navigator !== 'undefined' ? navigator.userAgent : '');
const iosBrowser = () => {
  const u = ua();
  if (/CriOS/.test(u)) return 'Chrome';
  if (/FxiOS/.test(u)) return 'Firefox';
  if (/EdgiOS/.test(u)) return 'Edge';
  if (/FBAN|FBAV|Instagram|WhatsApp|Line\//.test(u)) return 'app';
  return 'Safari';
};
// Staršie iOS (pred 16.4) upozornenia z webových aplikácií nepodporujú.
// Novšie Safari verziu systému v identifikácii „zmrazuje“, preto hlásime len isto staré verzie.
const oldIOS = () => {
  const m = ua().match(/OS (\d+)_(\d+)/);
  if (!m) return false;
  const major = +m[1], minor = +m[2];
  return major < 16 || (major === 16 && minor < 4);
};

const ShareIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4" /><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" /></svg>
);
const DotsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
);
const PlusSquareIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></svg>
);
const Key = ({ children }) => <span className="ios-key">{children}</span>;

export function IPhoneGuide() {
  const browser = iosBrowser();
  const installed = isInstalled();

  if (installed) {
    return (
      <div className="stack-sm ios-guide">
        <p className="notify-on">✓ Aplikáciu máte pridanú na ploche a práve ju používate.</p>
        <IPhoneAfter />
      </div>
    );
  }

  return (
    <div className="stack-sm ios-guide">
      <p className="muted">Na iPhone sa aplikácia neinštaluje z App Store, ale pridá sa na plochu priamo z prehliadača. Potom má vlastnú ikonu a <b>len tak fungujú upozornenia</b>.</p>
      {oldIOS() && (
        <p className="ios-warn">Váš iPhone má starší systém. Aplikácia pôjde, ale upozornenia vyžadujú iOS 16.4 alebo novší (Nastavenia → Všeobecné → Aktualizácia softvéru).</p>
      )}
      {browser === 'app' && (
        <p className="ios-warn">Stránka je otvorená vnútri inej aplikácie (napr. WhatsApp alebo Messenger). Ťuknite na ponuku vpravo hore alebo dole a zvoľte <b>Otvoriť v Safari</b>. Potom pokračujte podľa postupu.</p>
      )}
      <ol className="ios-steps">
        {browser === 'Safari' || browser === 'app' ? (
          <li>
            <b>Ťuknite na tlačidlo Zdieľať</b> <Key><ShareIcon /></Key>
            <span className="muted small">Je dole uprostred alebo vedľa adresy. Ak ho nevidíte, ťuknite najprv na <Key><DotsIcon /></Key> vpravo dole a potom na <b>Zdieľať</b>.</span>
          </li>
        ) : (
          <li>
            <b>Ťuknite na tlačidlo Zdieľať</b> <Key><ShareIcon /></Key>
            <span className="muted small">V {browser} je v paneli s adresou alebo v ponuke <Key><DotsIcon /></Key>. Ak voľbu z ďalšieho kroku nenájdete, otvorte stránku v Safari.</span>
          </li>
        )}
        <li>
          <b>Zvoľte Pridať na plochu</b> <Key><PlusSquareIcon /></Key>
          <span className="muted small">Ak ho nevidíte, posuňte zoznam nižšie.</span>
        </li>
        <li>
          <b>Nechajte zapnuté Otvoriť ako webovú aplikáciu</b>
          <span className="muted small">Prepínač je v novších iOS. Ak ho nemáte, nič sa nedeje. Potom ťuknite na <b>Pridať</b> vpravo hore.</span>
        </li>
        <li>
          <b>Otvorte Rodinný plánovač z plochy</b>
          <span className="muted small">Nie zo Safari. Aplikácia na ploche má vlastné prihlásenie, preto sa v nej prihláste ešte raz.</span>
        </li>
      </ol>
      <IPhoneAfter />
    </div>
  );
}

function IPhoneAfter() {
  return (
    <>
      <div className="ios-tip">
        <b>Ako sa prihlásiť v aplikácii na ploche</b>
        <p>Použite <b>Google</b> alebo <b>e-mail a heslo</b>. Odkaz z e-mailu (prihlásenie bez hesla) sa na iPhone otvorí v Safari, nie v aplikácii, a prihlásenie sa do nej neprenesie. Ak heslo nemáte, na prihlasovacej obrazovke zvoľte Pokračovať e-mailom → Mám heslo → <b>Zabudnuté heslo</b> a heslo si nastavíte.</p>
      </div>
      <div className="ios-tip">
        <b>Zapnite upozornenia</b>
        <p>V aplikácii na ploche otvorte <b>Rodina → Upozornenia</b> a ťuknite na Zapnúť. iPhone sa spýta na povolenie, zvoľte <b>Povoliť</b>.</p>
      </div>
      <details className="ios-faq">
        <summary>Niečo nefunguje?</summary>
        <ul>
          <li><b>Nevidím Pridať na plochu:</b> v ponuke Zdieľať posuňte zoznam úplne dole. Ak tam nie je, ťuknite na <b>Upraviť akcie</b> a pridajte ju.</li>
          <li><b>Nechodia upozornenia:</b> skontrolujte Nastavenia → Upozornenia → Rodinný plánovač (alebo Rodina) a režim Sústredenie.</li>
          <li><b>Po otvorení z plochy nie som prihlásený:</b> to je na iPhone normálne, prihláste sa v aplikácii ešte raz (Google alebo heslo).</li>
          <li><b>Ikonu som zmazal:</b> pridajte ju znova rovnakým postupom. Údaje rodiny sú uložené online, nič sa nestratí.</li>
        </ul>
      </details>
    </>
  );
}

export function IPhoneGuideSheet({ onClose }) {
  return <Sheet title="Rodinný plánovač na iPhone" onClose={onClose}><IPhoneGuide /></Sheet>;
}

// Karta na prihlasovacej obrazovke: len na iPhone/iPade otvorenom v prehliadači.
export function IPhoneLoginCard() {
  const [open, setOpen] = useState(false);
  if (!isIOS() || isInstalled()) return null;
  return (
    <>
      <button type="button" className="ios-login-card" onClick={() => setOpen(true)}>
        <span aria-hidden="true">📱</span>
        <span><b>Máte iPhone?</b> Najprv si aplikáciu pridajte na plochu a prihláste sa až v nej. Ukážeme vám ako.</span>
      </button>
      {open && <IPhoneGuideSheet onClose={() => setOpen(false)} />}
    </>
  );
}

// Upozornenie pri prihlásení odkazom z e-mailu v aplikácii na ploche iPhonu.
export function IPhoneEmailLinkNote({ onPassword }) {
  if (!isIOS() || !isInstalled()) return null;
  return (
    <div className="ios-warn">
      Na iPhone sa odkaz z e-mailu otvorí v Safari, nie v tejto aplikácii, a prihlásenie sa sem neprenesie. Prihláste sa radšej cez Google alebo{' '}
      <button type="button" className="link inline" onClick={onPassword}>heslom</button>.
    </div>
  );
}
