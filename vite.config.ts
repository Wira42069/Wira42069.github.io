import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Wira42069.github.io is a user site, so it is served from the domain root.
export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [react()],
});
