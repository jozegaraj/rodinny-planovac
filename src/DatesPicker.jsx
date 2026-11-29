import { useState } from 'react';
import { weekday, DAY_SHORT, todayKey } from './dates';
import { holidayOn } from './sviatky.js';

const MONTHS = ['Január', 'Február', 'Marec', 'Apríl', 'Máj', 'Jún', 'Júl', 'August', 'September', 'Október', 'November', 'December'];
const pad = (n) => String(n).padStart(2, '0');
const Chev = ({ d }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>
);

// Výber ľubovoľných dní ťukaním v mesačnom kalendári (napr. služby v práci)
export default function DatesPicker({ value, onChange, startMonth }) {
  const [ym, setYm] = useState((startMonth || value[0] || todayKey()).slice(0, 7));
  const [y, m] = ym.split('-').map(Number);
  const first = `${ym}-01`;
  const lead = weekday(first);
  const count = new Date(y, m, 0).getDate();
  const today = todayKey();
  const step = (dir) => { const d = new Date(y, m - 1 + dir, 1); setYm(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); };
  const toggle = (k) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k].sort());
  const inMonth = value.filter((k) => k.startsWith(ym)).length;

  return (
    <div className="dp">
      <div className="dp-head">
        <button type="button" className="icon-btn" aria-label="Predchádzajúci mesiac" onClick={() => step(-1)}><Chev d="l" /></button>
        <strong>{MONTHS[m - 1]} {y}</strong>
        <button type="button" className="icon-btn" aria-label="Nasledujúci mesiac" onClick={() => step(1)}><Chev d="r" /></button>
      </div>
      <div className="dp-grid">
        {DAY_SHORT.map((d, i) => <span key={d} className={`dp-wd ${i >= 5 ? 'we' : ''}`}>{d}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const k = `${ym}-${pad(i + 1)}`;
          const on = value.includes(k);
          const cls = ['dp-day', on ? 'on' : '', k === today ? 'today' : '', holidayOn(k)?.off ? 'hol' : '', weekday(k) >= 5 ? 'we' : ''].join(' ');
          return <button key={k} type="button" className={cls} aria-pressed={on} onClick={() => toggle(k)}>{i + 1}</button>;
        })}
      </div>
      <div className="dp-foot">
        <span className="muted small">
          {value.length === 0 ? 'Ťuknutím označte dni.' : `Vybraných ${value.length} ${value.length === 1 ? 'deň' : value.length < 5 ? 'dni' : 'dní'}${inMonth !== value.length ? ` (v tomto mesiaci ${inMonth})` : ''}`}
        </span>
        {inMonth > 0 && <button type="button" className="link small" onClick={() => onChange(value.filter((k) => !k.startsWith(ym)))}>Zrušiť výber v mesiaci</button>}
      </div>
    </div>
  );
}
