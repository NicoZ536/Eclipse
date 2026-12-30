/** Einspielen: vom Projekt des Editors ins Spiel, auf allen Wegen gleich. */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, truncateSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { build } from 'vite';
import { afterAll, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { applyRules } from '../src/pack/live';
import type { Applier, SimHost } from '../src/pack/section';
import { checkFiles } from '../src/pack/shape/files';
import { shape as balance } from '../src/pack/shape/balance';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { makeLevel, setTouch } from '../src/sim/world/maker';
import { withoutRules, withoutTales, withoutTalks, workerPlain } from '../tools/bau';
import { CONTENT, PUBLIC, type Known, changesOf, planFiles, readProject } from '../tools/einspielen/plan';
import { FILE_MAX, einspielen } from '../tools/einspielen/run';
import { spec } from './helpers';
import { ROOM_PROTOCOL } from '../src/contracts/net';
import { settle, world } from './social.rig';
import { Wire } from './wire';

const ROOT = resolve(import.meta.dirname, '..'), known = new Map<string, Known>([['balance', { shape: balance, sides: ['sim'] }], ['interface', { shape: { ...balance, id: 'interface', title: 'Oberfläche' }, sides: ['view'] }], ['settings', { shape: { ...balance, id: 'settings', title: 'Einstellungen' }, sides: [] }]]);
const file = (sections: object, more: object = {}) => JSON.stringify({ app: 'eclipse-editor', name: 'Probe', body: { format: 1, note: '', createdAt: 1, sections }, ...more }), hp = { values: { 'Enemies/lost/hp': 80 } };
afterAll(() => { setTouch(null); World.born = null; });

describe('Projektdatei lesen', () => {
  it('nimmt nur Bekanntes, Geändertes und Heiles', () => {
    const p = readProject(file({ balance: hp, settings: { values: {} }, fremd: { x: 1 } }), known); expect(p.sections.map((s) => [s.id, s.count])).toEqual([['balance', 1]]); expect(p.findings).toMatchObject([{ level: 'warn' }]);
    expect(readProject(file({ balance: { values: 3 } }), known).findings).toMatchObject([{ level: 'error' }]);
    for (const bad of ['x', '{}', '{"app":"anderes"}', '{"app":"eclipse-editor","body":{"format":2}}']) expect(() => readProject(bad, known)).toThrow();
  });
  it('lässt keine Datei aus ihrem Ordner heraus', () => {
    for (const name of ['../x.png', 'a/b.png', 'x.js', '.x.png', 'X.png', 'x.html']) expect(() => checkFiles([{ name, data: 'AAAA' }]), name).toThrow(); expect(() => checkFiles([{ name: 'a.png', data: '<svg>' }])).toThrow(); expect(() => checkFiles([{ name: 'a.png', data: '' }, { name: 'a.png', data: '' }])).toThrow(/doppelt/);
    expect(checkFiles([{ name: 'a-1.png', data: 'AAAA' }])).toHaveLength(1);
  });
});

describe('Dateien des Inhalts', () => {
  const text = (p: ReturnType<typeof planFiles>, n: string) => String(p.get(CONTENT + n));
  it('ohne Inhalt bleibt nichts als leere Bausteine: keine Einfuhr, keine Kosten', () => { const p = planFiles(null); expect([...p.keys()].map((k) => k.replace(CONTENT, '')).sort()).toEqual(['maps.ts', 'rules.ts', 'shipped.ts', 'sum.ts', 'view.ts']); for (const t of p.values()) expect(String(t)).not.toMatch(/^import (?!type )/m); expect(text(p, 'sum.ts')).toContain("= ''"); });
  it('was im Repo liegt, stammt vom Werkzeug', () => { if (existsSync(join(ROOT, CONTENT, 'stand.json'))) return; for (const [path, t] of planFiles(null)) expect(readFileSync(join(ROOT, path), 'utf8'), path).toBe(String(t)); });
  it('trennt Regeln, Bild und Editor und gibt gleichem Inhalt dieselbe Kennung', () => {
    const a = readProject(file({ balance: hp, interface: hp, settings: hp }), known), p = planFiles(a); expect(text(p, 'rules.ts')).toContain('../sim/balance'); expect(text(p, 'rules.ts')).not.toContain('interface'); expect(text(p, 'maps.ts')).toContain(', true)'); expect(text(p, 'viewParts.ts')).toContain('../view/interface'); expect(text(p, 'view.ts')).not.toMatch(/^import (?!type )/m); expect(text(p, 'shipped.ts')).toContain('settings');
    const sum = (s: object) => text(planFiles(readProject(file(s), known)), 'sum.ts'), two = { values: { 'Enemies/lost/hp': 80, 'Enemies/lost/power': 3 } }, turned = { values: { 'Enemies/lost/power': 3, 'Enemies/lost/hp': 80 } }; expect(sum({ balance: two })).toBe(sum({ balance: turned })); expect(sum({ balance: two })).not.toBe(sum({ balance: hp })); expect(sum({ settings: hp }), 'Nur für den Editor: ändert das Spiel nicht').toBe(text(planFiles(null), 'sum.ts'));
  });
  it('nennt jede Änderung und räumt auf', () => {
    const plan = planFiles(readProject(file({ balance: hp }, { files: [{ name: 'a.png', data: 'AAAA' }] }), known)), first = changesOf(plan, new Map()); expect(first.every((c) => c.what === 'neu')).toBe(true); expect(first.map((c) => c.path)).toContain(`${PUBLIC}a.png`);
    const have = new Map([...plan].map(([k, v]) => [k, Buffer.from(v)])); expect(changesOf(plan, have)).toEqual([]); const gone = changesOf(planFiles(null), have).filter((c) => c.what === 'entfällt').map((c) => c.path); expect(gone).toEqual([`${PUBLIC}a.png`, `${CONTENT}balance.json`, `${CONTENT}stand.json`].sort());
  });
});

describe('Werkzeug', () => {
  const real = (args: string[], dir: string) => new Promise<{ code: number; out: string }>((ok) => execFile('node', [join(ROOT, 'tools/einspielen.mjs'), ...args], { env: { ...process.env, EINSPIELEN_ZIEL: dir } }, (e, o, x) => ok({ code: e ? Number(e.code) : 0, out: o + x })));
  /** derselbe Ablauf ohne eigenen Prozess */ const run = async (args: string[], dir: string) => { let out = ''; const add = (l: string) => { out += `${l}\n`; }; return { code: await einspielen(args, dir, { say: add, fault: add }), out }; };
  it('schreibt, zeigt bei --trocken nur an, lehnt Kaputtes ab und nimmt alles zurück', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'einspielen-')), at = join(dir, 'p.json'), rules = join(dir, CONTENT, 'rules.ts');
    try {
      expect((await run([], dir)).code).toBe(2); expect((await run(['--quatsch'], dir)).code).toBe(2);
      writeFileSync(at, file({ balance: { values: { 'Enemies/gibtsnicht/hp': 5 } } })); const bad = await run([at], dir); expect(bad.code).toBe(1); expect(bad.out).toMatch(/FEHLER.*gibtsnicht/); expect(existsSync(rules)).toBe(false);
      writeFileSync(at, file({ balance: hp })); const dry = await run([at, '--trocken'], dir); expect(dry.out).toMatch(/Spielwerte: 1 Änderung/); expect(dry.out).toMatch(/nichts geschrieben/); expect(existsSync(rules)).toBe(false);
      const made = await run([at], dir); expect(made.out).toMatch(/Keine der Proben ändert sich/); expect(readFileSync(rules, 'utf8')).toContain('applyRules'); expect((await run([at], dir)).out).toMatch(/Es ändert sich nichts/);
      expect((await run(['--leeren'], dir)).code).toBe(0); expect(readFileSync(rules, 'utf8')).toBe(String(planFiles(null).get(`${CONTENT}rules.ts`))); expect(existsSync(join(dir, CONTENT, 'balance.json'))).toBe(false);
    } finally { rmSync(dir, { recursive: true }); }
  }, 60_000);
  it('schreibt über keinen Verweis hinaus, nimmt nichts Übergroßes und lässt nach einem Abbruch den alten Stand stehen', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'einspielen-')), at = join(dir, 'p.json'), away = join(dir, 'fremd.txt'), content = join(dir, CONTENT), files = join(dir, PUBLIC);
    try {
      writeFileSync(away, 'unberührt'); writeFileSync(at, file({ balance: hp }, { files: [{ name: 'a.png', data: 'AAAA' }] })); mkdirSync(files, { recursive: true }); symlinkSync(away, join(files, 'a.png')); const link = await run([at], dir); expect(link.code).toBe(1); expect(link.out).toMatch(/kein gewöhnlicher Inhalt/); expect(readFileSync(away, 'utf8')).toBe('unberührt'); expect(existsSync(join(content, 'rules.ts'))).toBe(false);
      rmSync(join(files, 'a.png')); mkdirSync(join(files, 'unter')); expect((await run(['--leeren'], dir)).code).toBe(1); expect(existsSync(join(files, 'unter'))).toBe(true); rmSync(join(files, 'unter'), { recursive: true });
      expect((await run(['--leeren'], dir)).code).toBe(0); const before = readFileSync(join(content, 'rules.ts'), 'utf8'); writeFileSync(at, file({ balance: hp }, { files: [{ name: 'a.png', data: 'AAAA' }] })); writeFileSync(join(content, 'rules.ts.neu'), 'Rest eines Abbruchs'); expect((await run([at], dir)).code).toBe(0); expect(readFileSync(join(content, 'rules.ts'), 'utf8')).toContain('applyRules'); expect(existsSync(join(content, 'rules.ts.neu'))).toBe(false); expect((await run(['--leeren'], dir)).code).toBe(0);
      const huge = join(dir, 'groß.json'); writeFileSync(huge, ''); truncateSync(huge, FILE_MAX + 1); const big = await run([huge], dir); expect(big.code).toBe(1); expect(big.out).toMatch(/größer als/); expect((await run([dir], dir)).code).toBe(1); expect(readFileSync(join(content, 'rules.ts'), 'utf8')).toBe(before); expect(readdirSync(content).some((f) => f.endsWith('.neu'))).toBe(false);
      writeFileSync(at, file({}, { files: [{ name: 'a.svg', data: Buffer.from('<svg onload="alert(1)"/>').toString('base64') }] })); const evil = await run([at], dir); expect(evil.code).toBe(1); expect(evil.out).toMatch(/ausführbare Ereignisse/); expect(existsSync(join(files, 'a.svg'))).toBe(false);
    } finally { rmSync(dir, { recursive: true }); }
  }, 60_000);
  it('bricht eine hängende Probe von selbst ab, ohne etwas zu schreiben', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'einspielen-')), at = join(dir, 'p.json');
    try { writeFileSync(at, file({ balance: hp })); const r = await new Promise<{ signal: unknown; out: string }>((ok) => execFile('node', [join(ROOT, 'tools/einspielen.mjs'), at], { env: { ...process.env, EINSPIELEN_ZIEL: dir, EINSPIELEN_FRIST: '0.0002' } }, (e, o, x) => ok({ signal: e?.signal, out: o + x }))); expect(r.signal).toBe('SIGKILL'); expect(r.out).toMatch(/Nichts eingespielt/); expect(existsSync(join(dir, CONTENT))).toBe(false); } finally { rmSync(dir, { recursive: true }); }
  }, 60_000);
  it('läuft auch als echter Aufruf: prüft mit den Regeln des Spiels, schreibt und meldet Fehler nach außen', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'einspielen-')), at = join(dir, 'p.json');
    try {
      writeFileSync(at, file({ balance: { values: { 'Enemies/gibtsnicht/hp': 5 } } })); const [bad, out] = await Promise.all([real([at], dir), real(['--leeren'], dir)]); expect(bad.out).toMatch(/FEHLER.*gibtsnicht/); expect(bad.code).toBe(1);
      expect(out.out).toMatch(/Geändert/); expect(out.code).toBe(0); expect(readFileSync(join(dir, CONTENT, 'rules.ts'), 'utf8')).toBe(String(planFiles(null).get(`${CONTENT}rules.ts`)));
    } finally { rmSync(dir, { recursive: true }); }
  }, 60_000);
});

