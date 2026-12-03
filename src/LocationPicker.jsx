import { useEffect, useState } from 'react';
import { KRAJE } from './prazdniny.js';
import { fetchCountries, fetchRegions } from './holidaysApi.js';
import { flagOf } from './calendarInfo.js';

const FALLBACK = [['SK', 'Slovensko'], ['CZ', 'Česko'], ['AT', 'Rakúsko'], ['CH', 'Švajčiarsko'], ['DE', 'Nemecko'], ['HU', 'Maďarsko'], ['PL', 'Poľsko']];

// Výber krajiny, regiónu (sviatky a školské prázdniny) a voliteľnej druhej krajiny
export default function LocationPicker({ value, onChange, disabled }) {
  const { country = 'SK', region = '', secondCountry = '' } = value || {};
  const [countries, setCountries] = useState(FALLBACK.map(([code, name]) => ({ code, name })));
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCountries().then((list) => {
      if (Array.isArray(list) && list.length) setCountries([{ code: 'SK', name: 'Slovensko' }, ...list.filter((c) => c.code !== 'SK')]);
    }).catch(() => {});
  }, []);
  useEffect(() => {
    let alive = true;
    if (country === 'SK') { setRegions(KRAJE.map(([code, name]) => ({ code, name: `${name} kraj` }))); return undefined; }
    setLoading(true); setRegions([]);
    fetchRegions(country).then((list) => alive && setRegions(Array.isArray(list) ? list : [])).catch(() => {}).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [country]);

  const set = (patch) => onChange({ country, region, secondCountry, ...patch });
  return (
    <div className="stack-sm">
      <label className="field">Krajina, kde žijete
        <select value={country} disabled={disabled} onChange={(e) => set({ country: e.target.value, region: '' })}>
          {countries.map((c) => <option key={c.code} value={c.code}>{flagOf(c.code)} {c.name}</option>)}
        </select>
      </label>
      <label className="field">{country === 'SK' ? 'Kraj (podľa sídla školy)' : 'Región / kantón'}
        <select value={region} disabled={disabled || loading} onChange={(e) => set({ region: e.target.value })}>
          <option value="">{loading ? 'Načítavam…' : country === 'SK' ? 'Bez školských prázdnin' : 'Len celoštátne sviatky'}</option>
          {regions.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
        </select>
        <span className="hint">{country === 'SK'
          ? 'Podľa kraja sa zobrazia školské prázdniny. Sviatky platia pre celé Slovensko.'
          : 'Podľa regiónu sa zobrazia miestne sviatky a školské prázdniny (ak ich zdroj pozná). Zdroj: OpenHolidays API, ODbL.'}</span>
      </label>
      <label className="field">Druhá krajina <span className="muted small">(nepovinné)</span>
        <select value={secondCountry || ''} disabled={disabled} onChange={(e) => set({ secondCountry: e.target.value })}>
          <option value="">Žiadna</option>
          {countries.filter((c) => c.code !== country).map((c) => <option key={c.code} value={c.code}>{flagOf(c.code)} {c.name}</option>)}
        </select>
        <span className="hint">Jej dni voľna uvidíte v detaile dňa len ako informáciu, napr. kedy je voľno doma u starých rodičov.</span>
      </label>
    </div>
  );
}
