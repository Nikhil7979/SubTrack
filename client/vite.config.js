import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Chrome, Edge and Firefox treat *.localhost as this computer, so the app opens at
// http://subtrack.localhost:5173 . In development, /api requests are forwarded to the Express server.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: 'http://subtrack.localhost:5173', proxy: { '/api': 'http://localhost:5001' } },
});