describe('Gleiche Karte auf allen Wegen', () => {
  /** Probeabschnitt, der Karten verändert: je Gebiet eine Requisite, ein Objekt und eine gesperrte Zelle */
  const probe: Applier<{ n: number }, SimHost> = { shape: { id: 'probe', title: 'Probe', empty: () => ({ n: 0 }), check: (r) => r as { n: number }, count: (d) => d.n }, mount: ({ registry }) => { let n = 0; return { set: (d) => { n = d.n; }, map: (m) => { if (!n) return; const x = Math.floor(m.spawn.x) + 2.5, z = Math.floor(m.spawn.z) + 2.5; m.props.push({ kind: 'crate', x, z, rot: 0, scale: registry.Enemies.all().length / 100, variant: 0, collide: 0.4 }); m.solid[Math.floor(z) * m.w + Math.floor(x)] = 1; } }; } };
  const source = `export default { shape: { id: 'probe', check: (r) => r }, mount: ${probe.mount.toString()} };`, print = (m: LevelMap) => JSON.stringify(m), list = [spec('woods', 5), spec('mistsea', 5), spec('hub', 7), { ...spec('citadel', 9), door: undefined }] as MapSpec[];
  it('leeres Paket: keine einzige Karte und keine Welt ist anders', () => { setTouch(null); World.born = null; for (const s of list) expect(print(makeLevel(s)) === print(generateLevel(s))).toBe(true); const raw = list.map((s) => print(generateLevel(s))); applyRules([]); list.forEach((s, i) => expect(print(generateLevel(s)) === raw[i]).toBe(true)); });
  it('der gebaute Kartenhelfer liefert mit Inhalt dieselben Karten wie Spielserver und Seite', async () => {
    const plan = planFiles({ name: 'p', files: [], sections: [{ id: 'probe', title: 'Probe', sides: ['sim'], count: 1, data: { n: 1 } }] }), dir = mkdtempSync(join(tmpdir(), 'wege-'));
    const content = { name: 'inhalt', enforce: 'pre' as const, resolveId(id: string) { return /\.\.\/sim\/probe$/.test(id) ? join(ROOT, 'src/pack/sim/probe.js') : /\.\/probe\.json$/.test(id) ? join(ROOT, CONTENT, 'probe-daten.js') : null; }, load(id: string) { const at = id.replaceAll('\\', '/'); if (at.endsWith('src/pack/sim/probe.js')) return source; if (at.endsWith('probe-daten.js')) return 'export default { n: 1 };'; const own = [...plan].find(([p]) => at.endsWith(p) && p.endsWith('.ts')); return own ? String(own[1]) : null; } };
    await build({ configFile: false, root: ROOT, logLevel: 'silent', publicDir: false, plugins: [content, withoutTalks(), workerPlain(), withoutTales(), withoutRules()], build: { outDir: dir, emptyOutDir: true, minify: false, target: 'es2022', rollupOptions: { input: join(ROOT, 'src/app/charts.worker.ts'), output: { entryFileNames: 'helfer.js' } }, modulePreload: false } });
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    const w = new Worker(`const { parentPort: p } = require('node:worker_threads'); globalThis.self = globalThis; globalThis.postMessage = (m) => { if (m.map) p.postMessage(JSON.stringify(m.map)); }; import(${JSON.stringify(pathToFileURL(join(dir, 'helfer.js')).href)}).then(() => { p.on('message', (data) => globalThis.onmessage({ data })); });`, { eval: true }), ask = (s: MapSpec) => new Promise<string>((ok, no) => { w.removeAllListeners(); w.once('message', ok); w.once('error', no); w.postMessage(s); });
    try { setTouch(null); const plain = list.map((s) => print(generateLevel(s))); applyRules([[probe as unknown as Applier<never, SimHost>, { n: 1 }]]); for (const [i, s] of list.entries()) { const own = print(generateLevel(s)); expect(own === plain[i], `${s.regionId}: der Inhalt wirkt`).toBe(false); expect(print(makeLevel(s)) === own).toBe(true); expect((await ask(s)) === own, `${s.regionId}: Helfer`).toBe(true); } } finally { await w.terminate(); rmSync(dir, { recursive: true }); setTouch(null); World.born = null; }
  }, 120_000);
});

describe('Gruppen', () => {
  it('Nur wer denselben Inhalt hat, spielt zusammen', async () => {
    const greet = async (server: string, page?: string) => { const w = world({ pack: server }), a = await w.account('A'), [far, near] = Wire.pair(), got: { t: string; code?: string }[] = []; near.onReliable = (x) => got.push(JSON.parse(x)); w.rooms.accept(far, { id: String(a.num), publicId: a.publicId, name: a.name, session: a.session }); near.sendReliable(JSON.stringify({ t: 'hello', v: ROOM_PROTOCOL, build: '', ...(page ? { pack: page } : {}) })); await settle(); return got[0]?.code ?? got[0]?.t; };
    expect(await greet('')).toBe('welcome'); expect(await greet('abc', 'abc')).toBe('welcome'); for (const [s, p] of [['abc', undefined], ['', 'abc'], ['abc', 'xyz']] as const) expect(await greet(s, p), `${s}/${p}`).toBe('outdated');
  });
});
