// Sviatky a prázdniny iných krajín cez náš Cloudflare Worker (zdroj: OpenHolidays API, ODbL)
import { useEffect, useMemo, useState } from 'react';
import { makeCal } from './calendarInfo.js';
import { addDays, todayKey } from './dates';

export const HOLIDAY_API = 'https://rodinny-planovac-upozornenia.joze-garaj.workers.dev';
const TTL = 3 * 86400000;

async function getJson(path) {
  const key = `sviatky:${path}`;
  try {
    const c = JSON.parse(localStorage.getItem(key) || 'null');
    if (c && Date.now() - c.at < TTL) return c.data;
  } catch { /* nevadí */ }
  const res = await fetch(`${HOLIDAY_API}${path}`);
  if (!res.ok) throw new Error(`sviatky ${res.status}`);
  const data = await res.json();
  try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch { /* plné úložisko */ }
  return data;
}

export const fetchCountries = () => getJson('/krajiny');
export const fetchRegions = (country) => getJson(`/regiony?krajina=${country}`);
const fetchHolidays = (country, region, from, to) =>
  getJson(`/sviatky?krajina=${country}${region ? `&region=${encodeURIComponent(region)}` : ''}&od=${from}&do=${to}`);

// rozsah: zhruba rok dozadu a dva dopredu (zaokrúhlené na mesiac, aby sa dala využiť cache)
const range = () => { const t = todayKey(); return [`${addDays(t, -370).slice(0, 7)}-01`, `${addDays(t, 760).slice(0, 7)}-28`]; };

export function useCal(family) {
  const country = family?.country || 'SK';
  const region = family?.region || '';
  const second = family?.secondCountry || null;
  const [data, setData] = useState(null);
  const [secondData, setSecondData] = useState(null);
  useEffect(() => {
    let alive = true;
    setData(null);
    if (country !== 'SK') { const [a, b] = range(); fetchHolidays(country, region, a, b).then((d) => alive && setData(d)).catch(() => {}); }
    return () => { alive = false; };
  }, [country, region]);
  useEffect(() => {
    let alive = true;
    setSecondData(null);
    if (second && second !== 'SK' && second !== country) { const [a, b] = range(); fetchHolidays(second, '', a, b).then((d) => alive && setSecondData(d)).catch(() => {}); }
    return () => { alive = false; };
  }, [second, country]);
  return useMemo(() => makeCal({ country, region, data, second, secondData }), [country, region, data, second, secondData]);
}
