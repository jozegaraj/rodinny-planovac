import { useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { useEffect } from 'react';
import { COLORS, USERNAME_RE, PIN_RE, addChild, createAccessForChild, setMemberPhoto, updateMember, setFamilyLocation, setSetup } from '../data';
import LocationPicker from '../LocationPicker.jsx';
import TypesCard from '../TypesCard.jsx';
import { watchNotify, thisDeviceToken, tokenActive } from '../push.js';
import { flagOf, countryName } from '../calendarInfo.js';
import { KRAJE } from '../prazdniny.js';
import { Avatar, Sheet, Segmented, blockEnter, errorText } from '../ui.jsx';
import PhotoCropper from '../PhotoCropper.jsx';
import { inviteLink, toFamily } from '../invite.js';
import { InstallSheet, isMobile, isInstalled } from '../InstallHelp.jsx';
import NotifySheet from '../NotifySheet.jsx';
import { namedayFor, memberNameday, mdText, namesOn, ALL_NAMES } from '../celebrations.js';
import { fromKey } from '../dates';

const bdText = (k) => { const d = fromKey(k); return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`; };
const MONTHS = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
const pad2 = (n) => String(n).padStart(2, '0');

function ProfileSheet({ familyId, member, onClose, flash, onCreateAccess }) {
  const [canCreate, setCanCreate] = useState(Boolean(member.canCreateTasks));
  const [name, setName] = useState(member.name);
  const [birthday, setBirthday] = useState(member.birthday || '');
  const initialMode = member.nameday === 'none' ? 'none' : member.nameday ? 'custom' : member.namedayName ? 'name' : 'auto';
  const [mode, setMode] = useState(initialMode);
  const [altName, setAltName] = useState(member.namedayName || '');
  const altMd = namedayFor(altName);
  const [md, setMd] = useState(member.nameday && member.nameday !== 'none' ? member.nameday : namedayFor(member.name) || '01-02');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [photo, setPhoto] = useState(member.photo || null);
  const [cropFile, setCropFile] = useState(null);
  const auto = namedayFor(name);

  const savePhoto = async (data) => {
    setBusy(true);
    try { await setMemberPhoto(familyId, member.id, data); setPhoto(data); setCropFile(null); flash('Fotka uložená.'); }
    catch (er) { setErr(errorText(er)); } finally { setBusy(false); }
  };
  const removePhoto = async () => {
    try { await setMemberPhoto(familyId, member.id, null); setPhoto(null); flash('Fotka odstránená.'); } catch (er) { setErr(errorText(er)); }
  };
  const [mm, dd] = md.split('-').map(Number);
  const daysIn = new Date(2024, mm, 0).getDate();

  const save = async (e) => {
    e.preventDefault();
    if (!name.trim()) { setErr('Doplňte meno.'); return; }
    if (mode === 'name' && !altMd) { setErr('Meno pre meniny sa v kalendári nenašlo. Vyberte ho zo zoznamu.'); return; }
    setBusy(true); setErr('');
    try {
      await updateMember(familyId, member.id, {
        name: name.trim(),
        birthday: birthday || null,
        nameday: mode === 'auto' || mode === 'name' ? null : mode === 'none' ? 'none' : md,
        namedayName: mode === 'name' ? altName.trim() : null,
        ...(member.role === 'child' ? { canCreateTasks: canCreate } : {}),
      });
      flash('Profil uložený.');
      onClose();
    } catch (er) { setErr(errorText(er)); setBusy(false); }
  };

  return (
    <Sheet title={`Profil: ${member.name}`} onClose={onClose}>
      {cropFile ? (
        <PhotoCropper file={cropFile} busy={busy} onCancel={() => setCropFile(null)} onSave={savePhoto} />
      ) : (
      <form className="stack" onKeyDown={blockEnter} onSubmit={save}>
        <div className="profile-photo">
          <Avatar member={{ ...member, name, photo }} size={84} />
          <div className="stack-sm">
            <label className="btn secondary small">
              {photo ? 'Zmeniť fotku' : 'Pridať fotku'}
              <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setCropFile(f); }} />
            </label>
            {photo && <button type="button" className="link left" onClick={removePhoto}>Odstrániť fotku</button>}
          </div>
        </div>
        <label className="field">Meno
          <input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">Dátum narodenia
          <input type="date" value={birthday} max="2100-12-31" onChange={(e) => setBirthday(e.target.value)} />
          <span className="hint">Nepovinné. Narodeniny sa zobrazia v kalendári každý rok.</span>
        </label>
        <div className="field-group">
          <span className="field-label">Meniny</span>
          <Segmented value={mode} onChange={setMode} options={[['auto', 'Podľa mena'], ['name', 'Vyhľadať meno'], ['custom', 'Dátum'], ['none', 'Žiadne']]} />
          {mode === 'name' && (
            <label className="field">Vyhľadajte meno v slovenskom kalendári
              <input list="kalendar-mena" value={altName} onChange={(e) => setAltName(e.target.value)} placeholder="napr. Juraj" autoComplete="off" />
              <datalist id="kalendar-mena">{ALL_NAMES.map((n) => <option key={n} value={n} />)}</datalist>
              <span className="hint">{altMd ? `Meniny: ${mdText(altMd)} (${namesOn(altMd).join(', ')})` : 'Začnite písať a vyberte meno zo zoznamu.'}</span>
            </label>
          )}
          {mode === 'auto' && (
            <p className="muted small">{auto ? `Podľa slovenského kalendára: ${mdText(auto)} (${namesOn(auto).join(', ')})` : 'Meno sa v slovenskom kalendári nenašlo. Zvoľte „Iný dátum“.'}</p>
          )}
          {mode === 'custom' && (
            <div className="row-fields">
              <label className="field">Deň
                <select value={Math.min(dd, daysIn)} onChange={(e) => setMd(`${pad2(mm)}-${pad2(e.target.value)}`)}>
                  {Array.from({ length: daysIn }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}.</option>)}
                </select>
              </label>
              <label className="field grow-field">Mesiac
                <select value={mm} onChange={(e) => { const m2 = Number(e.target.value); const max = new Date(2024, m2, 0).getDate(); setMd(`${pad2(m2)}-${pad2(Math.min(dd, max))}`); }}>
                  {MONTHS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
                </select>
              </label>
            </div>
          )}
          {mode === 'custom' && namesOn(md).length > 0 && <p className="muted small">V tento deň má meniny: {namesOn(md).join(', ')}</p>}
        </div>
        {member.role === 'child' && (
          <div className="field-group">
            <span className="field-label">Prístup do aplikácie</span>
            {member.uid ? (
              <>
                <p className="muted small">Prihlasuje sa menom <strong>{member.username}</strong> a PIN kódom.</p>
                <button type="button" className="switch-row" role="switch" aria-checked={canCreate} onClick={() => setCanCreate(!canCreate)}>
                  <span>Môže zadávať nové úlohy</span>
                  <span className={`switch ${canCreate ? 'on' : ''}`}><span /></span>
                </button>
              </>
            ) : (
              <>
                <p className="muted small">Zatiaľ nemá vlastný prístup. Úlohy a udalosti mu môžete priraďovať aj tak.</p>
                <button type="button" className="btn dashed" onClick={onCreateAccess}>Vytvoriť prístup (meno + PIN)</button>
              </>
            )}
          </div>
        )}
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>Uložiť</button>
      </form>
      )}
    </Sheet>
  );
}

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

export default function Family({ profile, family, members, me, onOpenSetup }) {
  const isParent = me?.role === 'parent';
  const [notify, setNotify] = useState(null);
  useEffect(() => (me ? watchNotify(profile.familyId, me.id, setNotify) : undefined), [profile.familyId, me?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [locOpen, setLocOpen] = useState(false);
  const [loc, setLoc] = useState(null);
  const locLabel = () => {
    const c = family.country || 'SK';
    const reg = c === 'SK' ? (KRAJE.find(([k]) => k === family.region)?.[1] ? `${KRAJE.find(([k]) => k === family.region)[1]} kraj` : 'bez školských prázdnin') : (family.region || 'celoštátne sviatky');
    return `${flagOf(c)} ${countryName(c)} · ${reg}${family.secondCountry ? ` · aj ${flagOf(family.secondCountry)} ${countryName(family.secondCountry)}` : ''}`;
  };
  // „Dokončite nastavenie“ – len čo chýba
  const todo = isParent ? [
    !me?.joinCode && !(family.locationSet || family.region) && ['miesto', 'Krajina a región pre sviatky a prázdniny'],
    !me?.joinCode && !members.some((m) => m.role === 'child') && ['deti', 'Pridať deti'],
    !members.some((m) => m.role === 'parent' && m.id !== me?.id) && ['partner', 'Pozvať druhého rodiča'],
    !(notify && tokenActive(notify, thisDeviceToken())) && ['upozornenia', 'Zapnúť upozornenia na tomto zariadení'],
    isMobile() && !isInstalled() && ['plocha', 'Pridať aplikáciu na plochu'],
  ].filter(Boolean) : [];
  const [sheet, setSheet] = useState(null); // 'add' | member (vytvorenie prístupu)
  const [name, setName] = useState('');
  const [withAccount, setWithAccount] = useState(false);
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [profileFor, setProfileFor] = useState(null);
  const [installOpen, setInstallOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [childBirthday, setChildBirthday] = useState('');


  const flash = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); };
  const open = (s) => { setSheet(s); setName(''); setChildBirthday(''); setWithAccount(false); setUsername(''); setPin(''); setErr(''); };

  const saveChild = async (ev) => {
    ev.preventDefault();
    if (withAccount) { const v = validAccess(username, pin); if (v) { setErr(v); return; } }
    setBusy(true); setErr('');
    try {
      await addChild(profile.familyId, { name: name.trim(), withAccount, username, pin, colorIndex: members.length % COLORS.length, birthday: childBirthday || null });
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
    const who = me?.name ? `${me.name} ťa pozýva` : 'Pozývame ťa';
    const text = `${who} ${toFamily(family.name)} v aplikácii Rodinný plánovač. Pripoj sa cez tento odkaz: ${inviteLink(family.inviteCode, family.name)} (kód rodiny: ${family.inviteCode}). Po pripojení ti aplikácia ukáže, ako si ju pridať do telefónu.`;
    try {
      if (navigator.share) await navigator.share({ title: `Pozvánka ${toFamily(family.name)}`, text });
      else { await navigator.clipboard.writeText(text); flash('Pozvánka skopírovaná do schránky.'); }
    } catch { /* zrušené používateľom */ }
  };

  return (
    <div className="stack">
      <p className="section-title">{members.length} {members.length === 1 ? 'člen' : members.length < 5 ? 'členovia' : 'členov'}</p>

      {members.map((m) => (
        <div key={m.id} className="card member">
          <div className="member-row">
            <Avatar member={m} size={48} />
            <div className="grow">
              <strong>{m.name}{m.id === profile.memberId ? ' (vy)' : ''}</strong>
              <span className="muted small">{roleText(m)}</span>
              {(m.birthday || memberNameday(m)) && (
                <span className="muted small">
                  {m.birthday ? `Narodeniny ${bdText(m.birthday)}` : ''}{m.birthday && memberNameday(m) ? ' · ' : ''}{memberNameday(m) ? `Meniny ${mdText(memberNameday(m))}` : ''}
                </span>
              )}
              {isParent && !memberNameday(m) && m.nameday !== 'none' && (
                <span className="small hint-missing">Meniny: meno „{(m.name || '').trim().split(/\s+/)[0]}“ nie je v kalendári – doplňte ceruzkou</span>
              )}
            </div>
            {isParent && (
              <button className="icon-btn edit-btn" aria-label={`Upraviť profil: ${m.name}`} title="Upraviť profil" onClick={() => setProfileFor(m)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></svg>
              </button>
            )}
          </div>
        </div>
      ))}

      {todo.length > 0 && !me?.setupCardHidden && (
        <div className="card todo-card">
          <div className="todo-head"><b>Dokončite nastavenie</b>
            <button type="button" className="link small" onClick={() => setSetup(profile.familyId, me.id, { setupCardHidden: true }).catch(() => {})}>Skryť</button>
          </div>
          {todo.map(([step, label]) => (
            <button key={step} type="button" className="todo-row" onClick={() => onOpenSetup?.(step)}>
              <span className="todo-box" aria-hidden="true" />{label}<span className="todo-go" aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      )}

      <TypesCard familyId={profile.familyId} family={family} isParent={isParent} flash={flash} />

      <div className="card region-card">
        <div className="todo-head"><b>🗺️ Krajina a región</b>
          {isParent && !locOpen && <button type="button" className="link small" onClick={() => { setLoc({ country: family.country || 'SK', region: family.region || '', secondCountry: family.secondCountry || '' }); setLocOpen(true); }}>Zmeniť</button>}
        </div>
        {!locOpen && <p className="muted small region-line">{locLabel()}</p>}
        {locOpen && (
          <>
            <LocationPicker value={loc} onChange={setLoc} />
            <div className="row-btns">
              <button type="button" className="btn secondary small" onClick={() => setLocOpen(false)}>Zrušiť</button>
              <button type="button" className="btn primary small" onClick={async () => { try { await setFamilyLocation(profile.familyId, loc); setLocOpen(false); flash('Uložené. Kalendár sa prispôsobí.'); } catch (e) { flash(errorText(e)); } }}>Uložiť</button>
            </div>
          </>
        )}
      </div>

      {me && (
        <button type="button" className="btn secondary" onClick={() => setNotifyOpen(true)}>🔔 Upozornenia</button>
      )}
      {notifyOpen && <NotifySheet familyId={profile.familyId} me={me} onClose={() => setNotifyOpen(false)} />}
      {isMobile() && !isInstalled() && (
        <button type="button" className="btn secondary" onClick={() => setInstallOpen(true)}>📲 Pridať aplikáciu do telefónu</button>
      )}
      {installOpen && <InstallSheet onClose={() => setInstallOpen(false)} />}

      <button className="link center" onClick={() => signOut(auth)}>Odhlásiť sa</button>

      {isParent && (
        <button className="fab" aria-label="Pridať člena rodiny" onClick={() => setSheet('choose')}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      )}

      {sheet === 'choose' && (
        <Sheet title="Pridať člena rodiny" onClose={() => setSheet(null)}>
          <div className="stack-sm">
            <button className="choice-row" onClick={() => open('add')}>
              <span className="choice-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="7" r="3" /><path d="M7 21v-3a5 5 0 0 1 10 0v3" /></svg></span>
              <span className="grow"><strong>Dieťa</strong><span className="muted small">Vytvoríte mu profil, prístup do aplikácie je nepovinný.</span></span>
            </button>
            <button className="choice-row" onClick={() => setSheet('invite')} disabled={!family?.inviteCode}>
              <span className="choice-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="3" /><path d="M3 21v-2a6 6 0 0 1 12 0v2" /><path d="M19 8v6M16 11h6" /></svg></span>
              <span className="grow"><strong>Rodič</strong><span className="muted small">Pošlete mu pozvánku s kódom rodiny, pripojí sa vlastným prihlásením.</span></span>
            </button>
          </div>
        </Sheet>
      )}

      {sheet === 'invite' && family?.inviteCode && (
        <Sheet title="Pridať rodiča" onClose={() => setSheet(null)}>
          <div className="stack">
            <ol className="invite-steps">
              <li>Ťuknite na <strong>Poslať pozvánku</strong> a vyberte, kam ju pošlete: WhatsApp, SMS, Messenger, e-mail…</li>
              <li>Druhý rodič otvorí odkaz v správe a prihlási sa cez Google alebo e-mailom.</li>
              <li>Na obrazovke „Vitajte!“ už bude vybrané <strong>Pripojiť sa</strong> aj vyplnený kód. Stačí doplniť meno.</li>
            </ol>
            <div className="invite-code" aria-label="Kód rodiny">{family.inviteCode}</div>
            <button className="btn primary" onClick={share}>Poslať pozvánku</button>
            <div className="row-buttons">
              <button className="btn secondary" onClick={async () => {
                try { await navigator.clipboard.writeText(inviteLink(family.inviteCode, family.name)); flash('Odkaz skopírovaný.'); } catch { flash('Odkaz sa nepodarilo skopírovať.'); }
              }}>Skopírovať odkaz</button>
              <button className="btn secondary" onClick={async () => {
                try { await navigator.clipboard.writeText(family.inviteCode); flash('Kód skopírovaný.'); } catch { flash('Kód sa nepodarilo skopírovať.'); }
              }}>Skopírovať kód</button>
            </div>
            <p className="muted small">Kód dajte iba ľuďom, ktorí majú rodinu spravovať: kto ho má, môže sa pripojiť ako rodič. Po pripojení vidí a môže upravovať celú rodinu.</p>
          </div>
        </Sheet>
      )}

      {sheet === 'add' && (
        <Sheet title="Pridať dieťa" onClose={() => setSheet(null)}>
          <form className="stack" onKeyDown={blockEnter} onSubmit={saveChild}>
            <label className="field">Meno
              <input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="napr. Ema" />
              {namedayFor(name) && <span className="hint">Meniny podľa kalendára: {mdText(namedayFor(name))}</span>}
            </label>
            <label className="field">Dátum narodenia (nepovinné)
              <input type="date" value={childBirthday} onChange={(e) => setChildBirthday(e.target.value)} />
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

      {sheet && sheet !== 'add' && sheet !== 'invite' && sheet !== 'choose' && (
        <Sheet title={`Prístup pre: ${sheet.name}`} onClose={() => setSheet(null)}>
          <form className="stack" onKeyDown={blockEnter} onSubmit={saveAccess}>
            <AccessFields username={username} setUsername={setUsername} pin={pin} setPin={setPin} />
            {err && <p className="error" role="alert">{err}</p>}
            <button className="btn primary" disabled={busy}>Vytvoriť prístup</button>
          </form>
        </Sheet>
      )}

      {profileFor && (
        <ProfileSheet familyId={profile.familyId} member={profileFor} onClose={() => setProfileFor(null)} flash={flash}
          onCreateAccess={() => { const m = profileFor; setProfileFor(null); open(m); }} />
      )}


      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
