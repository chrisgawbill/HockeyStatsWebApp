/// <reference types="vitest" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/HockeyStatsWebApp/',
  server: {
    port: 5173,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // material-color-utilities 0.4 ships extensionless ESM imports that Node
    // cannot resolve; inlining lets Vite resolve them as the app build does.
    server: { deps: { inline: ['@material/material-color-utilities'] } },
    coverage: {
      provider: 'v8',
      exclude: ['src/test/**'],
      reporter: ['text-summary', 'json', 'json-summary'],
      thresholds: {
        statements: 87.84,
        branches: 80.6,
        functions: 90.54,
        lines: 88.86,
      },
    },
  },
});
