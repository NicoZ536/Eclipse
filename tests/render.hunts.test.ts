/** Dinge der Jagd: jedes Modell heil und in seiner Größe, Zustände sichtbar, alles für die Ladezeit angemeldet. */
import './packs.all';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAPTAIN_IDS, type RegionId } from '../src/contracts/ids';
import type { GameSession } from '../src/contracts/app';
import type { Interactable } from '../src/contracts/sim';
import { CAPTAINS } from '../src/data/hunts/captains';
import { JOBS } from '../src/data/hunts/jobs';
import { createWorldUniforms } from '../src/render/core/world';
import { FINDS, findOf, huntSamples } from '../src/render/environment/objects/huntKinds';
import { createView } from '../src/render/environment/objects/kinds';
import { createMaterials } from '../src/render/environment/objects/materials';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx } from '../src/render/environment/types';
import { ExtraDefs, propCache, propGeometry, propStages } from '../src/render/props';

const REGIONS = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown'] as RegionId[];
const ctxOf = (region: RegionId): EnvCtx => ({ u: createWorldUniforms(), q: { shadows: true }, theme: THEMES[region], field: { heightAt: () => 0 }, occluders: { track() {}, untrack() {} }, material: () => new THREE.MeshLambertMaterial() }) as unknown as EnvCtx;
const thing = (kind: Interactable['kind'], data: Record<string, unknown>, state = 0): Interactable => ({ id: 1, kind, x: 0, z: 0, rot: 0, radius: 1, state, prompt: 'x', hold: 0, roomId: 0, progress: 0, data });
/** Stellt ein Ding hin und lässt `sec` Sekunden vergehen; `change` greift nach der ersten */
function show(region: RegionId, i: Interactable, sec = 1, change?: () => void) { const ctx = ctxOf(region), v = createView(ctx, createMaterials(ctx), i)!, cam = new THREE.PerspectiveCamera(); let t = 0; const run = (s: number) => { for (let k = 0; k < s * 30; k++) v.draw(i, 1 / 30, (t += 1 / 30), {} as GameSession, cam); }; run(1); change?.(); run(sec); v.root.updateMatrixWorld(true); return v; }
const seen = (v: { root: THREE.Group }) => { const l: THREE.Mesh[] = []; v.root.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) l.push(o as THREE.Mesh); }); return l; }, uses = (v: { root: THREE.Group }, kind: string, n: number, region: RegionId) => seen(v).some((m) => m.geometry === propStages(propGeometry(kind, n, THEMES[region])));

