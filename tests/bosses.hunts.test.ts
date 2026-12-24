/** Hauptleute, Soldaten und Jagdgerüst: jede Fläche, jedes Geschoss, jedes Ereignis wird gezeichnet, passt zur Trefferfläche, räumt auf; was nur anzeigt, trägt kein Rot. */
import './packs.all';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import { CAPTAIN_IDS, SOLDIER_IDS, type CaptainId } from '../src/contracts/ids';
import type { Shape, SimEvent, Zone } from '../src/contracts/sim';
import { BEAT, GAP } from '../src/data/bosses/cap_drummer';
import { CAPTAINS } from '../src/data/hunts/captains';
import { createFx } from '../src/render/fx';
import { hasShotLook } from '../src/render/fx/projectiles';
import { HUNT_FX } from '../src/render/fx/recipes/hunts';
import { hasRecipe } from '../src/render/fx/recipes/named';
import { FxPool } from '../src/render/fx/pool';
import { InstMesh, SolidBatch } from '../src/render/fx/zonesGl';
import { GROUND_STYLE } from '../src/render/fx/zonesGround';
import { FRONT_RUN } from '../src/render/fx/zonesHunts';
import { HUNT_ART } from '../src/render/fx/zonesHuntsGround';
import { hasZoneLook, namedLook } from '../src/render/fx/zonesLooks';
import { ZONE_SOLID, zoneGeometries } from '../src/render/fx/zonesModels';
import { SHOT, shotGeometries } from '../src/render/fx/projectilesModels';
import { createWorldUniforms } from '../src/render/core/world';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { arenaWorld, drive, hero } from './ai.bot';

