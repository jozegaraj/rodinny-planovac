import { useEffect, useState } from 'react';
import { Sheet, Segmented } from './ui.jsx';
import { IPhoneGuide } from './IPhoneGuide.jsx';
import {
  pushState, watchNotify, saveNotify, enablePush, disablePush, thisDeviceToken, tokenActive,
} from './push.js';

const SCOPE = [['mine', 'Len moje'], ['kids', 'Moje a detí'], ['family', 'Celej rodiny']];

const ERR = {
  'push/denied': 'Upozornenia ste v telefóne zablokovali. Povoľte ich v nastaveniach telefónu a skúste znova.',
  'push/dismissed': 'Upozornenia neboli povolené. Skúste znova a v okne zvoľte „Povoliť“.',
  'push/no-token': 'Zariadenie sa nepodarilo zaregistrovať. Skúste to o chvíľu znova.',
};

export default function NotifySheet({ familyId, me, onClose }) {
  return <Sheet title="Upozornenia" onClose={onClose}><NotifyPanel familyId={familyId} me={me} /></Sheet>;
}

// obsah nastavení upozornení (aj v sprievodcovi nastavením); onState hlási 'on' | 'off' | iný stav
export function NotifyPanel({ familyId, me, onState, compact }) {
  const [state, setState] = useState('loading');
  const [iosHelp, setIosHelp] = useState(false);
  const [n, setN] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [token, setToken] = useState(thisDeviceToken());
  const isParent = me.role === 'parent';

  useEffect(() => { pushState().then(setState); }, []);
  useEffect(() => watchNotify(familyId, me.id, setN), [familyId, me.id]);

  const active = tokenActive(n, token);
  useEffect(() => { onState?.(state === 'ok' ? (active ? 'on' : 'off') : state); }, [state, active]); // eslint-disable-line react-hooks/exhaustive-deps
  const devices = Object.values(n?.tokens || {}).map((d) => d.device).filter(Boolean);
  const digest = n?.digest ?? '20:00';
  const scope = n?.scope || (isParent ? 'kids' : 'mine');

  // rozpracované nastavenia – uložia sa až tlačidlom
  const saved = { on: Boolean(digest), time: digest || n?.lastDigest || '20:00', style: n?.digestStyle || 'short', scope };
  const [draft, setDraft] = useState(null);
  const d = draft || saved;
  const set = (patch) => { setMsg(''); setDraft({ ...d, ...patch }); };
  const dirty = Boolean(draft) && (d.on !== saved.on || (d.on && d.time !== saved.time) || d.style !== saved.style || d.scope !== saved.scope);
  const timeOk = !d.on || (d.time && d.time >= '12:00' && d.time <= '23:55');

  const run = async (fn, ok) => {
    setBusy(true); setErr(''); setMsg('');
    try { await fn(); if (ok) setMsg(ok); } catch (e) { setErr(ERR[e.message] || 'Nepodarilo sa. Skúste to znova.'); }
    setBusy(false);
    setState(await pushState());
  };
  const enable = () => run(async () => {
    const t = await enablePush(familyId, me.id, { digest: d.on ? d.time : null, scope: d.scope, digestStyle: d.style });
    setToken(t);
  }, 'Upozornenia sú zapnuté.');
  const disable = () => run(async () => { await disablePush(familyId, me.id); setToken(''); }, 'Upozornenia na tomto zariadení sú vypnuté.');
  const save = () => {
    if (!timeOk) { setErr('Čas prehľadu zvoľte medzi 12:00 a 23:55.'); return; }
    run(async () => {
      await saveNotify(familyId, me.id, { digest: d.on ? d.time : null, lastDigest: d.time, digestStyle: d.style, scope: d.scope });
      setDraft(null);
    }, 'Nastavenia sú uložené.');
  };

  return (
      <div className="notify-form">
      <div className="notify-box">
        {state === 'loading' && <p className="muted">Zisťujem…</p>}
        {state === 'not-configured' && <p className="muted">Upozornenia ešte nie sú úplne nastavené. Čoskoro budú k dispozícii.</p>}
        {state === 'ios-install' && (
          <>
            <p>Na iPhone fungujú upozornenia len v aplikácii pridanej na plochu (iOS 16.4 a novší). Pridajte si ju na plochu, otvorte ju z plochy a vráťte sa sem.</p>
            {iosHelp ? <IPhoneGuide /> : <button type="button" className="btn secondary small" onClick={() => setIosHelp(true)}>Ako pridať na plochu</button>}
          </>
        )}
        {state === 'unsupported' && <p>Tento prehliadač upozornenia nepodporuje. Otvorte aplikáciu v Chrome (Android) alebo ju pridajte na plochu.</p>}
        {state === 'denied' && (
          <p>Upozornenia sú pre túto aplikáciu v telefóne zablokované. Povoľte ich v <b>Nastaveniach telefónu → Aplikácie → Chrome</b> (alebo Rodinný plánovač) <b>→ Upozornenia</b> a potom sa sem vráťte.</p>
        )}
        {state === 'ok' && (active ? (
          <>
            <p className="notify-on">✓ Na tomto zariadení sú upozornenia zapnuté.</p>
            <button type="button" className="btn secondary small" disabled={busy} onClick={disable}>Vypnúť na tomto zariadení</button>
          </>
        ) : (
          <>
            <p>Dostávajte pripomienky udalostí a úloh a večerný prehľad na zajtra, aj keď je aplikácia zavretá. Pripomienku nastavíte priamo pri udalosti alebo úlohe.</p>
            <button type="button" className="btn primary" disabled={busy} onClick={enable}>Zapnúť upozornenia na tomto zariadení</button>
          </>
        ))}
        {devices.length > 0 && <p className="muted small">Zapnuté na: {devices.join(', ')}</p>}
      </div>

      {(state === 'ok' || devices.length > 0) && (<>
      <div className="field-group">
        <span className="field-label">Večerný prehľad na zajtra</span>
        <Segmented value={d.on ? 'on' : 'off'} onChange={(v) => set({ on: v === 'on' })} options={[['off', 'Vypnutý'], ['on', 'Zapnutý']]} />
        {d.on && (
          <label className="field">Čas
            <input type="time" min="12:00" max="23:55" step="300" value={d.time} onChange={(e) => set({ time: e.target.value })} />
          </label>
        )}
        {d.on && <span className="hint">Ľubovoľný čas od 12:00 do 23:55. Keď sa zajtra nič nedeje, správa nepríde.</span>}
      </div>
      {d.on && (
        <label className="field">Podoba prehľadu
          <select value={d.style} onChange={(e) => set({ style: e.target.value })}>
            <option value="short">Krátke zhrnutie dňa</option>
            <option value="full">Celý zoznam udalostí</option>
          </select>
          <span className="hint">{d.style === 'short'
            ? 'Napr. „Zajtra skoro vstávať – prvá vec už o 7:30. Poobede tri krúžky.“ Podrobnosti po ťuknutí.'
            : 'Všetky zajtrajšie udalosti a úlohy s časmi priamo v upozornení.'}</span>
        </label>
      )}
      {isParent && (
        <label className="field">Pripomienky a prehľad dostávať pre
          <select value={d.scope} onChange={(e) => set({ scope: e.target.value })}>
            {SCOPE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <span className="hint">Samotné pripomienky nastavíte pri každej udalosti alebo úlohe.</span>
        </label>
      )}
      <button type="button" className="btn primary" disabled={busy || !dirty} onClick={save}>
        {dirty ? 'Uložiť nastavenia' : 'Nastavenia sú uložené'}
      </button>
      </>)}

      {err && <p className="error" role="alert">{err}</p>}
      {msg && !err && <p className="success">{msg}</p>}
      </div>
  );
}
