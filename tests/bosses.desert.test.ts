/** Wüste am Leuchtturm: Jede Fläche, jedes Geschoss, jedes Ereignis des Effektblatts wird gezeichnet, passt zur Trefferfläche und räumt auf; was nur anzeigt, trägt kein Rot. Dazu Auftritt, Phasen und Ende von Kasimir und Nesrin. */
import './packs.all';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { BossId, EnemyId } from '../src/contracts/ids';
import type { Actor, Shape, SimEvent, Zone } from '../src/contracts/sim';
import { LIGHT } from '../src/data/stages';
import { createFx } from '../src/render/fx';
import { hasShotLook } from '../src/render/fx/projectiles';
import { CAST_E } from '../src/render/fx/recipes/bossesE';
import { LIGHT_FX } from '../src/render/fx/recipes/light';
import { LIGHT_FOE_FX } from '../src/render/fx/recipes/lightFoes';
import { hasRecipe } from '../src/render/fx/recipes/named';
import { FxPool } from '../src/render/fx/pool';
import { isSafe } from '../src/render/fx/telegraphs';
import { InstMesh, SolidBatch } from '../src/render/fx/zonesGl';
import { GROUND_STYLE } from '../src/render/fx/zonesGround';
import { LIGHT_ART } from '../src/render/fx/zonesLightGround';
import { hasZoneLook, namedLook } from '../src/render/fx/zonesLooks';
import { ZONE_SOLID, zoneGeometries } from '../src/render/fx/zonesModels';
import { SHOT, shotGeometries } from '../src/render/fx/projectilesModels';
import { createWorldUniforms } from '../src/render/core/world';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { Enemies } from '../src/sim/registry';
import { setBeam } from '../src/sim/world/beam';
import { arenaWorld, drive, hero } from './ai.bot';

/** Namen aus den Tabellen des Arbeitsblatts: So fällt auf, wenn Blatt und Bild auseinanderlaufen */
const sheet = readFileSync('docs/LEUCHTTURM-EFFEKTE.md', 'utf8').split('\n'), LOOKS: string[] = [], FXS: string[] = []; { let head = ''; for (const l of sheet) { if (/^\| (look|fx|kind|Export|Gegner) \|/.test(l)) head = l.split('|')[1]!.trim(); else if (!l.startsWith('|')) head = ''; const m = /^\| `([a-z_0-9]+)` \|/.exec(l); if (m && head === 'look') LOOKS.push(m[1]!); if (m && head === 'fx') FXS.push(m[1]!); if (l.startsWith('**fx**') || l.startsWith('fx:')) for (const q of l.replace(/\([^)]*\)/g, '').matchAll(/`([a-z]+_[a-z_]+)`/g)) FXS.push(q[1]!); } }
const SHOTS = ['link_hook', 'mirror_disc'], CALM = ['shell_open', 'oil_puddle', 'jar_glow', 'jar_shard', 'tower_sweep', 'mirror_ray', 'open_lens', 'mirror_shade', 'hand_mirror'];
/** zeichnet das Weltmaterial (environment/beam.ts) */ const WORLD = ['mirror_ray', 'open_lens', 'mirror_shade'];
const circle = (r: number): Shape => ({ k: 'circle', r }), RINGS: Record<string, Shape> = { wake_ring: { k: 'ring', r: 5, inner: 0.5 }, hook_ring: { k: 'ring', r: 6.2, inner: 4.4 } }, RECTS: Record<string, [number, number]> = { prism_ray: [11, 1.3], mirror_glare: [9, 2.4], jar_beam: [12, 1.4], shard_line: [9, 1.3], wreath_ray: [16, 1.5], mirror_ray: [9, 2], hand_mirror: [12, 2] };
const shapeOf = (l: string): Shape => RINGS[l] ?? (RECTS[l] ? { k: 'rect', l: RECTS[l]![0], w: RECTS[l]![1] } : circle({ shell_open: 1.1, moth_dust: 2.2, oil_puddle: 2.2, oil_fire: 2.2, grave_crack: 1, jar_glow: 1.6, jar_shard: 0.7, open_lens: 13, dawn_flash: 13, mirror_shade: 2.7 }[l] ?? 1.9)), LASTING: Record<string, number> = { moth_dust: 3, oil_fire: 5, jar_beam: 2.6 };
const zone = (look: string, o: Partial<Zone> = {}): Zone => ({ id: 7, look, element: 'physical', team: /^(hand_mirror|mirror_ray)$/.test(look) ? 'heroes' : 'foes', ownerId: 0, x: 0, z: 0, rot: 0.6, shape: shapeOf(look), t: 0, arm: CALM.includes(look) ? 0 : 0.8, life: CALM.includes(look) ? 5 : LASTING[look] ?? 0.2, followId: 0, tags: look === 'hand_mirror' ? ['light'] : CALM.includes(look) ? ['mark'] : ['aoe'], mem: {}, ...(/^(jar_|tower_sweep|mirror_ray|open_lens)/.test(look) && look !== 'jar_beam' ? { progress: 0.5 } : {}), ...o }) as Zone;

