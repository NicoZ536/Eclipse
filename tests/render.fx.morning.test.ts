/** Land im Morgen: Jeder Name aus docs/MORGENLAND-EFFEKTE.md hat eine eigene Darstellung, Körper und Teilchen bleiben im Rahmen, Rot tragen nur Angriffe. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import type { Actor, Shape, SimEvent, Zone } from '../src/contracts/sim';
import { createWorldUniforms } from '../src/render/core/world';
import { createEventFx } from '../src/render/fx/events';
import { Forms } from '../src/render/fx/forms';
import { morningShots, morningSolids } from '../src/render/fx/morningModels';
import { createProjectiles, hasShotLook } from '../src/render/fx/projectiles';
import { SHOT, shotGeometries } from '../src/render/fx/projectilesModels';
import { MORN_FX } from '../src/render/fx/recipes/morning';
import { createTelegraphs } from '../src/render/fx/telegraphs';
import type { FxKit } from '../src/render/fx/types';
import { createZones } from '../src/render/fx/zones';
import { palIndex, SolidBatch } from '../src/render/fx/zonesGl';
import { GROUND_FRAG } from '../src/render/fx/zonesGround';
import { HUNT_ART } from '../src/render/fx/zonesHuntsGround';
import { hasZoneLook, namedLook } from '../src/render/fx/zonesLooks';
import { ZONE_SOLID, zoneGeometries } from '../src/render/fx/zonesModels';
import { MORN_ART } from '../src/render/fx/zonesMorningGround';
import { qualityFor } from '../src/render/quality';

const doc = readFileSync('docs/MORGENLAND-EFFEKTE.md', 'utf8'), part = (from: string, to?: string) => { const a = doc.indexOf(from); expect(a).toBeGreaterThan(0); return doc.slice(a, to ? doc.indexOf(to, a) : undefined); }, names = (t: string) => [...t.matchAll(/^\| `([a-z_]+)` \|/gm)].map((m) => m[1]!);
const ZONES = names(part('## Zonen', '## Geschosse')), SHOTS = names(part('## Geschosse', '## fx')), FX = [...names(part('## fx')), 'cloth_torn', 'shutter_open', 'cover_closed', 'laid_to_rest'];
/** Form, Vorlauf und Dauer laut Blatt */
const C = (r: number): Shape => ({ k: 'circle', r }), R = (l: number, w: number, offset = 0): Shape => ({ k: 'rect', l, w, offset });
const AS: Record<string, [Shape, arm: number, life: number]> = {
  shade_falling: [C(2.2), 0, 2.4], shade_cloth: [C(1.5), 0, 1e6], black_candles: [C(2), 0, 1e6], moth_dust: [C(1.5), 0.6, 2.4], wax_pool: [C(2.1), 0.95, 3.5], bell_circle: [C(9), 0, 3], bell_tone: [C(1.9), 0.9, 0.2], straw_drop: [C(1.6), 1.05, 0.2], thread_lane: [R(14, 1.7), 1, 0.2], floor_thread: [R(24, 0.5), 0.6, 7], thread_snap: [R(24, 1.1), 2.4, 0.2], falling_cloth: [C(2.2), 1.1, 0.2],
  cloth_gust: [{ k: 'ring', r: 7.2, inner: 5.6 }, 0.85, 0.2], wax_run: [R(0.8, 1.8, 0.45), 0.9, 0.2], wax_drop: [C(1.9), 1, 0.2], carpet_run: [R(34, 5.27), 1.7, 0.2], keys_landing: [C(2.6), 1.05, 0.2], curtain_pull: [C(10), 0, 1.3], curtain_snap: [C(4.6), 1.5, 0.2], blind_swing: [{ k: 'cone', r: 7, arc: 1.5 }, 0.85, 0.2], grief_ring: [{ k: 'ring', r: 6.7, inner: 5 }, 0.9, 0.2],
};
/** tut nicht weh */ const MARKS = ['shade_falling', 'shade_cloth', 'black_candles', 'bell_circle', 'floor_thread', 'curtain_pull'];
const zone = (id: number, look: string, x = 0, z = 0): Zone => ({ id, look, element: 'physical', team: 'foes', ownerId: 1, x, z, rot: id, shape: AS[look]![0], arm: AS[look]![1], life: AS[look]![2], t: 0, followId: 0, tags: MARKS.includes(look) ? ['mark'] : ['aoe'], mem: {}, ...(look === 'black_candles' ? { progress: 0.5 } : {}) }) as unknown as Zone;
/** Baukasten, der nur zählt */
function stage() {
  const scene = new THREE.Scene(), tex = { texture: new THREE.Texture() }, noop = () => {}, count = { emit: 0, debris: 0, decal: 0, link: 0 }, light = { hold: noop, flash: noop }, ctx = { scene, u: createWorldUniforms(), q: qualityFor('medium'), tex: { sprites: tex, detail: tex }, heightAt: () => 0, figure: () => undefined, lights: light, shake: noop, kick: noop, flash: noop, shock: noop, hitstop: noop };
  const kit = { ctx, forms: new Forms(() => 0), emit: (b: { n: number }) => { count.emit += b.n; }, debris: (b: { n: number }) => { count.debris += b.n; }, decal: () => { count.decal++; }, link: () => { count.link++; }, rise: noop, beam: noop, slash: noop, lance: noop, pillar: noop, danger: noop, hold: noop } as unknown as FxKit;
  const boss = { id: 1, team: 'foes', kind: 'enemy', defId: 'house_steward', x: 0, y: 0, z: 0, px: 0, pz: 0, facing: 0, radius: 1.3, scale: 2.2, statuses: [], stats: { maxHp: 100 }, action: null, dead: false } as unknown as Actor, s = { localId: 9, alpha: 1, state: { tick: 0, zones: [] as Zone[], actors: [boss], projectiles: [], pickups: [], interactables: [], run: {}, setup: {}, spec: {} }, map: { rooms: [], arena: { x: 0, z: 0, r: 17 } } } as unknown as GameSession, cam = new THREE.PerspectiveCamera();
  return { scene, kit, count, boss, s, cam };
}
const tris = (g: THREE.BufferGeometry) => g.index!.count / 3;

