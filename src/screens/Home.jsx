import { useEffect, useState } from 'react';
import { watchFamily, watchMembers } from '../data';
import Family from './Family.jsx';

const TABS = [
  ['cal', 'Kalendár', <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>],
  ['tasks', 'Úlohy', <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M8 12l3 3 5-6" /></>],
  ['family', 'Rodina', <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><circle cx="17.5" cy="9" r="2.5" /><path d="M17 14.2c2.6.3 4.5 2.4 4.5 5.3" /></>],
];

export default function Home({ user, profile }) {
  const [tab, setTab] = useState('family');
  const [family, setFamily] = useState(null);
  const [members, setMembers] = useState([]);

  useEffect(() => watchFamily(profile.familyId, setFamily), [profile.familyId]);
  useEffect(() => watchMembers(profile.familyId, setMembers), [profile.familyId]);

  const me = members.find((m) => m.id === profile.memberId);
  const title = TABS.find((t) => t[0] === tab)[1];

  return (
    <div className="app">
      <header className="app-head">
        <div>
          <span className="muted small">{family?.name ? `Rodina ${family.name}` : ' '}</span>
          <h1>{tab === 'cal' ? 'Rodinný kalendár' : title}</h1>
        </div>
      </header>

      <main className="app-main">
        {tab === 'family' && <Family user={user} profile={profile} family={family} members={members} me={me} />}
        {tab !== 'family' && (
          <div className="card empty">
            <h2>{title} pribudnú v ďalšej časti</h2>
            <p className="muted">Toto je prvá časť aplikácie: prihlásenie a rodina. Pridajte si členov rodiny v záložke Rodina.</p>
          </div>
        )}
      </main>

      <nav className="tabbar" aria-label="Hlavné menu">
        {TABS.map(([id, label, icon]) => (
          <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
