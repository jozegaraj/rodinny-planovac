import { useEffect, useState } from 'react';
import { watchFamily, watchMembers, watchTasks, watchEvents, setTaskDone } from '../data';
import { todayKey } from '../dates';
import { Avatar, Sheet, errorText } from '../ui.jsx';

const toggleIn = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
import Family from './Family.jsx';
import Calendar, { EventList } from './Calendar.jsx';
import Tasks from './Tasks.jsx';
import AddSheet from './AddSheet.jsx';
import EventSheet from './EventSheet.jsx';
import { useCal } from '../holidaysApi.js';
import { setActiveTypes } from '../eventTypes.js';
import Setup from './Setup.jsx';
import { InstallCard } from '../InstallHelp.jsx';
import { syncPush, enablePush } from '../push.js';

const PUSH_HIDE = 'upozorneniaKartaSkryta';
// Karta, keď telefón upozornenia sám vypol. „Teraz nie“ ju skryje na 3 dni.
function PushLostCard({ fid, mid, onFixed }) {
  const [hint, setHint] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(() => { try { return Date.now() < Number(localStorage.getItem(PUSH_HIDE) || 0); } catch { return false; } });
  if (hidden) return null;
  const hide = () => { try { localStorage.setItem(PUSH_HIDE, String(Date.now() + 3 * 86400000)); } catch { /* nevadí */ } setHidden(true); };
  const turnOn = async () => {
    setBusy(true);
    try { await enablePush(fid, mid); onFixed(); } catch { setHint(true); } finally { setBusy(false); }
  };
  return (
    <div className="install-card" role="status">
      <div>
        <b>Upozornenia na tomto telefóne sú vypnuté</b>
        <p className="small">Telefón im odobral povolenie, takže vám teraz nechodia pripomienky ani večerný prehľad.</p>
        {hint && <p className="small">Upozornenia sú v telefóne zablokované. Podržte prst na ikone aplikácie → Informácie o aplikácii → Upozornenia → zapnúť. Potom aplikáciu otvorte znova.</p>}
      </div>
      <div className="install-actions">
        <button type="button" className="btn primary small" onClick={turnOn} disabled={busy}>{busy ? 'Zapínam…' : 'Zapnúť'}</button>
        <button type="button" className="btn secondary small" onClick={hide}>Teraz nie</button>
      </div>
    </div>
  );
}

