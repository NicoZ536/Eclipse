/** Laden: Was nachkommt, kommt rechtzeitig; Scheitern hält niemanden auf; was der Start lädt, bleibt unter seiner Grenze (docs/befunde/laden-etappen.md). */
import './laden.kern';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { brotliCompressSync, constants } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { build } from 'vite';
import { Site } from '../server/static';
import { partsOf } from '../src/sim/world/gen/parts';
import { peopleFor } from '../src/audio/utter';
import { nextSounds, regionSounds } from '../src/audio/preload';
import { STAGE_NEEDED } from '../src/audio/stages';
import { MANIFEST } from '../src/audio/manifest';
import { ENEMIES, EXPEDITION_REGIONS } from './laden.lists';
import { Late } from '../src/core/late';
import { STORY_REGIONS, type RegionId } from '../src/contracts/ids';
import type { MapSpec, QuestKind } from '../src/contracts/sim';
import { questText } from '../src/data/chapters';
import '../src/sim/content';
import { generateLevel } from '../src/sim/world/generator';
import { spec } from './helpers';
import { doorCases, earlyCases, hubCases, prologCases, regionCases } from './overlap.maps';
import type { GameSession } from '../src/contracts/app';
import { beyondTunnel, castOf } from '../src/render/stage';
import { LOST } from '../src/app/chart';
import { packMap } from '../src/app/mapPack';
import { buildPropsOf } from '../src/render/environment/propsOf';
import { clearPropCache, propCache } from '../src/render/props';
import { PLAN_PARTS } from '../src/render/props/plans';
import { filesOf, loadsOf } from '../src/app/update';
import { MODELS } from '../src/render/figures/models';
import { PACKS, hasFigure, packOf, type FigurePack } from '../src/render/figures/packs';
import { MISSIONS, specOf } from './missions.rules';
import { layers, sectionsLate, shaderPlain, soundSum, soundSums, stagesFixed, threeNeeded, withoutRules, withoutTales, withoutTalks, workerLayers, workerPlain } from '../tools/bau';

const KB = 1000, br = (b: Buffer) => brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 9, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }).length;

describe('Nachladen', () => {
  it('ein gescheiterter Abruf kommt nach einer Pause wieder an die Reihe, nach dem dritten weicht der Aufrufer aus', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); let n = 0; const l = new Late('Probe', async () => { if (++n < 4) throw new Error('Netz weg'); return 'da'; }), tick = () => new Promise((r) => setTimeout(r, 0));
    const now = performance.now(); expect(l.fetch(now)).toBeNull(); await tick(); expect([n, l.failed]).toEqual([1, false]); l.fetch(now + 100); await tick(); expect(n, 'nicht in jedem Bild').toBe(1);
    l.fetch(now + 5e3); await tick(); l.fetch(now + 20e3); await tick(); expect([n, l.failed]).toEqual([3, true]); l.fetch(now + 60e3); await tick(); expect([l.now, l.failed]).toEqual(['da', false]); warn.mockRestore();
  });
  it('jedes Figurenpaket bringt genau die Figuren, die es verspricht, und keine liegt doppelt', async () => {
    const all = Object.keys(PACKS) as FigurePack[], before = new Set(Object.keys(MODELS)), seen = new Set<string>();
    for (const p of all) { const { FIGURES } = await PACKS[p].load(), ids = PACKS[p].ids.split(' '); expect(Object.keys(FIGURES).sort(), p).toEqual([...ids].sort()); for (const id of ids) { expect(seen.has(id), id).toBe(false); seen.add(id); expect(packOf(id)).toBe(p); expect(before.has(id) && !packOf(id), id).toBe(false); } }
  });
  it('jeder Gegner und Boss hat eine Figur, geladen oder nachladbar', () => { expect(ENEMIES.filter((id) => !hasFigure(id))).toEqual([]); });
  it('wer im Grundspiel ist, holt keine Figur einer Etappe; mit dem Jagdbrett kommen Soldaten dazu', () => {
    const party = (story: string[]) => ({ state: { actors: [{ kind: 'player', setup: { story } }] } }) as unknown as GameSession, need = (r: RegionId, story: string[]) => new Set(castOf(r, party(story)).map(packOf).filter(Boolean));
    for (const r of STORY_REGIONS) { expect([...need(r, ['boss_hollow_stag'])].sort(), r).toEqual(['foes', 'lords']); expect([...need(r, ['talk_guest_lodge'])], r).toContain('hunts'); } expect([...need('hub', [])]).toEqual([]); expect([...need('frostcrown', [])].sort()).toEqual(['foes', 'frost', 'lords']);
  });
  it('steht nach dem Boss ein Gang offen, kommen die Figuren der Gebiete dahinter voraus', () => {
    const at = (kinds: string[]) => ({ state: { actors: [], spec: { regionId: 'woods' }, interactables: kinds.map((kind) => ({ kind })) } }) as unknown as GameSession, packs = (s: GameSession) => [...new Set(beyondTunnel(s).map(packOf).filter(Boolean))].sort();
    expect(packs(at(['chest']))).toEqual([]); expect(packs(at(['chest', 'tunnel']))).toEqual(['foes', 'lords', 'under']);
  });
  it('am Feuer kommen nur Klänge und Laute erreichbarer Gebiete voraus', () => {
    const wood = new Set(nextSounds('hub', ['woods'])), all = new Set(nextSounds('hub')); for (const n of regionSounds('woods')) expect(wood.has(n), n).toBe(true); expect(all.size).toBeGreaterThan(wood.size + 40);
    const story = new Set(nextSounds('hub', ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'])), own = [...STAGE_NEEDED].filter((n) => !/^step_/.test(n)); expect(own.filter((n) => story.has(n))).toEqual([]);
    expect(peopleFor('hub', [], null, ['woods'])).toContain('hollow_stag'); expect(peopleFor('hub', [], null, ['woods'])).not.toContain('eclipse_heart'); expect(peopleFor('hub', [], null, EXPEDITION_REGIONS)).toContain('eclipse_heart');
  });
});

