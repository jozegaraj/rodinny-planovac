import { useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { COLORS, USERNAME_RE, PIN_RE, addChild, createAccessForChild, setMemberPhoto, updateMember } from '../data';
import { Avatar, Sheet, Segmented, errorText } from '../ui.jsx';
import PhotoCropper from '../PhotoCropper.jsx';
import { namedayFor, memberNameday, mdText, namesOn } from '../celebrations.js';
import { fromKey } from '../dates';

const bdText = (k) => { const d = fromKey(k); return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`; };
const MONTHS = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
const pad2 = (n) => String(n).padStart(2, '0');

function ProfileSheet({ familyId, member, onClose, flash, onCreateAccess }) {
  const [canCreate, setCanCreate] = useState(Boolean(member.canCreateTasks));
  const [name, setName] = useState(member.name);
  const [birthday, setBirthday] = useState(member.birthday || '');
  const initialMode = member.nameday === 'none' ? 'none' : member.nameday ? 'custom' : 'auto';
  const [mode, setMode] = useState(initialMode);
  const [md, setMd] = useState(member.nameday && member.nameday !== 'none' ? member.nameday : namedayFor(member.name) || '01-02');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const auto = namedayFor(name);
  const [mm, dd] = md.split('-').map(Number);
  const daysIn = new Date(2024, mm, 0).getDate();

  const save = async (e) => {
    e.preventDefault();
    if (!name.trim()) { setErr('Doplňte meno.'); return; }
    setBusy(true); setErr('');
    try {
      await updateMember(familyId, member.id, {
        name: name.trim(),
        birthday: birthday || null,
        nameday: mode === 'auto' ? null : mode === 'none' ? 'none' : md,
        ...(member.role === 'child' ? { canCreateTasks: canCreate } : {}),
      });
      flash('Profil uložený.');
      onClose();
    } catch (er) { setErr(errorText(er)); setBusy(false); }
  };

  return (
    <Sheet title={`Profil: ${member.name}`} onClose={onClose}>
      <form className="stack" onSubmit={save}>
        <label className="field">Meno
          <input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">Dátum narodenia
          <input type="date" value={birthday} max="2100-12-31" onChange={(e) => setBirthday(e.target.value)} />
          <span className="hint">Nepovinné. Narodeniny sa zobrazia v kalendári každý rok.</span>
        </label>
        <div className="field-group">
          <span className="field-label">Meniny</span>
          <Segmented value={mode} onChange={setMode} options={[['auto', 'Podľa kalendára'], ['custom', 'Iný dátum'], ['none', 'Bez menín']]} />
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

export default function Family({ profile, family, members, me }) {
  const isParent = me?.role === 'parent';
  const [sheet, setSheet] = useState(null); // 'add' | member (vytvorenie prístupu)
  const [name, setName] = useState('');
  const [withAccount, setWithAccount] = useState(false);
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [photoFor, setPhotoFor] = useState(null);
  const [profileFor, setProfileFor] = useState(null);
  const [childBirthday, setChildBirthday] = useState('');
  const [cropFile, setCropFile] = useState(null);

  const savePhoto = async (data) => {
    setBusy(true);
    try {
      await setMemberPhoto(profile.familyId, photoFor.id, data);
      setCropFile(null);
      flash(`Fotka pre ${photoFor.name} uložená.`);
      setPhotoFor(null);
    } catch (e) { flash(errorText(e)); } finally { setBusy(false); }
  };
  const removePhoto = async () => {
    try { await setMemberPhoto(profile.familyId, photoFor.id, null); flash('Fotka odstránená.'); setPhotoFor(null); } catch (e) { flash(errorText(e)); }
  };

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
    const text = `Pripoj sa k našej rodine v aplikácii Rodinný plánovač: ${location.origin}${import.meta.env.BASE_URL} – kód rodiny: ${family.inviteCode}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Rodinný plánovač', text });
      else { await navigator.clipboard.writeText(text); flash('Pozvánka skopírovaná do schránky.'); }
    } catch { /* zrušené používateľom */ }
  };

  return (
    <div className="stack">
      <p className="section-title">{members.length} {members.length === 1 ? 'člen' : members.length < 5 ? 'členovia' : 'členov'}</p>

      {members.map((m) => (
        <div key={m.id} className="card member">
          <div className="member-row">
            {isParent ? (
              <button className="avatar-edit" aria-label={`Fotka: ${m.name}`} onClick={() => setPhotoFor(m)}>
                <Avatar member={m} size={48} />
                <span className="avatar-badge" aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
                </span>
              </button>
            ) : <Avatar member={m} size={48} />}
            <div className="grow">
              <strong>{m.name}{m.id === profile.memberId ? ' (vy)' : ''}</strong>
              <span className="muted small">{roleText(m)}</span>
              {(m.birthday || memberNameday(m)) && (
                <span className="muted small">
                  {m.birthday ? `Narodeniny ${bdText(m.birthday)}` : ''}{m.birthday && memberNameday(m) ? ' · ' : ''}{memberNameday(m) ? `Meniny ${mdText(memberNameday(m))}` : ''}
                </span>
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

      {isParent && (
        <>
          <button className="btn secondary" onClick={() => open('add')}>Pridať dieťa</button>
          {family?.inviteCode && (
            <div className="card stack-sm">
              <strong>Pozvať druhého rodiča</strong>
              <p className="muted small">Druhý rodič sa zaregistruje a pri vstupe zadá kód rodiny.</p>
              <div className="code-row">
                <span className="code">{family.inviteCode}</span>
                <button className="btn primary small" onClick={share}>Poslať pozvánku</button>
              </div>
            </div>
          )}
        </>
      )}

      <button className="link center" onClick={() => signOut(auth)}>Odhlásiť sa</button>

      {sheet === 'add' && (
        <Sheet title="Pridať dieťa" onClose={() => setSheet(null)}>
          <form className="stack" onSubmit={saveChild}>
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

      {sheet && sheet !== 'add' && (
        <Sheet title={`Prístup pre: ${sheet.name}`} onClose={() => setSheet(null)}>
          <form className="stack" onSubmit={saveAccess}>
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

      {photoFor && (
        <Sheet title={`Fotka: ${photoFor.name}`} onClose={() => { setPhotoFor(null); setCropFile(null); }}>
          {cropFile ? (
            <PhotoCropper file={cropFile} busy={busy} onCancel={() => setCropFile(null)} onSave={savePhoto} />
          ) : (
          <div className="stack">
            <div className="photo-preview"><Avatar member={photoFor} size={112} /></div>
            <label className={`btn primary ${busy ? 'disabled' : ''}`}>
              {photoFor.photo ? 'Vybrať inú fotku' : 'Vybrať fotku'}
              <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setCropFile(f); }} />
            </label>
            {photoFor.photo && <button className="btn secondary" onClick={removePhoto}>Odstrániť fotku</button>}
            <p className="muted small">Po výbere si fotku posuniete a priblížite tak, aby bola tvár v kruhu. Uvidia ju iba členovia vašej rodiny. Bez fotky sa zobrazuje prvé písmeno mena.</p>
          </div>
          )}
        </Sheet>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
