import { defineConfig } from 'vite';
import { ownGames } from './tools/editor/eigenes';
import { textDirectory } from './tools/editor/texte';
import { assetDirectory } from './tools/editor/verzeichnis';
import { soundSums, stagesFixed, withoutRules, withoutTales, withoutTalks, sectionsLate, workerLayers, workerPlain } from './tools/bau';

/**
 * Baut den Debugging-Modus neben das fertige Spiel (docs/debugging/ARCHITEKTUR.md). Er läuft nach dem Bau des Spiels und lässt dessen Dateien unberührt:
 * Programm und Stil landen unter `editor/`, das der Server nur dem Entwickler ausliefert; Modelle und Klänge tragen denselben Namen wie im Spiel und liegen darum nur einmal da.
 */
export default defineConfig({
  base: './', plugins: [stagesFixed(), soundSums(), assetDirectory(), ownGames(), textDirectory()], worker: { format: 'es', plugins: () => [stagesFixed(), withoutTalks(), workerPlain(), withoutTales(), withoutRules(), sectionsLate()], rolldownOptions: { output: { entryFileNames: 'editor/[name]-[hash].js', chunkFileNames: 'editor/[name]-[hash].js', codeSplitting: { groups: workerLayers } } } },
  build: {
    target: 'es2022', outDir: 'dist', emptyOutDir: false, copyPublicDir: false, chunkSizeWarningLimit: 12_000,
    rolldownOptions: { input: { editor: 'editor.html', 'editor-spiel': 'editor-spiel.html' }, output: { entryFileNames: 'editor/[name]-[hash].js', chunkFileNames: 'editor/[name]-[hash].js', assetFileNames: (a) => (a.names.some((n) => n.endsWith('.css')) ? 'editor/[name]-[hash][extname]' : 'assets/[name]-[hash][extname]') } },
  },
});
