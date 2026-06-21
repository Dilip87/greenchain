import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The /api proxy means the UI talks to the Node backend on :4000 during dev
// without any CORS or hard-coded URLs.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