describe('Namen des Blattes', () => {
  it('liest das Blatt', () => { expect(ZONES.length).toBe(21); expect(SHOTS.length).toBe(4); expect(FX.length).toBe(18); expect(Object.keys(AS).sort()).toEqual([...ZONES].sort()); });
  it('jede Zone, jedes Geschoss samt Einschlag und jeder Effekt ist eigens gezeichnet', () => {
    expect(ZONES.filter((n) => !hasZoneLook(n) || !namedLook(n)?.morn)).toEqual([]); expect(new Set(ZONES.map((n) => namedLook(n)!.morn)).size, 'keine zwei Zonen gleich').toBe(ZONES.length);
    expect(SHOTS.filter((n) => !hasShotLook(n) || !MORN_FX[`impact_${n}`])).toEqual([]); expect(FX.filter((n) => !MORN_FX[n])).toEqual([]);
  });
  it('Rot tragen nur Angriffe: was nur anzeigt, bleibt ohne Warnfläche', () => {
    for (const n of ZONES) expect(!!namedLook(n)!.still && !!namedLook(n)!.calm, n).toBe(MARKS.includes(n)); const t = stage(), m = createTelegraphs(t.kit), mesh = t.scene.children[0] as THREE.Mesh, seen = (l: string) => { t.s.state.zones = [zone(5, l)]; t.s.state.zones[0]!.t = 0.1; m.update!(0.016, t.s, t.cam); const n = (mesh.geometry as THREE.InstancedBufferGeometry).instanceCount; m.reset!(); return n; };
    for (const n of ZONES) expect(seen(n), n).toBe(MARKS.includes(n) ? 0 : 1);
  });
  it('mehrere Flächen nacheinander: die späteren bleiben Schraffur, bis sie an der Reihe sind', () => {
    const t = stage(), m = createTelegraphs(t.kit), g = (t.scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry, a = zone(5, 'carpet_run'), b = zone(6, 'carpet_run', 6); b.arm = 3.3; t.s.state.zones = [a, b]; const at = (time: number) => { a.t = b.t = time; m.update!(0.016, t.s, t.cam); const q = g.attributes.iSt!; return [q.getX(0), q.getZ(0), q.getX(1), q.getZ(1)]; };
    const [f0, r0, f1, r1] = at(0.85); expect(f0).toBeCloseTo(0.5); expect(r0).toBe(0); expect(f1).toBe(0); expect(r1).toBe(-1); a.t = 9; t.s.state.zones = [b]; b.t = 2.45; m.update!(0.016, t.s, t.cam); expect(g.attributes.iSt!.getX(0)).toBeCloseTo(0.5); expect(g.attributes.iSt!.getZ(0)).toBe(0);
  });
});
describe('Körper', () => {
  it('stehen in der Reihenfolge ihrer Nummern und sind so sparsam wie die übrigen', () => {
    const own = morningSolids(), all = zoneGeometries(), shots = shotGeometries(); expect(Object.values(ZONE_SOLID)).toEqual(all.map((_, i) => i)); expect(Object.values(SHOT)).toEqual(shots.map((_, i) => i)); expect(ZONE_SOLID.sail).toBe(all.length - own.length); expect(SHOT.crow).toBe(shots.length - morningShots().length);
    own.forEach((g, i) => { const p = g.getAttribute('position'), name = Object.keys(ZONE_SOLID)[ZONE_SOLID.sail + i]!; for (let k = 0; k < p.count; k++) if (!Number.isFinite(p.getX(k) + p.getY(k) + p.getZ(k))) throw new Error(name); expect(tris(g), name).toBeGreaterThan(20); expect(tris(g), name).toBeLessThan(760); }); for (const g of morningShots()) expect(g.tris).toBeLessThan(1000);
  });
  it('Bodenbilder schließen lückenlos an die der Jagd an und kommen alle im Shader vor', () => { const n = Object.keys(HUNT_ART).length; expect(Object.values(MORN_ART)).toEqual(Object.values(MORN_ART).map((_, i) => n + i)); const body = GROUND_FRAG.slice(GROUND_FRAG.indexOf('void sMorn')), used = Object.keys(MORN_ART).filter((k) => body.includes(`n${k[0]!.toUpperCase()}${k.slice(1)}(v)`)); expect(used).toEqual(Object.keys(MORN_ART)); });
  it('der Schweif der Geschosse kennt höchstens 32 Farbreihen', () => { for (const p of ['linen', 'plum', 'wax', 'straw', 'brass', 'sorrow'] as const) { expect(palIndex(p)).toBeGreaterThan(8); expect(palIndex(p)).toBeLessThan(32); } });
});
describe('Ablauf', () => {
  it('jede Fläche zeigt Ansage, Einschlag und Ausklang und räumt danach auf', () => {
    for (const look of ZONES) {
      const t = stage(), m = createZones(t.kit), z = zone(7, look), end = z.life > 1e5 ? 3 : z.arm + z.life; let most = 0, drawn = 0; const P = SolidBatch.prototype, put = P.put, over = P.end; P.put = function (...a) { drawn++; put.apply(this, a); }; P.end = function () { most = Math.max(most, this.count); expect(this.dropped, look).toBe(0); over.call(this); };
      try { for (let i = 0; i < (end + 2) * 60; i++) { z.t += 1 / 60; t.s.state.tick++; t.s.state.zones = z.t <= end ? [z] : []; m.update!(1 / 60, t.s, t.cam); if (i === Math.floor((end + 1.7) * 60)) drawn = -1e6; } } finally { P.put = put; P.end = over; }
      expect(drawn, `${look} räumt nicht auf`).toBe(-1e6); expect(most, `${look}: Körper`).toBeLessThan(45); if (!['dust', 'grief'].includes(namedLook(look)!.morn!)) expect(most, look).toBeGreaterThan(0); expect(t.count.emit / Math.max(1, end), `${look}: Teilchen je Sekunde`).toBeLessThan(90); expect(t.count.debris, look).toBeLessThan(60);
    }
  });
  it('der schlimmste Augenblick beider Bosse passt in den Vorrat', () => {
    const worst: Record<string, string[]> = { weaver: [...Array(4).fill('floor_thread'), ...Array(4).fill('thread_snap'), 'falling_cloth', 'falling_cloth', 'falling_cloth', 'cloth_gust', 'shade_falling'], steward: ['black_candles', 'curtain_pull', 'curtain_snap', ...Array(6).fill('wax_run'), 'wax_drop', 'wax_drop', 'shade_cloth', 'shade_cloth'] };
    for (const [who, list] of Object.entries(worst)) { const t = stage(), m = createZones(t.kit), zs = list.map((l, i) => zone(i * 3 + 7, l, (i % 4) * 5 - 8, Math.floor(i / 4) * 5 - 5)); let lost = 0; const P = SolidBatch.prototype, over = P.end; P.end = function () { lost += this.dropped; over.call(this); }; try { for (let i = 0; i < 240; i++) { for (const z of zs) z.t += 1 / 60; t.s.state.tick++; t.s.state.zones = zs.filter((z) => z.t <= z.arm + z.life); m.update!(1 / 60, t.s, t.cam); } } finally { P.end = over; } expect(lost, who).toBe(0); }
  });
  it('Fäden hängen im Tageslicht schlaff und sind sonst gespannt', () => {
    const t = stage(), m = createZones(t.kit), z = zone(7, 'floor_thread'), day = { ...zone(8, 'curtain_pull'), look: 'daylight_pool', team: 'heroes', tags: ['mark', 'daylight'], shape: C(6), life: 1e6 } as Zone; z.rot = 0; z.z = -12; z.t = day.t = 2; const kinds = new Map<number, number>(), P = SolidBatch.prototype, put = P.put; P.put = function (...a) { kinds.set(a[0], (kinds.get(a[0]) ?? 0) + 1); put.apply(this, a); };
    try { t.s.state.zones = [z, day]; m.update!(1 / 60, t.s, t.cam); expect(kinds.get(ZONE_SOLID.slack)).toBe(4); expect(kinds.get(ZONE_SOLID.thread)).toBe(4); kinds.clear(); t.s.state.zones = [z]; m.update!(1 / 60, t.s, t.cam); expect(kinds.get(ZONE_SOLID.slack)).toBeUndefined(); expect(kinds.get(ZONE_SOLID.thread)).toBe(8); } finally { P.put = put; }
  });
  it('je heller der Raum, desto weniger Kerzen brennen', () => { const lit = (progress: number) => { const t = stage(), m = createZones(t.kit), z = zone(7, 'black_candles'); z.progress = progress; t.s.state.zones = [z]; for (let i = 0; i < 30; i++) { z.t += 1 / 60; m.update!(1 / 60, t.s, t.cam); } const ups = t.scene.children.filter((o) => (o as THREE.Mesh).geometry?.attributes.iSz)[0] as THREE.Mesh; return (ups.geometry as THREE.InstancedBufferGeometry).instanceCount; }; expect([1, 0.75, 0.5, 0.125, 0].map(lit)).toEqual([6, 5, 3, 1, 0]); });
  it('jeder Effekt zeigt etwas und sprengt den Vorrat nicht', () => {
    for (const fx of [...FX, ...SHOTS.map((s) => `impact_${s}`)]) { const t = stage(), m = createEventFx(t.kit); m.update!(0.016, t.s, t.cam); m.handle!({ type: 'fx', fx, x: 0, z: 0, r: fx === 'steward_kneels' || fx === 'bell_ring' ? 9 : 3, element: 'physical', dir: 0.4, ...(fx === 'cover_closed' || fx === 'keys_thrown' ? { x2: 6, z2: 3 } : {}) } as SimEvent, t.s); for (let i = 0; i < 120; i++) m.update!(1 / 60, t.s, t.cam); const all = t.count.emit + t.count.debris; expect(all, fx).toBeGreaterThan(4); expect(t.count.emit, fx).toBeLessThan(130); expect(t.count.debris, fx).toBeLessThan(75); expect(t.count.decal, fx).toBeLessThan(20); expect(t.kit.forms.count, fx).toBeLessThan(30); }
  });
  it('wer sich im Licht hinlegt, zerfällt nicht: der Tod dort bleibt still, daneben nicht', () => {
    const run = (x: number, rest: boolean) => { const t = stage(), m = createEventFx(t.kit); for (let i = 0; i < 200; i++) m.update!(0.016, t.s, t.cam); if (rest) m.handle!({ type: 'fx', fx: 'laid_to_rest', x: 0, z: 0, r: 1.6, element: 'spirit' } as SimEvent, t.s); const n = t.count.emit; m.handle!({ type: 'death', actorId: 4, killerId: 9, defId: 'veil_walker', x, z: 0, boss: false, elite: false } as unknown as SimEvent, t.s); return t.count.emit - n; };
    expect(run(20, false)).toBeGreaterThan(8); expect(run(0, true)).toBe(0); expect(run(5, true)).toBeGreaterThan(8);
  });
  it('das Schiffchen zieht einen Faden zu seiner Besitzerin, die Krähe schlägt mit den Flügeln', () => {
    const t = stage(), m = createProjectiles(t.kit), shot = (id: number, look: string) => ({ id, look, element: 'physical', team: 'foes', ownerId: 1, x: id, z: 3, px: id, pz: 3, y: 1.1, dir: 0, speed: 9, radius: 0.4, t: 0, life: 2 }), kinds = new Set<number>(), P = SolidBatch.prototype, put = P.put; t.s.state.projectiles = [shot(3, 'weaving_shuttle'), shot(4, 'crow')] as never; P.put = function (...a) { kinds.add(a[0]); put.apply(this, a); };
    try { m.update!(1 / 60, t.s, t.cam); expect(t.count.link).toBe(2); for (let i = 0; i < 30; i++) m.update!(1 / 60, t.s, t.cam); } finally { P.put = put; } expect([...kinds].sort((a, b) => a - b)).toEqual([SHOT.crow, SHOT.crowmid, SHOT.crowup, SHOT.shuttle]);
  });
});
