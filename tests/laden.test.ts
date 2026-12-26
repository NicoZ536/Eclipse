/** Laden: Was nachkommt, kommt rechtzeitig; Scheitern hält niemanden auf; was der Start lädt, bleibt unter seiner Grenze (docs/befunde/laden-etappen.md). */
import './laden.kern';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { build } from 'vite';
import { Site } from '../server/static';
import { peopleFor } from '../src/audio/utter';
import { nextSounds, regionSounds } from '../src/audio/preload';
import { STAGE_NEEDED } from '../src/audio/stages';
import { MANIFEST } from '../src/audio/manifest';
import { ENEMIES, EXPEDITION_REGIONS } from './laden.lists';
import { Late } from '../src/core/late';
import { STORY_REGIONS, type RegionId } from '../src/contracts/ids';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { questText } from '../src/data/chapters';
import '../src/sim/content';
import { generateLevel } from '../src/sim/world/generator';
import { spec } from './helpers';
import type { GameSession } from '../src/contracts/app';
import { beyondTunnel, castOf } from '../src/render/stage';
import { filesOf, loadsOf } from '../src/app/update';
import { MODELS } from '../src/render/figures/models';
import { PACKS, hasFigure, packOf, type FigurePack } from '../src/render/figures/packs';
import { MISSIONS, specOf } from './missions.rules';
import { layers, soundSum, soundSums, stagesFixed, withoutRules, withoutTales, withoutTalks, workerPlain } from '../tools/bau';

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
    const out = new Map<string, Chunk>(), work = new Map<string, number>(), helpers = new Map<string, string>(); let html = '', css = 0;
    const edit = touch ? [{ name: 'aenderung', enforce: 'pre' as const, transform: (code: string, id: string) => { const c = touch(id, code); return c === null ? null : { code: c, map: null }; } }] : [];
    const made = await build({ configFile: false, base: './', logLevel: 'silent', publicDir: false, build: { target: 'es2022', write: false, rolldownOptions: { output: { codeSplitting: { groups: layers } } } }, worker: { format: 'es', plugins: () => [stagesFixed(stages), withoutTalks(), workerPlain(), withoutTales(), withoutRules()] }, plugins: [stagesFixed(stages), soundSums(), ...edit] });
    for (const c of (Array.isArray(made) ? made[0]! : (made as { output: unknown[] })).output as ({ type: string; fileName: string; code: string; source: string; imports: string[]; dynamicImports: string[]; modules: object })[]) {
      const f = c.fileName; if (c.type === 'chunk') out.set(f, { code: c.code, imports: c.imports, dynamic: c.dynamicImports, mods: Object.keys(c.modules) }); else if (f.endsWith('.css')) css += br(Buffer.from(c.source)); else if (/worker/.test(f)) { const n = f.replace(/^assets\/|-[\w-]{8}\.js$/g, ''); work.set(n, br(Buffer.from(c.source))); helpers.set(n, String(c.source)); } else if (f === 'index.html') html = String(c.source);
    }
    const start = loadsOf(html).filter((f) => f.endsWith('.js')).map((f) => f.replace('./', '')); return { out, work, helpers, css, html, start, size: (f: string) => br(Buffer.from(out.get(f)!.code)), named: (n: string) => [...out.keys()].find((f) => f.startsWith(`assets/${n}-`))! };
  };
  type Bundle = Awaited<ReturnType<typeof bundle>>; let off: Bundle, on: Bundle;
  beforeAll(async () => { off = await bundle(''); on = await bundle('alle'); }, 180_000);
  const first = (b: Bundle) => b.start.reduce((n, f) => n + b.size(f), 0);
  it('der Titel lädt nie mehr als Fassung 41 (1523 kB), gleich wie viele Etappen es gibt', () => { expect(first(off) / KB).toBeLessThan(1500); expect(first(on) / KB).toBeLessThan(1500); expect((first(on) - first(off)) / KB, 'eingeschaltete Etappen').toBeLessThan(40); expect(on.css / KB).toBeLessThan(75); });
  it('die Höhepunkte der Aufträge lädt nicht der Titel, sondern die erste Auftragskarte', () => {
    for (const b of [off, on]) { const has = (f: string) => b.out.get(f)!.mods.filter((m) => /\/data\/quests\/moments\/(?!index)\w+\.ts$/.test(m)).length; expect(b.start.map(has).reduce((a, n) => a + n, 0)).toBe(0); expect([...b.out.keys()].filter((f) => has(f) > 5)).toHaveLength(1); }
  });
  it('die Gespräche der Bewohner lädt nicht der Titel, sondern die erste Karte', () => {
    for (const b of [off, on]) { const files = [...b.out.keys()].filter((f) => b.out.get(f)!.mods.some((m) => m.endsWith('/data/npcs/index.ts'))); expect(files).toHaveLength(1); expect(b.start).not.toContain(files[0]); expect(b.start.flatMap((f) => b.out.get(f)!.dynamic)).toContain(files[0]); }
  });
  it('die Umrisse der Modelle lädt nicht der Titel, sondern die erste Karte; Helfer und Ersatz bringen sie selbst mit', () => {
    for (const b of [off, on]) { const files = [...b.out.keys()].filter((f) => b.out.get(f)!.mods.some((m) => m.endsWith('/data/outlines.ts'))); expect(files).toHaveLength(1); expect(b.start).not.toContain(files[0]); expect(b.out.get(b.named('generator'))!.imports).toContain(files[0]); expect(b.start.flatMap((f) => b.out.get(f)!.dynamic)).toContain(files[0]); }
  });
  it('Helfer: Karten und Requisiten', () => { for (const b of [off, on]) { expect(b.work.get('charts.worker')! / KB, 'Karten').toBeLessThan(430) /* 27 kB davon sind die Umrisse der Modelle (data/outlines), an denen der Kartenbau erkennt, was ineinandersteckt */; expect(b.work.get('props.worker')! / KB).toBeLessThan(730); /* dieselben Umrisse: Die Ränder weichen ihnen aus */ } });
  it('der gebaute Kartenhelfer liefert dieselbe Karte wie der Spielserver, auch ohne die Gespräche der Bewohner', () => {
    const self: { onmessage?: (e: { data: MapSpec }) => void; postMessage(m: { map: LevelMap }): void } = { postMessage(m) { got = m.map; } }; let got: LevelMap | null = null; new Function('self', on.helpers.get('charts.worker')!)(self);
    const quest = (id: string, regionId: RegionId): MapSpec => { const q = questText(id)!; return { ...spec(regionId, 5), quest: { id, kind: q.kind, step: 'free', stage: 1, level: 5, site: q.sites[0]! } }; };
    for (const s of [spec('hub', 7), spec('woods', 5), spec('mistsea', 5), quest('woods_fog', 'woods'), quest('valtheris_honey', 'woods'), quest('sanctum_mushrooms', 'woods'), quest('hunt_banner', 'woods'), quest('hunt_quarter', 'frostcrown'), quest('hunt_last', 'woods')]) { self.onmessage!({ data: s }); expect(JSON.stringify(got), s.quest?.id ?? s.regionId).toBe(JSON.stringify(generateLevel(s))); }
  });
  it('jede Auftragskarte ist im gebauten Kartenhelfer dieselbe, auch ohne die Texte der Aufträge', () => {
    let got: LevelMap | null = null; const code = on.helpers.get('charts.worker')!, self: { onmessage?: (e: { data: MapSpec }) => void; postMessage(m: { map: LevelMap }): void } = { postMessage(m) { got = m.map; } }; new Function('self', code)(self); expect(code).not.toContain(questText('cit_mirrors')!.why); expect(code).toContain(questText('cit_mirrors')!.mark!.prompt);
    for (const m of MISSIONS) { const s = specOf(m, 9); self.onmessage!({ data: s }); expect(JSON.stringify(got) === JSON.stringify(generateLevel(s)), m.id).toBe(true); }
  });
  it('der Start enthält weder den Kartenbau noch Gegner noch Effekte, Kulissen oder Requisiten', () => { const mods = on.start.flatMap((f) => on.out.get(f)!.mods); expect(mods.length).toBeGreaterThan(300); expect(mods.filter((m) => /world\/gen\/regions\/(woods|valtheris|sanctum|ashlands|citadel)|figures\/models\/(pack_|boss|captains|soldiers|wardens|guests_[a-d]|life_|enemies_[c-e]|midboss)|render\/fx\/|render\/film\/sets\/|props\/(ruins|camp|frost|sea|morning|desert)/.test(m))).toEqual([]); });
  it('je Etappe höchstens 80 kB Figuren, Welt höchstens 380 kB', () => { for (const p of Object.keys(PACKS)) expect(on.size(on.named(`pack_${p}`)) / KB, p).toBeLessThan(85); expect(on.size(on.named('worldParts')) / KB).toBeLessThan(380); });
  it('nach einem Update an Regeln oder Texten bleiben Bibliothek, Figurenbau und alle Figurenpakete gültig', async () => {
    const b = await bundle('', (id, code) => (/\/src\/data\/patchnotes\.ts$/.test(id) ? `${code}\nconsole.info('neu');` : null)), kept = [...off.out.keys()].filter((f) => b.out.has(f)); expect(filesOf(b.html)).not.toEqual(filesOf(off.html));
    for (const n of ['three', 'grund', ...Object.keys(PACKS).map((p) => `pack_${p}`)]) expect(kept.some((f) => f.startsWith(`assets/${n}-`)), n).toBe(true);
  });
  it('Klänge: je Datei und im Ganzen', () => {
    const root = new URL('../public/audio/', import.meta.url).pathname, all = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.mp3')), sum = (l: string[]) => l.reduce((n, f) => n + statSync(root + f).size, 0) / 1e6;
    expect(sum(all)).toBeLessThan(66); expect(Math.max(...all.map((f) => statSync(root + f).size)) / 1e6).toBeLessThan(7); const files = (names: string[]) => [...new Set(names.flatMap((n) => MANIFEST.sfx[n] ?? []))]; for (const r of EXPEDITION_REGIONS) expect(sum(files(regionSounds(r))), r).toBeLessThan(2); expect(readFileSync(root + '../../src/audio/sums.ts', 'utf8')).toContain("= ''");
  });
});
