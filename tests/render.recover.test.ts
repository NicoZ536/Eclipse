/** „Es beginnt flüssig, wird nach wilden Kämpfen aber langsamer und erholt sich nicht“: Nach einem schweren Kampf zu viert verlangt das Bild dieselbe Arbeit wie davor. */
import './packs.all';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { GameSession } from '../src/contracts/app';
import type { SimEvent } from '../src/contracts/sim';
import { LightPool } from '../src/render/core/lights';
import type { BakedTextures } from '../src/render/core/textures';
import { createWorldUniforms } from '../src/render/core/world';
import { createFx } from '../src/render/fx';
import { Governor, qualityFor } from '../src/render/quality';
import { Pacer } from '../src/render/pacing';
import { FigureStage } from '../src/render/stage';
import { Projector } from '../src/ui/hud/project';
import { Space } from '../src/ui/hud/space';
import { Numbers } from '../src/ui/hud/numbers';
import type { HudFrame } from '../src/ui/hud/frame';
import type { Ui } from '../src/ui/core/ctx';
import { heroStill, waitingStills } from '../src/ui/panels/hero/still';
import { newCharacter, newProfile } from '../src/meta/profile';
import { drive } from './ai.bot';
import { setupFor, world } from './helpers';

const DT = 1 / 60;
/** So viel Oberfläche, wie die Zahlen brauchen */
function element(): any {
  const e: any = { children: [], style: {}, className: '', textContent: '', offsetWidth: 40, append: (...c: any[]) => e.children.push(...c), appendChild: (c: any) => e.children.push(c), replaceChildren: (...c: any[]) => { e.children = c; }, isConnected: true, querySelector: () => null, cloneNode: () => element(), classList: { add() {}, remove() {} }, setAttribute() {}, addEventListener() {} }; return e;
}
beforeAll(() => { vi.stubGlobal('Node', class {}); vi.stubGlobal('document', { createElement: element, createTextNode: (t: string) => t, documentElement: {} }); vi.stubGlobal('getComputedStyle', () => ({ fontSize: '16px' })); });
afterAll(() => vi.unstubAllGlobals());

/** Welt, Figuren, Effekte, Lichter und Zahlen wie im Spiel, nur ohne Grafikkarte */
function field() {
  const { w, p } = world({ empty: true }), q = qualityFor('medium', 'strong'), scene = new THREE.Scene(), u = createWorldUniforms(), stage = new FigureStage(scene, u, () => q), lights = new LightPool(scene, q), cam = new THREE.PerspectiveCamera(30, 852 / 393, 1, 160);
  for (const c of ['shade', 'arcanist', 'soulcaller'] as const) w.addPlayer(setupFor(c)); w.players.forEach((a, i) => { a.x = a.px = p.x + (i % 2) * 1.5; a.z = a.pz = p.z + (i >> 1) * 1.5; });
  const texture = () => ({ texture: new THREE.Texture() }), tex = { detail: texture(), ground: texture(), sprites: texture() } as unknown as BakedTextures, s = { localId: p.id, state: w.state, map: w.map, alpha: 1, role: 'solo' } as unknown as GameSession;
  const fx = createFx({ scene, q, u, tex, lights, figure: (id) => stage.figs.get(id), shake() {}, kick() {}, flash() {}, shock() {}, hitstop: (ids, t) => stage.hitstop(ids, t), heightAt: () => 0 });
  const ui = { app: { settings: { damageNumbers: true, reducedMotion: false } } }, numbers = new Numbers(ui as never, 24), space = new Space(); space.w = 852; space.h = 393; const f = { s, me: p, eye: p, dt: DT, now: 0, byId: new Map(), space, cam: new Projector(), busy: false, party: [] } as unknown as HudFrame;
  const home = { x: p.x, z: p.z }, sent = { events: 0 };
  /** ein Bild; `fight` führt die Helden */
  const frame = (fight: boolean) => {
    for (const a of w.players) { a.hp = a.stats.maxHp; a.downed = false; if (fight) drive(w, a, { seed: a.id }); else w.inputs.delete(a.id); } w.step(); const ev: SimEvent[] = w.drain(); sent.events += ev.length;
    f.byId.clear(); for (const a of w.state.actors) f.byId.set(a.id, a); for (const e of ev) { fx.handle(e, s); stage.handle(e, s); numbers.event(e, f); }
    stage.sync(s, DT); cam.position.set(p.x + 12, 16, p.z + 12); cam.lookAt(p.x, 0, p.z); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); fx.update(DT, s, cam); lights.update(DT, new THREE.Vector3(p.x, 0, p.z));
    f.now += DT; f.cam.read((x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return { x: ((v.x + 1) / 2) * 852, y: ((1 - v.y) / 2) * 393, visible: v.z < 1 }; }, p.x, p.z, 852, 393); space.begin(); numbers.frame(f);
  };
  const play = (sec: number, fight = false) => { for (let i = 0; i < sec * 60; i++) frame(fight); };
  /** Was das nächste Bild zu tun hat */
  const load = () => {
    const o = { knoten: 0, netze: 0, exemplare: 0, lichter: 0, leuchtend: 0, blitze: (lights as unknown as { flashes: unknown[] }).flashes.length, figuren: stage.figs.size, trefferstopps: (stage as unknown as { stops: Map<number, number> }).stops.size, zonen: w.state.zones.length, geschosse: w.state.projectiles.length, zahlen: 0 };
    scene.traverse((n) => { o.knoten++; const l = n as THREE.PointLight; if (l.isPointLight) { o.lichter++; if (l.intensity > 1e-3) o.leuchtend++; } });
    scene.traverseVisible((n) => { const m = n as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry as THREE.InstancedBufferGeometry, many = g.isInstancedBufferGeometry ? g.instanceCount : (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1; if (many > 0) o.netze++; o.exemplare += Number.isFinite(many) ? many : 0; });
    o.zahlen = (numbers.el as unknown as { children: any[] }).children.filter((e) => e.style.display !== 'none').length; return o;
  };
  /** Horde um die Helden, jede Sekunde aufgefüllt */
  const horde = (sec: number) => { const ids = ['lost', 'mist_witch', 'thorn_beast', 'ruin_archer'] as const; for (let t = 0; t < sec; t++) { const n = w.state.actors.filter((a) => a.team === 'foes' && !a.dead).length; for (let k = n; k < 24; k++) { const a = w.spawnEnemy(ids[k % 4]!, p.x + Math.sin(k * 2.4) * 5, p.z + Math.cos(k * 2.4) * 5, { level: 1, roomId: -1, elite: k % 6 ? [] : undefined }); a.mem.alert = true; } play(1, true); } };
  /** Alle Gegner fallen, die Beute ist aufgesammelt, die Gruppe steht wieder, wo sie stand */
  const end = () => { for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) { a.hp = 0; a.dead = true; a.action = null; } w.state.pickups.length = 0; w.players.forEach((a, i) => { a.x = a.px = home.x + (i % 2) * 1.5; a.z = a.pz = home.z + (i >> 1) * 1.5; }); };
  return { w, play, horde, end, load, sent };
}

