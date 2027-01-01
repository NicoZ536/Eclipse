import { type Plugin, defineConfig } from 'vite';

/**
 * Jeder Faden hält den Quelltext, den er lädt, als Zeichenkette im Speicher. Steht darin auch nur ein Zeichen außerhalb von ASCII („, “, …), braucht V8 für jedes Zeichen zwei Bytes, und das in vier bis fünf Fäden.
 * Umschreibungen (\u201e) bedeuten in Zeichenketten, Vorlagen, Mustern und Namen dasselbe. `String.raw` sähe den Unterschied, darum bricht der Bau dabei ab.
 */
const ascii: Plugin = {
  name: 'eclipse-ascii',
  generateBundle: { order: 'post', handler(_o, bundle) {
    for (const c of Object.values(bundle)) if (c.type === 'chunk') { if (c.code.includes('String.raw')) this.error(`${c.fileName}: String.raw verträgt die Umschreibung nach ASCII nicht`); c.code = c.code.replace(/[^\x00-\x7f]/g, (x) => `\\u${x.charCodeAt(0).toString(16).padStart(4, '0')}`); }
  } },
};
/**
 * Baut den Spielserver nach dist-server/: .mjs-Dateien ohne node_modules. In Stücken, nicht am Stück: Node zerlegt jede Datei als Ganzes, und der Syntaxbaum einer einzigen mit sieben Megabyte ließ in jedem Faden rund 50 MiB
 * zerstückelt zurück (docs/befunde/server-s1.md). `strictExecutionOrder` hält die Reihenfolge des Quelltexts ein, auch wo sich Module über Stücke hinweg gegenseitig brauchen.
 * `entriesAware` mischt nichts in ein Stück, was ein Faden nicht braucht, der es lädt.
 */
export default defineConfig({
  publicDir: false, ssr: { noExternal: true, target: 'node' }, plugins: [ascii],
  build: { ssr: true, target: 'node22', outDir: 'dist-server', emptyOutDir: true, minify: false, rollupOptions: { input: { main: 'server/main.ts', worker: 'server/worker/main.ts', meister: 'server/meister.ts', pruefer: 'server/release/pruefer.ts', halle: 'server/rooms/halle.ts', steuerung: 'server/steuerung.ts' }, output: { entryFileNames: '[name].mjs', chunkFileNames: (c) => `teil-${c.name.split('~')[0]}-[hash].mjs`, comments: false, strictExecutionOrder: true, codeSplitting: { groups: [{ name: 'spiel', test: /[\\/]src[\\/]/, entriesAware: true, maxSize: 400_000 }] } } } },
});
