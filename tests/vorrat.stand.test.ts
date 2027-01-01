/**
 * Der Vorrat an Requisiten (app/propStore.ts) gilt, solange der Helfer derselbe ist, der ihn baute. Ändert sich irgendetwas, woraus er Netze macht, muss seine Startdatei anders heißen; ändert sich nur, was er nicht enthält, bleibt der Vorrat über Fassungen hinweg.
 * Geprüft am fertigen Bau: jede Quelle einmal geändert, dazu, dass weder Ort noch Uhr noch Reihenfolge der Dateien etwas ausmachen.
 */
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, type Plugin, type Rolldown } from 'vite';
import { beforeAll, describe, expect, it } from 'vitest';
import { standOf } from '../src/app/propStore';
import { helperPlugins, workerLayers } from '../tools/bau';
import { helperFiles, startOf, type Files } from './vorrat.kit';

/** Ändert beim Bauen eine Quelle, ohne sie anzufassen */ interface Change { file: RegExp | string; from?: string; to?: string }
const plain = (id: string) => id.split('?')[0]!;
const altered = (c: Change, hit: { n: number }): Plugin => ({
  name: 'geaendert', enforce: 'pre',
  load(id) {
    if (typeof c.file === 'string' ? plain(id) !== c.file : !c.file.test(id)) return null;
    if (/\.bin(\?|$)/.test(id)) { hit.n++; const b = Buffer.concat([readFileSync(plain(id)), Buffer.from([1])]); return `export default import.meta.ROLLUP_FILE_URL_${this.emitFile({ type: 'asset', name: 'geaendert.bin', source: b })}`; }
    if (!/\.[jt]s$/.test(plain(id))) return null; hit.n++; const code = readFileSync(plain(id), 'utf8'); if (c.from === undefined) return `${code}\n;globalThis.__geaendert = 1;`;
    if (!code.includes(c.from)) throw new Error(`${id}: ${c.from} fehlt`); return code.replace(c.from, c.to!);
  },
});
const standAt = (files: Files) => { const s = standOf(`http://x/${startOf(files)}`); expect(s).toHaveLength(8); return s; };
const stand = async (c?: Change): Promise<string> => { const hit = { n: 0 }, s = standAt(await helperFiles({ extra: c ? [altered(c, hit)] : [] })); if (c) expect(hit.n, `${c.file} wird gelesen`).toBeGreaterThan(0); return s; };
/** So viele Bauten zugleich */ const LANES = 3;
async function each<T>(list: readonly T[], run: (x: T) => Promise<void>) { const todo = [...list]; await Promise.all(Array.from({ length: LANES }, async () => { for (let x = todo.shift(); x !== undefined; x = todo.shift()) await run(x); })); }

/** Was im Helfer steckt: Quellen und Modelldateien */ let base = '', code: string[] = [], bins: string[] = [], dropped: string[] = [];
beforeAll(async () => {
  const seen = new Set<string>(), files = await helperFiles({ extra: [{ name: 'gelesen', enforce: 'pre', buildEnd() { for (const id of this.getModuleIds()) seen.add(id); } }] }); base = standAt(files);
  const inside = new Set(files.flatMap((f) => (f.type === 'chunk' ? Object.entries(f.modules).filter(([, m]) => m.code?.trim()).map(([id]) => id) : []))), all = [...inside].filter((id) => !id.startsWith('\0') && !/^vite\/|rolldown/.test(id));
  bins = all.filter((id) => /\.bin(\?|$)/.test(id)); code = all.filter((id) => /\/src\/.*\.ts$/.test(id)); dropped = [...seen].filter((id) => /\/src\/.*\.ts$/.test(id) && !inside.has(id));
}, 60_000);

