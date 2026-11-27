import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

// Hodnoty sa doplnia v súbore .env (pozri .env.example).
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FB_API_KEY,
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FB_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FB_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FB_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FB_APP_ID,
};

export const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export const app = configured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
if (auth) auth.languageCode = 'sk';

// Lokálna cache: aplikácia sa otvorí aj bez signálu a zmeny sa odošlú neskôr.
export const db = app
  ? initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
  : null;

// Deti sa prihlasujú menom a PIN kódom. Firebase vyžaduje e-mail, preto
// z mena vytvoríme technickú adresu, ktorú dieťa nikdy nevidí.
export const CHILD_EMAIL_DOMAIN = 'deti.rodinny-planovac.app';
export const childEmail = (username) => `${username.trim().toLowerCase()}@${CHILD_EMAIL_DOMAIN}`;
