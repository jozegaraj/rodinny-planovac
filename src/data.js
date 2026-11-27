import { initializeApp, deleteApp } from 'firebase/app';
import { initializeAuth, inMemoryPersistence, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, getDoc, setDoc, updateDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db, firebaseConfig, childEmail } from './firebase';

export const COLORS = [
  { fg: '#C2410C', bg: '#FFEDD5', dot: '#EA580C' },
  { fg: '#1D4ED8', bg: '#DBEAFE', dot: '#2563EB' },
  { fg: '#7E22CE', bg: '#F3E8FF', dot: '#9333EA' },
  { fg: '#166534', bg: '#DCFCE7', dot: '#16A34A' },
  { fg: '#9D174D', bg: '#FCE7F3', dot: '#DB2777' },
  { fg: '#854D0E', bg: '#FEF9C3', dot: '#CA8A04' },
  { fg: '#155E75', bg: '#CFFAFE', dot: '#0891B2' },
  { fg: '#3F3F46', bg: '#E4E4E7', dot: '#71717A' },
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,23}$/;
export const PIN_RE = /^\d{6}$/;

// --- čítanie -------------------------------------------------------------

export const watchProfile = (uid, cb, onErr) =>
  onSnapshot(doc(db, 'users', uid), (s) => cb(s.exists() ? s.data() : null), onErr);

export const watchFamily = (fid, cb) => onSnapshot(doc(db, 'families', fid), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null));

export const watchMembers = (fid, cb) =>
  onSnapshot(collection(db, 'families', fid, 'members'), (s) => {
    const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => (a.role === b.role ? (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0) : a.role === 'parent' ? -1 : 1));
    cb(list);
  });

// --- rodina ----------------------------------------------------------------

export async function createFamily(user, familyName, parentName) {
  const familyRef = doc(collection(db, 'families'));
  const memberRef = doc(collection(db, 'families', familyRef.id, 'members'));
  const inviteCode = newCode();
  // Poradie zápisov zodpovedá bezpečnostným pravidlám (firestore.rules).
  await setDoc(familyRef, { name: familyName, createdBy: user.uid, inviteCode, createdAt: serverTimestamp() });
  await setDoc(memberRef, {
    name: parentName, role: 'parent', uid: user.uid, colorIndex: 0, canCreateTasks: true, createdAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'users', user.uid), { familyId: familyRef.id, memberId: memberRef.id, displayName: parentName });
  await setDoc(doc(db, 'invites', inviteCode), { familyId: familyRef.id });
}

export async function joinFamily(user, code, parentName) {
  const clean = code.trim().toUpperCase();
  const invite = await getDoc(doc(db, 'invites', clean));
  if (!invite.exists()) throw new Error('Kód rodiny sme nenašli. Skontrolujte ho, prosím.');
  const familyId = invite.data().familyId;
  const memberRef = doc(collection(db, 'families', familyId, 'members'));
  await setDoc(memberRef, {
    name: parentName, role: 'parent', uid: user.uid, colorIndex: Math.floor(Math.random() * COLORS.length),
    canCreateTasks: true, joinCode: clean, createdAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'users', user.uid), { familyId, memberId: memberRef.id, displayName: parentName });
}

// Vytvorí prihlasovací účet dieťaťa (meno + PIN) bez toho, aby sa rodič odhlásil:
// použije sa druhá, dočasná inštancia Firebase.
async function createChildLogin(familyId, memberId, username, pin, name) {
  const secondary = initializeApp(firebaseConfig, `child-${Date.now()}`);
  try {
    const secAuth = initializeAuth(secondary, { persistence: inMemoryPersistence });
    let cred;
    try {
      cred = await createUserWithEmailAndPassword(secAuth, childEmail(username), pin);
    } catch (e) {
      if (e.code === 'auth/email-already-in-use') throw new Error('Toto prihlasovacie meno už niekto používa. Skúste iné.');
      throw e;
    }
    const uid = cred.user.uid;
    // Rodič zapíše uid do člena rodiny…
    await updateDoc(doc(db, 'families', familyId, 'members', memberId), { uid, username: username.trim().toLowerCase() });
    // …a dieťa (prihlásené v dočasnej inštancii) si vytvorí vlastný profil.
    await setDoc(doc(getFirestore(secondary), 'users', uid), { familyId, memberId, displayName: name });
    await signOut(secAuth);
  } finally {
    await deleteApp(secondary);
  }
}

export async function addChild(familyId, { name, withAccount, username, pin, colorIndex }) {
  const memberRef = doc(collection(db, 'families', familyId, 'members'));
  await setDoc(memberRef, {
    name, role: 'child', uid: null, colorIndex, canCreateTasks: false, createdAt: serverTimestamp(),
  });
  if (withAccount) await createChildLogin(familyId, memberRef.id, username, pin, name);
}

export const createAccessForChild = (familyId, member, username, pin) =>
  createChildLogin(familyId, member.id, username, pin, member.name);

export const setCanCreateTasks = (familyId, memberId, value) =>
  updateDoc(doc(db, 'families', familyId, 'members', memberId), { canCreateTasks: value });