describe('der Vorrat verfällt', { timeout: 180_000 }, () => {
  it('der Helfer enthält alle Requisitendateien und keine andere', () => {
    const list = /const OBJECTS = '([^']+)'/.exec(readFileSync('src/render/imported/table.ts', 'utf8'))![1]!.split(' ').map((n) => `${n.replaceAll('/', '_')}.bin`).sort();
    expect(bins.map((id) => plain(id).split('/').pop()!).sort()).toEqual(list); expect(code.length).toBeGreaterThan(100);
  });
  /** Reine Zeichenmodule stehen nur als leerer Ersatz darin (tools/bau.ts, DRAWN) */
  const FREE = ['closeup', 'core/shadowOnly', 'core/uploads', 'core/viewDepth', 'environment/sieve', 'environment/types', 'talkcam'].map((n) => `render/${n}.ts`), short = (id: string) => plain(id).split('/src/')[1]!;
  /** Alles, was die Startdatei über Namen mit Prüfsumme erreicht, auch das Nachgeladene */
  const reached = (files: Files) => { const by = new Map(files.map((f) => [f.fileName.split('/').pop()!, f])), seen = new Set<string>(), todo = [startOf(files).split('/').pop()!]; for (let n = todo.pop(); n; n = todo.pop()) if (!seen.has(n)) { seen.add(n); const f = by.get(n)!; if (f.type === 'chunk') for (const m of by.keys()) if (f.code.includes(m)) todo.push(m); } return [...seen].map((n) => by.get(n)!); };
  it('bei jeder geänderten Quelle und jeder Modelldatei: Was geändert ist, steht in einer Datei, die die Startdatei samt Prüfsumme nennt', async () => {
    const mark = (id: string) => `geaendert:${short(id)}`, all = await helperFiles({ extra: [{ name: 'alle', enforce: 'pre', load: (id) => (code.some((c) => c === id) ? `${readFileSync(id, 'utf8')}\n;(globalThis.__alle ??= []).push(${JSON.stringify(mark(id))});` : null) }] }), text = reached(all).flatMap((f) => (f.type === 'chunk' ? [f.code] : [])).join('\n');
    expect(code.filter((id) => !text.includes(mark(id))).map(short).sort(), 'ohne Einfluss auf die Netze').toEqual([...FREE].sort());
    const assets = reached(await helperFiles()).flatMap((f) => (f.type === 'asset' ? [f.fileName.split('/').pop()!.replace(/-[\w-]{8}\.bin$/, '')] : [])).sort(); expect(assets).toEqual(bins.map((id) => plain(id).split('/').pop()!.replace('.bin', '')).sort());
  });
  it('bei einer Änderung in jedem einzelnen Teil des Helfers', async () => {
    const first = new Map<string, string>(); for (const f of await helperFiles()) if (f.type === 'chunk') { const id = Object.keys(f.modules).find((m) => code.includes(m) && !FREE.includes(short(m))); expect(id, f.fileName).toBeTruthy(); first.set(f.name, id!); }
    expect(first.size).toBeGreaterThan(10); await each([...first.values()], async (id) => { expect(await stand({ file: id }), id).not.toBe(base); });
  });
  it.runIf(process.env.VORRAT_EINZELN)('bei jeder Quelle und jeder Modelldatei, jede mit eigenem Bau (dauert einige Minuten: VORRAT_EINZELN=1)', { timeout: 1_200_000 }, async () => {
    const same: string[] = []; await each([...code, ...bins], async (id) => { if ((await stand({ file: plain(id) })) === base) same.push(short(id)); }); expect(same.sort()).toEqual([...FREE].sort());
  });
  it.each<[string, Change]>([
    ['ein Wert im nachgeladenen Bauplan', { file: /props\/sea\.ts$/, from: "c: '#eadcc4'", to: "c: '#eadcc5'" }],
    ['eine Farbwelt', { file: /environment\/theme\.ts$/, from: "warm: '#ffb45a'", to: "warm: '#ffb45b'" }],
    ['die Stufenbildung', { file: /geo\/stages\.ts$/, from: 'near: midPx / mid', to: 'near: midPx / mid + 1e-3' }],
    ['das Format des Pakets', { file: /geo\/packed\.ts$/, from: 'ball: [s.center.x', to: 'ball: [-s.center.x' }],
    ['das Format des Vorrats', { file: /app\/propStore\.ts$/, from: '+ 7) & ~7', to: '+ 15) & ~15' }],
    ['das Fach aus Gebiet und Stufe', { file: /app\/propsJob\.ts$/, from: "'|hell'", to: "'|blass'" }],
    ['die Umrisse', { file: /\/data\/outlines\.ts$/, from: 'export const', to: 'globalThis.__umriss = 1;\nexport const' }],
    ['three.js', { file: /three\.core\.js$/, from: 'class Vector3 {', to: 'class Vector3 { static geaendert = 1;' }],
  ])('bei %s', async (_name, c) => { expect(await stand(c)).not.toBe(base); });
});

