/** Wucht der Effekte: gezeichnete Körper je Element, Auslösung der Bodenflächen, sichtbare Schwungbögen, Schlagtiming der Helden. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { AnimClip, Element } from '../src/contracts/ids';
import type { Actor, Shape, SimEvent, Zone } from '../src/contracts/sim';
import type { GameSession } from '../src/contracts/app';
import { createEventFx } from '../src/render/fx/events';
import { ELEM, MATTER } from '../src/render/fx/palette';
import { openTilt } from '../src/render/fx/slashes';
import { SOLID, solidGeometry } from '../src/render/fx/solids';
import type { FxKit } from '../src/render/fx/types';
import { releaseOf, spot, type Place } from '../src/render/fx/zonesRelease';
import { zoneLook } from '../src/render/fx/zonesLooks';
import { isSafe } from '../src/render/fx/telegraphs';
import { qualityFor } from '../src/render/quality';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { getClip, snapU, type StyleId } from '../src/render/figures/anim/clips';
import { C, newPose, sampleClip } from '../src/render/figures/anim/pose';

const ELEMENTS = Object.keys(ELEM) as Element[];
/** Baukasten, der nur mitschreibt */
function recorder() {
  const log: { op: string; o: Record<string, unknown>; at: number }[] = [], shots: number[][] = []; let now = 0;
  const tex = { texture: new THREE.Texture() }, ctx = new Proxy({ scene: new THREE.Scene(), tex: { sprites: tex, detail: tex }, u: { uHero: { value: new THREE.Vector4() }, uFocus: { value: new THREE.Vector4() } }, heightAt: () => 0, figure: () => undefined, hitstop: (ids: number[], s: number) => shots.push([...ids, s]), lights: { hold() {}, flash() {} } } as Record<string, unknown>, { get: (t, k: string) => t[k] ?? (() => {}) });
  const kit = new Proxy({ ctx } as Record<string, unknown>, { get: (t, op: string) => t[op] ?? ((o: Record<string, unknown>) => { log.push({ op, o, at: now }); }) }) as unknown as FxKit;
  const actor = (id: number, team: string, x: number, o: object = {}) => ({ id, team, kind: team === 'heroes' ? 'player' : 'enemy', defId: '', x, y: 0, z: 0, px: x, pz: 0, vx: 0, vz: 0, facing: 0, radius: 0.5, scale: 1, statuses: [], stats: { maxHp: 100 }, action: null, dead: false, ...o }) as unknown as Actor;
  const actors = [actor(1, 'heroes', 0), ...Array.from({ length: 14 }, (_, i) => actor(i + 2, 'foes', 2 + (i % 4)))], s = { localId: 1, alpha: 1, state: { actors, projectiles: [], zones: [], pickups: [], setup: {}, run: {}, boss: null }, map: { rooms: [] }, setup: {}, run: {} } as unknown as GameSession, fx = createEventFx(kit);
  return { log, shots, fx, s, actors, send: (e: SimEvent) => fx.handle?.(e, s), step: (dt: number, n = 1) => { for (let i = 0; i < n; i++) { now += dt; fx.update?.(dt, s, new THREE.PerspectiveCamera()); } } };
}
const hit = (dst: number, element: Element, o: object = {}) => ({ type: 'hit', srcId: 1, dstId: dst, amount: 10, element, dir: 0, x: 2, z: 0, heavy: false, crit: false, ...o }) as unknown as SimEvent;

