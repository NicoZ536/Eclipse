/** Lädt die Modelldateien (render/imported) von der Platte, bevor ein Test Figuren baut: Node kennt die Adressen der Seite nicht, und wer in einer Schleife ohne Pause baut, wartet sonst vergeblich. */
import { readFile } from 'node:fs/promises';
import { loadAllImported } from '../src/render/imported';

const web = globalThis.fetch;
globalThis.fetch = async (from, init) => {
  const name = /\/([\w.@#-]+\.bin)(\?|$)/.exec(String(from))?.[1];
  return name ? new Response(new Uint8Array(await readFile(new URL(`../src/render/imported/data/${name}`, import.meta.url)))) : web(from, init);
};
await loadAllImported();
globalThis.fetch = web;
