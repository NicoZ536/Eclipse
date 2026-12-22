import { defineConfig } from 'vitest/config';

// Relative Basis: derselbe Build läuft unter GitHub Pages (/Eclipse/), lokal und in Unterordnern.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  // Konten und Räume beim Entwickeln: `npm run server` daneben starten (docs/SERVER.md, 4.10)
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8790', ws: true } } },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60000 },
});
