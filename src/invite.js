// Kód rodiny z pozvánky (?kod=ABC123): zapamätá sa, aby prežil prihlásenie
// cez Google aj cez odkaz z e-mailu, a na obrazovke „Vitajte!“ sa predvyplní.
const KEY = 'pozvankaKod';
const valid = (c) => /^[A-Z0-9]{6}$/.test(c);

export function captureInviteCode() {
  try {
    const c = (new URLSearchParams(location.search).get('kod') || '').trim().toUpperCase();
    if (valid(c)) localStorage.setItem(KEY, c);
  } catch { /* nevadí */ }
}
export function getInviteCode() {
  try { const c = localStorage.getItem(KEY) || ''; return valid(c) ? c : ''; } catch { return ''; }
}
export function clearInviteCode() { try { localStorage.removeItem(KEY); } catch { /* nevadí */ } }
export const inviteLink = (code) => `${location.origin}${import.meta.env.BASE_URL}?kod=${code}`;
