import { useState } from 'react';
import { Avatar, blockEnter, errorText } from '../ui.jsx';
import { COLORS, addChild, setFamilyLocation, setSetup } from '../data';
import LocationPicker from '../LocationPicker.jsx';
import { NotifyPanel } from '../NotifySheet.jsx';
import { InstallPanel, isMobile, isInstalled } from '../InstallHelp.jsx';
import { shareInvite } from '../invite.js';

// Kroky sprievodcu. Krok „rodina“ je prvá obrazovka po registrácii (Onboarding), tu nadväzujeme.
export function setupSteps(me) {
  const founder = me?.joinCode ? false : true;
  return [
    ...(founder ? ['miesto', 'deti', 'partner'] : []),
    'upozornenia',
    ...(isMobile() && !isInstalled() ? ['plocha'] : []),
    'hotovo',
  ];
}

const TITLES = {
  miesto: ['Kde žijete?', 'Podľa toho ukážeme sviatky a školské prázdniny.'],
  deti: ['Pridajte deti', 'Stačí meno, dátum narodenia je kvôli narodeninám a meninám.'],
  partner: ['Pozvite druhého rodiča', 'Kalendár je najužitočnejší, keď ho zdieľate.'],
  upozornenia: ['Zapnite si upozornenia', 'Pripomienky udalostí a úloh a večerný prehľad na zajtra.'],
  plocha: ['Pridajte si aplikáciu na plochu', 'Otvoríte ju jedným ťuknutím ako bežnú aplikáciu.'],
  hotovo: ['Hotovo, môžete začať!', 'Pár tipov na začiatok:'],
};