interface Draw { kind: 'solid' | 'upright' | 'ground' | 'warn' | 'pool'; x: number; z: number; /** Bodenbild: Stil, feindlich, Fortschritt, Bild */ style?: number; foe?: number; level?: number; art?: number; which?: number; red?: number; fill?: number; pal?: number }
/** alle Effektmodule auf leerer Szene; jeder Eintrag eines Bildes wird mitgeschrieben */
function rig() {
  const noop = () => {}, tex = { texture: new THREE.Texture() }, scene = new THREE.Scene(), fx = createFx({ scene, u: createWorldUniforms(), q: qualityFor('medium'), tex: { sprites: tex, detail: tex }, heightAt: () => 0, figure: () => undefined, shake: noop, kick: noop, flash: noop, shock: noop, hitstop: noop, lights: { hold: noop, flash: noop, skip: 0 } } as never), cam = new THREE.PerspectiveCamera(), state = { spec: { regionId: 'lightsands' }, zones: [] as Zone[], actors: [] as object[], projectiles: [] as object[], interactables: [] as object[], pickups: [], loot: [], tick: 0, run: {} as Record<string, unknown> }, s = { state, map: { props: [] }, localId: 1, alpha: 1 } as never, seen: Draw[] = []; let lost = 0, bad = 0, calls = 0;
  const SP = SolidBatch.prototype, IP = InstMesh.prototype, { put, end } = SP, iEnd = IP.end, flush = FxPool.prototype.next;
  SP.put = function (...a) { for (let i = 0; i < 7; i++) if (!Number.isFinite(a[i] as number)) bad++; if (a[7] > 0.001) seen.push({ kind: 'solid', x: a[1], z: a[3], which: a[0] }); put.apply(this, a); }; SP.end = function () { lost += this.dropped; end.call(this); };
  IP.end = function () { const d = this.data, st = d.length / this.cap; for (let i = 0; i < this.n; i++) { const o = i * st; for (let k = 0; k < st; k++) if (!Number.isFinite(d[o + k])) bad++; if (this.mesh.renderOrder === 2) seen.push({ kind: 'ground', x: d[o]!, z: d[o + 2]!, foe: d[o + 10], level: d[o + 11], style: d[o + 12], pal: d[o + 13], art: Math.floor(d[o + 14]!) }); else if (this.mesh.renderOrder === 4) seen.push({ kind: 'warn', x: d[o]!, z: d[o + 2]!, red: d[o + 10], fill: d[o + 8] }); else if (this.mesh.renderOrder === 7) seen.push({ kind: 'upright', x: d[o]!, z: d[o + 2]! }); } iEnd.call(this); };
  FxPool.prototype.next = function (...a) { calls++; return flush.apply(this, a); };
  return { state, seen, send: (e: object) => fx.handle(e as SimEvent, s), get lost() { return lost; }, get bad() { return bad; }, get calls() { return calls; }, zero() { seen.length = 0; calls = 0; }, meshes: () => scene.children.length,
    step(sec: number, dt = 1 / 30, each?: () => void) { for (let t = 0; t < sec - 1e-6; t += dt) { state.tick += 2; seen.length = 0; for (const z of state.zones) z.t += dt; state.zones = state.zones.filter((z) => z.t < z.arm + z.life); each?.(); fx.update(dt, s, cam); } },
    done() { SP.put = put; SP.end = end; IP.end = iEnd; FxPool.prototype.next = flush; fx.dispose(); } };
}
const using = <T>(fn: (r: ReturnType<typeof rig>) => T): T => { const r = rig(); try { return fn(r); } finally { r.done(); } };
const local = (z: Zone, p: { x: number; z: number }) => { const dx = p.x - z.x, dz = p.z - z.z, s = Math.sin(z.rot), c = Math.cos(z.rot); return { side: dx * c - dz * s, on: dx * s + dz * c, r: Math.hypot(dx, dz) }; };
/** Abstand eines Körpers zur Trefferfläche, 0 = darin */
const outside = (z: Zone, p: { x: number; z: number }) => { const q = local(z, p), s = z.shape; if (s.k === 'rect') return Math.max(0, Math.abs(q.side) - s.w / 2, -q.on, q.on - s.l - (s.offset ?? 0)); if (s.k === 'ring') return Math.max(0, q.r - s.r, s.inner - q.r); return Math.max(0, q.r - s.r); };

