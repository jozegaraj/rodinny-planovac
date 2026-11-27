import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH nastavuje GitHub Actions (napr. /rodinny-planovac/ pre GitHub Pages).
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
});
