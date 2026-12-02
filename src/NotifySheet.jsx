import { useEffect, useState } from 'react';
import { Sheet, Segmented } from './ui.jsx';
import {
  pushState, watchNotify, saveNotify, enablePush, disablePush, testNotification, thisDeviceToken, tokenActive,
} from './push.js';

const BEFORE = [[0, 'Vypnutá'], [15, '15 minút pred'], [30, '30 minút pred'], [60, '1 hodinu pred'], [120, '2 hodiny pred']];
const SCOPE = [['mine', 'Len moje'], ['kids', 'Moje a detí'], ['family', 'Celej rodiny']];

const ERR = {
  'push/denied': 'Upozornenia ste v telefóne zablokovali. Povoľte ich v nastaveniach telefónu a skúste znova.',
  'push/dismissed': 'Upozornenia neboli povolené. Skúste znova a v okne zvoľte „Povoliť“.',
  'push/no-token': 'Zariadenie sa nepodarilo zaregistrovať. Skúste to o chvíľu znova.',
};

export default function NotifySheet({ familyId, me, onClose }) {
  const [state, setState] = useState('loading');
  const [n, setN] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [token, setToken] = useState(thisDeviceToken());
  const isParent = me.role === 'parent';

  useEffect(() => { pushState().then(setState); }, []);
  useEffect(() => watchNotify(familyId, me.id, setN), [familyId, me.id]);

  const active = tokenActive(n, token);
  const devices = Object.values(n?.tokens || {}).map((d) => d.device).filter(Boolean);
  const before = n?.before ?? 60;
  const digest = n?.digest ?? '20:00';
  const scope = n?.scope || (isParent ? 'kids' : 'mine');

  const run = async (fn, ok) => {
    setBusy(true); setErr(''); setMsg('');
    try { await fn(); if (ok) setMsg(ok); } catch (e) { setErr(ERR[e.message] || 'Nepodarilo sa. Skúste to znova.'); }
    setBusy(false);
    setState(await pushState());
  };
  const enable = () => run(async () => {
    const t = await enablePush(familyId, me.id, { before, digest, scope });
    setToken(t);
  }, 'Upozornenia sú zapnuté.');
  const disable = () => run(async () => { await disablePush(familyId, me.id); setToken(''); }, 'Upozornenia na tomto zariadení sú vypnuté.');
  const save = (patch) => run(() => saveNotify(familyId, me.id, { before, digest, scope, ...patch }), 'Uložené.');

  return (
    <Sheet title="Upozornenia" onClose={onClose}>
      <div className="notify-box">
        {state === 'loading' && <p className="muted">Zisťujem…</p>}
        {state === 'not-configured' && <p className="muted">Upozornenia ešte nie sú úplne nastavené. Čoskoro budú k dispozícii.</p>}
        {state === 'ios-install' && (
          <p>Na iPhone fungujú upozornenia len v aplikácii pridanej na plochu (iOS 16.4 a novší). Pridajte si ju cez Zdieľať → <b>Pridať na plochu</b>, otvorte ju z plochy a vráťte sa sem.</p>
        )}
        {state === 'unsupported' && <p>Tento prehliadač upozornenia nepodporuje. Otvorte aplikáciu v Chrome (Android) alebo ju pridajte na plochu.</p>}
        {state === 'denied' && (
          <p>Upozornenia sú pre túto aplikáciu v telefóne zablokované. Povoľte ich v <b>Nastaveniach telefónu → Aplikácie → Chrome</b> (alebo Rodinný plánovač) <b>→ Upozornenia</b> a potom sa sem vráťte.</p>
        )}
        {state === 'ok' && (active ? (
          <>
            <p className="notify-on">✓ Na tomto zariadení sú upozornenia zapnuté.</p>
            <div className="row-btns">
              <button type="button" className="btn secondary small" disabled={busy} onClick={() => run(testNotification, 'Skúšobné upozornenie odoslané.')}>Vyskúšať</button>
              <button type="button" className="btn secondary small" disabled={busy} onClick={disable}>Vypnúť tu</button>
            </div>
          </>
        ) : (
          <>
            <p>Dostávajte pripomienky udalostí a večerný prehľad na zajtra, aj keď je aplikácia zavretá.</p>
            <button type="button" className="btn primary" disabled={busy} onClick={enable}>Zapnúť upozornenia na tomto zariadení</button>
          </>
        ))}
        {devices.length > 0 && <p className="muted small">Zapnuté na: {devices.join(', ')}</p>}
      </div>

      {(state === 'ok' || devices.length > 0) && (<>
      <label className="field">Pripomienka pred udalosťou
        <select value={before} onChange={(e) => save({ before: Number(e.target.value) })}>
          {BEFORE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <div className="field-group">
        <span className="field-label">Večerný prehľad na zajtra</span>
        <Segmented value={digest ? 'on' : 'off'} onChange={(v) => save({ digest: v === 'on' ? (n?.lastDigest || '20:00') : null })}
          options={[['off', 'Vypnutý'], ['on', 'Zapnutý']]} />
        {digest && (
          <label className="field">Čas
            <input type="time" min="12:00" max="23:55" step="300" value={digest}
              onChange={(e) => { const v = e.target.value; if (v && v >= '12:00') save({ digest: v, lastDigest: v }); }} />
          </label>
        )}
        <span className="hint">Ľubovoľný čas od 12:00 do 23:55. Správa môže prísť o pár minút neskôr. Keď sa zajtra nič nedeje, nepríde.</span>
      </div>
      {digest && (
        <label className="field">Podoba prehľadu
          <select value={n?.digestStyle || 'short'} onChange={(e) => save({ digestStyle: e.target.value })}>
            <option value="short">Krátke zhrnutie dňa</option>
            <option value="full">Celý zoznam udalostí</option>
          </select>
          <span className="hint">{(n?.digestStyle || 'short') === 'short'
            ? 'Napr. „Zajtra skoro vstávať – prvá vec už o 7:30. Poobede tri krúžky.“ Podrobnosti po ťuknutí.'
            : 'Všetky zajtrajšie udalosti a úlohy s časmi priamo v upozornení.'}</span>
        </label>
      )}
      {isParent && (
        <label className="field">Upozorňovať na udalosti
          <select value={scope} onChange={(e) => save({ scope: e.target.value })}>
            {SCOPE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <span className="hint">„Moje a detí“: vaše udalosti a udalosti všetkých detí.</span>
        </label>
      )}
      </>)}

      {err && <p className="error" role="alert">{err}</p>}
      {msg && !err && <p className="success">{msg}</p>}
    </Sheet>
  );
}
