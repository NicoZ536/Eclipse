import './packs.all';
import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import type { Actor } from '../src/contracts/sim';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { createFigure, figureModel } from '../src/render/figures/index';
import { qualityFor } from '../src/render/quality';

const area = (g: BufferGeometry, n: number) => { const p = g.getAttribute('position'), x = g.index!; let A = 0; for (let i = 0; i < n; i += 3) { const [a, b, c] = [x.getX(i), x.getX(i + 1), x.getX(i + 2)] as [number, number, number], e = [p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)] as const, f = [p.getX(c) - p.getX(a), p.getY(c) - p.getY(a), p.getZ(c) - p.getZ(a)] as const; A += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2; } return A; };
const body = (g: BufferGeometry) => g.userData.body as number;

describe('Vereinfachte Figurennetze', () => {
  for (const [id, detail] of [['ruin_archer', 0.65], ['lost', 0.65], ['thorn_beast', 0.65], ['c_guardian', 0.65], ['guardian', 0.78], ['fallen_guardian', 0.78]] as const) it(`${id}: weniger Dreiecke, gleiche Gestalt`, () => {
    const m = figureModel(id, null, detail), full = m.solid!, near = m.geometry, far = m.far!;
    expect(body(near)).toBeLessThan(body(full) * 0.9); expect(body(far)).toBeLessThan(body(near)); expect(near.index!.count - body(near)).toBeLessThan((full.index!.count - body(full)) * 0.8);
    expect(area(near, body(near))).toBeGreaterThan(area(full, body(full)) * 0.8); expect(area(far, body(far))).toBeGreaterThan(area(full, body(full)) * 0.68);
    for (const g of [near, far]) {
      const n = g.getAttribute('position').count, x = g.index!, hat = g.getAttribute('hatchDir'), w = g.getAttribute('skinWeight'); full.computeBoundingBox(); g.computeBoundingBox();
      for (let i = 0; i < x.count; i++) { expect(x.getX(i) < n).toBe(true); expect(hat.getZ(x.getX(i)) < -1).toBe(i >= body(g)); } // Hülle bleibt vom Körper getrennt
      for (let i = 0; i < n; i++) expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1, 2);
      expect(g.boundingBox!.min.distanceTo(full.boundingBox!.min)).toBeLessThan(0.12); expect(g.boundingBox!.max.distanceTo(full.boundingBox!.max)).toBeLessThan(0.12);
    }
  });
  it('Gesichter behalten Brauen und Lippen, Nahtpunkte ihren Knochen', () => {
    for (const id of ['eclipse_heart', 'fallen_guardian', 'cursed_knight']) {
      const m = figureModel(id, null, 0.78), head = m.rig.id('head'), points = (g: BufferGeometry) => { const p = g.getAttribute('position'), c = g.getAttribute('color'), b = g.getAttribute('skinIndex'), x = g.index!, used = new Set<number>(); for (let i = 0; i < body(g); i++) if (b.getX(x.getX(i)) === head) used.add(x.getX(i)); return [...used].map((i) => [p.getX(i), p.getY(i), p.getZ(i), c.getX(i), c.getY(i), c.getZ(i)]); };
      const thin = points(m.geometry), lost = points(m.solid!).filter((a) => !thin.some((b) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) < 0.05 && Math.abs(a[3]! - b[3]!) + Math.abs(a[4]! - b[4]!) + Math.abs(a[5]! - b[5]!) < 0.15)); expect(lost.length, `${id}: Kopfpunkte ohne Entsprechung gleicher Farbe`).toBe(0);
      const bones = (g: BufferGeometry) => { const b = g.getAttribute('skinIndex'), s = new Set<number>(); for (let i = 0; i < b.count; i++) s.add(b.getX(i)); return s.size; }; expect(bones(m.geometry), id).toBe(bones(m.solid!));
    }
  });
  it('Punkte am selben Ort hängen an denselben Knochen, sonst reißt der Stoff in Bewegung auf', () => {
    for (const id of ['house_steward', 'cap_watcher', 'cap_quarter', 'fleet_captain', 'guardian']) {
      const m = figureModel(id, null, 0.78); for (const [name, g] of [['nah', m.geometry], ['fern', m.far!]] as const) {
        const p = g.getAttribute('position'), b = g.getAttribute('skinIndex'), w = g.getAttribute('skinWeight'), x = g.index!, tied = new Map<string, string>(); let torn = 0;
        for (let i = 0; i < body(g); i++) { const v = x.getX(i), at = [p.getX(v), p.getY(v), p.getZ(v), b.getX(v)].join(), bind = [0, 1, 2, 3].map((k) => `${b.getComponent(v, k)}:${w.getComponent(v, k)}`).join(), was = tied.get(at); if (was === undefined) tied.set(at, bind); else if (was !== bind) torn++; }
        expect(torn, `${id} ${name}: verschieden gebundene Nahtpunkte`).toBe(0);
      }
    }
  });
  it('hohe Stufe und Menüvorschau behalten das volle Netz', () => { const m = figureModel('lost', null, 1); expect(m.far).toBeUndefined(); expect(m.solid).toBeUndefined(); });
});

describe('Unsichtbarkeit', () => {
  const run = (team: string, defId: string, statuses: string[]) => { const f = createFigure({ ...IDLE_ACTOR, team, defId, kind: team === 'foes' ? 'enemy' : 'companion', stats: { maxHp: 1 } } as unknown as Actor, qualityFor('medium')) as RiggedFigure, set = (ids: string[], t: number) => { const a = { ...IDLE_ACTOR, team, defId, stats: { maxHp: 1 }, statuses: ids.map((id) => ({ id })) } as unknown as Actor; for (let i = 0; i < t * 60; i++) f.update(a, 1 / 60, null); }; set([], 0.3); set(statuses, 0.35); return { f, set }; };
  it('Gegner verschwinden binnen 0,35 s ganz und tauchen zügig wieder auf', () => {
    const { f, set } = run('foes', 'hollow_stag', ['invisible', 'invulnerable', 'burn']); expect(f.mesh.visible).toBe(false); expect(f.root.children.filter((c) => c.visible)).toHaveLength(0); expect(f.mat.u.uLine.value.w).toBeLessThan(0.03);
    set([], 0.25); expect(f.mesh.visible).toBe(true); expect(f.mat.u.uFade.value).toBeGreaterThan(0.9);
  });
  it('Helden bleiben im Schleier schemenhaft sichtbar', () => { const { f, set } = run('heroes', 'c_hunter', ['invisible']); set(['invisible'], 1); expect(f.mesh.visible).toBe(true); expect(f.mat.u.uFade.value).toBeCloseTo(0.32, 1); });
});
