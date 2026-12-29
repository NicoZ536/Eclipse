/** Wüste am Leuchtturm: Strahl und Schatten im Bild gleich der Rechnung im Spiel, Requisiten im Rahmen, keine neuen Netze im Lauf. */
import './packs.all';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { PropKind } from '../src/contracts/ids';
import type { GameSession } from '../src/contracts/app';
import type { Interactable } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { beamHalf, inBeam, isShaded, SHADE_LEN } from '../src/sim/world/beam';
import { createWorldUniforms, BEAM_GLSL } from '../src/render/core/world';
import { beamSteps, beamShadeSteps, behindStone, encodeShade, litAt, SHADE_RES, stampStone } from '../src/render/environment/beam';
import { finishSteps } from '../src/render/figures/core/tables';
import { buildField, mesa } from '../src/render/environment/field';
import { createInteractables } from '../src/render/environment/interactables';
import { Occluders } from '../src/render/environment/occluders';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx } from '../src/render/environment/types';
import '../src/render/environment/borders';
import '../src/render/environment/objects/kinds';
import { findDef, propGeometry } from '../src/render/props';
import { spec } from './helpers';

const T = THEMES.lightsands, OWN: PropKind[] = ['lighthouse', 'wind_stone', 'dune_tent', 'well', 'blind_mirror', 'buried_colossus', 'brass_lamp', 'drafting_table', 'sand_drift', 'dead_palm'];
const EXTRA: Record<string, number> = { i_crank: 1600, i_crank_wheel: 1400, i_stand_mirror: 1400, i_stand_mirror_disc: 1600, i_windstone: 1600, i_tower_lens: 1800, r_sunglass: 1400, r_sunglass_x: 1400, bd_dune: 900, bd_needle: 1150, bd_sunken: 1500, bd_palm: 1400, bc_wall: 2200, bc_crag: 2200, bw_seg: 2600, bw_post: 1500, bw_back: 2600 };
const world = (seed = 4) => new World(spec('lightsands', seed));
const ctxOf = (w: World) => ({ root: new THREE.Group(), map: w.map, field: buildField(w.map), theme: T, q: { tier: 'medium', shadows: true, detail: 1 }, u: createWorldUniforms(), occluders: new Occluders(), place() {}, light() {}, material: () => new THREE.MeshLambertMaterial() }) as unknown as EnvCtx;
const view = (w: World): GameSession => ({ role: 'solo', state: w.state, map: w.map, localId: 1, alpha: 1 }) as unknown as GameSession;

