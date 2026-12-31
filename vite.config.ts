import { defineConfig } from 'vitest/config';
import { ownGames } from './tools/editor/eigenes';
import { textDirectory } from './tools/editor/texte';
import { assetDirectory } from './tools/editor/verzeichnis';
import { layers, makerAtHand, sectionsLate, shaderPlain, soundSums, stagesFixed, threeNeeded, withoutTales, withoutRules, withoutTalks, workerLayers, workerPlain } from './tools/bau';

// Relative Basis: derselbe Build läuft an der Wurzel und in jedem Unterverzeichnis einer anderen Webseite.
export default defineConfig({
  base: './',
  plugins: [stagesFixed(), threeNeeded(), soundSums(), makerAtHand(), shaderPlain(!!process.env.SHADER_PLAIN), { ...assetDirectory(), apply: 'serve' }, { ...ownGames(), apply: 'serve' }, { ...textDirectory(), apply: 'serve' }], worker: { format: 'es', rolldownOptions: { output: { codeSplitting: { groups: workerLayers } } }, plugins: () => [stagesFixed(), withoutTalks(), workerPlain(), withoutTales(), withoutRules(), sectionsLate()] },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, rolldownOptions: { output: { codeSplitting: { groups: layers } } } },
  // Konten und Räume beim Entwickeln: `npm run server` daneben starten (docs/SERVER.md, 4.10). `changeOrigin` bleibt aus, damit der Dienst denselben Ursprung sieht.
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8790', ws: true } } },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', env: { VITE_ETAPPEN: 'alle' }, testTimeout: 60000 },
});