const actor = (id: number, defId: string, x: number, z: number, o: object = {}): Actor => ({ ...IDLE_ACTOR, id, kind: 'enemy', team: 'foes', defId, scale: 1.4, radius: 0.8, x, z, px: x, pz: z, statuses: [], mem: {}, ...o }) as never;
const boss = (id: BossId, o: object = {}) => actor(4, id, 0, 0, { scale: 2, facing: 0.4, pf: 0.4, boss: { id, phase: 1, phases: 3, transition: 0 }, ...o });

describe('Flächen der Wüste', () => {
  it('das Arbeitsblatt nennt 24 Flächen und 32 Ereignisse, alle haben ihren Eintrag', () => {
    expect(LOOKS.length).toBe(24); expect(FXS.length).toBe(32); expect(LOOKS.filter((l) => !hasZoneLook(l) || !namedLook(l)!.sun && !WORLD.includes(l))).toEqual([]); expect(SHOTS.filter((l) => !hasShotLook(l))).toEqual([]); expect(FXS.filter((f) => !LIGHT_FOE_FX[f] && !LIGHT_FX[f] || !hasRecipe(f))).toEqual([]);
    const forms = LOOKS.map((l) => namedLook(l)!.sun).filter(Boolean); expect(new Set(forms).size).toBe(forms.length); expect(CALM.filter((l) => !namedLook(l)!.calm)).toEqual([]); expect(LOOKS.filter((l) => !CALM.includes(l) && (namedLook(l)!.calm || namedLook(l)!.still))).toEqual([]);
  });
  it('jede Modellnummer zeigt auf ein eigenes Netz, keines ist schwer', () => { for (const [ids, geos, from] of [[ZONE_SOLID, zoneGeometries(), ZONE_SOLID.disc], [SHOT, shotGeometries(), SHOT.linkhook]] as const) { expect(geos.length).toBe(Object.keys(ids).length); expect(Object.values(ids)).toEqual(geos.map((_, i) => i)); for (const [k, i] of Object.entries(ids)) if (i >= from) { const n = geos[i]!.index!.count / 3; expect(n, k).toBeGreaterThan(8); expect(n, k).toBeLessThan(1600); } } });
  for (const look of LOOKS) it(`${look}: gezeichnet, an der Trefferfläche, danach weg`, () => using((r) => {
    const z = zone(look, look === 'oil_splash' ? { ownerId: 5 } : {}), calm = CALM.includes(look), shown = !WORLD.includes(look) && look !== 'dawn_flash'; if (look === 'oil_splash') r.state.actors.push(actor(5, 'oil_carrier', -4, 0)); r.step(0.2); const meshes = r.meshes(); r.state.zones.push(z);
    if (!calm) { r.zero(); r.step(z.arm - 0.1); expect(r.seen.filter((d) => d.kind === 'warn' && Math.hypot(d.x - z.x, d.z - z.z) < 0.01).length, 'Warnfläche').toBe(1); if (look !== 'light_drop') expect(r.seen.filter((d) => d.kind === 'solid' || d.kind === 'upright').length + r.calls, 'man sieht, woher es kommt').toBeGreaterThan(0); } else { r.step(0.5); expect(r.seen.filter((d) => d.kind === 'warn' && d.red! > -2.5)).toEqual([]); expect(r.seen.filter((d) => d.kind === 'ground' && d.foe)).toEqual([]); }
    r.zero(); let bodies = 0, far = 0; r.step(0.14); for (let i = 0; i < 12; i++) { const l = r.seen.filter((d) => d.kind !== 'warn'); bodies += l.length; for (const d of l) if (d.kind === 'solid' || d.kind === 'upright') far = Math.max(far, outside(z, d)); r.step(1 / 30); } if (shown) expect(bodies + r.calls, 'gezeichnet').toBeGreaterThan(3); expect(far, 'Körper bleiben an der Fläche').toBeLessThan(1.1);
    r.state.zones.length = 0; r.step(1.6); expect(r.seen.filter((d) => d.kind !== 'pool')).toEqual([]); expect([r.bad, r.lost]).toEqual([0, 0]); expect(r.meshes(), 'kein eigener Zeichenaufruf').toBe(meshes);
  }));
});