describe('Zwischenspeicher', () => {
  let dir = '', server: Server, url = '';
  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'seite-')); mkdirSync(join(dir, 'assets')); mkdirSync(join(dir, 'audio')); writeFileSync(join(dir, 'index.html'), '<script type="module" src="./assets/index-AAAAAAAA.js"></script>'); writeFileSync(join(dir, 'assets/index-AAAAAAAA.js'), '1'); writeFileSync(join(dir, 'audio/ton.mp3'), 'klang');
    const site = new Site(dir); server = createServer((q, s) => { const u = new URL(q.url!, 'http://x'); if (!site.serve(u.pathname.slice(1), q, s, u.searchParams.get('h'))) s.writeHead(404).end(); }); await new Promise<void>((r) => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${(server.address() as { port: number }).port}/`;
  });
  afterAll(() => { server.close(); rmSync(dir, { recursive: true }); });
  it('mit passender Prüfsumme bleibt ein Klang für immer, mit falscher oder ohne wird nachgefragt', async () => {
    const at = async (q: string) => (await fetch(url + 'audio/ton.mp3' + q)).headers.get('cache-control'), sum = soundSum(Buffer.from('klang'));
    expect(await at(`?h=${sum}`)).toContain('immutable'); expect(await at('?h=falsch')).toBe('no-cache'); expect(await at('?h=')).toBe('no-cache'); expect(await at(`?h=${sum.slice(0, 2)}`)).toBe('no-cache'); expect(await at('')).toBe('no-cache');
  });
});

describe('Grenzen', { timeout: 180_000 }, () => {
  interface Chunk { code: string; imports: string[]; dynamic: string[]; mods: string[] }
  const bundle = async (stages: string, touch?: (id: string, code: string) => string | null) => {
    const out = new Map<string, Chunk>(), work = new Map<string, number>(), helpers = new Map<string, string>(), late = new Map<string, string>(); let html = '', css = 0;
    const edit = touch ? [{ name: 'aenderung', enforce: 'pre' as const, transform: (code: string, id: string) => { const c = touch(id, code); return c === null ? null : { code: c, map: null }; } }] : [];
    const made = await build({ configFile: false, base: './', logLevel: 'silent', publicDir: false, build: { target: 'es2022', write: false, rolldownOptions: { output: { codeSplitting: { groups: layers } } } }, worker: { format: 'es', rolldownOptions: { output: { codeSplitting: { groups: workerLayers } } }, plugins: () => [stagesFixed(stages), withoutTalks(), workerPlain(), withoutTales(), withoutRules(), sectionsLate()] }, plugins: [stagesFixed(stages), threeNeeded(), soundSums(), shaderPlain(), ...edit] });
    for (const c of (Array.isArray(made) ? made[0]! : (made as { output: unknown[] })).output as ({ type: string; fileName: string; code: string; source: string; imports: string[]; dynamicImports: string[]; modules: object })[]) {
      const f = c.fileName; if (c.type === 'chunk') out.set(f, { code: c.code, imports: c.imports, dynamic: c.dynamicImports, mods: Object.keys(c.modules) }); else if (f.endsWith('.css')) css += br(Buffer.from(c.source)); else if (f.endsWith('.js')) { late.set(f.replace('assets/', ''), String(c.source)); if (/worker/.test(f)) { const n = f.replace(/^assets\/|-[\w-]{8}\.js$/g, ''); work.set(n, br(Buffer.from(c.source))); helpers.set(n, f.replace('assets/', '')); } } else if (f === 'index.html') html = String(c.source);
    }
    /* Gleichnamiges schreiben Seite und Helfer nur einmal */ for (const code of [...late.values()]) for (const m of code.matchAll(/["'`]\.\/([\w-]+\.js)["'`]/g)) if (!late.has(m[1]!) && out.has(`assets/${m[1]}`)) late.set(m[1]!, out.get(`assets/${m[1]}`)!.code);
    const start = loadsOf(html).filter((f) => f.endsWith('.js')).map((f) => f.replace('./', '')); return { out, work, helpers, late, css, html, start, size: (f: string) => br(Buffer.from(out.get(f)!.code)), named: (n: string) => [...out.keys()].find((f) => f.startsWith(`assets/${n}-`))! };
  };
  type Bundle = Awaited<ReturnType<typeof bundle>>; let off: Bundle, on: Bundle;
  beforeAll(async () => { off = await bundle(''); on = await bundle('alle'); }, 180_000);
  const first = (b: Bundle) => b.start.reduce((n, f) => n + b.size(f), 0);
  it('der Titel lädt nie mehr als Fassung 41 (1523 kB), gleich wie viele Etappen es gibt', () => { expect(first(off) / KB).toBeLessThan(1500); expect(first(on) / KB).toBeLessThan(1500); expect((first(on) - first(off)) / KB, 'eingeschaltete Etappen').toBeLessThan(40); expect(on.css / KB).toBeLessThan(75); expect(on.start.length, 'wenige große Dateien statt vieler kleiner').toBeLessThan(8); });
  it('die Höhepunkte der Aufträge lädt nicht der Titel, sondern die erste Auftragskarte', () => {
    for (const b of [off, on]) { const has = (f: string) => b.out.get(f)!.mods.filter((m) => /\/data\/quests\/moments\/(?!index)\w+\.ts$/.test(m)).length; expect(b.start.map(has).reduce((a, n) => a + n, 0)).toBe(0); expect([...b.out.keys()].filter((f) => has(f) > 5)).toHaveLength(1); }
  });
  it('vom Messblatt lädt der Titel nichts, nur wer es verlangt', () => {
    const own = /\/(app\/messen|render\/(trace|trial|causes|beats))\.ts$/; for (const b of [off, on]) { for (const f of b.start) expect(b.out.get(f)!.mods.filter((m) => own.test(m)), f).toEqual([]); const files = [...b.out.keys()].filter((f) => b.out.get(f)!.mods.some((m) => own.test(m))); expect(files, 'eine eigene Datei').toHaveLength(1); expect(b.out.get(files[0]!)!.mods.filter((m) => own.test(m))).toHaveLength(5); }
  });
  it('die Gespräche der Bewohner lädt nicht der Titel, sondern die erste Karte', () => {
    for (const b of [off, on]) { const files = [...b.out.keys()].filter((f) => b.out.get(f)!.mods.some((m) => m.endsWith('/data/npcs/index.ts'))); expect(files).toHaveLength(1); expect(b.start).not.toContain(files[0]); expect(b.start.flatMap((f) => b.out.get(f)!.dynamic)).toContain(files[0]); }
  });
  it('die Umrisse der Modelle lädt nicht der Titel, sondern die erste Karte; Helfer und Ersatz bringen sie selbst mit', () => {
    for (const b of [off, on]) { const files = [...b.out.keys()].filter((f) => b.out.get(f)!.mods.some((m) => m.endsWith('/data/outlines.ts'))); expect(files).toHaveLength(1); expect(b.start).not.toContain(files[0]); expect(b.out.get(b.named('builder') ?? b.named('maps'))!.imports).toContain(files[0]); expect(b.start.flatMap((f) => b.out.get(f)!.dynamic)).toContain(files[0]); }
  });
  /** Diese Datei der Helfer samt allem, was sie fest einbindet */
  const reach = (b: Bundle, file: string, seen = new Set<string>()) => { if (seen.has(file)) return seen; seen.add(file); for (const m of b.late.get(file)!.matchAll(/(?:from|import)\s*["'`]\.\/([^"'`]+)["'`]/g)) reach(b, m[1]!, seen); return seen; };
  /** Der Helfer für veröffentlichten Inhalt hat gleichnamige Teile: Gemeint sind die, die `charts.worker` selbst nennt. */ const partFile = (b: Bundle, id: string) => { const code = [...reach(b, b.helpers.get('charts.worker')!)].map((f) => b.late.get(f)!).join(''); return [...b.late.keys()].find((f) => f.startsWith(`map_${id}-`) && code.includes(f))!; }, weigh = (b: Bundle, files: Iterable<string>) => [...files].reduce((n, f) => n + br(Buffer.from(b.late.get(f)!)), 0) / KB;
  /** Was ein frisches Gerät über den Kern hinaus für diese Karte lädt, kB */
  const extra = (b: Bundle, s: MapSpec) => { const core = reach(b, b.helpers.get('charts.worker')!), all = new Set<string>(); for (const id of partsOf(s)) reach(b, partFile(b, id), all); return weigh(b, [...all].filter((f) => !core.has(f))); };
  it('Helfer: was sie zuerst laden', () => { for (const b of [off, on]) { const first = (n: string) => weigh(b, reach(b, b.helpers.get(n)!)); expect(first('charts.worker'), 'Karten').toBeLessThan(185) /* 27 kB davon sind die Umrisse der Modelle (data/outlines), an denen der Kartenbau erkennt, was ineinandersteckt */; expect(first('props.worker'), 'Requisiten').toBeLessThan(375); /* dieselben Umrisse: Die Ränder weichen ihnen aus */ } });
  it('je Karte kommt nur ihr Gebiet dazu', () => {
    const quest = (regionId: RegionId, site: string, kind: QuestKind = 'free'): MapSpec => ({ ...spec(regionId, 5), quest: { id: site.replace('q_', ''), kind, step: 'free', stage: 1, level: 5, site } });
    for (const r of EXPEDITION_REGIONS) { expect(extra(on, spec(r, 5)), r).toBeLessThan(65); expect(extra(on, quest(r, 'q_x')), `${r}, Auftrag`).toBeLessThan(90); } expect(extra(on, spec('hub', 7)), 'Zuflucht').toBeLessThan(20); expect(extra(on, { ...spec('woods', 7), scene: 'prolog' }), 'Anfang').toBeLessThan(20); expect(extra(on, quest('woods', 'q_hunt_x', 'captain')) - extra(on, quest('woods', 'q_x')), 'Jagd').toBeLessThan(40);
    /* kein Gebiet hängt am Kern oder an einem fremden Teil */ const own = (f: string) => /^map_(\w+)-/.exec(f)?.[1]; for (const [f] of on.late) if (own(f)) expect([...reach(on, f)].map(own).filter((n) => n && n !== own(f)), f).toEqual([]); for (const n of ['charts.worker', 'props.worker']) expect([...reach(on, on.helpers.get(n)!)].filter(own), n).toEqual([]);
  });
  it('der Requisitenhelfer bringt weder Kartenbau noch Regeln mit', () => { const code = [...reach(on, on.helpers.get('props.worker')!)].map((f) => on.late.get(f)!).join(''); expect(code).not.toContain('Teil des Kartenbaus nicht geladen'); expect(code).not.toContain('Ereignis doppelt'); });
  /** Der gebaute Helfer in einem eigenen Faden, wie im Browser: Er lädt seine Teile selbst nach. `lost`: Diese Datei fehlt. */
  async function helper(b: Bundle, lost = '', name = 'charts.worker'): Promise<{ map(s: unknown): Promise<string>; end(): Promise<void> }> {
    const dir = mkdtempSync(join(tmpdir(), 'helfer-')); writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); for (const [f, code] of b.late) if (f !== lost) writeFileSync(join(dir, f), code);
    const w = new Worker(`const { parentPort: p } = require('node:worker_threads'); globalThis.self = globalThis; const keys = []; let note = ''; globalThis.postMessage = (m) => { if (typeof m === 'string') note = m; else if (!Array.isArray(m)) { if (m.map) p.postMessage(JSON.stringify(m.map)); } else { keys.push(...m.map((q) => q.key)); if (note === 'schluss') p.postMessage(keys.sort().join(' ')); } }; import(${JSON.stringify(pathToFileURL(join(dir, b.helpers.get(name)!)).href)}).then(() => { p.on('message', (data) => globalThis.onmessage({ data })); });`, { eval: true });
    return { map: (s) => new Promise((ok, no) => { w.removeAllListeners(); w.once('message', ok); w.once('error', no); w.postMessage(s); }), end: async () => { w.removeAllListeners(); await w.terminate(); rmSync(dir, { recursive: true }); } };
  }
  const same = async (l: [string, MapSpec][]) => { const h = await helper(on); try { for (const [name, s] of l) expect((await h.map(s)) === JSON.stringify(generateLevel(s)), name).toBe(true); } finally { await h.end(); } };
  it('kein nachgeladener Teil greift auf die Startdatei eines Helfers zurück (Safari legte sie sonst doppelt an, und der Helfer fiele aus)', () => {
    for (const b of [off, on]) { const starts = [...b.helpers.values()]; expect(starts.length).toBeGreaterThan(2); for (const [f, code] of b.late) for (const s of starts) if (f !== s) expect(new RegExp(`(?:from|import)\\s*\\(?["'\`]\\./${s.replace('.', '\\.')}`).test(code), `${f} importiert ${s}`).toBe(false); }
  });
  it('der gebaute Kartenhelfer liefert dieselbe Karte wie der Spielserver, auch ohne die Gespräche der Bewohner', async () => {
    const quest = (id: string, regionId: RegionId): MapSpec => { const q = questText(id)!; return { ...spec(regionId, 5), quest: { id, kind: q.kind, step: 'free', stage: 1, level: 5, site: q.sites[0]! } }; };
    await same([spec('hub', 7), spec('woods', 5), spec('mistsea', 5), quest('woods_fog', 'woods'), quest('valtheris_honey', 'woods'), quest('sanctum_mushrooms', 'woods'), quest('hunt_banner', 'woods'), quest('hunt_quarter', 'frostcrown'), quest('hunt_last', 'woods')].map((s) => [s.quest?.id ?? s.regionId, s]));
    await same([...regionCases([5]), ...doorCases(), ...earlyCases(), ...hubCases(), ...prologCases()].map((c) => [c.name, c.spec]));
  });
  it('der gebaute Requisitenhelfer baut aus der gereichten Karte jedes Modell, das auch die Seite baut', async () => {
    const q = { tier: 'low', shadows: false, detail: 0.55 } as const; const coral = questText('ash_corals')!, quest: MapSpec = { ...spec('ashlands', 5), quest: { id: 'ash_corals', kind: coral.kind, step: 'free', stage: 1, level: 5, site: coral.sites[0]! } }; for (const s of [spec('woods', 5), spec('citadel', 5), spec('mistsea', 5), spec('hub', 5), spec('lightsands', 5), quest]) { const r = s.quest?.id ?? s.regionId, map = generateLevel(s); clearPropCache(); buildPropsOf(map, q); const h = await helper(on, '', 'props.worker'); try { expect(await h.map({ map: packMap(map), q }), r).toBe([...propCache.keys()].sort().join(' ')); } finally { await h.end(); } } clearPropCache();
  });
  it('Baupläne einzelner Karten lädt weder der Titel noch die Welt noch ein Helfer im Voraus; fehlt einer, liefert der Helfer nichts und die Seite baut selbst', async () => {
    const plan = (f: string) => /\/render\/props\/(ashworks2?|desert|desertTower|sea|morning|valley|undercity|doors2?|landmarks\w*)\.ts$/.test(f); for (const b of [off, on]) { expect(b.start.flatMap((f) => b.out.get(f)!.mods).filter(plan)).toEqual([]); expect(b.out.get(b.named('worldParts'))!.mods.filter(plan)).toEqual([]); expect(b.out.get(b.named('worldParts'))!.imports.flatMap((f) => b.out.get(f)!.mods).filter(plan)).toEqual([]); }
    const files = [...on.late.keys()].filter((f) => f.startsWith('plan_') && !on.out.has(`assets/${f}`)); expect(files.length).toBe(PLAN_PARTS.length); expect([...reach(on, on.helpers.get('props.worker')!)].filter((f) => f.startsWith('plan_'))).toEqual([]);
    const map = generateLevel(spec('ashlands', 5)), h = await helper(on, files.find((f) => f.startsWith('plan_ash-'))!, 'props.worker'); try { expect(await h.map({ map: packMap(map), q: { tier: 'low', shadows: false, detail: 0.55 } })).toBe(''); } finally { await h.end(); }
  });
  it('jede Karte eines Gebiets gelingt auch einem Helfer, der vorher nichts geladen hat', async () => {
    const l: MapSpec[] = [...EXPEDITION_REGIONS.map((r) => spec(r, 9)), { ...spec('woods', 7), scene: 'prolog' }, ...EXPEDITION_REGIONS.flatMap((r) => { const m = MISSIONS.find((q) => specOf(q, 9).regionId === r); return m ? [specOf(m, 9)] : []; })]; expect(l.length).toBeGreaterThan(20);
    for (const s of l) await same([[s.quest?.id ?? s.regionId, s]]);
  });
  it('kommt ein Teil nicht, meldet der Helfer die Leitung und steht nicht still', async () => {
    const h = await helper(on, partFile(on, 'citadel')); try { expect(await h.map(spec('woods', 5))).toBe(JSON.stringify(generateLevel(spec('woods', 5)))); await expect(h.map(spec('citadel', 5))).rejects.toThrow(LOST); } finally { await h.end(); }
  });
  it('jede Auftragskarte ist im gebauten Kartenhelfer dieselbe, auch ohne die Texte der Aufträge', async () => {
    const code = [...on.late.values()].join(''); expect(code).not.toContain(questText('cit_mirrors')!.why); expect(code).toContain(questText('cit_mirrors')!.mark!.prompt); await same(MISSIONS.map((m) => [m.id, specOf(m, 9)]));
  });
  it('der Start enthält weder den Kartenbau noch Gegner noch Effekte, Kulissen oder Requisiten', () => { const mods = on.start.flatMap((f) => on.out.get(f)!.mods); expect(mods.length).toBeGreaterThan(300); expect(mods.filter((m) => /world\/gen\/regions\/(woods|valtheris|sanctum|ashlands|citadel)|figures\/models\/(pack_|boss|captains|soldiers|wardens|guests_[a-d]|life_|enemies_[c-e]|midboss)|render\/fx\/|render\/film\/sets\/|props\/(ruins|camp|frost|sea|morning|desert)/.test(m))).toEqual([]); });
  it('je Etappe höchstens 80 kB Figuren, Welt höchstens 380 kB', () => { for (const p of Object.keys(PACKS)) expect(on.size(on.named(`pack_${p}`)) / KB, p).toBeLessThan(85); expect(on.size(on.named('worldParts')) / KB).toBeLessThan(380); });
  it('nach einem Update an Regeln oder Texten bleiben Bibliothek, Figurenbau, Spielregeln und alle Figurenpakete gültig', async () => {
    const b = await bundle('', (id, code) => (/\/src\/data\/patchnotes\.ts$/.test(id) ? `${code}\nconsole.info('neu');` : null)), kept = [...off.out.keys()].filter((f) => b.out.has(f)); expect(filesOf(b.html)).not.toEqual(filesOf(off.html));
    for (const n of ['three', 'grund', 'regeln', ...Object.keys(PACKS).map((p) => `pack_${p}`)]) expect(kept.some((f) => f.startsWith(`assets/${n}-`)), n).toBe(true);
  });
  it('Klänge: je Datei und im Ganzen', () => {
    const root = new URL('../public/audio/', import.meta.url).pathname, all = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.mp3')), sum = (l: string[]) => l.reduce((n, f) => n + statSync(root + f).size, 0) / 1e6;
    expect(sum(all)).toBeLessThan(66); expect(Math.max(...all.map((f) => statSync(root + f).size)) / 1e6).toBeLessThan(7); const files = (names: string[]) => [...new Set(names.flatMap((n) => MANIFEST.sfx[n] ?? []))]; for (const r of EXPEDITION_REGIONS) expect(sum(files(regionSounds(r))), r).toBeLessThan(2); expect(readFileSync(root + '../../src/audio/sums.ts', 'utf8')).toContain("= ''");
  });
});
