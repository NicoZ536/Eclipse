/** Der Requisitenhelfer allein gebaut und in einem eigenen Faden, wie im Browser, samt seinen Modelldateien */
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { build, type Plugin, type Rolldown } from 'vite';
import type { MapSpec } from '../src/contracts/sim';
import type { PropsJob } from '../src/app/propsJob';
import type { PackedProp } from '../src/render/props/pack';
import { packMap } from '../src/app/mapPack';
import { helperPlugins, sectionsLate, stagesFixed, withoutRules, withoutTales, withoutTalks, workerLayers, workerPlain } from '../tools/bau';
import { generateLevel } from '../src/sim/world/generator';

export type Files = Rolldown.RolldownOutput['output'];
/** `drawing`: mit allem, was nur dem Zeichnen dient. */
export async function helperFiles({ extra = [], drawing = false }: { extra?: Plugin[]; drawing?: boolean } = {}): Promise<Files> {
  const made = (await build({ configFile: false, base: './', logLevel: 'silent', publicDir: false, plugins: [...extra, ...(drawing ? [stagesFixed(), withoutTalks(), workerPlain(), withoutTales(), withoutRules(), sectionsLate()] : helperPlugins())], build: { target: 'es2022', write: false, modulePreload: false, assetsInlineLimit: 0, rolldownOptions: { input: 'src/app/props.worker.ts', output: { codeSplitting: { groups: workerLayers } } } } })) as Rolldown.RolldownOutput;
  return made.output;
}
export const startOf = (files: Files): string => { const l = files.filter((f) => f.type === 'chunk' && f.isEntry); if (l.length !== 1) throw new Error('Startdatei nicht eindeutig'); return l[0]!.fileName; };

/** Im Faden: liest Dateien statt Adressen und meldet je Modell eine Prüfsumme über alle seine Zahlen */
const HOST = `const { parentPort: p } = require('node:worker_threads'), { readFile } = require('node:fs/promises'), { fileURLToPath } = require('node:url'); globalThis.self = globalThis;
globalThis.location = undefined; globalThis.fetch = async (u) => new Response(await readFile(fileURLToPath(u))); let note = '', all = []; globalThis.postMessage = (m) => { if (typeof m === 'string') note = m; else { all.push(...m); if (note === 'schluss') { p.postMessage(all); all = []; } } };`;
export async function helperThread(files: Files) {
  const dir = mkdtempSync(join(tmpdir(), 'requisiten-')); writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); for (const f of files) { mkdirSync(dirname(join(dir, f.fileName)), { recursive: true }); writeFileSync(join(dir, f.fileName), f.type === 'chunk' ? f.code : f.source); }
  const w = new Worker(`${HOST} import(${JSON.stringify(pathToFileURL(join(dir, startOf(files))).href)}).then(() => { p.on('message', (data) => globalThis.onmessage({ data })); });`, { eval: true });
  return {
    props: (spec: MapSpec, q: PropsJob['q']) => new Promise<PackedProp[]>((ok, no) => { w.removeAllListeners(); w.once('message', ok); w.once('error', no); w.postMessage({ spec, map: packMap(generateLevel(spec)), q, files: true } satisfies PropsJob); }),
    end: async () => { w.removeAllListeners(); await w.terminate(); rmSync(dir, { recursive: true }); },
  };
}
/** Prüfsumme je Modell über Schlüssel, Aufbau und jede Zahl, die der Vorrat aufhebt */
export function sums(props: readonly PackedProp[]): Record<string, string> {
  const out: Record<string, string> = {};
  // Ein Modell kann zweimal kommen: das zweite Mal mit mehr Nebenmodellen
  for (const p of props) { const h = createHash('sha256'), walk = (v: unknown): unknown => (ArrayBuffer.isView(v) ? (h.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)), `${v.constructor.name}/${v.byteLength}`) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v); h.update(JSON.stringify(walk(p))); out[p.key] = h.digest('hex'); }
  return out;
}