describe('Lesbarkeit der Regeln', () => {
  const art = (r: ReturnType<typeof rig>, k: keyof typeof LIGHT_ART) => r.seen.filter((d) => d.kind === 'ground' && d.style === GROUND_STYLE.light && d.art === LIGHT_ART[k]);
  it('Lichtbahnen der Gegner künden sich rot an und behalten den roten Saum; der Handspiegel trägt nie Rot und gilt nicht als Schutz', () => using((r) => {
    const z = zone('jar_beam'), h = zone('hand_mirror', { id: 8, x: 9, tags: ['light'] }); r.state.zones.push(z, h); r.step(0.5); expect(r.seen.filter((d) => d.kind === 'warn').map((d) => d.x)).toEqual([0]); r.step(0.6); expect(art(r, 'lane')[0]!.foe).toBe(1); expect(art(r, 'hand')[0]!.foe).toBe(0); expect(isSafe(h)).toBe(false); expect(isSafe(zone('lone_light', { team: 'heroes', tags: ['light'] }))).toBe(true);
  }));
  it('Schutzschatten: eigenes Zeichen, liegt zuoberst und deckt die Warnschraffur des vollen Lichts zu', () => using((r) => {
    const v = [3, -3].map((x, i) => zone('mirror_shade', { id: 20 + i, x, tags: ['mark', 'shade'] })); r.state.zones.push(...v); r.step(0.4); expect(r.seen.filter((d) => d.kind === 'warn').map((d) => [d.x, d.red, d.fill])).toEqual([[3, -3, 0], [-3, -3, 0]]);
    r.state.zones.push(zone('dawn_flash', { arm: 1, tags: ['global'] })); r.step(0.6); const w = r.seen.filter((d) => d.kind === 'warn'); expect(w.map((d) => d.red)).toEqual([-1, -3, -3]); expect(w.slice(1).every((d) => d.fill === 1)).toBe(true); r.step(0.5); expect(r.seen.filter((d) => d.kind === 'warn').at(-1)!.red).toBe(-3);
  }));
  it('gebrochenes Licht: drei Bahnen, drei Farbstiche; Gefäß, Scherben und Panzer zeigen ihren Stand', () => using((r) => {
    for (const i of [6, 7, 8]) r.state.zones.push(zone('prism_ray', { id: i, rot: i })); r.step(0.9); expect(new Set(art(r, 'prism').map((d) => d.pal)).size).toBe(3); r.state.zones = [zone('jar_glow', { id: 1, progress: 0.65 }), zone('jar_shard', { id: 2, progress: 1 }), zone('shell_open', { id: 3, life: 4 })]; r.step(1); expect(art(r, 'gauge')[0]!.level).toBeCloseTo(0.65, 5); expect(art(r, 'glimmer')[0]!.level).toBe(1); expect(art(r, 'shell')[0]!.level!).toBeCloseTo(0.75, 1); expect(r.seen.filter((d) => d.kind === 'ground' && d.foe)).toEqual([]);
  }));
  it('die Kette aus Licht geht lückenlos von Scherbe zu Scherbe', () => using((r) => { const z = zone('shard_line'); r.state.zones.push(z); r.step(0.9); const l = r.seen.filter((d) => d.kind === 'solid' && d.which === ZONE_SOLID.beamlink).map((d) => local(z, d)).sort((a, b) => a.on - b.on); expect(l[0]!.on).toBeLessThan(0.6); expect(l.at(-1)!.on).toBeGreaterThan(8.4); for (let i = 1; i < l.length; i++) expect(l[i]!.on - l[i - 1]!.on).toBeLessThan(0.72); }));
  it('volles Licht: In den Schatten steht kein Strahl', () => using((r) => { r.state.zones.push(zone('mirror_shade', { x: 4, z: 2, shape: circle(3.4), tags: ['mark', 'shade'] })); r.step(0.1); r.zero(); const rays: number[] = [], kit = { pillar: (x: number, z: number) => rays.push(Math.hypot(x - 4, z - 2)), emit() {}, lance() {}, decal() {}, ctx: { shock() {} } }; LIGHT_FOE_FX.dawn_burst!({ k: kit, s: { state: r.state }, light() {}, flash() {} } as never, { type: 'fx', fx: 'dawn_burst', x: 0, z: 0, r: 11, element: 'fire' }); expect(rays.length).toBeGreaterThan(18); expect(Math.min(...rays)).toBeGreaterThan(3.6); r.send({ type: 'fx', fx: 'dawn_burst', x: 0, z: 0, r: 11, element: 'fire' }); r.step(0.3); expect(r.calls).toBeGreaterThan(40); expect(r.bad).toBe(0); }));
});

