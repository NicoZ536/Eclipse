import { defineConfig } from 'vitest/config';

// Relative Basis: derselbe Build läuft an der Wurzel und in jedem Unterverzeichnis einer anderen Webseite.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  // Konten und Räume beim Entwickeln: `npm run server` daneben starten (docs/SERVER.md, 4.10). `changeOrigin` bleibt aus, damit der Dienst denselben Ursprung sieht.
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8790', ws: true } } },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', env: { VITE_ETAPPEN: 'alle' }, testTimeout: 60000 },
});
