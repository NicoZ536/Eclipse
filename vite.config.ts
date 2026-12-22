import { defineConfig } from 'vitest/config';

// Relative Basis: derselbe Build läuft unter GitHub Pages (/Eclipse/), lokal und in Unterordnern.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60000 },
});