describe('Geschosse und Ereignisse der Wüste', () => {
  for (const look of SHOTS) it(`${look} fliegt als eigener Körper und schlägt ein`, () => using((r) => { r.state.actors.push(boss('chain_marshal')); const p = { id: 3, look, element: 'physical', team: 'foes', ownerId: 4, x: 0, z: 0, px: 0, pz: 0, y: 1.1, dir: 0.4, speed: 12, radius: 0.4, mem: {} }; r.state.projectiles.push(p); const b = new Set<number>(); for (let i = 0; i < 8; i++) { p.px = p.x; p.pz = p.z; p.x += 0.2; r.step(1 / 30); for (const d of r.seen) if (d.kind === 'solid') { b.add(d.which!); expect(Math.hypot(d.x - p.x, d.z - p.z)).toBeLessThan(0.01); } } expect([...b]).toEqual([look === 'link_hook' ? SHOT.linkhook : SHOT.disc]); r.state.projectiles.length = 0; r.zero(); r.send({ type: 'fx', fx: `impact_${look}`, x: 1, z: 0, r: 0.5, dir: 0.4, element: 'physical' }); r.step(0.5); expect(r.calls).toBeGreaterThan(2); expect(r.seen).toEqual([]); expect(r.bad).toBe(0); }));
  for (const fx of FXS) it(`${fx} zeichnet und räumt auf`, () => using((r) => { r.state.actors.push(boss(/jar|marshal|link/.test(fx) ? 'chain_marshal' : 'light_keeper'), actor(1, 'guardian', 3, 4, { kind: 'player', team: 'heroes', scale: 1 })); Object.assign(r.state.run, { beam: { x: -20, z: -20, a: 0.8, w: 0, held: 0 } }); r.step(0.1); r.zero(); r.send({ type: 'fx', fx, x: 0, z: 0, x2: 3, z2: 4, r: 3, dir: 0.7, element: 'physical' }); r.step(1); expect(r.calls, fx).toBeGreaterThan(2); r.step(7); expect(r.seen).toEqual([]); expect([r.bad, r.lost]).toEqual([0, 0]); }));
  it('Lichttropfen landen mit ihrer Fläche', () => using((r) => { r.state.zones.push(zone('light_drop', { x: 3, z: 4, arm: 0.7 })); r.send({ type: 'fx', fx: 'jar_spill', x: 0, z: 0, x2: 3, z2: 4, r: 0.6, element: 'fire' }); r.step(0.64); const b = r.seen.filter((d) => d.kind === 'solid' && d.which === SHOT.blob); expect(b.length).toBe(1); expect(Math.hypot(b[0]!.x - 3, b[0]!.z - 4)).toBeLessThan(0.9); }));
});

