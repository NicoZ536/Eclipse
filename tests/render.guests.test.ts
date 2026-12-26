import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { GameSession } from '../src/contracts/app';
import type { Actor } from '../src/contracts/sim';
import type { Tint, Visitor } from '../src/contracts/social';
import { Visitors } from '../src/app/visitors';
import { createWorldUniforms } from '../src/render/core/world';
import { figureModel, hasModel } from '../src/render/figures';
import type { RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { FigureStage } from '../src/render/stage';
import { world } from './helpers';

const TINTS = ['#8a5cff', '#4aa3c0', '#c05a4a', '#6aa060'], WEAPON = { guardian: 'greatsword', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff' } as const, CLS = ['guardian', 'shade', 'arcanist', 'soulcaller'] as const;
function camp(n: number, o: { drawn?: (f: RiggedFigure) => boolean; q?: ReturnType<typeof qualityFor> } = {}) {
  const { w, p } = world({ region: 'hub', empty: true }), q = o.q ?? { ...qualityFor('low') }, scene = new THREE.Scene(), stage = new FigureStage(scene, createWorldUniforms(), () => q), v = new Visitors();
  const card = (i: number, k: Partial<Visitor> = {}): Visitor & { n: number } => ({ n: i + 1, id: `p${i}`, name: `P${i}`, hero: { name: `H${i}`, classId: CLS[i % 4]!, level: 5 }, look: { weapon: WEAPON[CLS[i % 4]!], armorTier: 1, weaponTier: 1, tint: TINTS[i % 4]! } as Visitor['look'], tint: 0 as Tint, x: p.x + 2 + i, z: p.z, f: 0, friend: false, inParty: false, ...k });
  const s = { localId: p.id, state: w.state, map: w.map, alpha: 1, role: 'solo', get visitors() { return v.actors; } } as unknown as GameSession; p.px = p.x; p.pz = p.z; v.enter(1, Array.from({ length: n }, (_, i) => card(i)));
  const figs = () => stage.guests.figures as unknown as RiggedFigure[], step = (k = 1, dt = 1 / 60) => { for (let i = 0; i < k; i++) { w.state.tick++; v.update(dt, p); stage.sync(s, dt); for (const f of figs()) if (f.mesh.visible && (o.drawn?.(f) ?? true)) f.shown = true; } };
  const until = (ok: () => boolean) => { let k = 0; while (!ok() && k++ < 9000) step(); expect(ok()).toBe(true); return k; }; return { w, p, q, scene, stage, v, card, s, figs, step, until };
}
describe('Besucher im Bild', () => {
  it('erscheinen weich, die Nächsten zuerst, sobald ihr Modell in Scheiben entstanden ist, und verschwinden weich', () => {
    const t = camp(4), kids = () => t.scene.children.length; t.step(); const base = kids(); t.until(() => t.figs().length === 1); expect(t.figs()[0]!.root.position.x).toBeCloseTo(t.p.x + 2); expect(t.figs()[0]!.presence).toBeLessThan(0.2); expect(t.figs()[0]!.mat.u.uFade.value).toBeLessThan(1); t.until(() => t.figs().length === 4); t.step(40); for (const f of t.figs()) { expect(f.presence).toBe(1); expect(f.mat.u.uFade.value).toBe(1); }
    const f = t.figs()[3]!; t.v.drop(4); t.step(6); expect(t.figs()).toHaveLength(4); expect(f.presence).toBeLessThan(0.8); expect(f.presence).toBeGreaterThan(0); t.step(30); expect(t.figs()).toHaveLength(3); expect(f.root.parent).toBeNull(); expect(t.stage.figs.has(t.v.actors[0]!.id)).toBe(false); t.v.leave(); t.step(40); expect(t.figs()).toEqual([]); expect(kids()).toBeLessThanOrEqual(base);
  });
  it('nur die beiden Nächsten tragen das feine Netz', () => { const t = camp(8); t.until(() => t.figs().length === 8); t.step(120); const fine = t.figs().filter((f) => f.mesh.geometry === f.model.geometry); expect(fine).toHaveLength(2); expect(Math.max(...fine.map((f) => f.root.position.x))).toBeCloseTo(t.p.x + 3); });
  it('außerhalb des Bildes ruht die Haltung; wer zurückkommt, zappelt nicht', () => {
    let on = true; const t = camp(1, { drawn: () => on }); t.until(() => t.figs().length === 1); t.step(40); const f = t.figs()[0]!; let n = 0; const up = f.update.bind(f); f.update = (...a) => { n++; up(...a); }; t.step(10); expect(n).toBe(10); on = false; t.step(3); n = 0; t.step(20); expect(n).toBe(0); const x = t.v.actors[0]!.x; t.v.move([[1, (x + 2.5) * 100, t.p.z * 100, 0]]); t.step(60); expect(f.root.position.x).toBeCloseTo(x + 2.5, 1); on = true; f.shown = true; t.step(2); expect(n).toBeGreaterThan(0); expect(Math.hypot((f as any).vx, (f as any).vz)).toBeLessThan(0.1);
  });
  it('bei 120 Bildern je Sekunde genügt jede zweite Haltung, der Ort folgt in jedem Bild', () => {
    const t = camp(3); t.until(() => t.figs().length === 3); t.step(40); const f = t.figs()[2]!; let n = 0, moved = 0, was = f.root.position.x; const up = f.update.bind(f); f.update = (...a) => { n++; up(...a); }; const x = f.root.position.x; for (let i = 0; i < 60; i++) { if (i % 12 === 0) t.v.move([[3, (x + (i / 12 + 1) * 0.5) * 100, t.p.z * 100, 157]]); t.step(1, 1 / 120); if (f.root.position.x > was + 1e-5) moved++; was = f.root.position.x; } expect(n).toBeGreaterThanOrEqual(29); expect(n).toBeLessThanOrEqual(31); expect(moved).toBeGreaterThan(30); expect(Math.hypot((f as any).vx, (f as any).vz)).toBeGreaterThan(2);
  });
  it('wechseln Kleidung und Farbsatz erst mit fertigem Modell und ohne neu zu erscheinen', () => {
    const t = camp(1); t.until(() => t.figs().length === 1); t.step(40); const f = t.figs()[0]!; t.v.add(t.card(0, { look: { weapon: 'greatsword', armorTier: 4, weaponTier: 3, tint: '#8a5cff' } as Visitor['look'] })); t.step(); expect(t.figs()[0]).toBe(f); t.until(() => t.figs()[0] !== f); expect(t.figs()[0]!.presence).toBe(1); expect(f.root.parent).toBeNull(); const g = t.figs()[0]!; t.v.add(t.card(0, { tint: 2, look: { weapon: 'greatsword', armorTier: 4, weaponTier: 3, tint: '#8a5cff' } as Visitor['look'] })); t.step(2); expect(t.figs()[0]).not.toBe(g);
  });
  it('gibt Modelle wieder frei, die niemand mehr trägt, aber nie eines, das noch gebraucht wird', () => {
    const t = camp(1), own = t.stage; t.until(() => t.figs().length === 1); const q = t.q, seen: Actor[] = []; for (let tier = 1; tier <= 5; tier++) for (let w = 1; w <= 3; w++) { const c = t.card(0, { look: { weapon: 'hammer', armorTier: tier, weaponTier: w, tint: '#8a5cff' } as Visitor['look'] }); for (const _ of [0]) figureModel('guardian', c.look, 0.65); t.v.add(c); t.step(2); seen.push({ ...t.v.actors[0]! }); }
    const left = seen.filter((a) => hasModel(a, q)); expect(left.length).toBeLessThanOrEqual(10); expect(left).toContainEqual(expect.objectContaining({ look: t.v.actors[0]!.look })); expect(hasModel(t.p, q)).toBe(true); expect(own.figs.get(t.p.id)!.root.parent).toBe(t.scene); t.step(3);
  });
  it('sind nie Teil der Welt: Kamera, Mitspieler und Umrisse wissen nichts von ihnen', () => { const t = camp(5); t.until(() => t.figs().length === 5); expect(t.w.state.actors.every((a) => a.id > 0)).toBe(true); expect(t.v.actors.every((a) => a.id < 0)).toBe(true); expect([...t.stage.figs.keys()].every((id) => id > 0)).toBe(true); });
});
describe('Die Welt wechselt, das Bild bleibt', () => {
  it('der eigene Held behält seine Figur, auch mit neuer Kennung; fremde Kennungen bekommen die richtige', () => {
    const { w, p } = world({ empty: true }), q = { ...qualityFor('low') }, scene = new THREE.Scene(), stage = new FigureStage(scene, createWorldUniforms(), () => q), foe = w.spawnEnemy('lost', p.x + 3, p.z, { level: 1, roomId: -1 }), s = { localId: p.id, state: w.state, map: w.map, alpha: 1, role: 'solo' } as unknown as GameSession; stage.sync(s, 1 / 60); const own = stage.figs.get(p.id)!, old = stage.figs.get(foe.id)!;
    const me = { ...p, id: foe.id } as Actor, wolf = { ...foe, id: p.id, defId: 'mist_witch' } as unknown as Actor, next = { ...s, localId: me.id, role: 'client', state: { ...w.state, tick: 1, actors: [wolf, me] } } as unknown as GameSession; stage.sync(next, 1 / 60); expect(stage.figs.get(me.id)).toBe(own); expect(own.root.parent).toBe(scene); expect(old.root.parent).toBeNull(); expect((stage.figs.get(wolf.id) as RiggedFigure).model.key).not.toBe((own as RiggedFigure).model.key); expect(stage.figs.size).toBe(2);
  });
});
