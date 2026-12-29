// Upozornenia (web push cez Firebase Cloud Messaging)
import { doc, getDoc, onSnapshot, setDoc, deleteField, serverTimestamp } from 'firebase/firestore';
import { getMessaging, getToken, deleteToken, isSupported } from 'firebase/messaging';
import { app, db } from './firebase';

const VAPID = import.meta.env.VITE_FB_VAPID_KEY;
const LS = 'upozorneniaToken';
const WANT = 'upozorneniaChcem'; // na tomto zariadení boli upozornenia zapnuté

export const pushConfigured = Boolean(VAPID);
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

// 'ok' | 'not-configured' | 'ios-install' | 'unsupported' | 'denied'
export async function pushState() {
  if (!VAPID || !app) return 'not-configured';
  if (isIOS() && !isStandalone()) return 'ios-install';
  if (!('serviceWorker' in navigator) || !('Notification' in window) || !(await isSupported().catch(() => false))) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return 'ok';
}

const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return `d${h.toString(36)}`; };
const ref = (fid, mid) => doc(db, 'families', fid, 'notify', mid);
const device = () => {
  const ua = navigator.userAgent;
  if (/Android/.test(ua)) return 'Android';
  if (isIOS()) return 'iPhone';
  return /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Počítač';
};

async function registration() {
  const reg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL });
  await navigator.serviceWorker.ready;
  return reg;
}

export const thisDeviceToken = () => { try { return localStorage.getItem(LS) || ''; } catch { return ''; } };

export function watchNotify(fid, mid, cb) {
  if (!db) { cb({}); return () => {}; }
  return onSnapshot(ref(fid, mid), (s) => cb(s.exists() ? s.data() : {}), () => cb({}));
}

export function saveNotify(fid, mid, data) {
  return setDoc(ref(fid, mid), { ...data, tz: 'Europe/Bratislava', updatedAt: serverTimestamp() }, { merge: true });
}

// Zapne upozornenia na tomto zariadení. defaults sa použijú pri prvom zapnutí.
export async function enablePush(fid, mid, defaults = {}) {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error(perm === 'denied' ? 'push/denied' : 'push/dismissed');
  const reg = await registration();
  const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
  if (!token) throw new Error('push/no-token');
  await saveNotify(fid, mid, { ...defaults, tokens: { [hash(token)]: { t: token, device: device(), at: Date.now() } } });
  try { localStorage.setItem(LS, token); localStorage.setItem(WANT, '1'); } catch { /* nevadí */ }
  return token;
}

export async function disablePush(fid, mid) {
  const token = thisDeviceToken();
  if (token) await setDoc(ref(fid, mid), { tokens: { [hash(token)]: deleteField() } }, { merge: true });
  try { await deleteToken(getMessaging(app)); } catch { /* nevadí */ }
  try { localStorage.removeItem(LS); localStorage.removeItem(WANT); } catch { /* nevadí */ }
}

const wantsPush = () => { try { return Boolean(localStorage.getItem(WANT) || localStorage.getItem(LS)); } catch { return false; } };

// Pri otvorení aplikácie: ak tu boli upozornenia zapnuté, overí registráciu a potichu ju obnoví.
// Telefón alebo Chrome ju vedia zrušiť bez vedomia používateľa (napr. automatické odobratie povolení).
// Vráti 'ok' | 'lost' (povolenie zmizlo – treba ho znova dať) | 'off' (tu neboli zapnuté alebo nejde to).
export async function syncPush(fid, mid) {
  if (!fid || !mid || !wantsPush()) return 'off';
  const st = await pushState();
  if (st === 'denied') return 'lost';
  if (st !== 'ok') return 'off';
  if (Notification.permission !== 'granted') return 'lost';
  const reg = await registration();
  const messaging = getMessaging(app);
  const old = thisDeviceToken();
  const snap = await getDoc(ref(fid, mid));
  const stored = (snap.exists() && snap.data().tokens) || {};
  const opts = { vapidKey: VAPID, serviceWorkerRegistration: reg };
  let token = await getToken(messaging, opts);
  if (token && token === old && !stored[hash(token)]) {
    // služba token vyradila ako neplatný: vypýtame si nový
    try { await deleteToken(messaging); } catch { /* nevadí */ }
    token = await getToken(messaging, opts);
  }
  if (!token) return 'lost';
  if (!stored[hash(token)]) {
    const tokens = { [hash(token)]: { t: token, device: device(), at: Date.now() } };
    if (old && old !== token) tokens[hash(old)] = deleteField();
    await setDoc(ref(fid, mid), { tokens, updatedAt: serverTimestamp() }, { merge: true });
  }
  try { localStorage.setItem(LS, token); localStorage.setItem(WANT, '1'); } catch { /* nevadí */ }
  return 'ok';
}

// Zapnuté = zariadenie je zaregistrované A telefón má povolenie (po novej inštalácii ho môže stratiť).
const permissionGranted = () => typeof Notification !== 'undefined' && Notification.permission === 'granted';
export const tokenActive = (n, token) => Boolean(token && n?.tokens?.[hash(token)] && permissionGranted());

// Skúšobné upozornenie priamo v zariadení (overí povolenie, nie server)
export async function testNotification() {
  const reg = await registration();
  await reg.showNotification('Rodinný plánovač', { body: 'Upozornenia na tomto zariadení fungujú.', icon: `${import.meta.env.BASE_URL}icon-192.png`, tag: 'test' });
}