describe('der Vorrat bleibt', { timeout: 120_000 }, () => {
  it('bei gleichem Inhalt an einem anderen Ort, zu anderer Zeit und bei anderer Reihenfolge der Dateien', async () => {
    const root = mkdtempSync(join(tmpdir(), 'Anderer Ort-')), zone = process.env.TZ, home = process.cwd(), put = (from: string, to: string) => { mkdirSync(to, { recursive: true }); for (const f of readdirSync(from).reverse()) if (statSync(join(from, f)).isDirectory()) put(join(from, f), join(to, f)); else cpSync(join(from, f), join(to, f)); };
    try {
      for (const d of ['src/app', 'src/contracts', 'src/core', 'src/data', 'src/render', 'src/sim', 'src/pack']) put(d, join(root, d)); symlinkSync(join(process.cwd(), 'node_modules'), join(root, 'node_modules')); for (const f of ['package.json', 'tsconfig.json']) cpSync(f, join(root, f));
      const here = await helperFiles(); process.env.TZ = 'Asia/Tokyo'; process.chdir(root) /* gebaut wird immer im Ordner des Projekts */; const files = await helperFiles(); expect(files.map((f) => f.fileName).sort()).toEqual(here.map((f) => f.fileName).sort()); expect(standAt(files)).toBe(base);
      for (const f of files) if (f.type === 'chunk') { expect(f.code, f.fileName).not.toContain(root); expect(f.code).not.toContain(home); }
    } finally { process.chdir(home); if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone; rmSync(root, { recursive: true }); }
  });
  it.each<[string, RegExp, string]>([
    ['ein Schattierer der Welt', /render\/core\/world\.ts$/, 'worldHaze(vec3 p){'], ['das Wasser', /environment\/liquids\.ts$/, 'void main(){'], ['ein Stoff beweglicher Dinge', /objects\/materials\.ts$/, 'void main(){'],
  ])('ändert sich nur %s', async (_name, file, from) => { expect(await stand({ file, from, to: `${from} /* anders */ float neu = 1.;` })).toBe(base); });
  it('ändert sich eine Figur, ein Gegenstand, ein Bewohner oder ein Kampfwert, steckt es gar nicht erst im Helfer', () => {
    const inside = [...code, ...bins].map((id) => plain(id)); for (const part of ['/sim/combat/', '/sim/ai/', '/data/enemies/', '/data/story/', '/data/patchnotes', '/ui/', '/audio/', '/render/figures/models/', '/render/fx/fx']) expect(inside.filter((id) => id.includes(part) && !dropped.includes(id) && !/combat\/shapes/.test(id)), part).toEqual([]);
  });
});

it('im Bau des Spiels trägt der Helfer alle Teile im Namen', async () => {
  const name = async (c?: Change) => { const made = (await build({ configFile: false, base: './', logLevel: 'silent', publicDir: false, build: { target: 'es2022', write: false, rolldownOptions: { input: 'src/app/props.ts', preserveEntrySignatures: 'strict' } }, worker: { format: 'es', rolldownOptions: { output: { codeSplitting: { groups: workerLayers } } }, plugins: () => [...(c ? [altered(c, { n: 0 })] : []), ...helperPlugins()] } })) as Rolldown.RolldownOutput, l = made.output.map((o) => o.fileName).filter((f) => /props\.worker-/.test(f)); expect(l).toHaveLength(1); return standOf(`http://x/${l[0]}`); };
  const now = await name(); expect(now).toHaveLength(8); expect(await name()).toBe(now); for (const file of [/data\/barrel_0\.bin/, /props\/sea\.ts$/]) expect(await name({ file })).not.toBe(now); expect(await name({ file: /data\/npc_osric\.bin|render\/sightCut\.ts$/ })).toBe(now);
}, 120_000);