describe('Stoff der Elemente', () => {
  it('jedes Element hat einen eigenen Stoff, der fliegt und wächst', () => {
    for (const e of ELEMENTS) { const m = MATTER[e]; expect(m, e).toBeTruthy(); expect(SOLID[m.fly], e).toBeTypeOf('number'); expect(SOLID[m.grow], e).toBeTypeOf('number'); expect(m.color).not.toBe(m.lo); }
    expect(new Set(ELEMENTS.map((e) => MATTER[e].color)).size).toBe(ELEMENTS.length);
  });
  it('die Brocken bleiben leicht genug für den dichtesten Kampf', () => { const g = solidGeometry(), tris = (g.index ? g.index.count : g.getAttribute('position').count) / 3; expect(tris).toBeGreaterThan(8); expect(tris * 170).toBeLessThan(15000); g.dispose(); });
  it('jeder Treffer zeigt Form und Teilchen, ein schwerer mehr als ein leichter', () => {
    for (const e of ELEMENTS) { const n = (o: object) => { const r = recorder(); r.step(0.016); r.send(hit(2, e, o)); return r.log.reduce((a, q) => a + Number(q.o?.n ?? 1), 0); }; const light = n({}), heavy = n({ heavy: true }); expect(light, e).toBeGreaterThan(5); expect(heavy, e).toBeGreaterThan(light); }
  });
  it('vierzehn Treffer im selben Bild sprengen den Vorrat nicht', () => { const r = recorder(); r.step(0.016); for (let i = 0; i < 14; i++) r.send(hit(i + 2, 'fire', { heavy: true, crit: true })); const sum = (op: string) => r.log.filter((q) => q.op === op).reduce((a, q) => a + Number(q.o?.n ?? 1), 0); expect(sum('debris')).toBeLessThan(170); expect(sum('decal')).toBeLessThan(40); });
  it('ein Aufstieg ist sichtbar und dauert länger als ein Treffer', () => { const r = recorder(); r.step(0.016); r.fx.levelUp?.(1); r.step(0.05, 30); expect(r.log.length).toBeGreaterThan(6); expect(Math.max(...r.log.map((q) => q.at)) - Math.min(...r.log.map((q) => q.at))).toBeGreaterThan(0.2); });
});

describe('Bodenflächen lösen in ihrem Stoff aus', () => {
  const look = (l: string, element: Element = 'physical') => zoneLook({ look: l, element, tags: [], team: 'foes' } as never);
  it('Stein, Wasser, Eis, Feuer und Leere sind verschieden', () => { expect(['quake', 'geyser', 'frost_field', 'burning_ground', 'rift'].map((l) => releaseOf(look(l)))).toEqual(['stone', 'water', 'ice', 'fire', 'void']); });
  it('der Stoff tritt nur innerhalb der Trefferfläche aus', () => {
    const shapes: Shape[] = [{ k: 'circle', r: 3 }, { k: 'ring', r: 5, inner: 3 }, { k: 'cone', r: 6, arc: 1.4 }, { k: 'rect', l: 10, w: 2, offset: 1 }] as Shape[];
    for (const shape of shapes) for (const rot of [0, 1, 4]) { const p: Place = { x: 7, z: -3, rot, shape, area: 9, reach: 5 }; for (let i = 0; i < 40; i++) {
      const q = spot(p, i, 40), dx = q.x - p.x, dz = q.z - p.z, lz = dx * Math.sin(rot) + dz * Math.cos(rot), lx = dx * Math.cos(rot) - dz * Math.sin(rot), r = Math.hypot(lx, lz);
      const ok = shape.k === 'circle' ? r <= shape.r : shape.k === 'ring' ? r <= shape.r && r >= shape.inner : shape.k === 'cone' ? r <= shape.r && Math.abs(Math.atan2(lx, lz)) <= shape.arc / 2 + 1e-6 : Math.abs(lx) <= shape.w / 2 && lz >= (shape.offset ?? 0) && lz <= (shape.offset ?? 0) + shape.l; expect(ok, `${shape.k} ${i}`).toBe(true); } }
  });
});

