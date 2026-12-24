import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { Cue, Desk, LoopCue } from '../src/audio/desk';
import { LOOPS_MAX, LOOPS_SMALL, Loops } from '../src/audio/loops';
import { WorldMood } from '../src/audio/mood';
import { HALLS, ROOMS, decayOf, nearest, pickHalls } from '../src/audio/reverb';
import { RoomMap } from '../src/audio/rooms';
import { Steps } from '../src/audio/steps';
import { WorldPart } from '../src/audio/world';
import { MANIFEST } from '../src/audio/manifest';
import { BUILDING_IDS, EXPEDITION_REGIONS, type RegionId } from '../src/contracts/ids';
import { generateLevel } from '../src/sim/world/generator';
import { factories } from './audio.kit';

describe('Raumklassen', () => {
  const level = (regionId: RegionId, seed: number) => generateLevel({ regionId, seed, difficulty: 'wanderer', buildings: Object.fromEntries(BUILDING_IDS.map((b) => [b, 2])) as never });
  it('alle Räume von 30 Startwerten bekommen eine Klasse mit Hall, die Arena immer ihre eigene', { timeout: 60_000 }, () => {
    const seen = new Set<string>(); let ms = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const region = EXPEDITION_REGIONS[seed % EXPEDITION_REGIONS.length]!, m = level(region, seed * 977), t = performance.now(), r = new RoomMap(m); ms += performance.now() - t; expect(r.classes).toHaveLength(m.rooms.length);
      for (const [i, c] of r.classes.entries()) { expect(ROOMS[c], `${region} ${m.rooms[i]!.name}`).toBeTruthy(); seen.add(c); if (m.rooms[i]!.type === 'boss') expect(c).toBe(`arena_${region}`); r.update(m.rooms[i]!.x, m.rooms[i]!.z); expect(Math.hypot(r.room!.x - m.rooms[i]!.x, r.room!.z - m.rooms[i]!.z)).toBeLessThan(m.rooms[i]!.r); }
      const halls = pickHalls(r.classes); expect(halls.length).toBeLessThanOrEqual(HALLS); if (m.rooms.some((x) => x.type === 'boss')) expect(halls).toContain(`arena_${region}`); for (const c of r.classes) expect(halls).toContain(nearest(c, halls));
    }
    expect(seen.size).toBeGreaterThanOrEqual(9); expect(ms / 30).toBeLessThan(60);
  });
  it('das Lager hat ebenfalls eine Klasse', () => { for (const c of new RoomMap(level('hub', 1)).classes) expect(['platz', 'hof', 'schlucht']).toContain(c); });
  it('jeder Hall klingt in der Höhe kürzer aus als in der Mitte', () => { for (const [n, r] of Object.entries(ROOMS)) { const d = decayOf(r); expect(d.at(-1)!, n).toBeLessThan(d[2]!); expect(Math.max(...d), n).toBeLessThan(2.6); } });
});

describe('Weltpegel nach Lage', () => {
  const run = (m: WorldMood, danger: number, s: number, boss = false) => { for (let t = 0; t < s; t += 1 / 60) m.update(danger, boss, 1 / 60); return { ...m.level }; };
  it('bei Gefahr verstummt das Nahe in 0,3 s, das Ferne bleibt', () => { const m = new WorldMood(); expect(run(m, 0.2, 0.32)).toMatchObject({ near: 0, far: 1, bed: 1 }); expect(run(m, 0.5, 1)).toMatchObject({ mid: 0, far: 0 }); expect(m.level.bed).toBeCloseTo(0.79, 1); });
  it('Nahes kehrt erst nach acht ruhigen Sekunden zurück', () => { const m = new WorldMood(); run(m, 0.5, 2); expect(run(m, 0, 7).near).toBe(0); expect(run(m, 0, 6).near).toBe(1); });
  it('nach dem geräumten Raum erst fast Stille, dann von fern nach nah', () => { const m = new WorldMood(); run(m, 0.6, 3); m.cleared(); const a = run(m, 0, 1.4); expect(Math.max(a.near, a.mid)).toBe(0); expect(a.bed).toBeLessThan(0.3); const b = run(m, 0, 4); expect(b.far).toBeGreaterThan(b.mid); expect(b.mid).toBeGreaterThanOrEqual(b.near); expect(run(m, 0, 8)).toMatchObject({ near: 1, mid: 1, far: 1, bed: 1 }); });
  it('beim Boss schweigt die Welt', () => { expect(run(new WorldMood(), 1, 2, true)).toEqual({ near: 0, mid: 0, far: 0, bed: 0, source: 0 }); });
});

