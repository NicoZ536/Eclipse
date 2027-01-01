import './packs.all';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { GameSession } from '../src/contracts/app';
import { SIGHT_MAX, createWorldUniforms } from '../src/render/core/world';
import { Occluders } from '../src/render/environment/occluders';
import { SightWindows } from '../src/render/sight';

const toCam = new THREE.Vector3(0, Math.sin(0.96), Math.cos(0.96)).normalize(), at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const pillar = () => new THREE.BoxGeometry(1, 5, 1).translate(0, 2.5, 0);
/** Tor: zwei Pfosten und ein Sturz, dazwischen frei */
function arch() { const parts = [new THREE.BoxGeometry(0.6, 4, 0.6).translate(-2, 2, 0), new THREE.BoxGeometry(0.6, 4, 0.6).translate(2, 2, 0), new THREE.BoxGeometry(4.6, 0.6, 0.6).translate(0, 4.3, 0)], pos: number[] = []; for (const p of parts) pos.push(...p.toNonIndexed().attributes.position!.array); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; }

describe('Verdeckung', () => {
  it('ohne Sichtfenster ist keines offen: Im Titel und in Filmen vor der ersten Karte gibt es sie noch nicht, und offen nähmen sie dem Bild die Konturen', () => { for (const b of createWorldUniforms().uWinB.value) expect(b.toArray()).toEqual([0, 0, 0, 0]); });
  it('erkennt Säulen vor, aber nicht hinter der Figur', () => {
    const o = new Occluders(); o.add(pillar(), at(10, 0, 10)); o.focus(10, 10);
    expect(o.blocked(new THREE.Vector3(10, 0.9, 8.5), toCam)).toBe(true); expect(o.blocked(new THREE.Vector3(10, 0.9, 11.2), toCam)).toBe(false); expect(o.blocked(new THREE.Vector3(12, 0.9, 8.5), toCam)).toBe(false);
  });
  it('lässt Durchgänge offen und berücksichtigt Drehung und Streckung', () => {
    const o = new Occluders(); o.add(arch(), at(10, 0, 10)); o.focus(10, 10);
    expect(o.blocked(new THREE.Vector3(10, 0.9, 9), toCam)).toBe(false); expect(o.blocked(new THREE.Vector3(12, 0.9, 9), toCam)).toBe(true);
    const r = new Occluders(); r.add(arch(), new THREE.Matrix4().compose(new THREE.Vector3(10, 0, 10), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), new THREE.Vector3(0.5, 1.4, 0.5))); r.focus(10, 10);
    expect(r.blocked(new THREE.Vector3(10, 0.9, 8.2), toCam)).toBe(true); expect(r.blocked(new THREE.Vector3(12, 0.9, 8.2), toCam)).toBe(false);
  });
  it('folgt bewegten Netzen und vergisst abgemeldete', () => {
    const o = new Occluders(), root = new THREE.Group(), m = new THREE.Mesh(pillar()); root.add(m); m.position.set(5, 0, 5); root.updateMatrixWorld(true); o.track(m); const p = new THREE.Vector3(5, 0.9, 3.5);
    expect(o.blocked(p, toCam)).toBe(true); m.position.x = 9; root.updateMatrixWorld(true); expect(o.blocked(p, toCam)).toBe(false); m.position.x = 5; root.updateMatrixWorld(true); o.untrack(m); expect(o.blocked(p, toCam)).toBe(false);
    const grow = { z: 0.4 }; o.track(m, grow); expect(o.blocked(p, toCam)).toBe(false); grow.z = 1; expect(o.blocked(p, toCam)).toBe(true);
  });
});