describe('Schwung der Helden', () => {
  it('kein Bogen steht hochkant zur Kamera, die Schlagseite bleibt erhalten', () => { for (let i = 0; i < 64; i++) for (const t of [-1.35, -0.7, 0, 0.22, 0.95, 1.2]) { const d = (i / 64) * Math.PI * 2, q = openTilt(d, t); expect(Math.abs(0.819 * Math.cos(q) + 0.4055 * (Math.cos(d) - Math.sin(d)) * Math.sin(q))).toBeGreaterThan(0.45); expect(Math.sign(q)).toBe(Math.sign(t)); } });
  it('die Zeitverzerrung läuft nie rückwärts und lässt Ausholen und Erholung stehen', () => { let last = -1; for (let u = 0; u <= 3; u += 0.01) { const v = snapU(u); expect(v).toBeGreaterThan(last); last = v; } expect(snapU(0.7)).toBe(0.7); expect(snapU(2.5)).toBe(2.5); });
  it('jede Waffe holt aus und ist am schnellsten, wenn der Treffer fällt', () => {
    const p = newPose(), q = newPose(), styles: StyleId[] = ['sword', 'shield', 'great', 'maul', 'dual', 'staff', 'focus', 'totem'], strikes: AnimClip[] = ['attack1', 'attack2', 'attack3', 'heavy'];
    for (const style of styles) for (const name of strikes) {
      const clip = getClip(style, name)!; let best = 0, at = 0; const v = (u: number) => { sampleClip(clip, u - 0.01, p); sampleClip(clip, u + 0.01, q); let d = 0; for (let i = 0; i < 6; i++) d += (q[C.R + i]! - p[C.R + i]!) ** 2; return Math.sqrt(d); };
      for (let u = 0.8; u < 2.6; u += 0.01) { const s = v(u); if (s > best) { best = s; at = u; } } expect(at, `${style} ${name}`).toBeGreaterThan(0.88); expect(at, `${style} ${name}`).toBeLessThan(1.25);
      sampleClip(clip, 0.86, p); sampleClip(clip, 1.1, q); let way = 0; for (let i = 0; i < 6; i++) way += Math.abs(q[C.R + i]! - p[C.R + i]!); expect(way, `${style} ${name} Weg`).toBeGreaterThan(0.6);
    }
  });
});

describe('Bild folgt der Simulation', () => {
  it('im Bild des Treffers ist die Waffe unten, auch wenn der Trefferstopp sofort greift', () => {
    for (const id of ['cursed_knight', 'colossus', 'lost'] as const) {
      const a = { ...IDLE_ACTOR, kind: 'enemy', defId: id, stats: { maxHp: 100 }, hp: 100, statuses: [], anim: { clip: 'slam', t: 0, dur: 1, seq: 1 }, action: { id: 't', phase: 'windup', t: 0, windup: 0.6, active: 0.15, recover: 0.5, aim: 0, targetId: 0 } } as unknown as Actor, f = createFigure(a, qualityFor('medium')), v = new THREE.Vector3();
      const tip = () => { f.root.updateMatrixWorld(true); return f.socket('weaponTip', v).y; }; f.update(a, 0.8, null); for (let i = 0; i < 35; i++) { a.anim.t += 1 / 60; f.update(a, 1 / 60, null); } const up = tip();
      a.anim.t = 0.6; f.update(a, 0.001, null); expect(tip(), id).toBeLessThan(up * 0.7); f.dispose();
    }
  });
  it('wer vor dem Helden auftaucht, bricht sichtbar aus dem Boden, ferne Gegner bleiben still', () => {
    for (const [far, seen] of [[5, true], [60, false]] as const) { const r = recorder(); Object.assign(r.s!.state, { time: 9 }); r.actors[1]!.x = far; r.step(0.016); r.send({ type: 'spawn', actorId: 2, look: 'none' } as SimEvent); expect(r.log.some((q) => q.op === 'rise'), String(far)).toBe(seen); }
  });
  it('rettende Kreise gelten nie als Gefahr, das Echo des Wächters ist Stein und kein Wasser', () => {
    const z = (l: string, team: string, tags: string[] = []) => ({ look: l, team, tags, element: 'spirit' }) as unknown as Zone; expect(isSafe(z('safe_bubble', 'heroes', ['bubble']))).toBe(true); expect(isSafe(z('tide_gap', 'heroes'))).toBe(true); expect(isSafe(z('eclipse_dark', 'foes', ['light']))).toBe(false); expect(isSafe(z('warding_banner', 'heroes'))).toBe(false);
    expect(zoneLook({ look: 'echo_wave', element: 'shadow', tags: [], team: 'foes' } as never).ground).toBe('quake');
  });
});
