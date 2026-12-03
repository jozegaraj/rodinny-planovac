// Typy udalostí – každá rodina si ich môže upraviť (Rodina → Typy udalostí)
export const PALETTE = ['#0D9488', '#DC2626', '#2563EB', '#64748B', '#9333EA', '#DB2777', '#16A34A', '#EA580C', '#0891B2', '#92400E'];
export const MAX_TYPES = 8;
export const DEFAULT_TYPES = [
  { id: 'kruzok', label: 'Krúžok', color: '#0D9488' },
  { id: 'lekar', label: 'Lekár', color: '#DC2626' },
  { id: 'praca', label: 'Práca', color: '#2563EB' },
  { id: 'ine', label: 'Iné', color: '#64748B' },
];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const tint = (hex, a = 0.14) => { const [r, g, b] = rgb(hex); return `rgba(${r}, ${g}, ${b}, ${a})`; };
export const shade = (hex, f = 0.35) => `#${rgb(hex).map((c) => Math.round(c * (1 - f)).toString(16).padStart(2, '0')).join('')}`;

export function normalizeTypes(list) {
  const arr = Array.isArray(list) && list.length ? list.filter((t) => t && t.id && t.label) : DEFAULT_TYPES;
  return arr.some((t) => t.id === 'ine') ? arr : [...arr, DEFAULT_TYPES[3]];
}

// aktuálne typy rodiny (nastavuje Home pri načítaní rodiny)
let current = DEFAULT_TYPES;
export const setActiveTypes = (list) => { current = normalizeTypes(list); };
export const getTypes = () => current;
export const typeOf = (id, list = current) => list.find((t) => t.id === id) || list.find((t) => t.id === 'ine') || DEFAULT_TYPES[3];
