import './packs.all';
import './modelle.dateien';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { CLASS_IDS, CLASS_WEAPONS } from '../src/contracts/ids';
import { thinGeometry } from '../src/render/figures/core/lod';
import { CELL_FAR, SLACK, forgetView, limitsFor, pickStage, seeFrom, sizeAt, type Stage } from '../src/render/figures/core/stages';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { createFigure, createPreviewFigure, figureModel } from '../src/render/figures/index';
import { qualityFor } from '../src/render/quality';
import { engraveUniforms } from '../src/render/style/engraving';

const L = limitsFor(0.04, 0.09), tris = (g: THREE.BufferGeometry) => (g.userData.body as number) / 3;
/** Bildschirm wie in Renderer.resize: Höhe in Punkten und Pixelverhältnis */
const screen = (h: number, ratio: number) => { engraveUniforms.uResolution.value.set(400 * ratio, h * ratio); engraveUniforms.uOutlinePx.value = Math.max(1.1, 1.25 * ratio); };
const camera = (dist: number) => { const c = new THREE.PerspectiveCamera(35, 0.5, 1, 160); c.position.set(0, dist * 0.8, dist * 0.6); c.lookAt(0, 0, 0); c.updateMatrixWorld(); return c; };
afterEach(() => { forgetView(); engraveUniforms.uResolution.value.set(1280, 720); engraveUniforms.uOutlinePx.value = 1.6; });

