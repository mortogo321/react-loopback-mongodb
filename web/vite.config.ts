import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const API = 'http://localhost:8080';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': API, '/explorer': API } },
  test: {
    environment: 'happy-dom',
    // West of London, where it is easy to show the day before by mistake
    env: { TZ: 'America/New_York' },
  },
});
