import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// In development the browser talks only to Vite (port 5173). Requests that
// start with /api are forwarded to the Express server on port 3000, so the
// front end needs no hard-coded host name and there are no CORS issues.
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