describe('Sichtfenster', () => {
  const setup = (foes = 0) => {
    const u = createWorldUniforms(), scene = new THREE.Scene(), w = new SightWindows(scene, u), cam = new THREE.PerspectiveCamera(35, 2, 1, 160), occ = new Occluders(); cam.position.set(10, 17, 22); cam.lookAt(10, 0.7, 10); cam.updateMatrixWorld();
    const actors = Array.from({ length: foes + 1 }, (_, i) => ({ id: i + 1, kind: i ? 'enemy' : 'player', team: i ? 'foes' : 'heroes', x: 10, z: 8.5, scale: 1, radius: 0.45, dead: false, boss: false })), figs = new Map(actors.map((a) => [a.id, { root: { position: new THREE.Vector3(a.x, 0, a.z) } }]));
    const s = { localId: 1, state: { actors } } as unknown as GameSession; occ.add(pillar(), at(10, 0, 10)); occ.focus(10, 10);
    return { u, scene, actors, step: (n: number, dt = 1 / 60) => { for (let i = 0; i < n; i++) w.update(s, figs as never, cam, dt, occ); }, move: (x: number) => { for (const f of figs.values()) f.root.position.x = x; }, /** Gegner hinter die Säule, Held daneben (0) oder ebenfalls dahinter (1) */ pose: (h: number) => { figs.get(1)!.root.position.x = h ? 10 : 15; }, ranks: () => [...(w as unknown as { wins: Map<number, { open: number; rank: number }> }).wins].filter(([, q]) => q.open > 0.99).sort((a, b) => a[1].rank - b[1].rank).map(([id]) => id), sum: () => u.uWinB.value.reduce((a, b) => a + b.w, 0), open: (i = 0) => u.uWinB.value[i]!.w, clear: () => w.clear() };
  };
  it('öffnet und schließt weich, ohne Sprung', () => {
    const t = setup(); t.step(1); expect(t.open()).toBeLessThan(0.1); let last = t.open(), jump = 0; for (let i = 0; i < 20; i++) { t.step(1); jump = Math.max(jump, t.open() - last); last = t.open(); } expect(t.open()).toBe(1); expect(jump).toBeLessThan(0.15);
    t.move(14); t.step(6); expect(t.open()).toBe(1); t.step(45); expect(t.open()).toBe(0);
  });
  it('öffnet und schließt bei 120 Bildern je Sekunde in derselben Zeit wie bei 60', () => {
    const half = (hz: number) => { const t = setup(3), out: number[] = []; for (let i = 0; i < 6; i++) { t.step(hz / 20, 1 / hz); out.push(t.open()); } t.step(hz, 1 / hz); out.push(t.open()); t.move(14); for (let i = 0; i < 12; i++) { t.step(hz / 20, 1 / hz); out.push(t.open()); } return out; };
    const slow = half(60), fast = half(120); expect(slow[6]).toBe(1); expect(slow.at(-1)).toBe(0); slow.forEach((v, i) => expect(Math.abs(v - fast[i]!), `Zeitpunkt ${i}`).toBeLessThan(0.3)); expect(fast.at(-1)).toBe(0);
  });
  it('bleibt ohne Verdeckung zu und zeichnet dann keine Kontur', () => { const t = setup(); t.move(14); t.step(30); expect(t.open()).toBe(0); expect(t.scene.children.some((c) => c.visible)).toBe(false); t.move(10); t.step(5); expect(t.scene.children.filter((c) => c.visible).length).toBe(2); t.clear(); expect(t.open()).toBe(0); expect(t.scene.children.some((c) => c.visible)).toBe(false); });
  it('gibt die Plätze den Nächsten und dem Boss, Verdrängte schließen weich', () => {
    const t = setup(9); t.actors.forEach((a, i) => { if (i) a.x = 10 + (10 - i) * 0.9; }); t.actors[9]!.boss = true; t.pose(0); t.step(60); const open = () => t.ranks();
    expect(open().length).toBe(SIGHT_MAX); expect(open()).toContain(10); expect(open()).toContain(9); expect(open()).not.toContain(2);
    let last = t.sum(), drop = 0; t.pose(1); for (let i = 0; i < 90; i++) { t.step(1); drop = Math.max(drop, last - t.sum()); last = t.sum(); } expect(drop).toBeLessThan(0.3); expect(open()[0]).toBe(1);
  });
  it('gibt zu viert jedem Helden ein Fenster, auch im Gedränge, aber keinem außerhalb des Bilds', () => {
    const t = setup(9); for (const a of t.actors.slice(6)) { a.kind = 'player'; a.team = 'heroes'; } t.actors.slice(1, 6).forEach((a, i) => { a.x = 10 + i * 0.2; }); t.step(60); expect(t.ranks()[0]).toBe(1); for (const id of [7, 8, 9, 10]) expect(t.ranks()).toContain(id);
    t.actors[9]!.x = 60; t.step(60); expect(t.ranks()).not.toContain(10); expect(t.ranks().length).toBe(SIGHT_MAX);
  });
  it('begrenzt die Zahl der Fenster, der Held behält Vorrang', () => { const t = setup(12); t.step(60); expect(t.u.uWinB.value.every((b) => b.w === 1)).toBe(true); expect(t.u.uWinB.value.length).toBe(SIGHT_MAX); });
  it('schließt für gefallene Gegner und liefert nie ungültige Werte', () => { const t = setup(2); t.step(30); expect(t.open(2)).toBe(1); t.actors[1]!.dead = t.actors[2]!.dead = true; t.step(40); expect(t.open(0)).toBe(1); expect(t.open(1)).toBe(0); for (const v of [...t.u.uWinA.value, ...t.u.uWinB.value]) expect(v.toArray().every(Number.isFinite)).toBe(true); });
});