describe('Detailstufe nach Größe im Bild', () => {
  it('klein → fern, Spielgröße → vereinfacht, ganz nah → voll', () => { expect(pickStage(1, 10, L)).toBe(2); expect(pickStage(1, 60, L)).toBe(1); expect(pickStage(1, 400, L)).toBe(0); expect(L.far).toBeCloseTo(CELL_FAR / 0.09, 5); });
  it('wechselt beim Heran- und Wegfahren je Grenze genau einmal und flackert nicht', () => {
    const run = (sizes: number[]) => { let s: Stage = 1, n = 0; for (const x of sizes) { const q = pickStage(s, x, L); if (q !== s) n++; s = q; } return n; };
    const up = Array.from({ length: 400 }, (_, i) => 20 + i); expect(run([20, ...up]) - 1).toBe(2); expect(run([400, ...[...up].reverse()]) - 1).toBe(2);
    const edge = L.far * (1 + (SLACK - 1) / 2), shaky = Array.from({ length: 200 }, (_, i) => edge * (1 + 0.04 * Math.sin(i * 1.7))); expect(run(shaky)).toBe(0); expect(run([L.far * 0.8, ...shaky])).toBe(1);
  });
  it('im Gedränge genügt das gröbere Netz früher', () => { const size = L.far * 1.2; expect(pickStage(1, size, L)).toBe(1); expect(pickStage(1, size, L, true)).toBe(2); });
  it('misst in Bildpunkten: gleich bei jedem Pixelverhältnis, kleiner mit dem Abstand, größer mit dem Maßstab', () => {
    const at = new THREE.Vector3(); expect(sizeAt(at, 1)).toBe(0); screen(760, 1); seeFrom(camera(26)); const one = sizeAt(at, 1); expect(one).toBeGreaterThan(40); expect(one).toBeLessThan(52);
    screen(760, 2.25); seeFrom(camera(26)); expect(sizeAt(at, 1)).toBeCloseTo(one, 3); expect(sizeAt(at, 2)).toBeCloseTo(one * 2, 3); seeFrom(camera(52)); expect(sizeAt(at, 1)).toBeCloseTo(one / 2, 1);
  });
  it('die Figur trägt das passende Netz: Spielkamera, fern, ganz nah; die Menüvorschau stets das volle', () => {
    const q = qualityFor('medium'), look = { weapon: 'staff', armorTier: 3, weaponTier: 3, tint: '#5a48c0' } as const, a = { ...IDLE_ACTOR, kind: 'player', defId: 'arcanist', look, stats: { maxHp: 1 } } as unknown as Actor, f = createFigure(a, q) as RiggedFigure, m = f.model, worn = () => { f.update(a, 1 / 60, null); return f.mesh.geometry; };
    expect(worn()).toBe(m.geometry); screen(760, 2); seeFrom(camera(26)); expect(worn()).toBe(m.geometry); seeFrom(camera(60)); expect(worn()).toBe(m.far); seeFrom(camera(4)); expect(worn()).toBe(m.solid); seeFrom(camera(26)); expect(worn()).toBe(m.geometry); f.dispose();
    const p = createPreviewFigure('arcanist', { ...look }, q) as RiggedFigure; expect(p.model.far).toBeUndefined(); p.tick(1 / 60); expect(p.mesh.geometry).toBe(p.model.geometry); expect(tris(p.model.geometry)).toBeGreaterThan(tris(m.solid!)); p.dispose();
  });
});
describe('Dreiecke der Stufen', () => {
  /** Schlichte Tracht ohne eigene Stücke am Körper der Modelldatei; mit voller Ausrüstung gelten 14.000 (meta.arsenal). Die alten Grenzen galten den Bauplänen */
  const BUDGET = 9000;
  for (const id of CLASS_IDS) it(`${id}: in der Spielansicht im Rahmen, jede Stufe leichter als die vorige`, () => {
    for (const t of [0, 3, 5]) { const m = figureModel(id, { weapon: CLASS_WEAPONS[id][0]!, armorTier: t, weaponTier: t, tint: '#5a3fa0' }, 0.78), full = tris(m.solid!), near = tris(m.geometry), far = tris(m.far!); expect(near).toBeLessThan(BUDGET); expect(near).toBeLessThan(full * 0.86); expect(far).toBeLessThan(near * 0.85); }
  });
  it('dünne Teile reißen in der Mitte nicht ab', () => { // Hantel: dicke Enden, 2 cm dünner Stiel, Raster 9 cm
    const rows = 81, n = 12, pos: number[] = [], ix: number[] = []; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const y = j / (rows - 1), r = 0.02 + 0.1 * Math.abs(y * 2 - 1) ** 4, a = (i / n) * Math.PI * 2; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); } for (let j = 0; j + 1 < rows; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); ix.push(a, a + n, b, b, a + n, b + n); }
    const g = new THREE.BufferGeometry(), v = pos.length / 3, put = (k: string, A: Float32Array | Uint8Array, s: number) => g.setAttribute(k, new THREE.BufferAttribute(A, s)); put('position', new Float32Array(pos), 3); for (const k of ['normal', 'color', 'hatchDir']) put(k, new Float32Array(v * 3), 3); put('aMat', new Uint8Array(v * 4), 4); put('skinIndex', new Uint8Array(v * 4), 4); put('skinWeight', new Float32Array(v * 4), 4); g.setIndex(ix); g.userData.body = ix.length;
    const thin = thinGeometry(g, { body: 0.09, hull: 0.09, keep: 0.5 }), p = thin.getAttribute('position'), x = thin.index!; expect(x.count).toBeLessThan(ix.length);
    for (let k = 1; k < 10; k++) { const y = k / 10; let lo = Infinity, hi = -Infinity; for (let i = 0; i < x.count; i += 3) for (let e = 0; e < 3; e++) { const a = x.getX(i + e), b = x.getX(i + ((e + 1) % 3)), ya = p.getY(a), yb = p.getY(b); if ((ya - y) * (yb - y) > 0 || ya === yb) continue; const f = (y - ya) / (yb - ya), X = p.getX(a) + (p.getX(b) - p.getX(a)) * f; lo = Math.min(lo, X); hi = Math.max(hi, X); } expect(hi - lo, `Breite bei ${y}`).toBeGreaterThan(0.01); }
  });
});
describe('Weicher Netzwechsel', () => {
  const q = qualityFor('medium'), actor = (id: number) => ({ ...IDLE_ACTOR, id, kind: 'player', defId: 'arcanist', look: { weapon: 'staff', armorTier: 3, weaponTier: 3, tint: '#5a48c0' }, stats: { maxHp: 1 } }) as unknown as Actor, no = null as never;
  const draw = (f: RiggedFigure, dist: number) => { screen(760, 2); f.mesh.onBeforeRender(no, no, camera(dist), f.mesh.geometry, no, no); f.mesh.onAfterRender(no, no, no, f.mesh.geometry, no, no); };
  const twins = (f: RiggedFigure) => f.root.children.filter((o) => o !== f.mesh && o.visible && (o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.Material).customProgramCacheKey() === 'fig-cut') as THREE.Mesh[];
  it('steht im Bild, wechselt sie überblendet: altes und neues Netz teilen sich das Raster, danach ist alles wie zuvor', () => {
    const a = actor(1), f = createFigure(a, q) as RiggedFigure, m = f.model, step = (d: number) => { f.update(a, 1 / 60, null); draw(f, d); }; step(26); step(26); expect(f.mesh.geometry).toBe(m.geometry); expect(twins(f)).toHaveLength(0);
    step(60); f.update(a, 1 / 60, null); expect(f.mesh.geometry).toBe(m.far); expect(twins(f).map((t) => t.geometry)).toEqual([m.geometry]); let last = f.mat.u.uFade.value, n = 0; expect(last).toBeLessThan(0.1); while (twins(f).length && n < 60) { draw(f, 60); f.update(a, 1 / 60, null); expect(f.mat.u.uFade.value).toBeGreaterThanOrEqual(last); last = f.mat.u.uFade.value; n++; } expect(n).toBeGreaterThan(8); expect(n).toBeLessThan(20); expect(f.mat.u.uFade.value).toBe(1); expect(f.mesh.geometry).toBe(m.far); f.dispose();
  });
  it('verschwindet auch bei stehender Zeit nie: Beide Netze zusammen decken in jedem Augenblick jeden Bildpunkt genau einmal', () => {
    const a = actor(1), f = createFigure(a, q) as RiggedFigure; for (let i = 0; i < 2; i++) { f.update(a, 1 / 60, null); draw(f, 26); } draw(f, 60); for (const dt of [0, 0, 1 / 60, 0, 1 / 30, 1 / 60]) { f.update(a, dt, null); draw(f, 60); const [t] = twins(f); expect(t).toBeDefined(); const own = f.mat.u.uFade.value, old = (f as unknown as { twin: { mat: { u: { uFade: { value: number } } } } }).twin.mat.u.uFade.value; expect(old).toBeLessThan(0); expect(own).toBe(-old); for (let bay = 0.005; bay < 1; bay += 0.01) expect(+(bay <= own) + +(bay > -old)).toBe(1); } f.dispose();
  });
  it('blendet höchstens zwei zugleich über, die übrigen behalten ihr Netz und folgen; am Ende tragen alle das passende', () => {
    const all = [1, 2, 3, 4, 5].map((id) => { const a = actor(id); return { a, f: createFigure(a, q) as RiggedFigure }; }), step = (d: number) => { for (const { a, f } of all) { f.update(a, 1 / 60, null); } const n = all.reduce((s, { f }) => s + twins(f).length, 0); for (const { f } of all) draw(f, d); return n; }; step(26); step(26); let most = 0; for (let i = 0; i < 90; i++) most = Math.max(most, step(60)); expect(most).toBe(2); expect(step(60)).toBe(0); for (const { f } of all) { expect(f.mesh.geometry).toBe(f.model.far); f.dispose(); }
  });
  it('wer nicht im Bild steht, vergeht oder verschwindet, wechselt sofort', () => { const a = actor(1), f = createFigure(a, q) as RiggedFigure; f.update(a, 1 / 60, null); draw(f, 26); for (let i = 0; i < 6; i++) f.update(a, 1 / 60, null); draw(f, 60); f.update(a, 1 / 60, null); expect(twins(f).length).toBeLessThan(2); f.dispose(); const b = actor(2), g = createFigure(b, q) as RiggedFigure; screen(760, 2); seeFrom(camera(60)); g.update(b, 1 / 60, null); expect(g.mesh.geometry).toBe(g.model.far); expect(twins(g)).toHaveLength(0); g.dispose(); });
});