describe('Strahl im Bild', () => {
  it('Schatten hinter einem Stein: so breit wie er, vom Turm weg, 9 m lang', () => {
    const q = { x: 10, z: 20, r: 1.2 }; expect(behindStone(q, 10, 0, 10, 24)).toBeCloseTo(1.2); expect(behindStone(q, 10, 0, 10, 18)).toBeLessThan(0); expect(behindStone(q, 10, 0, 11.4, 24)).toBeCloseTo(-0.2); expect(behindStone(q, 10, 0, 10, 20 + SHADE_LEN - 0.1)).toBeGreaterThan(0); expect(behindStone(q, 10, 0, 10, 20 + SHADE_LEN + 1)).toBeCloseTo(-1);
  });
  it('Schattenkarte stimmt mit isShaded überein, Abweichungen nur an der Kante', () => {
    for (const seed of [4, 9]) {
      const w = world(seed), m = w.map, b = w.state.run.beam!, o = finishSteps(beamShadeSteps(m, m.tower!)), W = m.w * SHADE_RES; for (const i of w.state.interactables) if (i.kind === 'wind_stone' && i.state !== 2) stampStone(o, W, m.h * SHADE_RES, { x: i.x, z: i.z, r: i.data.r ?? i.radius }, b);
      let all = 0, off = 0, far = 0; for (let z = 0; z < m.h; z++) for (let x = 0; x < m.w; x++) { if (m.solid[z * m.w + x]) continue; const px = x + 0.5, pz = z + 0.5, v = o[Math.floor(pz * SHADE_RES) * W + Math.floor(px * SHADE_RES)]!; all++; if (v > 0 !== isShaded(w, px, pz)) { off++; if (Math.abs(v) > 0.75) far++; } } expect(all).toBeGreaterThan(3000); expect(off / all, `Startwert ${seed}`).toBeLessThan(0.055); expect(far / all).toBeLessThan(0.002);
    }
  });
  it('Lage und Breite kommen aus der Simulation; bewegte Steine tragen nach, ohne neue Netze', () => {
    const w = world(), ctx = ctxOf(w), mod = finishSteps(beamSteps(ctx)), s = view(w), b = w.state.run.beam!, cam = new THREE.PerspectiveCamera(), f = new THREE.Vector3(b.x, 0, b.z), n = ctx.root.children.length; mod.update!(1, f, s, cam); mod.update!(5, f, s, cam); const u = ctx.u, k = u.uBeamK.value;
    /* Staub des Strahls liegt unter den Warnflächen (telegraphs.ts, Reihenfolge 4), sonst bleichen sie aus */ expect(ctx.root.children.filter((c) => c instanceof THREE.Mesh && c.renderOrder >= 4)).toHaveLength(0); expect(k.x + k.y * 50).toBeCloseTo(beamHalf(50), 5); expect(k.z).toBeGreaterThan(0.9); expect([u.uBeam.value.x, u.uBeam.value.y]).toEqual([b.x, b.z]);
    for (let i = 0; i < 400; i++) { const d = 8 + (i % 80), side = ((i * 7) % 21) - 10, x = b.x + Math.sin(b.a) * d + Math.cos(b.a) * side, z = b.z + Math.cos(b.a) * d - Math.sin(b.a) * side; if (x < 1 || z < 1 || x > w.map.w - 1 || z > w.map.h - 1 || Math.abs(Math.abs(side) - beamHalf(d)) < 0.2) continue; if (!inBeam(b, x, z)) expect(litAt(u, w.map.w, x, z)).toBe(false); }
    const i = w.state.interactables.find((q) => q.kind === 'wind_stone')!, tex = u.uBeamMap.value as THREE.DataTexture, at = () => { const l = Math.hypot(i.x - b.x, i.z - b.z), x = i.x + ((i.x - b.x) / l) * 5, z = i.z + ((i.z - b.z) / l) * 5; return (tex.image.data as Uint8Array)[Math.floor(z * SHADE_RES) * w.map.w * SHADE_RES + Math.floor(x * SHADE_RES)]!; }; expect(at()).toBeGreaterThan(140); i.state = 2; mod.update!(0.02, f, s, cam); expect(at()).toBeLessThan(128); i.state = 0; mod.update!(0.02, f, s, cam); expect(at()).toBeGreaterThan(140);
    expect(ctx.root.children.length).toBe(n); mod.dispose(); expect(ctx.root.children.length).toBe(0); expect(k.z).toBe(0);
  });
  it('anderswo kostet er nichts und bleibt aus; nirgends ein roter Ton', () => {
    const w = new World(spec('woods', 3)), ctx = ctxOf(w), mod = finishSteps(beamSteps(ctx)); mod.update?.(1, new THREE.Vector3(), view(w), new THREE.PerspectiveCamera()); expect(ctx.root.children.length).toBe(0); expect(ctx.u.uBeamK.value.z).toBe(0);
    for (const c of BEAM_GLSL.matchAll(/vec3\(([\d.]+),([\d.]+),([\d.]+)\)\*\(?beamHit/g)) expect(+c[2]!).toBeGreaterThan(0.6); expect(encodeShade(0)).toBe(128); expect(encodeShade(99)).toBe(255);
  });
});
describe('Modelle der Wüste', () => {
  it('haben endliche Punkte und halten ihr Dreiecksbudget', () => {
    const bad: string[] = [], look = (k: string, max: number) => { const d = findDef(k); if (!d) { bad.push(`${k} fehlt`); return; } for (let v = 0; v < d.n; v++) { const g = propGeometry(k, v, T), t = g.index!.count / 3, p = g.attributes.position!.array; if (t < 20 || t > max) bad.push(`${k}/${v}: ${t}`); if (p.some((x) => !Number.isFinite(x))) bad.push(`${k}/${v}: NaN`); } };
    for (const k of OWN) look(k, k === 'lighthouse' || k === 'buried_colossus' ? 6500 : 2800); for (const k in EXTRA) look(k, EXTRA[k]!); expect(bad).toEqual([]);
  });
  it('Windsteine sind hoch und so breit wie ihr Schatten', () => { for (let v = 0; v < 4; v++) { const b = propGeometry('wind_stone', v, T).boundingBox!; expect(b.max.y).toBeGreaterThan(3); expect(b.max.x - b.min.x).toBeGreaterThan(2.1); } expect(propGeometry('i_windstone', 2, T).boundingBox!.max.y).toBeLessThan(1.3); });
  it('Gelände: Dünen und Tafelberge wechseln', () => { let hi = 0, lo = 0; for (let x = 0; x < 200; x += 5) for (let z = 0; z < 200; z += 5) { const m = mesa(x, z); if (m > 0.9) hi++; if (m < 0.1) lo++; } expect(hi).toBeGreaterThan(200); expect(lo).toBeGreaterThan(200); });
});
describe('Kurbel, Spiegel und Stein', () => {
  it('wechseln ihren Zustand ohne neue Netze und Stoffe', () => {
    const w = world(), ctx = ctxOf(w), mod = createInteractables(ctx, true), s = view(w), cam = new THREE.PerspectiveCamera(), mk = (kind: Interactable['kind'], id: number, data = {}) => ({ id, kind, x: 5 + id, z: 5, rot: 0, radius: 1.2, state: 0, prompt: 'x', hold: 1, roomId: 0, progress: 0, data }) as Interactable, list = [mk('crank', 1), mk('stand_mirror', 2), mk('wind_stone', 3, { r: 1.2, hits: 0 })]; w.state.interactables = list;
    const f = new THREE.Vector3(6, 0, 5), count = () => { const o = { mesh: 0, geo: new Set<unknown>(), mat: new Set<unknown>() }; ctx.root.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { o.mesh++; o.geo.add(m.geometry); o.mat.add(m.material); } }); return [o.mesh, o.geo.size, o.mat.size]; }; mod.update!(0.02, f, s, cam); const was = count();
    list[0]!.progress = 0.5; mod.update!(0.1, f, s, cam); list[0]!.state = 1; list[1]!.rot = 0.4; list[2]!.data.hits = 2; mod.update!(0.1, f, s, cam); list[2]!.state = 2; mod.update!(0.1, f, s, cam); list[2]!.state = 0; list[2]!.data.hits = 0; for (let i = 0; i < 20; i++) mod.update!(0.1, f, s, cam); expect(count()).toEqual(was); mod.dispose();
  });
});
