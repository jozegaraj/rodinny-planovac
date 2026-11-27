import { useEffect, useState } from 'react';
import { watchFamily, watchMembers, watchTasks, watchEvents, setTaskDone } from '../data';
import { todayKey } from '../dates';
import { MemberChips, errorText } from '../ui.jsx';
import Family from './Family.jsx';
import Calendar from './Calendar.jsx';
import Tasks from './Tasks.jsx';
import AddSheet from './AddSheet.jsx';
import EventSheet from './EventSheet.jsx';

const TABS = [
  ['cal', 'Kalendár', <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>],
  ['tasks', 'Úlohy', <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M8 12l3 3 5-6" /></>],
  ['family', 'Rodina', <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><circle cx="17.5" cy="9" r="2.5" /><path d="M17 14.2c2.6.3 4.5 2.4 4.5 5.3" /></>],
];

export default function Home({ user, profile }) {
  const fid = profile.familyId;
  const [tab, setTab] = useState('cal');
  const [family, setFamily] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [hidden, setHidden] = useState([]); // členovia vypnutí vo filtri
  const [view, setView] = useState('day');
  const [day, setDay] = useState(todayKey());
  const [adding, setAdding] = useState(false);
  const [openEvent, setOpenEvent] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => watchFamily(fid, setFamily), [fid]);
  useEffect(() => watchMembers(fid, setMembers), [fid]);
  useEffect(() => watchTasks(fid, setTasks), [fid]);
  useEffect(() => watchEvents(fid, setEvents), [fid]);

  const me = members.find((m) => m.id === profile.memberId);
  const isParent = me?.role === 'parent';
  const canCreate = isParent || Boolean(me?.canCreateTasks);
  const selected = members.map((m) => m.id).filter((id) => !hidden.includes(id));

  const flash = (t) => { setToast(t); clearTimeout(flash.t); flash.t = setTimeout(() => setToast(''), 2600); };
  const canToggle = (t) => isParent || (t.assignees || []).includes(profile.memberId);
  const toggleTask = (t, date, value) =>
    setTaskDone(fid, t.id, date, value).then(() => value && flash(`Splnené: ${t.title}`)).catch((e) => flash(errorText(e)));
  const toggleFilter = (id) => setHidden(hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id]);

  const title = tab === 'cal' ? 'Rodinný kalendár' : TABS.find((t) => t[0] === tab)[1];

  return (
    <div className="app">
      <header className="app-head">
        <span className="muted small">{family?.name ? `Rodina ${family.name}` : ' '}</span>
        <h1>{title}</h1>
      </header>

      {tab !== 'family' && members.length > 1 && (
        <div className="filter-bar"><MemberChips members={members} selected={selected} onToggle={toggleFilter} /></div>
      )}

      <main className="app-main">
        {tab === 'cal' && (
          <Calendar events={events} tasks={tasks} members={members} selected={selected} view={view} setView={setView}
            day={day} setDay={setDay} onOpenEvent={setOpenEvent} onToggleTask={toggleTask} canToggle={canToggle} />
        )}
        {tab === 'tasks' && me && (
          <Tasks familyId={fid} tasks={tasks} members={members} selected={selected} me={me} canToggle={canToggle} onToggle={toggleTask} flash={flash} />
        )}
        {tab === 'family' && <Family user={user} profile={profile} family={family} members={members} me={me} />}
      </main>

      {tab !== 'family' && canCreate && me && (
        <button className="fab" aria-label={isParent ? 'Pridať úlohu alebo udalosť' : 'Pridať úlohu'} onClick={() => setAdding(true)}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      )}

      <nav className="tabbar" aria-label="Hlavné menu">
        {TABS.map(([id, label, icon]) => (
          <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
            {label}
          </button>
        ))}
      </nav>

      {adding && (
        <AddSheet familyId={fid} me={me} members={members} initialDate={tab === 'cal' ? day : todayKey()}
          onClose={() => setAdding(false)}
          onSaved={(msg, kind, date) => { setAdding(false); flash(msg); if (kind === 'event') { setTab('cal'); setDay(date); setView('day'); } }} />
      )}
      {openEvent && (
        <EventSheet familyId={fid} occ={openEvent} isParent={isParent} members={members}
          onClose={() => setOpenEvent(null)} onDone={(msg) => { setOpenEvent(null); flash(msg); }} />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