describe('Kasimir und Nesrin', () => {
  it('jede ihrer Fähigkeiten holt aus und löst aus', () => {
    const all = (['chain_marshal', 'light_keeper'] as const).flatMap((id) => Enemies.get(id).abilities.map((q) => [id, q] as const)); expect(all.filter(([, q]) => !CAST_E[q])).toEqual([]); expect(Object.keys(CAST_E).length).toBe(all.length);
    for (const [id, q] of all) using((r) => { const a = boss(id); r.state.actors.push(a); r.state.zones.push(zone('jar_shard', { ownerId: 4, x: 3 })); const act = { id: q, phase: 'windup', t: 0, windup: 1, active: 0.4, recover: 0.6, aim: 0.4, aimX: 1, aimZ: 3, targetId: 0, hit: 0 }; Object.assign(a, { action: act }); r.step(0.1); r.zero(); const run = (s: number) => r.step(s, 1 / 30, () => { act.t += 1 / 30; act.phase = act.t < 1 ? 'windup' : act.t < 1.4 ? 'active' : 'recover'; }); r.send({ type: 'cast', actorId: 4, ability: q, phase: 'windup' }); run(1); expect(r.calls, q).toBeGreaterThan(3); r.zero(); r.send({ type: 'cast', actorId: 4, ability: q, phase: 'active' }); run(0.5); if (!/_call|_moths/.test(q)) expect(r.calls, q).toBeGreaterThan(1); expect([r.bad, r.lost], q).toEqual([0, 0]); });
  });
  for (const id of ['chain_marshal', 'light_keeper'] as const) it(`${id}: Auftritt, Phasenwechsel und Taumeln sind eigene Bilder und klingen aus`, () => { for (const e of [{ type: 'bossIntro', actorId: 4, bossId: id }, { type: 'bossPhase', actorId: 4, bossId: id, phase: 2 }, { type: 'bossPhase', actorId: 4, bossId: id, phase: 3 }, { type: 'stagger', actorId: 4 }]) using((r) => { r.state.actors.push(boss(id)); Object.assign(r.state.run, { beam: { x: -20, z: -20, a: 0.8, w: 0, held: 0 } }); r.step(0.1); r.zero(); r.send(e); r.step(2.2); expect(r.calls, e.type).toBeGreaterThan(8); r.step(5); expect(r.seen.filter((d) => d.kind !== 'pool')).toEqual([]); expect([r.bad, r.lost]).toEqual([0, 0]); }); });
  it('Ende: Kasimirs Kette fällt in den Sand; Nesrin zerfällt nicht, ihr Licht legt sich', () => {
    using((r) => { r.state.actors.push(boss('chain_marshal')); r.step(0.1); r.zero(); r.send({ type: 'death', actorId: 4, killerId: 1, kind: 'enemy', defId: 'chain_marshal', x: 0, z: 0, elite: false, boss: true }); let rings = 0; r.step(1.6, 1 / 30, () => { rings = Math.max(rings, r.seen.filter((d) => d.which === ZONE_SOLID.ring).length); }); r.step(0.1); rings = Math.max(rings, r.seen.filter((d) => d.kind === 'solid' && d.which === ZONE_SOLID.ring).length); expect(rings).toBeGreaterThan(8); expect(r.calls).toBeGreaterThan(10); r.step(6); expect(r.seen).toEqual([]); });
    using((r) => { r.state.actors.push(boss('light_keeper')); r.step(0.1); r.zero(); r.send({ type: 'death', actorId: 4, killerId: 1, kind: 'enemy', defId: 'light_keeper', x: 0, z: 0, elite: false, boss: true }); r.send({ type: 'bossDown', bossId: 'light_keeper' }); r.step(0.5); expect(r.calls).toBe(0); r.send({ type: 'fx', fx: 'blindfold_off', x: 0, z: 0, r: 2, element: 'spirit' }); let solid = 0; r.step(5, 1 / 30, () => { solid += r.seen.length; }); expect(solid, 'keine Trümmer').toBe(0); expect(r.calls).toBeGreaterThan(10); });
  });
});

