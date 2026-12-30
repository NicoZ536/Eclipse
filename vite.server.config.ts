import { defineConfig } from 'vite';

/** Baut den Spielserver nach dist-server/: ein paar .mjs-Dateien ohne node_modules. */
export default defineConfig({
  publicDir: false, ssr: { noExternal: true, target: 'node' },
  build: { ssr: true, target: 'node22', outDir: 'dist-server', emptyOutDir: true, minify: false, rollupOptions: { input: { main: 'server/main.ts', worker: 'server/worker/main.ts', meister: 'server/meister.ts', pruefer: 'server/release/pruefer.ts', halle: 'server/rooms/halle.ts', steuerung: 'server/steuerung.ts' }, output: { entryFileNames: '[name].mjs', chunkFileNames: 'teil-[name]-[hash].mjs' } } },
});
