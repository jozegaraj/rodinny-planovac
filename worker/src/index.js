// Cloudflare Worker: každých 5 minút pozrie do Firestore a pošle upozornenia cez Firebase Cloud Messaging.
// Tajný kľúč FIREBASE_SERVICE_ACCOUNT (JSON servisného účtu) nastaví GitHub pri nasadení.
import { computeMessages } from './logic.js';
import { countries, regions, holidays } from './holidays.js';
import { makeCal } from '../../src/calendarInfo.js';

const MAX_GAP = 30 * 60000; // ak sa beh vynechá, dobehneme najviac 30 minút
const FREQS = ['weekly', 'daily', 'dates'];
const MEMBER_FIELDS = ['name', 'role', 'birthday', 'nameday', 'namedayName']; // bez fotiek – šetrí výpočet
let cachedToken = null; // prístupový token si pamätáme, kým platí (podpis RSA je drahý)

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(run(env));
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET', 'content-type': 'application/json; charset=utf-8' };
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'cache-control': 'public, max-age=21600' } });
    const ok = (v) => /^[A-Z]{2}(-[A-Z0-9-]{1,12})?$/.test(v || '');
    const date = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
    try {
      if (url.pathname === '/stav') return stav(env, cors);
      if (url.pathname === '/krajiny') return json(await countries(ctx));
      if (url.pathname === '/regiony') {
        const c = url.searchParams.get('krajina');
        return ok(c) ? json(await regions(c, ctx)) : json({ error: 'krajina' }, 400);
      }
      if (url.pathname === '/sviatky') {
        const c = url.searchParams.get('krajina'), r = url.searchParams.get('region') || '';
        const from = url.searchParams.get('od'), to = url.searchParams.get('do');
        if (!ok(c) || (r && !ok(r)) || !date(from) || !date(to)) return json({ error: 'parametre' }, 400);
        return json(await holidays(c, r, from, to, ctx));
      }
    } catch (e) {
      return json({ error: String(e.message || e) }, 502);
    }
    return new Response('Rodinný plánovač – upozornenia bežia.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  },
};

// Verejný stav služby: len čas posledného behu, počet odoslaných a chyba (bez rodinných dát).
async function stav(env, cors) {
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const meta = await firestore(sa.project_id, await googleToken(sa)).get('system/push');
  const last = meta?.lastRun ? Number(meta.lastRun) : null;
  const body = {
    poslednyBeh: last ? new Date(last).toISOString() : null,
    minutDozadu: last ? Math.round((Date.now() - last) / 60000) : null,
    odoslane: meta?.lastSent ?? null,
    chyba: meta?.lastError || null,
    trvanieMs: meta?.lastMs ?? null,
  };
  return new Response(JSON.stringify(body), { headers: { ...cors, 'cache-control': 'no-store' } });
}

// Udalosti a úlohy načítame len tie, ktoré môžu byť dnes potrebné – nie celú históriu.
// Keby dotaz zlyhal, použijeme celý zoznam ako predtým.
const EVENT_FIELDS = ['title', 'type', 'date', 'endDate', 'start', 'end', 'allDay', 'assignees', 'remind', 'repeat', 'exceptions', 'pauses', 'note'];
const TASK_FIELDS = ['title', 'assignees', 'due', 'time', 'remind', 'repeat', 'completions', 'note'];
async function relevant(fs, fid, coll, dateField, from, to) {
  try {
    const parent = `families/${fid}`;
    const select = { fields: (coll === 'events' ? EVENT_FIELDS : TASK_FIELDS).map((f) => ({ fieldPath: f })) };
    const range = { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: { fieldPath: dateField }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: from } } },
      { fieldFilter: { field: { fieldPath: dateField }, op: 'LESS_THAN_OR_EQUAL', value: { stringValue: to } } },
    ] } };
    const [recent, repeating] = await Promise.all([
      fs.query({ select, from: [{ collectionId: coll }], where: range }, parent),
      fs.query({ select, from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: 'repeat.freq' }, op: 'IN', value: { arrayValue: { values: FREQS.map((f) => ({ stringValue: f })) } } } } }, parent),
    ]);
    const byId = new Map();
    for (const d of [...recent, ...repeating]) byId.set(d.id, d);
    return [...byId.values()];
  } catch (e) {
    console.log('Dotaz zlyhal, načítavam všetko:', String(e.message || e).slice(0, 200));
    return fs.list(`families/${fid}/${coll}`);
  }
}