describe('Last nach einem schweren Kampf', () => {
  it('Figuren, Effekte, Lichter, Zonen, Geschosse und Zahlen kosten danach so viel wie davor, auch nach dem dritten Kampf', () => {
    const t = field(); t.play(5); const before = t.load(); let peak = before;
    for (let n = 0; n < 3; n++) {
      t.sent.events = 0; t.horde(8); peak = t.load(); expect(t.sent.events).toBeGreaterThan(300); // es war wirklich ein Gefecht
      t.end(); t.play(24 /* ein Geisterwächter steht 20 s und braucht einen Augenblick zum Vergehen */); expect(t.load(), `nach Kampf ${n + 1}`).toEqual(before);
    }
    expect(peak.figuren).toBeGreaterThan(before.figuren + 15); expect(peak.netze).toBeGreaterThan(before.netze + 15); expect(peak.zahlen).toBeGreaterThan(2);
  }, 120_000);

  // iPhone mit 120 Hz: in Ruhe 5 ms je Bild, im Kampf weit mehr (bei voller Schärfe): Einmal reicht es nicht für 60 Bilder, einmal nicht einmal für 30
  for (const heavy of [24, 45]) it(`Bildtakt, Schärfe und Stufe stehen nach jedem von fünf Kämpfen mit ${heavy} ms binnen zehn Sekunden wieder wie davor`, () => {
    const p = new Pacer(), g = new Governor(true, 'medium', 'medium'); g.min = 0.75; g.cool = 0.875; p.onLevel(); const T = 1000 / 120; let now = 0, last = 0, done = 0, drawn = 0;
    const run = (sec: number, fight: boolean) => { drawn = 0; for (const till = now + sec * 1000; now < till; ) { now += T; if (done > now + 0.1 * T) continue; const cost = (fight ? heavy : 5) * (0.2 + 0.8 * g.scale ** 2); if (!(p.step(Math.round(now), Math.min(cost, 6), fight) > 0)) continue; g.busy = fight; g.frame(now - last, Math.min(cost, 6)); last = now; done = now + cost; drawn++; } return drawn / sec; };
    run(20, false); const calm = run(10, false), state = () => ({ tick: p.tick, every: p.every, braked: p.braked, scale: g.scale, tier: g.tier, held: g.held }), before = state(); expect(calm).toBeGreaterThan(115);
    for (let n = 0; n < 5; n++) { expect(run(40, true)).toBeLessThan(62); run(10, false); expect(state(), `nach Kampf ${n + 1}`).toEqual(before); expect(run(10, false)).toBeGreaterThan(115); }
  });

  it('geschlossene Fenster bleiben nicht hängen: Eine Bühne des Helden steht nur auf der Warteliste, bis ihr Bild da ist', async () => {
    let done: (c: unknown) => void = () => {}, orders = 0; const hero = newCharacter('Test', 'shade'), ui = { app: { profile: newProfile(), session: null, social: { party: null } }, render: { still: () => { orders++; return new Promise((ok) => { done = ok; }); } } } as unknown as Ui, tick = () => new Promise((ok) => setTimeout(ok, 0));
    const closed = heroStill(ui, hero) as any, open = heroStill(ui, hero) as any; expect([orders, waitingStills()]).toEqual([1, 2]); closed.isConnected = false; const picture = element(); done(picture); await tick();
    expect(waitingStills()).toBe(0); expect(open.children).toContain(picture); for (let i = 0; i < 20; i++) expect((heroStill(ui, hero) as any).children).toContain(picture); expect([orders, waitingStills()]).toEqual([1, 0]);
  });
});
