import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    // `npm run sync-server` in another terminal enables live PIN sync during development.
    proxy: { '/api': 'http://localhost:8787' },
  },
  preview: { proxy: { '/api': 'http://localhost:8787' } },
});