async function run(env) {
  const t0 = Date.now();
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const token = await googleToken(sa);
  const fs = firestore(sa.project_id, token);
  const now = Date.now();

  const meta = await fs.get('system/push');
  const last = meta?.lastRun ? Number(meta.lastRun) : now - 5 * 60000;
  const from = Math.max(last, now - MAX_GAP);

  // všetky nastavenia upozornení naprieč rodinami
  const notifyDocs = await fs.query({ from: [{ collectionId: 'notify', allDescendants: true }] });
  const byFamily = {};
  for (const d of notifyDocs) {
    const m = d.path.match(/families\/([^/]+)\/notify\/([^/]+)$/);
    if (!m) continue;
    (byFamily[m[1]] ||= []).push({ ...d.data, memberId: m[2], _path: d.path });
  }

  let sent = 0;
  const errors = [];
  const day = (days) => new Date(now + days * 86400000).toISOString().slice(0, 10);
  for (const [fid, notify] of Object.entries(byFamily)) {
    if (!notify.some((n) => n.tokens && Object.keys(n.tokens).length)) continue;
    try {
    const [members, events, tasks, fam] = await Promise.all([
      fs.list(`families/${fid}/members`, MEMBER_FIELDS), relevant(fs, fid, 'events', 'date', day(-45), day(33)), relevant(fs, fid, 'tasks', 'due', day(-2), day(33)), fs.get(`families/${fid}`),
    ]);
    const family = {
      members: Object.fromEntries(members.map((d) => [d.id, d.data])),
      events: events.map((d) => ({ ...d.data, id: d.id })),
      tasks: tasks.map((d) => ({ ...d.data, id: d.id })),
      notify,
      region: fam?.region || null,
      types: fam?.eventTypes || null,
    };
    if (fam?.country && fam.country !== 'SK') {
      const d0 = new Date(now - 4 * 86400000).toISOString().slice(0, 10), d1 = new Date(now + 40 * 86400000).toISOString().slice(0, 10);
      const data = await holidays(fam.country, fam.region || '', d0, d1).catch(() => null);
      family.cal = makeCal({ country: fam.country, region: fam.region, data });
    }
    const dead = {}; // memberId -> set neplatných tokenov
    for (const msg of computeMessages(family, from, now)) {
      for (const t of msg.tokens) {
        const ok = await sendFcm(sa.project_id, token, t, msg);
        if (ok === 'dead') (dead[msg.memberId] ||= new Set()).add(t);
        else if (ok) sent++;
      }
    }
    // odstránime tokeny zariadení, ktoré už neexistujú
    for (const [mid, set] of Object.entries(dead)) {
      const n = notify.find((x) => x.memberId === mid);
      const tokens = Object.fromEntries(Object.entries(n.tokens || {}).filter(([, v]) => !set.has(v.t)));
      await fs.patch(`families/${fid}/notify/${mid}`, { tokens }, ['tokens']);
    }
    } catch (e) {
      // chyba v jednej rodine nezastaví upozornenia pre ostatné
      errors.push(String(e.message || e).replace(/families\/[^/ ]+/g, 'families/…').slice(0, 200));
      console.log('Chyba rodiny:', errors[errors.length - 1]);
    }
  }
  await fs.patch('system/push', { lastRun: now, lastSent: sent, lastError: errors.join(' | ') || null, lastMs: Date.now() - t0 }, ['lastRun', 'lastSent', 'lastError', 'lastMs']);
}

// --- Firebase Cloud Messaging ---
async function sendFcm(projectId, accessToken, deviceToken, msg) {
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
    method: 'POST',
    headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      message: {
        token: deviceToken,
        data: { title: msg.title, body: msg.body, tag: msg.tag, url: msg.url || './' },
        webpush: { headers: { Urgency: 'high', TTL: '7200' } },
      },
    }),
  });
  if (res.ok) return true;
  const txt = await res.text();
  if (res.status === 404 || /UNREGISTERED/.test(txt) || /registration token/i.test(txt)) return 'dead';
  console.log('FCM chyba', res.status, txt.slice(0, 300));
  return false;
}

// --- Prihlásenie servisným účtom (JWT -> OAuth token) ---
async function googleToken(sa) {
  if (cachedToken && cachedToken.exp > Date.now() + 120000) return cachedToken.value;
  const enc = (o) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const iat = Math.floor(Date.now() / 1000);
  const head = enc({ alg: 'RS256', typ: 'JWT' });
  const claim = enc({
    iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging',
  });
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${claim}`)));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${head}.${claim}.${b64url(sig)}`,
  });
  if (!res.ok) throw new Error(`Prihlásenie servisným účtom zlyhalo: ${res.status} ${await res.text()}`);
  const value = (await res.json()).access_token;
  cachedToken = { value, exp: Date.now() + 3500000 };
  return value;
}
function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// --- Firestore REST ---
function firestore(projectId, accessToken) {
  const root = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  const h = { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' };
  const doc = (d) => ({ id: d.name.split('/').pop(), path: d.name.split('/documents/')[1], data: decFields(d.fields || {}) });
  return {
    async get(path) {
      const r = await fetch(`${root}/${path}`, { headers: h });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Firestore get ${path}: ${r.status}`);
      return doc(await r.json()).data;
    },
    async list(path, fields) {
      const out = [];
      let page = '';
      const mask = fields ? fields.map((f) => `&mask.fieldPaths=${encodeURIComponent(f)}`).join('') : '';
      do {
        const r = await fetch(`${root}/${path}?pageSize=300${mask}${page ? `&pageToken=${page}` : ''}`, { headers: h });
        if (!r.ok) throw new Error(`Firestore list ${path}: ${r.status}`);
        const j = await r.json();
        (j.documents || []).forEach((d) => out.push(doc(d)));
        page = j.nextPageToken || '';
      } while (page);
      return out;
    },
    async query(structuredQuery, parent) {
      const r = await fetch(`${root}${parent ? `/${parent}` : ''}:runQuery`, { method: 'POST', headers: h, body: JSON.stringify({ structuredQuery }) });
      if (!r.ok) throw new Error(`Firestore query: ${r.status} ${await r.text()}`);
      return (await r.json()).filter((x) => x.document).map((x) => doc(x.document));
    },
    async patch(path, data, fields) {
      const mask = fields.map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join('&');
      const r = await fetch(`${root}/${path}?${mask}`, { method: 'PATCH', headers: h, body: JSON.stringify({ fields: encFields(data) }) });
      if (!r.ok) throw new Error(`Firestore patch ${path}: ${r.status} ${await r.text()}`);
    },
  };
}
function dec(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) return decFields(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
  return null;
}
function decFields(f) { return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, dec(v)])); }
function enc(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  return { mapValue: { fields: encFields(v) } };
}
function encFields(o) { return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)])); }
