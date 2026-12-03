// Kód rodiny z pozvánky (?kod=ABC123): zapamätá sa, aby prežil prihlásenie
// cez Google aj cez odkaz z e-mailu, a na obrazovke „Vitajte!“ sa predvyplní.
const KEY = 'pozvankaKod';
const NAME_KEY = 'pozvankaRodina';
const valid = (c) => /^[A-Z0-9]{6}$/.test(c);

export function captureInviteCode() {
  try {
    const c = (new URLSearchParams(location.search).get('kod') || '').trim().toUpperCase();
    if (valid(c)) {
      localStorage.setItem(KEY, c);
      const n = (new URLSearchParams(location.search).get('rodina') || '').trim().slice(0, 40);
      if (n) localStorage.setItem(NAME_KEY, n); else localStorage.removeItem(NAME_KEY);
    }
  } catch { /* nevadí */ }
}
export function getInviteCode() {
  try { const c = localStorage.getItem(KEY) || ''; return valid(c) ? c : ''; } catch { return ''; }
}
export function getInviteFamily() { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } }
export function clearInviteCode() { try { localStorage.removeItem(KEY); localStorage.removeItem(NAME_KEY); } catch { /* nevadí */ } }
export const inviteLink = (code, familyName = '') =>
  `${location.origin}${import.meta.env.BASE_URL}?kod=${code}${familyName ? `&rodina=${encodeURIComponent(familyName)}` : ''}`;
// „do rodiny Richterovci“ / „do rodiny“
export const toFamily = (name) => (name ? `do rodiny ${name}` : 'do rodiny');

// Odoslanie pozvánky (WhatsApp, SMS… cez menu telefónu, inak skopírovanie)
export async function shareInvite(family, me) {
  const who = me?.name ? `${me.name} ťa pozýva` : 'Pozývame ťa';
  const text = `${who} ${toFamily(family.name)} v aplikácii Rodinný plánovač. Pripoj sa cez tento odkaz: ${inviteLink(family.inviteCode, family.name)} (kód rodiny: ${family.inviteCode}). Po pripojení ti aplikácia ukáže, ako si ju pridať do telefónu.`;
  try {
    if (navigator.share) { await navigator.share({ title: `Pozvánka ${toFamily(family.name)}`, text }); return 'shared'; }
    await navigator.clipboard.writeText(text); return 'copied';
  } catch { return 'cancelled'; }
}
