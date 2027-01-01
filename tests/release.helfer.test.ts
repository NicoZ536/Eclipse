// Der gebaute Kartenhelfer einer veröffentlichten Fassung: Eigene Gebiete, Aufträge und Gespräche dürfen ihn nicht ausfallen lassen, und seine Karte ist die des Spielservers.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { shapes, useRules } from '../src/pack/release/rules';
import { generateLevel } from '../src/sim/world/generator';
import { helperPlugins } from '../tools/bau';
import { handLand, quest, region, step } from './pack.story.kit';
import { spec } from './helpers';

const ROOT = resolve(import.meta.dirname, '..'), check = (s: Record<string, unknown>) => Object.fromEntries(Object.entries(s).map(([id, v]) => [id, shapes.get(id)!.check(v)])) as Record<string, object>;
const person = { name: 'Uli', role: '', bye: 'Bis bald.', figure: 'talla', voice: '', spots: [], talks: ['x_gruss'], idle: [], shop: '', needs: [] }, talk = { title: 'Gruß', start: 'a', steps: { a: { text: 'Da seid ihr ja.', options: [{ label: 'Weiter', to: '' }] } } };
const content = check({ regions: { own: { x_hain: region({ hand: handLand() }) } }, quests: { own: { x_a: quest([step('a', 'talk', { npc: 'x_uli', talk: 'x_gruss' }), step('b', 'goto', { place: 'end' })], { region: 'x_hain', by: 'x_uli' }) } }, dialogue: { people: { x_uli: person }, talks: { x_gruss: talk }, folk: { brannoc: { role: 'Schmied' } } } });
describe('Kartenhelfer einer Fassung', () => {
  let dir = '', w: Worker; const print = (m: LevelMap) => JSON.stringify(m);
  const ask = (m: unknown) => new Promise<string>((ok, no) => { w.removeAllListeners(); w.once('message', ok); w.once('error', no); w.postMessage(m); });
  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'helfer-')); await build({ configFile: false, root: ROOT, logLevel: 'silent', publicDir: false, plugins: helperPlugins(), build: { outDir: dir, emptyOutDir: true, minify: false, target: 'es2022', rollupOptions: { input: join(ROOT, 'src/app/charts.content.worker.ts'), output: { entryFileNames: 'helfer.js' } }, modulePreload: false } }); writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    w = new Worker(`const { parentPort: p } = require('node:worker_threads'); globalThis.self = globalThis; globalThis.postMessage = (m) => { if (m.map) p.postMessage(JSON.stringify(m.map)); }; import(${JSON.stringify(pathToFileURL(join(dir, 'helfer.js')).href)}).then(() => { p.on('message', (data) => globalThis.onmessage({ data })); });`, { eval: true });
  }, 120_000);
  afterAll(async () => { await w?.terminate(); useRules(null); rmSync(dir, { recursive: true, force: true }); });
  it('baut mit eigenem Auftrag, Bewohner und Gespräch dieselben Karten wie der Spielserver', async () => {
    useRules(content); w.postMessage({ inhalt: content });
    for (const s of [spec('x_hain' as never, 5), { ...spec('x_hain' as never, 5), quest: { id: 'x_a', kind: 'own', step: 'free' } } as unknown as MapSpec, spec('woods', 5)]) expect((await ask(s)) === print(generateLevel(s)), `${s.regionId} ${s.quest?.id ?? ''}`).toBe(true);
  }, 120_000);
});
