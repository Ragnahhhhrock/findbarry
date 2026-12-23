import { defineConfig } from 'vite';

// `npm run dev:api` serves the scoreboard that the game talks to.
export default defineConfig({ server: { proxy: { '/api': { target: 'http://localhost:8787', changeOrigin: false } } } });