describe('Modelle der Jagd', () => {
  it.each([['h_board', 1, 9000, 2.9], ['h_links', 12, 2500, 2.9], ['h_track', 22, 3600, 1.3], ['h_camp', 1, 5000, 2.2], ['h_camp_own', 11, 9000, 2.2], ['h_find', 5, 2600, 0.9]] as const)('%s: %i Fassungen heil, sparsam und auf dem Boden', (kind, n, most, high) => {
    expect(ExtraDefs[kind]!.n).toBe(n); const seenNets = new Set<number>();
    for (let v = 0; v < n; v++) { const g = propGeometry(kind, v, THEMES.woods), p = g.getAttribute('position'), b = g.boundingBox!; for (let i = 0; i < p.count; i++) if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) throw new Error(`${kind}/${v}: Punkt ${i}`); expect(g.index!.count / 3, `${kind}/${v}`).toBeLessThan(most); expect(b.max.y, `${kind}/${v} Höhe`).toBeLessThan(high); expect(b.min.y).toBeGreaterThan(-0.4); seenNets.add(g.index!.count * 1e4 + Math.round(b.max.x * 100)); }
    expect(seenNets.size, 'keine zwei gleich').toBe(n);
  });
  it('hält Spuren klein und Lager im Umkreis von 2,5 m (Maßstab 0,9), die Mitte vor dem Zelt frei', () => {
    for (let v = 0; v < 22; v++) { const s = propGeometry('h_track', v, THEMES.woods).boundingSphere!; expect(s.radius, `Spur ${v}`).toBeLessThan(1.3); expect(s.radius).toBeGreaterThan(0.35); }
    for (const [kind, n] of [['h_camp', 1], ['h_camp_own', 11]] as const) for (let v = 0; v < n; v++) { const p = propGeometry(kind, v, THEMES.woods).getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); expect(Math.hypot(x, z), `${kind}/${v}`).toBeLessThan(2.82); if (kind === 'h_camp_own' && y > 0.7 && x < 0.55 && z > -0.6) throw new Error(`Hohes im Weg: ${v} ${x} ${y} ${z}`); } }
  });
});
describe('Zustände', () => {
  it('hängt je Glied einen Barren an die Kette, auch wenn er später dazukommt', () => { const i = thing('hunt_board', { links: 3 }); expect(uses(show('hub', i), 'h_links', 3, 'hub')).toBe(true); expect(uses(show('hub', i, 1, () => { i.data = { links: 4 }; }), 'h_links', 4, 'hub')).toBe(true); expect(uses(show('hub', thing('hunt_board', { links: 99 })), 'h_links', 11, 'hub')).toBe(true); const n = [0, 5, 11].map((v) => propGeometry('h_links', v, THEMES.hub).index!.count); expect(n[1]! - n[0]!).toBeGreaterThan(0); expect(n[2]! - n[1]!).toBe(((n[1]! - n[0]!) / 5) * 6); });
  it('zeigt je Hauptmann zwei eigene Spuren; gelesen liegen sie ohne Hinweis da', () => {
    CAPTAIN_IDS.forEach((captain, c) => { for (const k of [0, 1]) { const r = CAPTAINS[captain].region, i = thing('hunt_track', { captain, k }), a = show(r, i); expect(uses(a, 'h_track', c * 2 + k, r)).toBe(true); expect(uses(a, 'h_hint', 0, r)).toBe(true); expect(a.usable(i)).toBe(true); const b = show(r, i, 3, () => { i.state = 2; }); expect(uses(b, 'h_track', c * 2 + k, r)).toBe(true); expect(uses(b, 'h_hint', 0, r)).toBe(false); expect(b.usable(i)).toBe(false); } });
  });
  it('löscht das Feuer, wenn das Lager verlassen ist', () => { CAPTAIN_IDS.forEach((captain, c) => { const r = CAPTAINS[captain].region, i = thing('hunt_camp', { captain }), a = show(r, i); expect(uses(a, 'h_camp_own', c, r)).toBe(true); expect(uses(a, 'h_camp_fire', 0, r)).toBe(true); expect(a.usable(i)).toBe(false); expect(a.ring).toBe(0); const b = show(r, i, 5, () => { i.state = 2; }); expect(uses(b, 'h_camp_fire', 0, r)).toBe(false); expect(uses(b, 'h_camp_cold', 0, r)).toBe(true); expect(uses(b, 'h_camp_own', c, r)).toBe(true); }); });
  it('nimmt eingesammelte Funde weg', () => { for (const j of JOBS.filter((q) => q.rule === 'gather' || q.rule === 'pages')) { const i = thing('hunt_find', { rule: j.rule, job: j.id, k: 0 }); expect(seen(show(j.region!, i)).length).toBeGreaterThan(0); expect(seen(show(j.region!, i, 2, () => { i.state = 2; })).length, j.id).toBe(0); } expect(FINDS[findOf({ job: 'gather_bruna' }, 'ashlands')]).toBe('coal'); expect(FINDS[findOf({ job: 'pages_anselm' }, 'frostcrown')]).toBe('song'); expect(FINDS[findOf({ rule: 'pages' }, 'woods')]).toBe('page'); });
});
describe('Nichts davon entsteht erst mitten im Spiel', () => {
  it('meldet je Gebiet alles an, was Jagd und Aufträge dort hinstellen können', () => {
    for (const r of REGIONS) { const l = huntSamples(r, true), has = (kind: string, d: Record<string, unknown>) => l.some((s) => s.kind === kind && Object.entries(d).every(([k, v]) => s.data[k] === v)); for (const c of CAPTAIN_IDS) expect(has('hunt_camp', { captain: c })).toBe(CAPTAINS[c].region === r); for (const s of l) if (s.kind === 'hunt_camp') for (const k of [0, 1]) expect(has('hunt_track', { captain: s.data.captain, k })).toBe(true);
      for (const j of JOBS) if ((j.rule === 'gather' || j.rule === 'pages') && j.region === r) expect(l.some((s) => s.kind === 'hunt_find' && findOf(s.data, r) === findOf({ rule: j.rule, job: j.id }, r)), j.id).toBe(true); }
    expect(huntSamples('hub', true)).toEqual([]); expect(huntSamples('woods', false)).toEqual([]);
  });
  it('nach den Mustern kommt kein Netz mehr dazu, auch nicht beim Lesen und Aufbrechen', () => {
    for (const r of REGIONS) { for (const s of huntSamples(r, true)) show(r, thing(s.kind, s.data), 0.1); const n = propCache.size; for (const s of huntSamples(r, true)) { const i = thing(s.kind, { ...s.data }); show(r, i, 2, () => { i.state = 2; }); } expect(propCache.size, r).toBe(n); }
  });
});
it('das Heimkehrportal steht immer mit der Front zur Kamera, gleich wo sie beim Entstehen war', () => {
  for (const at of [[0, 0], [30, 0], [0, -30], [-25, 25]] as const) { const ctx = ctxOf('woods'), i = thing('exit_portal', {}), v = createView(ctx, createMaterials(ctx), i)!, cam = new THREE.PerspectiveCamera(); cam.position.set(at[0], 20, at[1]); v.draw(i, 1 / 30, 0, {} as GameSession, cam); expect(v.root.rotation.y, `${at}`).toBeCloseTo(Math.PI / 4); }
});