export default function Setup({ family, me, members, profile, startStep, onFinish }) {
  const steps = setupSteps(me);
  const [i, setI] = useState(Math.max(0, steps.indexOf(startStep)));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [loc, setLoc] = useState({ country: family?.country || 'SK', region: family?.region || '', secondCountry: family?.secondCountry || '' });
  const [kid, setKid] = useState({ name: '', birthday: '' });
  const [invited, setInvited] = useState('');
  const step = steps[i];
  const founder = !me?.joinCode;
  const total = steps.length + (founder ? 1 : 0); // + krok „rodina“ pri zakladaní
  const num = i + 1 + (founder ? 1 : 0);
  const kids = members.filter((m) => m.role === 'child');
  const otherParents = members.filter((m) => m.role === 'parent' && m.id !== me?.id);

  const finish = async () => {
    try { await setSetup(profile.familyId, me.id, { setup: 'done' }); } catch { /* nevadí */ }
    onFinish();
  };
  const next = async (skip = false) => {
    setErr('');
    try {
      setBusy(true);
      if (step === 'miesto' && !skip) await setFamilyLocation(profile.familyId, loc);
      if (step === 'deti' && !skip && kid.name.trim()) {
        await addChild(profile.familyId, { name: kid.name.trim(), withAccount: false, colorIndex: members.length % COLORS.length, birthday: kid.birthday || null });
        setKid({ name: '', birthday: '' });
      }
      if (skip) await setSetup(profile.familyId, me.id, { [`setupSkipped.${step}`]: true }).catch(() => {});
      if (i >= steps.length - 1) await finish(); else setI(i + 1);
    } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  };
  const addKid = async (e) => {
    e.preventDefault();
    if (!kid.name.trim()) return;
    setBusy(true); setErr('');
    try {
      await addChild(profile.familyId, { name: kid.name.trim(), withAccount: false, colorIndex: (members.length) % COLORS.length, birthday: kid.birthday || null });
      setKid({ name: '', birthday: '' });
    } catch (e2) { setErr(errorText(e2)); }
    setBusy(false);
  };

  const [title, sub] = TITLES[step];
  const optional = ['deti', 'partner', 'upozornenia', 'plocha'].includes(step);

  return (
    <div className="setup">
      <div className="setup-head">
        <div className="setup-progress" aria-label={`Krok ${num} z ${total}`}><span style={{ width: `${(num / total) * 100}%` }} /></div>
        <div className="setup-meta">
          <span className="muted small">Krok {num} z {total}</span>
          {step !== 'hotovo' && <button type="button" className="link small" onClick={finish}>Nastaviť neskôr</button>}
        </div>
        <h1>{title}</h1>
        <p className="muted">{sub}</p>
      </div>

      <div className="setup-body">
        {step === 'miesto' && <LocationPicker value={loc} onChange={setLoc} />}

        {step === 'deti' && (
          <>
            {kids.length > 0 && (
              <div className="setup-kids">
                {kids.map((k) => <span key={k.id} className="setup-kid"><Avatar member={k} size={36} />{k.name}</span>)}
              </div>
            )}
            <form className="card stack-sm" onSubmit={addKid} onKeyDown={blockEnter}>
              <label className="field">Meno dieťaťa
                <input maxLength={30} value={kid.name} onChange={(e) => setKid({ ...kid, name: e.target.value })} placeholder="napr. Klára" />
              </label>
              <label className="field">Dátum narodenia <span className="muted small">(nepovinné)</span>
                <input type="date" value={kid.birthday} onChange={(e) => setKid({ ...kid, birthday: e.target.value })} />
              </label>
              <button className="btn secondary" disabled={busy || !kid.name.trim()}>＋ Pridať {kids.length ? 'ďalšie dieťa' : 'dieťa'}</button>
            </form>
            <p className="hint">Fotku a prihlásenie pre dieťa (meno a PIN) pridáte kedykoľvek v záložke Rodina.</p>
          </>
        )}

        {step === 'partner' && (
          otherParents.length > 0 ? (
            <div className="card setup-ok">✓ {otherParents.map((p) => p.name).join(', ')} {otherParents.length > 1 ? 'sú' : 'je'} už v rodine.</div>
          ) : (
            <div className="stack-sm">
              <button type="button" className="btn primary" onClick={async () => setInvited(await shareInvite(family, me))}>📨 Poslať pozvánku</button>
              {invited === 'copied' && <p className="success">Pozvánka je skopírovaná – vložte ju do správy.</p>}
              {invited === 'shared' && <p className="success">Pozvánka odoslaná. Keď sa pripojí, uvidíte ho v záložke Rodina.</p>}
              <div className="card invite-code-box"><span className="muted small">Kód rodiny</span><b>{family?.inviteCode}</b></div>
              <p className="hint">Otvorí sa menu telefónu – vyberte WhatsApp, SMS alebo e-mail a kontakt.</p>
            </div>
          )
        )}

        {step === 'upozornenia' && <NotifyPanel familyId={profile.familyId} me={me} compact />}
        {step === 'plocha' && <InstallPanel />}

        {step === 'hotovo' && (
          <ul className="setup-tips">
            <li><b>＋</b> Zelené tlačidlo vpravo dole pridá udalosť alebo úlohu.</li>
            <li><b>👆</b> Kalendár posúvate prstom doľava a doprava, „Dnes“ vás vráti na dnešok.</li>
            <li><b>🔔</b> Pripomienku nastavíte pri každej udalosti alebo úlohe.</li>
            <li><b>👨‍👩‍👧</b> Členov, fotky a nastavenia nájdete v záložke Rodina.</li>
          </ul>
        )}
        {err && <p className="error" role="alert">{err}</p>}
      </div>

      <div className="setup-foot">
        {i > 0 && step !== 'hotovo' && <button type="button" className="btn secondary" disabled={busy} onClick={() => setI(i - 1)}>Späť</button>}
        {optional && <button type="button" className="btn secondary" disabled={busy} onClick={() => next(true)}>Neskôr</button>}
        <button type="button" className="btn primary grow" disabled={busy} onClick={() => next(false)}>
          {step === 'hotovo' ? 'Začať používať' : 'Ďalej'}
        </button>
      </div>
    </div>
  );
}
