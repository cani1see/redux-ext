import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: './devtools-ui',
  plugins: [react()],
  server: {
    port: 3001,
    open: true,
  },
});
