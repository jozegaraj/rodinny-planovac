// Sviatky a školské prázdniny iných krajín z OpenHolidays API (https://www.openholidaysapi.org, ODbL).
// Slovensko má v aplikácii vlastný overený zoznam (src/sviatky.js, src/prazdniny.js).
const API = 'https://openholidaysapi.org';
const DAY = 86400;

async function cachedJson(url, ctx, ttl = DAY) {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const key = new Request(url);
  if (cache) { const hit = await cache.match(key); if (hit) return hit.json(); }
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`OpenHolidays ${res.status}`);
  const data = await res.json();
  if (cache) {
    const copy = new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json', 'cache-control': `max-age=${ttl}` } });
    const p = cache.put(key, copy);
    if (ctx) ctx.waitUntil(p); else await p;
  }
  return data;
}

// názov po slovensky, ak ho zdroj má, inak v jazyku krajiny (prvý v zozname)
const nameOf = (x) => (x.name || []).find((n) => n.language === 'SK')?.text || (x.name || [])[0]?.text || '';
const days = (from, to) => {
  const out = [];
  for (let d = new Date(`${from}T00:00:00Z`); d.toISOString().slice(0, 10) <= to; d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
};

export async function countries(ctx) {
  const list = await cachedJson(`${API}/Countries`, ctx, 7 * DAY);
  return list.map((c) => ({ code: c.isoCode, name: nameOf(c) })).sort((a, b) => a.name.localeCompare(b.name, 'sk'));
}

export async function regions(country, ctx) {
  const list = await cachedJson(`${API}/Subdivisions?countryIsoCode=${country}`, ctx, 7 * DAY);
  return list.map((r) => ({ code: r.code, name: nameOf(r) || r.shortName || r.code })).sort((a, b) => a.name.localeCompare(b.name, 'sk'));
}

/**
 * { holidays: { 'YYYY-MM-DD': { name, off } }, school: [{ from, to, name }] } pre krajinu a región.
 * off = zákonný deň voľna (typ Public), inak len informácia (Optional, Bank…).
 */
export async function holidays(country, region, from, to, ctx) {
  const sub = region ? `&subdivisionCode=${encodeURIComponent(region)}` : '';
  const [pub, sch] = await Promise.all([
    cachedJson(`${API}/PublicHolidays?countryIsoCode=${country}${sub}&validFrom=${from}&validTo=${to}`, ctx),
    region ? cachedJson(`${API}/SchoolHolidays?countryIsoCode=${country}${sub}&validFrom=${from}&validTo=${to}`, ctx).catch(() => []) : [],
  ]);
  const out = {};
  for (const h of pub) {
    const off = h.type === 'Public';
    for (const k of days(h.startDate, h.endDate)) {
      if (!out[k] || (off && !out[k].off)) out[k] = { name: nameOf(h), off };
    }
  }
  const seen = new Set();
  const school = [];
  for (const s of sch) {
    const key = `${s.startDate}|${s.endDate}`;
    if (seen.has(key)) continue;
    seen.add(key);
    school.push({ from: s.startDate, to: s.endDate, name: nameOf(s) });
  }
  school.sort((a, b) => a.from.localeCompare(b.from));
  return { holidays: out, school };
}
