import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json' with { type: 'json' };

// Dátum zostavenia v slovenskom formáte (čas Bratislavy).
const buildDate = new Intl.DateTimeFormat('sk-SK', { timeZone: 'Europe/Bratislava', day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date());

// BASE_PATH nastavuje GitHub Actions (napr. /rodinny-planovac/ pre GitHub Pages).
// Pri zostavení vytvorí version.json, podľa ktorého aplikácia zistí, že vyšla nová verzia.
const versionFile = {
  name: 'version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: pkg.version, date: buildDate }) });
  },
};

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), versionFile],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(buildDate),
  },
});
