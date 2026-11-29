import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative asset paths, so the site works both at a domain root (Netlify)
  // and in a sub-folder (GitHub Pages: zeo911.github.io/orbit-mednova/).
  base: './',
  // Don't watch build output or tooling, so `npm run build` can run while the dev server is up.
  server: { port: 5173, watch: { ignored: ['**/dist/**', '**/tools/**'] } },
  build: {
    // three.js is large; keep it in its own cached chunk.
    // Two pages: the landing page (index.html, 3D hero in src/hero) and the React app (head-neck.html).
    rollupOptions: {
      input: { main: 'index.html', headNeck: 'head-neck.html' },
      output: { manualChunks: { three: ['three'] } },
    },
    chunkSizeWarningLimit: 1200,
  },
});
