import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The emoji picker ships its emoji data in the bundle; that's expected.
  build: { chunkSizeWarningLimit: 800 },
});
