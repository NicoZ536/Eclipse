import { BOSSED } from './helpers';
import { appendFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import measured from '../tools/audio/messwerte.json';
import { Bank, MIB, TOTAL, postOf } from '../src/audio/bank';
import { Combat } from '../src/audio/combat';
import type { Scene } from '../src/audio/desk';
import { MANIFEST, SOUNDS } from '../src/audio/manifest';
import { Preloader, placeSounds, planFor } from '../src/audio/preload';
import { SHORES, bundle, shorePoint, shoresOf } from '../src/audio/sources';
import { WorldPart } from '../src/audio/world';
import { ARENA } from '../src/audio/worldCues';
import { BOSS_IDS, BUILDING_IDS, CLASS_WEAPONS, EXPEDITION_REGIONS, type ClassId, type RegionId } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { Regions } from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';

/** Ganze Durchläufe mit echten Karten, echten Längen und dem wirklichen Speicher: Verdrängt wird nie, was der Kampf braucht, und nichts lädt im Kreis. */
const length = measured as unknown as Record<string, [number]>, CLASSES = Object.keys(CLASS_WEAPONS) as ClassId[];
const rates: Record<string, number> = {}; for (const [n, files] of Object.entries(MANIFEST.sfx)) for (const f of files) rates[f] = SOUNDS[n]!.rate;
const decode = async (raw: { file: string }) => { const rate = rates[raw.file]!; return { length: Math.round(length[raw.file]![0] * rate), numberOfChannels: 1, sampleRate: rate, duration: 99, getChannelData: () => new Float32Array(1) }; };
const level = (regionId: RegionId, seed: number) => generateLevel({ regionId, seed, difficulty: 'wanderer', buildings: Object.fromEntries(BUILDING_IDS.map((b) => [b, 2])) } as never) as unknown as LevelMap;
const hero = (id: number, d: ClassId) => ({ id, kind: 'player', team: 'heroes', defId: d, level: 60, setup: null, look: { weapon: CLASS_WEAPONS[d][0], armorTier: 3 }, x: 0, z: 0 });
/** Lage auf Stufe 0 (unterwegs), 1 (Siegel gebrochen) 2 (Boss) oder 3 (Boss gefallen) */
function lot(regionId: RegionId, c: ClassId, stage: number, four: boolean, speaker: boolean) {
  const i = EXPEDITION_REGIONS.indexOf(regionId as never), boss = stage === 2 ? { id: 9, boss: { id: BOSS_IDS[i], phase: 1 } } : null, me = hero(1, c), rooms = stage ? [{ id: 0, tags: ['key'], x: 0, z: 0, r: 3, type: 'fight' }] : [];
  const g = { localId: 1, map: { w: 0, ground: [], rooms, props: [], interactables: [] }, state: { spec: { regionId }, actors: [me, ...(four ? CLASSES.filter((x) => x !== c).map((d, k) => hero(k + 2, d)) : [])], pickups: [], interactables: [], gates: [], run: { cleared: stage ? [0] : [], phase: 'active', bossDown: stage === 3 } } };
  const s = { g, screen: 'game', me, boss, danger: 0, now: 0, phone: speaker, speaker, mood: {} } as unknown as Scene;
  return { s, ...planFor(s, [new Combat().wants(s), new WorldPart().wants(s)], null, speaker) };
}
/** Schleifen in Hörweite eines Raums, wie sources.ts und scatter.ts sie wünschen; der Boss bringt seinen Klangteppich mit. */
function placesAt(m: LevelMap, r: { x: number; z: number; type: string }, region: RegionId): Set<string> {
  const near = new Set<string>(), shores = shoresOf(m); for (const f of bundle(m.props)) if (Math.hypot(f.x - r.x, f.z - r.z) < f.range) near.add(f.name);
  for (const k of ['water', 'brook', 'lava', 'void'] as const) if (shorePoint(shores[k], r, SHORES[k][2])) near.add(SHORES[k][0]); if (region === 'sanctum') near.add('wx_rain_stone'); return near;
}
const tick = () => new Promise((r) => setImmediate(r));
async function settle(p: Preloader) { for (let k = 0; k < 9000 && p.pending; k++) { p.pump(0, false); await tick(); } for (let k = 0; k < 4; k++) await tick(); }

describe('Durchläufe', () => {
  let asked: string[] = []; beforeAll(() => { vi.stubGlobal('fetch', async (file: string) => { asked.push(file); return { ok: true, status: 200, arrayBuffer: async () => ({ file, byteLength: length[file]![0] * 8000 }) }; }); });
  it.each([[false, false], [false, true], [true, false], [true, true]])('Lautsprecher %s, zu viert %s: vor jedem Raum liegt alles bereit, nichts lädt im Kreis', { timeout: 120_000 }, async (speaker, four) => {
    for (const c of CLASSES) {
      const bank = new Bank('', { sampleRate: 48000, decodeAudioData: decode } as never), pre = new Preloader(bank, 4), silent: Record<string, number> = {}; bank.own = c; let k = 0, rooms = 0, top = 0;
      const enter = async (region: RegionId, stage: number) => { const { names, later, first } = lot(region, c, stage, four, speaker); bank.want(names, later); pre.want(`${k++}`, () => names, () => later, () => first); await settle(pre); top = Math.max(top, Object.values(bank.bytes()).reduce((a, b) => a + b, 0) / MIB); return names; };
      for (const [n, region] of (['hub', 'woods', 'hub', 'valtheris', 'hub', 'sanctum', 'hub', 'ashlands', 'hub', 'citadel'] as RegionId[]).entries()) {
        asked = []; if (region === 'hub') { await enter(region, 0); continue; } const m = level(region, 11 + n);
        for (const [i, r] of m.rooms.entries()) {
          const stage = r.type === 'boss' ? 2 : m.rooms.slice(0, i).some((x) => x.type === 'boss') ? 3 : m.rooms.every((x, j) => !x.tags.includes('key') || j < i) ? 1 : 0, names = await enter(region, stage), near = placesAt(m, r, region);
          if (stage === 2) near.add(ARENA[BOSS_IDS[EXPEDITION_REGIONS.indexOf(region as never)]!]); bank.hold(near); for (const x of near) await bank.load(x); rooms++;
          expect(names.filter((x) => MANIFEST.sfx[x]?.length && !bank.complete(x)), `${region}, ${c}, Raum ${i}`).toEqual([]); for (const x of near) if (!bank.has(x)) silent[x] = (silent[x] ?? 0) + 1;
          expect(Object.values(bank.bytes()).reduce((a, b) => a + b, 0) / MIB, region).toBeLessThanOrEqual(TOTAL + 0.01);
        }
        const twice = asked.length - new Set(asked).size; expect(twice, `${region}, ${c}: erneut geladen`).toBeLessThanOrEqual(m.rooms.length); if (process.env.KLANG_LOG) appendFileSync(process.env.KLANG_LOG, `${region} ${c} viert=${four} sprecher=${speaker}: ${asked.length} Abrufe, ${twice} doppelt, ${m.rooms.length} Räume\n`);
      }
      const quiet = Object.values(silent).reduce((a, b) => a + b, 0); if (process.env.KLANG_LOG) appendFileSync(process.env.KLANG_LOG, `  = ${c}: höchstens ${top.toFixed(1)} MiB, stumme Orte ${quiet} in ${rooms} Räumen ${JSON.stringify(silent)}\n`);
      for (const x of Object.keys(silent)) expect(postOf(x, c), x).toBe('loops'); // nur Orte dürfen schweigen, nie Kampf oder Arena
    }
  });
});

describe('Tore', () => {
  it.each(BOSSED)('%s: jedes Tor der Karte liegt vor dem ersten Schritt bereit', (region) => {
    const looks = new Set<string>(); for (let seed = 1; seed <= 6; seed++) for (const g of (level(region, seed) as unknown as { gates: { look: string }[] }).gates) looks.add(g.look); expect(looks.size).toBeGreaterThan(1); expect(looks).toContain('veil'); expect(Regions.get(region).boss).toBeTruthy();
    for (const l of looks) if (l !== 'hidden' && l !== 'tide' /* Wasser, davor ruft das Horn */) for (const w of ['close', 'open']) expect(placeSounds(region), l).toContain(`gate_${l}_${w}`);
  });
});
