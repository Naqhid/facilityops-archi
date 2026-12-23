import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // The app is served under https://<host>/facilityops/ by Nginx. Vite prefixes every generated
  // asset URL (scripts, styles) with this base. It must match the basename in src/App.tsx.
  // In development the app is therefore at http://localhost:5173/facilityops/.
  base: '/facilityops/',
  server: { port: 5173 },
});