const TABS = [
  ['cal', 'Kalendár', <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>],
  ['tasks', 'Úlohy', <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M8 12l3 3 5-6" /></>],
  ['family', 'Rodina', <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><circle cx="17.5" cy="9" r="2.5" /><path d="M17 14.2c2.6.3 4.5 2.4 4.5 5.3" /></>],
];

export default function Home({ user, profile }) {
  const fid = profile.familyId;
  const [tab, setTab] = useState('cal');
  const [family, setFamily] = useState(null);
  const cal = useCal(family);
  setActiveTypes(family?.eventTypes);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [hidden, setHidden] = useState([]); // členovia vypnutí vo filtri
  const [view, setView] = useState('day');
  // ?den=YYYY-MM-DD (napr. z upozornenia) otvorí kalendár na danom dni
  const [day, setDay] = useState(() => {
    const d = new URLSearchParams(window.location.search).get('den');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      const u = new URL(window.location.href); u.searchParams.delete('den'); window.history.replaceState(null, '', u);
      return d;
    }
    return todayKey();
  });

  // ťuknutie na upozornenie pri otvorenej aplikácii: prejdi na daný deň
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined;
    const onMsg = (e) => {
      const d = e.data?.type === 'otvor-den' && e.data.den;
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) { setTab('cal'); setView('day'); setDay(d); }
    };
    navigator.serviceWorker.addEventListener('message', onMsg);
    navigator.serviceWorker.getRegistration?.().then((r) => r?.update()).catch(() => {});
    return () => navigator.serviceWorker.removeEventListener('message', onMsg);
  }, []);
  const [adding, setAdding] = useState(false);
  const [searching, setSearching] = useState(false);
  const [mark, setMark] = useState(null); // vyhľadávanie vyznačené v kalendári
  const [editing, setEditing] = useState(null); // { kind, item }
  const [openEvent, setOpenEvent] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => watchFamily(fid, setFamily), [fid]);
  useEffect(() => watchMembers(fid, setMembers), [fid]);
  useEffect(() => watchTasks(fid, setTasks), [fid]);
  useEffect(() => watchEvents(fid, setEvents), [fid]);

  const me = members.find((m) => m.id === profile.memberId);
  // pri otvorení (a návrate do aplikácie, najviac raz za hodinu) overíme registráciu upozornení
  const [pushLost, setPushLost] = useState(false);
  useEffect(() => {
    if (!me?.id) return undefined;
    let last = 0;
    const check = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 3600000) return;
      last = Date.now();
      syncPush(fid, me.id).then((r) => setPushLost(r === 'lost')).catch(() => {});
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [fid, me?.id]);
  const [setupStep, setSetupStep] = useState(null); // otvorený zo zoznamu „Dokončite nastavenie“
  const isParent = me?.role === 'parent';
  const canCreate = isParent || Boolean(me?.canCreateTasks);
  const selected = members.map((m) => m.id).filter((id) => !hidden.includes(id));

  const flash = (t) => { setToast(t); clearTimeout(flash.t); flash.t = setTimeout(() => setToast(''), 2600); };
  const canToggle = (t) => isParent || (t.assignees || []).includes(profile.memberId);
  const toggleTask = (t, date, value) =>
    setTaskDone(fid, t.id, date, value).then(() => value && flash(`Splnené: ${t.title}`)).catch((e) => flash(errorText(e)));

  const memberFilter = (
    <div className="filter-bar" role="group" aria-label="Zobraziť členov">
      <button type="button" className={`mini-chip ${hidden.length === 0 ? 'on' : ''}`} aria-pressed={hidden.length === 0} onClick={() => setHidden([])}>Všetci</button>
      {members.map((m) => {
        const on = selected.includes(m.id) && hidden.length > 0;
        return (
          <button key={m.id} type="button" className={`face-chip ${selected.includes(m.id) ? 'in' : 'out'}`} aria-pressed={selected.includes(m.id)} aria-label={m.name} title={m.name}
            onClick={() => setHidden(on && selected.length === 1 ? [] : hidden.length === 0 ? members.map((x) => x.id).filter((x) => x !== m.id) : toggleIn(hidden, m.id))}>
            <Avatar member={m} size={34} />
          </button>
        );
      })}
    </div>
  );
  const selectedNames = hidden.length === 0 ? 'všetkých členov rodiny' : members.filter((m) => selected.includes(m.id)).map((m) => m.name).join(', ');

  const title = tab === 'cal' ? 'Rodinný kalendár' : TABS.find((t) => t[0] === tab)[1];

  if (me && family && (me.setup === 'pending' || setupStep)) {
    return <Setup family={family} me={me} members={members} profile={profile} startStep={setupStep} onFinish={() => { setSetupStep(null); setTab('cal'); }} />;
  }

  return (
    <div className="app">
      <div className="top-bar">
        <header className="app-head">
          <h1>{title}</h1>
          {family?.name && <span className="muted small">{family.name}</span>}
        </header>
        {tab !== 'family' && members.length > 1 && memberFilter}
      </div>

      <main className="app-main">
        {tab === 'cal' && pushLost && me && <PushLostCard fid={fid} mid={me.id} onFixed={() => { setPushLost(false); flash('Upozornenia sú opäť zapnuté'); }} />}
        {tab === 'cal' && <InstallCard />}
        {tab === 'cal' && (
          <Calendar events={events} tasks={tasks} members={members} selected={selected} view={view} setView={setView}
            day={day} setDay={setDay} onOpenEvent={setOpenEvent} onToggleTask={toggleTask} canToggle={canToggle}  cal={cal} mark={mark} onClearMark={() => setMark(null)} onEditMark={() => setSearching(true)} />
        )}
        {tab === 'tasks' && me && (
          <Tasks familyId={fid} tasks={tasks} members={members} selected={selected} me={me} canToggle={canToggle} onToggle={toggleTask} flash={flash} onEdit={(t) => setEditing({ kind: 'task', item: t })} />
        )}
        {tab === 'family' && <Family user={user} profile={profile} family={family} members={members} me={me} onOpenSetup={setSetupStep} />}
      </main>

      {tab === 'cal' && (
        <button className={`fab fab-search ${canCreate ? '' : 'alone'}`} aria-label="Hľadať udalosti" onClick={() => setSearching(true)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        </button>
      )}
      {tab !== 'family' && canCreate && me && (
        <button className="fab" aria-label={tab === 'cal' && isParent ? 'Pridať udalosť alebo úlohu' : 'Pridať úlohu'} onClick={() => setAdding(true)}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      )}

      <nav className="tabbar" aria-label="Hlavné menu">
        {TABS.map(([id, label, icon]) => (
          <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <span className="tab-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={tab === id ? 2.4 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg></span>
            <span className="tab-label">{label}</span>
          </button>
        ))}
      </nav>

      {adding && (
        <AddSheet familyId={fid} me={me} members={members} initialDate={tab === 'cal' ? day : todayKey()}
          defaultKind={tab === 'cal' ? 'event' : 'task'} taskOnly={tab === 'tasks'}
          onClose={() => setAdding(false)}
          onSaved={(msg, kind, date) => { setAdding(false); flash(msg); if (kind === 'event') { setTab('cal'); setDay(date); setView('day'); } }} />
      )}
      {searching && (
        <Sheet title="Hľadať udalosti" onClose={() => setSearching(false)}>
          {members.length > 1 && (
            <div className="search-members">
              <p className="small"><strong>Hľadá sa u:</strong> {selectedNames}</p>
              <div className="search-members-bar">{memberFilter}</div>
              <p className="muted small">Rovnaký výber ako na karte Kalendár. Zmena sa prejaví aj tam.</p>
            </div>
          )}
          <EventList events={events} selected={selected} members={members} today={todayKey()} onOpenEvent={setOpenEvent}
            initial={mark} onMark={(m) => { setMark(m); setSearching(false); setTab('cal'); }} />
        </Sheet>
      )}
      {openEvent && (
        <EventSheet familyId={fid} occ={openEvent} isParent={isParent} members={members}
          onClose={() => setOpenEvent(null)} onDone={(msg) => { setOpenEvent(null); flash(msg); }}
          onEdit={(id) => { const e = events.find((x) => x.id === id); setOpenEvent(null); if (e) setEditing({ kind: 'event', item: e }); }} />
      )}
      {editing && me && (
        <AddSheet familyId={fid} me={me} members={members} initialDate={todayKey()} edit={editing}
          onClose={() => setEditing(null)} onSaved={(msg) => { setEditing(null); flash(msg); }} />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