describe('Schritte und Tore', () => {
  it.each([[4.5, 1.45], [5, 1.45], [6, 1.55]])('bei %f m/s ein Schritt alle %f m', (v, stride) => {
    for (const fps of [30, 60, 120]) { const s = new Steps(), a: any = { x: 0, z: 0, vx: v, vz: 0 }; let n = 0; for (; a.x < 145; a.x += v / fps) if (s.update(a, undefined)) n++; expect(Math.abs(145 / n / stride - 1), `${fps} Bilder`).toBeLessThan(0.05); }
  });
  it('von fünf Toren klingen die beiden nächsten, leicht versetzt, jedes an seinem Ort', () => {
    const w = new WorldPart(), heard: Cue[] = [], desk = { play: (c: Cue) => heard.push(c), loop() {}, duck: { trigger() {} } } as unknown as Desk, g: any = { localId: 1, state: { gates: [9, 3, 20, 5, 12].map((x, i) => ({ id: i, look: 'veil', x, z: 0 })), actors: [], spec: { regionId: 'sanctum' } } };
    for (let i = 0; i < 5; i++) w.handle({ type: 'gate', gateId: i, closed: true }, g, desk); expect(heard).toEqual([]); w.update({ g, me: { x: 0, z: 0, vx: 0, vz: 0 }, boss: null } as any, desk); expect(heard.map((c) => c.at!.x)).toEqual([3, 5]); expect(heard[0]!.when).toBe(0); expect(heard[1]!.when).toBeGreaterThanOrEqual(0.04); expect(heard[1]!.when).toBeLessThanOrEqual(0.09); w.update({ g, boss: null } as any, desk); expect(heard).toHaveLength(2);
  });
});

describe('Dauerquellen', () => {
  const make = (small = false) => {
    const ctx: any = { ...factories(), currentTime: 0 }, loaded: string[] = [], have = new Set<string>(); ctx.createBufferSource = () => ({ playbackRate: { value: 1 }, connect: (n: any) => n, start() {}, stop() {} });
    const bank: any = { pick: (n: string) => (have.has(n) ? { take: 0, buffer: { duration: 4, numberOfChannels: 1 } } : null), load: async (n: string) => { loaded.push(n); have.add(n); }, hold() {} }, l = new Loops(ctx, { input: () => ({}), hall: {}, wet: () => 0 } as any, bank, { x: 0, z: 0 }, () => 0); l.small = small;
    return { l, loaded, run: (wants: LoopCue[], fight = false, hold = false, s = 1) => { for (let t = 0; t < s; t += 1 / 60) { ctx.currentTime += 1 / 60; for (const [i, c] of wants.entries()) l.want(`q${i}`, c); l.update(fight, hold); } return l.active; } };
  };
  const fires = (n: number): LoopCue[] => Array.from({ length: n }, (_, i) => ({ name: 'em_fire', bus: 'world', at: { x: i, z: 0 } }));
  it.each([[false, LOOPS_MAX], [true, LOOPS_SMALL]] as const)('nie mehr als erlaubt, im Kampf höchstens drei aus der Welt (klein: %s)', (small, max) => { const x = make(small); expect(x.run(fires(20))).toBe(max.world); expect(x.run(fires(20), true)).toBe(3); expect(x.run([...fires(10), ...fires(10).map((c) => ({ ...c, bus: 'danger' as const }))])).toBeLessThanOrEqual(max.all); });
  it('wer nicht mehr gewünscht ist, verstummt', () => { const x = make(); x.run(fires(3)); expect(x.run([])).toBe(0); });
  it('im Kampf wird nichts nachgeladen', () => { expect(MANIFEST.sfx.em_fire?.length).toBeGreaterThan(0); const x = make(); expect(x.run(fires(2), true, true)).toBe(0); expect(x.loaded).toEqual([]); x.run(fires(2)); expect(x.loaded.length).toBeGreaterThan(0); });
});
