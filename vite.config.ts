import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Don't watch build output or tooling, so `npm run build` can run while the dev server is up.
  server: { port: 5173, watch: { ignored: ['**/dist/**', '**/tools/**'] } },
  build: {
    // three.js is large; keep it in its own cached chunk.
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
    chunkSizeWarningLimit: 1200,
  },
});