/** Namen aus den Tabellen des Arbeitsblatts: So fällt auf, wenn Blatt und Bild auseinanderlaufen */
const sheet = readFileSync('docs/JAGDBRETT-EFFEKTE.md', 'utf8'), table = (head: RegExp) => { const out = new Set<string>(); let on = false; for (const l of sheet.split('\n')) { if (/^\*\*|^## /.test(l)) on = head.test(l); if (!on) continue; for (const m of (l.startsWith('|') ? l.split('|')[1]! : l.startsWith('**') ? l : '').matchAll(/`([a-z_0-9]+)`/g)) out.add(m[1]!); } for (const x of ['look', 'mark', 'impact_', 'ownerId']) out.delete(x); return [...out].filter((n) => !n.startsWith('impact_')); };
const LOOKS = table(/^\*\*Zonen/), SHOTS = table(/^\*\*Geschosse/), FXS = [...table(/^\*\*fx/), 'track_read', 'captain_flee', 'chain_link'];
const CALM = ['drum_circle', 'field_dressing', 'fetch_mark', 'banner_circle', 'kettle_count', 'flask_glow', 'powder_barrel', 'fuse_line', 'shackle_chain', 'chain_peg', 'gabion', 'bolt_rack', 'reload_crank', 'true_shadow', 'fur_light', 'fur_heavy', 'fur_ability', 'fur_bare'];
/** Trefferformen wie in der Simulation */
const circle = (r: number): Shape => ({ k: 'circle', r }), RINGS: Record<string, Shape> = { banner_ring: { k: 'ring', r: 7.5, inner: 5.1 }, rust_ring: { k: 'ring', r: 6.4, inner: 4.6 }, snow_ring: { k: 'ring', r: 6.2, inner: 4.4 }, shard_wave: { k: 'ring', r: 6.7, inner: 5 }, cane_back: { k: 'cone', r: 4.4, arc: 2.4 }, kettle_wave: { k: 'cone', r: 11, arc: Math.PI * 2 - GAP[0] } };
const RECTS: Record<string, [number, number]> = { stakes: [4.8, 0.9], cobble_burst: [0.8, 1.6], march_step: [0.8, 1.7], bow_wave: [0.8, 2], wet_lane: [12, 2.8], fuse_line: [7, 0.4], shackle_chain: [6, 0.3], chain_lash: [8.5, 1.9], sniper_line: [9, 0.7] };
const shapeOf = (l: string): Shape => RINGS[l] ?? (RECTS[l] ? { k: 'rect', l: RECTS[l]![0], w: RECTS[l]![1] } : circle({ drum_circle: 7.5, banner_circle: 6.5, fetch_mark: 1.2, chain_peg: 0.4, powder_barrel: 0.6, gabion: 0.9 }[l] ?? 2));
const LASTING: Record<string, number> = { stakes: 8, wet_lane: 5, ether_cloud: 4, caltrops: 6, kettle_wave: 12.1 / 9 };
const zone = (look: string, o: Partial<Zone> = {}): Zone => ({ id: 7, look, element: 'physical', team: look === 'gabion' ? 'heroes' : 'foes', ownerId: 0, x: 0, z: 0, rot: 0.6, shape: shapeOf(look), t: 0, arm: look === 'fuse_line' ? 1.2 : CALM.includes(look) ? 0 : 0.8, life: CALM.includes(look) ? 5 : LASTING[look] ?? 0.2, followId: 0, tags: CALM.includes(look) ? ['aoe', 'mark'] : ['aoe'], mem: {}, ...o }) as Zone;

interface Draw { kind: 'solid' | 'upright' | 'ground' | 'warn' | 'pool'; x: number; z: number; /** Bodenbild: Stil, feindlich, Fortschritt, Bild */ style?: number; foe?: number; level?: number; art?: number; which?: number; red?: number }
/** alle Effektmodule auf leerer Szene; jeder Eintrag eines Bildes wird mitgeschrieben */
function rig() {
  const noop = () => {}, tex = { texture: new THREE.Texture() }, scene = new THREE.Scene(), fx = createFx({ scene, u: createWorldUniforms(), q: qualityFor('medium'), tex: { sprites: tex, detail: tex }, heightAt: () => 0, figure: () => undefined, shake: noop, kick: noop, flash: noop, shock: noop, hitstop: noop, lights: { hold: noop, flash: noop, skip: 0 } } as never), cam = new THREE.PerspectiveCamera(), state = { spec: { regionId: 'woods' }, zones: [] as Zone[], actors: [] as object[], projectiles: [] as object[], interactables: [], pickups: [], loot: [], tick: 0, run: {} }, s = { state, map: { props: [] }, localId: 1, alpha: 1 } as never, seen: Draw[] = []; let lost = 0, bad = 0, calls = 0;
  const SP = SolidBatch.prototype, IP = InstMesh.prototype, { put, end } = SP, iEnd = IP.end, flush = FxPool.prototype.next;
  SP.put = function (...a) { for (let i = 0; i < 7; i++) if (!Number.isFinite(a[i] as number)) bad++; if (a[7] > 0.001) seen.push({ kind: 'solid', x: a[1], z: a[3], which: a[0] }); put.apply(this, a); }; SP.end = function () { lost += this.dropped; end.call(this); };
  IP.end = function () { const d = this.data, st = d.length / this.cap; for (let i = 0; i < this.n; i++) { const o = i * st; for (let k = 0; k < st; k++) if (!Number.isFinite(d[o + k])) bad++; if (this.mesh.renderOrder === 2) seen.push({ kind: 'ground', x: d[o]!, z: d[o + 2]!, foe: d[o + 10], level: d[o + 11], style: d[o + 12], art: Math.floor(d[o + 14]!) }); else if (this.mesh.renderOrder === 4) seen.push({ kind: 'warn', x: d[o]!, z: d[o + 2]!, red: d[o + 10] }); else if (this.mesh.renderOrder === 7) seen.push({ kind: 'upright', x: d[o]!, z: d[o + 2]! }); } iEnd.call(this); };
  FxPool.prototype.next = function (...a) { calls++; return flush.apply(this, a); };
  return { state, seen, send: (e: object) => fx.handle(e as SimEvent, s), get lost() { return lost; }, get bad() { return bad; }, get calls() { return calls; }, zero() { seen.length = 0; calls = 0; }, meshes: () => scene.children.length,
    step(sec: number, dt = 1 / 30, each?: () => void) { for (let t = 0; t < sec - 1e-6; t += dt) { state.tick += 2; seen.length = 0; for (const z of state.zones) z.t += dt; state.zones = state.zones.filter((z) => z.t < z.arm + z.life); each?.(); fx.update(dt, s, cam); } },
    done() { SP.put = put; SP.end = end; IP.end = iEnd; FxPool.prototype.next = flush; fx.dispose(); } };
}
const using = <T>(fn: (r: ReturnType<typeof rig>) => T): T => { const r = rig(); try { return fn(r); } finally { r.done(); } };
const local = (z: Zone, p: { x: number; z: number }) => { const dx = p.x - z.x, dz = p.z - z.z, s = Math.sin(z.rot), c = Math.cos(z.rot); return { side: dx * c - dz * s, on: dx * s + dz * c, r: Math.hypot(dx, dz) }; };
/** Abstand eines Körpers zur Trefferfläche, 0 = darin */
const outside = (z: Zone, p: { x: number; z: number }) => { const q = local(z, p), s = z.shape; if (s.k === 'rect') return Math.max(0, Math.abs(q.side) - s.w / 2, -q.on, q.on - s.l - (s.offset ?? 0)); if (s.k === 'ring') return Math.max(0, q.r - s.r, s.inner - q.r); return Math.max(0, q.r - s.r); };

describe('Flächen der Jagd', () => {
  it('das Arbeitsblatt nennt 42 Flächen, 8 Geschosse und über 65 Ereignisse, alle haben ihren Eintrag', () => {
    expect([LOOKS.length, SHOTS.length]).toEqual([42, 8]); expect(FXS.length).toBeGreaterThan(65); expect(LOOKS.filter((l) => !hasZoneLook(l))).toEqual([]); expect(SHOTS.filter((l) => !hasShotLook(l))).toEqual([]); expect(FXS.filter((f) => !hasRecipe(f))).toEqual([]);
    const forms = LOOKS.filter((l) => !l.startsWith('fur_')).map((l) => namedLook(l)!.hunt).filter(Boolean); expect(new Set(forms).size).toBe(forms.length); expect(LOOKS.filter((l) => !namedLook(l)!.hunt)).toEqual(['barrel_ring']);
    expect(CALM.filter((l) => !LOOKS.includes(l) || !namedLook(l)!.calm || !namedLook(l)!.still)).toEqual([]); expect(LOOKS.filter((l) => !CALM.includes(l) && namedLook(l)!.still)).toEqual([]);
  });
  it('jede Modellnummer zeigt auf ein eigenes Netz, keines ist schwer', () => { for (const [ids, geos] of [[ZONE_SOLID, zoneGeometries()], [SHOT, shotGeometries()]] as const) { expect(geos.length).toBe(Object.keys(ids).length); expect(Object.values(ids)).toEqual(geos.map((_, i) => i)); for (const [k, i] of Object.entries(ids)) if (i >= (ids === ZONE_SOLID ? 28 : 20)) { const n = geos[i]!.index!.count / 3; expect(n, k).toBeGreaterThan(8); expect(n, k).toBeLessThan(1600); } } });
  for (const look of LOOKS) it(`${look}: gezeichnet, an der Trefferfläche, danach weg`, () => using((r) => {
    const z = zone(look, look.startsWith('fur') || ['kettle_count', 'bolt_rack', 'shackle_chain', 'gabion'].includes(look) ? { progress: 0.5 } : {}), calm = CALM.includes(look); r.step(0.2); const meshes = r.meshes(); r.state.zones.push(z);
    if (!calm) { r.step(z.arm - 0.1); expect(r.seen.filter((d) => d.kind === 'warn' && Math.hypot(d.x - z.x, d.z - z.z) < 0.01).length, 'Warnfläche mit Vorlauf').toBe(1); } else { r.step(0.5); expect(r.seen.filter((d) => d.kind === 'warn')).toEqual([]); expect(r.seen.filter((d) => d.kind === 'ground' && d.foe)).toEqual([]); }
    /* was nur ankündigt (Lunte, Zielfaden, Schatten des Stürzenden): Den Schlag zeichnet das Ereignis dazu */ const lead = look === 'fuse_line' || look === 'sniper_line' || look === 'belly_landing'; if (lead) { if (look !== 'sniper_line') expect(r.seen.filter((d) => d.kind === 'ground').length).toBe(1); else expect(r.calls).toBeGreaterThan(0); }
    r.zero(); let bodies = 0, far = 0; r.step(0.35, 1 / 30, undefined); for (let i = 0; i < 8; i++) { const l = r.seen.filter((d) => d.kind !== 'warn'); bodies += l.length; for (const d of l) if (d.kind === 'solid' || d.kind === 'upright') far = Math.max(far, outside(z, d)); r.step(1 / 30); } if (!lead) expect(bodies + r.calls, 'gezeichnet').toBeGreaterThan(3); expect(far, 'Körper bleiben an der Fläche').toBeLessThan(look === 'shard_wave' || look === 'kettle_roll' ? 1.4 : 1.1);
    r.state.zones.length = 0; r.step(1.6); expect(r.seen.filter((d) => d.kind !== 'pool')).toEqual([]); expect([r.bad, r.lost]).toEqual([0, 0]); expect(r.meshes(), 'kein eigener Zeichenaufruf').toBe(meshes);
  }));
});

describe('Lesbarkeit der Regeln', () => {
  const hunts = (r: ReturnType<typeof rig>, art: keyof typeof HUNT_ART) => r.seen.filter((d) => d.kind === 'ground' && d.style === GROUND_STYLE.hunt && d.art === HUNT_ART[art]);
  it('Trommelwelle: Die Lücke trägt von Anfang an ihr eigenes helles Bild, die Front läuft im Takt der Regel, kein Staub in der Lücke', () => using((r) => {
    expect(readFileSync('src/data/bosses/cap_drummer.ts', 'utf8')).toContain(`RUN = ${FRONT_RUN},`); const z = zone('kettle_wave', { arm: BEAT[0] * 2, rot: 1.1 }); r.state.zones.push(z); r.step(0.3); expect(hunts(r, 'gap').length).toBe(1); expect(hunts(r, 'front').length).toBe(0); r.step(BEAT[0] * 2 - 0.3); let n = 0;
    for (let i = 0; i < 24; i++) { r.step(1 / 30); const f = hunts(r, 'front')[0]; expect(f!.level!).toBeCloseTo((z.t - z.arm) * FRONT_RUN, 0); expect(f!.foe).toBe(0); for (const d of r.seen) if (d.kind === 'upright') { n++; const q = Math.atan2(d.x, d.z) - z.rot, off = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); expect(off).toBeLessThan((Math.PI * 2 - GAP[0]) / 2); } } expect(n).toBeGreaterThan(50);
  }));
  it('Taktzähler: Schlag und Weg zum nächsten; bleibt der Takt aus, erlischt er', () => using((r) => { const z = zone('kettle_count', { life: 99, progress: 0.25 }); r.state.zones.push(z); const lv: number[] = []; for (let k = 1; k <= 4; k++) { z.progress = k / 4; r.step(BEAT[1] / 2); lv.push(hunts(r, 'count')[0]!.level!); r.step(BEAT[1] / 2); } lv.forEach((v, i) => { expect(Math.floor(v)).toBe(i + 1); expect(v % 1).toBeGreaterThan(0.3); expect(v % 1).toBeLessThan(0.75); }); r.step(2.4); expect(hunts(r, 'count')[0]!.level).toBe(0); }));
  it('Fass: Kapseln und Lunte zeigen die Restzeit; liegend rollt es so weit, wie es läuft', () => using((r) => { const z = zone('powder_barrel', { life: 4 }); r.state.zones.push(z); const pips = () => r.seen.filter((d) => d.kind === 'solid' && d.which === ZONE_SOLID.pip).length; r.step(0.9); expect(pips()).toBe(7); r.step(2); expect(pips()).toBe(3); expect(r.seen.filter((d) => d.which === ZONE_SOLID.barrel && d.kind === 'solid').length).toBe(1); }));
  it('Fesselkette: Glied an Glied von Hand zu Hand, auch wenn sie wächst', () => using((r) => { const z = zone('shackle_chain', { progress: 0.3, rot: 0.9, life: 9 }); for (const [l, p] of [[2.4, 0.3], [5.4, 0.7], [7.8, 1]] as const) { z.shape = { k: 'rect', l, w: 0.3 }; z.progress = p; if (!r.state.zones.length) r.state.zones.push(z); r.step(0.3); const q = r.seen.filter((d) => d.kind === 'solid' && d.which === ZONE_SOLID.ring).map((d) => local(z, d)).sort((a, b) => a.on - b.on); expect(q[0]!.on).toBeLessThan(0.4); expect(q.at(-1)!.on).toBeGreaterThan(l - 0.4); for (let i = 1; i < q.length; i++) expect(Math.hypot(q[i]!.on - q[i - 1]!.on, q[i]!.side - q[i - 1]!.side)).toBeLessThan(0.56); } }));
  it('Pfahlreihe und nasse Bahn sind nur bis zum Aufbrechen eine Gefahr', () => { for (const look of ['stakes', 'wet_lane']) using((r) => { const z = zone(look, { progress: look === 'stakes' ? 0 : undefined }); r.state.zones.push(z); r.step(0.5); expect(r.seen.some((d) => d.kind === 'warn')).toBe(true); r.step(0.3); z.tags = ['aoe', 'mark']; r.step(0.6); expect(r.seen.some((d) => d.kind === 'warn' || (d.kind === 'ground' && d.foe))).toBe(false); expect(r.seen.length).toBeGreaterThan(0); }); });
  it('der wahre Schatten liegt allein unter dem echten Hanno; Pelze zeigen Art, Rest und Zahl', () => using((r) => { r.state.actors.push({ ...IDLE_ACTOR, id: 4, kind: 'enemy', team: 'foes', defId: 'cap_twins', scale: 1, radius: 0.8, x: 3, z: 1, px: 3, pz: 1, statuses: [] }, { ...IDLE_ACTOR, id: 5, kind: 'summon', team: 'foes', defId: 'twin_image', scale: 1, radius: 0.8, x: -3, z: 1, px: -3, pz: 1, statuses: [] }); r.state.zones.push(zone('true_shadow', { followId: 4 })); r.step(0.4); const l = hunts(r, 'shade'); expect(l.length).toBe(1); expect(Math.hypot(l[0]!.x - 3, l[0]!.z - 1)).toBeLessThan(1.2); r.state.zones = [zone('fur_heavy', { id: 9, progress: 0.5, tags: ['mark', 'fur', 'layers:2'] })]; r.step(0.4); expect(hunts(r, 'fur')[0]!.level).toBeCloseTo(1 + 0.495 + 8, 3); }));
});

describe('Geschosse und Ereignisse der Jagd', () => {
  for (const look of SHOTS) it(`${look} fliegt als eigener Körper und schlägt ein`, () => using((r) => { const p = { id: 3, look, element: 'physical', team: 'foes', ownerId: 1, x: 0, z: 0, px: 0, pz: 0, y: 1.1, dir: 0.4, speed: 12, radius: 0.4, mem: {} }; r.state.projectiles.push(p); const b = new Set<number>(); for (let i = 0; i < 8; i++) { p.px = p.x; p.pz = p.z; p.x += 0.2; r.step(1 / 30); for (const d of r.seen) if (d.kind === 'solid') { b.add(d.which!); expect(Math.hypot(d.x - p.x, d.z - p.z)).toBeLessThan(0.01); } } expect(b.size).toBe(1); expect([...b][0]).toBeGreaterThanOrEqual(SHOT.heavybolt); r.state.projectiles.length = 0; r.zero(); expect(HUNT_FX[`impact_${look}`], look).toBeTruthy(); r.send({ type: 'fx', fx: `impact_${look}`, x: 1, z: 0, r: 0.5, dir: 0.4, element: 'physical' }); r.step(0.5); expect(r.calls).toBeGreaterThan(2); expect(r.seen).toEqual([]); expect(r.bad).toBe(0); }));
  for (const fx of FXS) it(`${fx} zeichnet und räumt auf`, () => using((r) => { r.state.actors.push({ ...IDLE_ACTOR, id: 4, kind: 'enemy', team: 'foes', defId: 'cap_drummer', scale: 1.3, radius: 0.8, px: 0, pz: 0, statuses: [] }, { ...IDLE_ACTOR, id: 1, kind: 'player', team: 'heroes', defId: 'guardian', scale: 1, radius: 0.5, x: 3, z: 4, px: 3, pz: 4, statuses: [] }); r.step(0.1); r.zero(); if (!HUNT_FX[fx]) { expect(hasRecipe(fx), fx).toBe(true); return; } r.send({ type: 'fx', fx, x: 0, z: 0, x2: 3, z2: 4, r: 3, dir: 0.7, element: 'physical' }); let n = r.calls; for (let i = 0; i < 30; i++) { r.step(1 / 30); n += r.seen.filter((d) => d.kind === 'solid' || d.kind === 'upright').length; } expect(n + r.calls, fx).toBeGreaterThan(2); r.step(3); expect(r.seen).toEqual([]); expect([r.bad, r.lost]).toEqual([0, 0]); }));
  it('Würfe landen mit ihrer Fläche', () => { for (const [fx, look] of [['pennant_throw', 'pennant_drop'], ['ether_throw', 'ether_cloud'], ['barrel_toss', 'powder_barrel'], ['stores_toss', 'stores_drop']] as const) for (const id of [6, 7, 8]) using((r) => { const z = zone(look, { id, x: 3, z: 4, arm: 0.7, tags: look === 'powder_barrel' ? ['mark'] : ['aoe'] }); r.state.zones.push(z); r.send({ type: 'fx', fx, x: 0, z: 0, x2: 3, z2: 4, r: 0.6, element: 'physical' }); r.step(0.6); const b = r.seen.filter((d) => d.kind === 'solid'); expect(b.length, fx).toBe(1); expect(Math.hypot(b[0]!.x - 3, b[0]!.z - 4)).toBeLessThan(0.9); }); });
});

describe('Echte Jagd mit allen Effektmodulen', () => {
  const seen = new Set<string>();
  const play = (id: CaptainId, n: number, phase: 1 | 2, sec: number) => using((r) => {
    const w = arenaWorld({ region: CAPTAINS[id].region, seed: 5 + n, r: 10 }), team = (['guardian', 'arcanist', 'shade', 'soulcaller'] as const).slice(0, n).map((c) => hero(w, c, 13)); for (const h of team) h.stats.maxHp = h.hp = 1e7; const c = w.map.arena!, b = w.spawnEnemy(id, c.x, c.z - 4, { level: 12, roomId: 0 }); b.mem.den = { x: c.x, z: c.z, r: c.r }; b.mem.alert = true; b.stats.maxHp *= 60; b.hp = b.stats.maxHp * (phase > 1 ? 0.45 : 1); if (phase > 1) { b.boss!.phase = 2; Object.assign(b.mem, { introAt: w.state.time - 2, introLine: true, queue: [], next: 0.5, mood0: { ...w.state.mood } }); } if (phase > 1) SOLDIER_IDS.forEach((s, i) => { const a = w.spawnEnemy(s, c.x + Math.sin(i) * 6, c.z + Math.cos(i) * 6, { level: 10, roomId: 0 }); a.stats.maxHp = a.hp = 1e6; a.mem.alert = true; });
    const fxs = new Set<string>(), looks = new Set<string>(); Object.assign(r.state, { zones: w.state.zones });
    for (let t = 0; t < sec; t += 1 / 60) { team.forEach((h, i) => drive(w, h, { seed: i })); w.step(); for (const e of w.drain()) { if (e.type === 'fx') fxs.add(e.fx); r.send(e); } for (const z of w.state.zones) looks.add(z.look); for (const p of w.state.projectiles) looks.add(p.look); if (w.state.tick % 2) { Object.assign(r.state, { zones: w.state.zones.map((z) => ({ ...z, t: z.t - 1 / 30 })), actors: w.state.actors, projectiles: w.state.projectiles }); r.step(1 / 30); } }
    for (const x of [...fxs, ...looks]) seen.add(x); expect([r.bad, r.lost], id).toEqual([0, 0]); expect([...looks].filter((l) => !hasZoneLook(l) && !hasShotLook(l))).toEqual([]); expect([...fxs].filter((f) => !hasRecipe(f))).toEqual([]);
  });
  for (const id of CAPTAIN_IDS.filter((c) => CAPTAINS[c])) it(`${CAPTAINS[id].name}: beide Begegnungen, im Versteck mit allen acht Soldaten`, () => { play(id, 2, 1, 24); play(id, 4, 2, 24); }, 90000);
  it('im Kampf kam fast alles vor', () => { const miss = LOOKS.filter((l) => !seen.has(l)); expect(miss.length, miss.join()).toBeLessThan(12); });
});
