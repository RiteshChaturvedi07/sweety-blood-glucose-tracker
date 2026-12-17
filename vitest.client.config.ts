import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'client/src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['client/src/tests/**/*.test.{ts,tsx}'],
    setupFiles: ['client/src/tests/setup.ts'],
  },
});