describe('Echte Kämpfe mit allen Effektmodulen', () => {
  const seen = new Set<string>();
  const play = (ids: EnemyId[], n: number, sec: number, phase = 1) => using((r) => {
    const main = ids[0]!, w = arenaWorld({ region: 'lightsands', seed: 5 + n, r: main === 'light_keeper' ? 17 : 12 }), team = (['guardian', 'arcanist', 'shade', 'soulcaller'] as const).slice(0, n).map((c) => hero(w, c, LIGHT.level)); for (const h of team) h.stats.maxHp = h.hp = 1e7; const c = w.map.arena!; if (main !== 'light_keeper') setBeam(w, { x: c.x - 30, z: c.z - 30, a: Math.PI / 4, w: 0 });
    ids.forEach((id, i) => { const b = w.spawnEnemy(id, c.x + (i ? 5 * Math.sin(i * 0.9) : 0), c.z - 4 + (i ? 5 * Math.cos(i * 0.9) : 0), { level: LIGHT.level, roomId: 0 }); b.mem.alert = true; b.stats.maxHp *= 60; b.hp = b.stats.maxHp; if (id === 'light_keeper') w.state.run.bossId = b.id; });
    const fxs = new Set<string>(), looks = new Set<string>(), head = w.state.actors.find((a) => a.defId === main)!, cut = main === 'light_keeper' ? [0.67, 0.35] : [0.48]; for (let t = 0; t < sec; t += 1 / 60) { cut.slice(0, phase - 1).forEach((q, i) => { if (Math.abs(t - 4 - i * 5) < 0.009) head.hp = head.stats.maxHp * q; });  team.forEach((h, i) => drive(w, h, { seed: i })); w.step(); for (const e of w.drain()) { if (e.type === 'fx') fxs.add(e.fx); r.send(e); } for (const z of w.state.zones) looks.add(z.look); for (const p of w.state.projectiles) looks.add(p.look); if (w.state.tick % 2) { Object.assign(r.state, { zones: w.state.zones.map((z) => ({ ...z, t: z.t - 1 / 30 })), actors: w.state.actors, projectiles: w.state.projectiles, interactables: w.state.interactables, run: w.state.run }); r.step(1 / 30); } }
    for (const x of [...fxs, ...looks]) seen.add(x); expect([r.bad, r.lost], main).toEqual([0, 0]); expect([...looks].filter((l) => !hasZoneLook(l) && !hasShotLook(l))).toEqual([]); expect([...fxs].filter((f) => !hasRecipe(f))).toEqual([]);
  });
  for (const n of [2, 4]) { it(`Kasimir gegen ${n}: beide Phasen`, () => { play(['chain_marshal'], n, 30); play(['chain_marshal'], n, 26, 2); }, 90000); it(`Nesrin gegen ${n}: alle drei Phasen`, () => { play(['light_keeper'], n, 22); play(['light_keeper'], n, 30, 2); play(['light_keeper'], n, 44, 3); }, 120000); }
  it('alle sieben Gegner im Turmlicht', () => { play(['dune_walker', 'glass_beetle', 'mirror_bearer', 'oil_carrier', 'tomb_guard', 'lamp_moth', 'sand_jackal', 'sand_jackal'], 4, 40); }, 90000);
  it('im Kampf kam fast alles vor', () => { const miss = LOOKS.filter((l) => !seen.has(l)); expect(miss.length, miss.join()).toBeLessThan(4); });
});
