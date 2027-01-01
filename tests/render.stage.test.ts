import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { GameSession } from '../src/contracts/app';
import type { Actor } from '../src/contracts/sim';
import { createWorldUniforms } from '../src/render/core/world';
import { createFigure, hasNpc, prewarmFigures } from '../src/render/figures';
import { Regions } from '../src/sim/registry';
import type { RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { FigureStage, FINE_PARTY, makeFigure } from '../src/render/stage';
import { forgetView } from '../src/render/figures/core/stages';
import { setupFor, world } from './helpers';

const tris = (g: THREE.BufferGeometry) => g.index!.count / 3;
function party(heroes: number, foes = 18) {
  const { w, p } = world({ empty: true }); for (const c of (['shade', 'arcanist', 'soulcaller'] as const).slice(0, heroes - 1)) w.addPlayer(setupFor(c)); w.players.forEach((a, i) => { a.x = a.px = p.x + i * 1.5; a.z = a.pz = p.z; });
  for (let i = 0; i < foes; i++) { const a = w.spawnEnemy(i % 2 ? 'lost' : 'mist_witch', p.x, p.z, { level: 5, roomId: -1 }); a.x = a.px = p.x + Math.sin(i) * (3 + i * 0.3); a.z = a.pz = p.z + Math.cos(i) * (3 + i * 0.3); }
  const q = qualityFor('medium'), stage = new FigureStage(new THREE.Scene(), createWorldUniforms(), () => q), s = { localId: p.id, state: w.state, map: w.map, alpha: 1 } as unknown as GameSession;
  const step = (n = 1) => { for (let i = 0; i < n; i++) { w.state.tick++; stage.sync(s, 1 / 30); } }, fig = (a: Actor) => stage.figs.get(a.id) as RiggedFigure, fine = () => w.state.actors.filter((a) => fig(a).mesh.geometry === fig(a).model.geometry); return { w, p, stage, step, fig, fine };
}
describe('Figuren in der Gruppe', () => {
  it('zu viert teilen sich alle ein kleines Kontingent feiner Netze; der eigene Held gehört immer dazu', () => {
    const t = party(4); t.step(30); expect(t.fine().length).toBeLessThanOrEqual(FINE_PARTY); expect(t.fine()).toContain(t.p); const sum = t.w.state.actors.reduce((n, a) => n + tris(t.fig(a).mesh.geometry), 0), full = t.w.state.actors.reduce((n, a) => n + tris(t.fig(a).model.geometry), 0); expect(sum / full).toBeLessThan(0.82);
  });
  it('allein und zu zweit bleibt es bei der Staffelung der Figuren', () => { for (const n of [1, 2]) { const t = party(n, 4); t.step(12); expect(t.fine().length).toBe(n + 4); } });
  it('gleich weit entfernte Figuren wechseln das Netz nicht hin und her', () => {
    const t = party(4), foe = t.w.state.actors.filter((a) => a.kind === 'enemy').slice(0, 4); foe.forEach((a, i) => { a.x = a.px = t.p.x; a.z = a.pz = t.p.z + (i % 2 ? 1.2 : -1.2); }); t.step(30); let flips = 0, last = t.fine().map((a) => a.id).join(); for (let i = 0; i < 40; i++) { for (const a of foe) a.z = a.pz = a.z + (i % 2 ? 0.1 : -0.1) * (a.id % 2 ? 1 : -1); t.step(); const now = t.fine().map((a) => a.id).join(); if (now !== last) flips++; last = now; } expect(flips).toBeLessThanOrEqual(1);
  });
  it('tauscht die Figur beim Umziehen, auch bei Mitspielern; im Kampf wartet ein noch ungebautes Modell', () => {
    const t = party(2, 0), [me, mate] = t.w.players as [Actor, Actor]; t.step(); const a = t.fig(me), b = t.fig(mate); t.step(); expect(t.fig(me)).toBe(a); me.look = { ...me.look!, weapon: 'hammer', weaponTier: 4 }; t.step(); expect(t.fig(me)).not.toBe(a); expect(t.fig(me).model).not.toBe(a.model); expect(a.root.parent).toBeNull(); expect(t.fig(mate)).toBe(b);
    t.w.state.mood.danger = 1; mate.look = { ...mate.look!, armorTier: 5 }; t.step(3); expect(t.fig(mate)).toBe(b); t.w.state.mood.danger = 0; t.step(); expect(t.fig(mate)).toBe(b); /* jetzt entsteht es in Scheiben */ let n = 0; while (t.fig(mate) === b && n++ < 2000) t.step(); expect(t.fig(mate)).not.toBe(b); expect(b.root.parent).toBeNull(); const c = t.fig(me); me.look = { ...me.look!, tint: '#ff0000' }; t.step(); expect(t.fig(me)).not.toBe(c); expect(t.fig(me).model).toBe(c.model);
  });
  it('zu viert ruhen die hinteren Figuren in ihrem Gruppennetz: Niemand zeichnet dauernd zwei Netze ineinander', () => {
    const t = party(4), cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100); cam.position.set(t.p.x, 14, t.p.z + 12); cam.lookAt(t.p.x, 0, t.p.z); cam.updateMatrixWorld();
    const draw = () => { for (const a of t.w.state.actors) { const m = t.fig(a).mesh; m.onBeforeRender(null as never, null as never, cam, m.geometry, null as never, null as never); m.onAfterRender(null as never, null as never, cam, m.geometry, null as never, null as never); } };
    const twin = (a: Actor) => !!(t.fig(a) as unknown as { twin: unknown }).twin; for (let i = 0; i < 90; i++) { t.step(); draw(); }
    let busy = 0; const worn = t.w.state.actors.map((a) => t.fig(a).mesh.geometry); for (let i = 0; i < 30; i++) { t.step(); draw(); busy += t.w.state.actors.filter(twin).length; } expect(busy).toBe(0);
    expect(t.w.state.actors.map((a) => t.fig(a).mesh.geometry)).toEqual(worn); expect(t.fine().length).toBeLessThanOrEqual(FINE_PARTY); forgetView();
  });
  it('ganz zerfallene Figuren zeichnen nichts mehr', () => { const t = party(1, 1), a = t.w.state.actors[1]!; t.step(40); expect(t.fig(a).root.visible).toBe(true); a.dead = true; a.deadT = 1; t.step(); expect(t.fig(a).root.visible).toBe(true); a.deadT = 2.5; t.step(); expect(t.fig(a).root.visible).toBe(false); });
  it('Geister sind auf Mittel und Niedrig vereinfacht, auf Hoch unverändert', () => {
    for (const id of ['shadow_clone', 'spirit_guard', 'lost_soul'] as const) { const a = { kind: 'summon', defId: id } as Actor, raw = tris((createFigure(a, qualityFor('high')) as RiggedFigure).model.geometry); expect(tris((makeFigure(a, qualityFor('high')) as RiggedFigure).model.geometry)).toBe(raw); const before = tris((createFigure(a, qualityFor('medium')) as RiggedFigure).model.geometry), after = tris((makeFigure(a, qualityFor('medium')) as RiggedFigure).model.geometry); expect(after).toBeLessThan(before * 0.7); expect(after).toBeGreaterThan(before * 0.35); expect(tris((makeFigure(a, qualityFor('medium')) as RiggedFigure).model.geometry)).toBe(after); }
  });
  it('baut Figuren späterer Gebiete nur vor, solange der eigene Held stillsteht; ins Bild kommt davon nichts', () => {
    const { w, p } = world({ region: 'hub', empty: true }), q = qualityFor('low'), scene = new THREE.Scene(), stage = new FigureStage(scene, createWorldUniforms(), () => q), s = { localId: p.id, state: w.state, map: w.map, alpha: 1, reach: ['citadel'] } as unknown as GameSession, known = () => !!prewarmFigures([Regions.get('citadel').enemies[0]!.id], q).next().value;
    p.px = p.x - 0.1; for (let i = 0; i < 40; i++) stage.sync(s, 1 / 60); expect((stage as any).queue).toBeNull(); const kids = scene.children.length;
    p.px = p.x; p.pz = p.z; stage.sync(s, 1 / 60); for (let i = 0; i < 4000 && (stage as any).queue; i++) stage.sync(s, 1 / 60); expect(known()).toBe(true); expect(scene.children.length).toBe(kids);
  });
  it('zieht das am Portal gewählte Gebiet vor; Angefangenes geht danach weiter', () => {
    const { w, p } = world({ region: 'hub', empty: true }), q = { ...qualityFor('low') }, stage = new FigureStage(new THREE.Scene(), createWorldUniforms(), () => q), s = { localId: p.id, state: w.state, map: w.map, alpha: 1, reach: ['sanctum', 'valtheris'] } as unknown as GameSession, st = stage as unknown as { ahead: string | null; queue: unknown; scouted: Set<string> };
    p.px = p.x; p.pz = p.z; for (let i = 0; i < 3; i++) stage.sync(s, 1 / 60); expect(st.ahead).toBe('sanctum'); s.reach = ['valtheris', 'sanctum']; stage.sync(s, 1 / 60); expect(st.ahead).toBe('valtheris'); expect([...st.scouted]).toEqual(['valtheris']);
    for (let i = 0; i < 8000 && (st.queue || st.scouted.size < 2); i++) stage.sync(s, 1 / 60); expect([...st.scouted]).toEqual(['valtheris', 'sanctum']); expect(st.queue).toBeNull();
  });
  it('baut auf kleinen Geräten ungefragt nur die zwei wahrscheinlichsten Gebiete vor, die übrigen hinter einem Fenster oder auf Wahl', () => {
    const { w, p } = world({ region: 'hub', empty: true }), q = { ...qualityFor('low') }, stage = new FigureStage(new THREE.Scene(), createWorldUniforms(), () => q), s = { localId: p.id, state: w.state, map: w.map, alpha: 1, reach: ['sanctum', 'valtheris', 'woods', 'ashlands'] } as unknown as GameSession, st = stage as unknown as { queue: unknown; scouted: Set<string> };
    p.px = p.x; p.pz = p.z; const settle = () => { for (let i = 0, calm = 0; i < 20000 && calm < 5; i++) { stage.sync(s, 1 / 60); calm = st.queue ? 0 : calm + 1; } }; settle(); expect([...st.scouted]).toEqual(['sanctum', 'valtheris']);
    s.reach = ['ashlands', 'sanctum', 'valtheris', 'woods']; settle(); expect([...st.scouted]).toEqual(['sanctum', 'valtheris', 'ashlands']); stage.hold(true); settle(); expect([...st.scouted].at(-1)).toBe('woods');
  });
  it('baut die Bewohner der Zuflucht schon hinter dem Titel, ohne etwas ins Bild zu stellen', () => {
    const q = qualityFor('low'), scene = new THREE.Scene(), stage = new FigureStage(scene, createWorldUniforms(), () => q), st = stage as unknown as { queue: unknown }; stage.idle(); expect(st.queue).not.toBeNull(); for (let i = 0; i < 8000 && st.queue; i++) stage.idle();
    expect(st.queue).toBeNull(); expect(scene.children.length).toBe(0); for (const id of ['brannoc', 'ysolde', 'maera', 'corvin', 'talla', 'veyra']) { const steps = prewarmFigures(['npc_' + id], q); expect(steps.next().value).toBeTruthy(); } stage.idle(); expect(st.queue).toBeNull();
  });
  it('baut Zugezogene, die erst mit dem ersten Takt der Welt Platz nehmen, vorher in Schritten', () => {
    const { w, p } = world({ region: 'hub', empty: true }), q = { ...qualityFor('low') }, stage = new FigureStage(new THREE.Scene(), createWorldUniforms(), () => q), s = { localId: p.id, state: w.state, map: w.map, alpha: 1 } as unknown as GameSession; p.setup!.story = ['door_mill', 'boss_fleet_captain', 'boss_house_steward'];
    for (const id of ['guest_mill', 'swantje', 'guest_shepherd']) expect(hasNpc(id, q)).toBe(false); let n = 0; for (const _ of stage.casting(s)) n++; expect(n).toBeGreaterThan(20); for (const id of ['guest_mill', 'swantje', 'onno', 'guest_shepherd']) expect(hasNpc(id, q)).toBe(true); expect(hasNpc('guest_kiln', q)).toBe(false);
  });
  it('lässt einen Mitspieler, der unterwegs dazukommt, in Scheiben entstehen und wechselt Kleider erst mit fertigem Modell', () => {
    const { w, p } = world({ region: 'hub', empty: true }), q = { ...qualityFor('low') }, scene = new THREE.Scene(), stage = new FigureStage(scene, createWorldUniforms(), () => q), s = { localId: p.id, state: w.state, map: w.map, alpha: 1, role: 'client' } as unknown as GameSession; stage.sync(s, 1 / 60);
    const mate = { ...p, id: 9001, defId: 'soulcaller', look: { weapon: 'soulstaff', armorTier: 2, weaponTier: 2, tint: '#88aaff' }, mem: {} } as unknown as Actor, other = (tier: number) => { mate.look = { ...mate.look!, armorTier: tier }; }; w.state.actors.push(mate);
    const until = (ok: () => boolean) => { let n = 0; while (!ok() && n < 8000) { stage.sync(s, 1 / 60); n++; } return n; }; expect(until(() => stage.figs.has(9001))).toBeGreaterThan(1); const was = stage.figs.get(9001)!; expect(scene.children).toContain(was.root);
    other(4); expect(until(() => stage.figs.get(9001) !== was)).toBeGreaterThan(1); expect(scene.children).not.toContain(was.root); expect(scene.children).toContain(stage.figs.get(9001)!.root);
    const mine = stage.figs.get(p.id)!; p.look = { weapon: 'greatsword', armorTier: 4, weaponTier: 4, tint: '#cc8844' } as Actor['look']; stage.sync(s, 1 / 60); expect(stage.figs.get(p.id)).not.toBe(mine); // der eigene Held sofort
  });
});
