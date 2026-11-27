import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, configured } from './firebase';
import { watchProfile } from './data';
import Login from './screens/Login.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Home from './screens/Home.jsx';

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = ešte nevieme
  const [profile, setProfile] = useState(undefined);

  useEffect(() => (auth ? onAuthStateChanged(auth, setUser) : undefined), []);

  useEffect(() => {
    if (!user) { setProfile(user === null ? null : undefined); return undefined; }
    setProfile(undefined);
    return watchProfile(user.uid, setProfile, () => setProfile(null));
  }, [user]);

  if (!configured) {
    return (
      <div className="center-screen">
        <div className="card narrow">
          <h1>Chýba nastavenie Firebase</h1>
          <p className="muted">Skopírujte súbor <code>.env.example</code> na <code>.env</code>, doplňte doň údaje z Firebase konzoly a aplikáciu zostavte znova.</p>
        </div>
      </div>
    );
  }
  if (user === undefined || (user && profile === undefined)) return <div className="center-screen"><div className="spinner" aria-label="Načítava sa" /></div>;
  if (!user) return <Login />;
  if (!profile) return <Onboarding user={user} />;
  return <Home user={user} profile={profile} />;
}
