import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { NAV, cleanPrefs } from '../src/editor/core/prefs';
import * as flight from '../src/editor/core/flight';
import { Grip, type GripShape, RING, type Space, partId, toward } from '../src/editor/game/grip';
import { type Point, type Pose, RULES, View, type ViewPointer } from '../src/editor/game/view';
import type { Eye } from '../src/editor/shell/navigate/eye';
import { Navigator } from '../src/editor/shell/navigate/navigator';
import { cleanViews, Views } from '../src/editor/shell/navigate/views';
import { Wheel, type WheelLike, factor, guess } from '../src/editor/core/wheel';

const start: Pose = { x: 3, y: 12, z: 14, yaw: 2.6, pitch: 0.7, fov: 35 }, far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** Lage einer Stelle im Bild: rechts, hoch, in halben Bildhöhen */
const seen = (p: Pose, c: Point) => { const { r, u, f } = flight.basis(p.yaw, p.pitch), d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z }, z = flight.dot(d, f) * flight.spread(p.fov); return [flight.dot(d, r) / z, flight.dot(d, u) / z] as const; };
const near = (a: readonly [number, number], b: readonly [number, number], n = 6) => { expect(a[0]).toBeCloseTo(b[0], n); expect(a[1]).toBeCloseTo(b[1], n); };

describe('Freie Kamera', () => {
  const spot = { x: 1, y: 0.5, z: 4 };
  it('Kreisen lässt die Stelle im Bild stehen, auch neben der Mitte, und hält den Abstand', () => {
    const q = flight.orbit(start, spot, 0.4, -0.2); near(seen(q, spot), seen(start, spot)); expect(far(q, spot)).toBeCloseTo(far(start, spot), 9);
  });
  it('Heranfahren hält die Stelle unter der Maus und kommt nie näher als erlaubt', () => {
    const q = flight.zoom(start, spot, 0.8); near(seen(q, spot), seen(start, spot)); expect(far(q, spot)).toBeCloseTo(far(start, spot) * 0.8, 9);
    let p = start; for (let i = 0; i < 200; i++) p = flight.zoom(p, spot, 0.7, 1.4); expect(far(p, spot)).toBeCloseTo(1.4, 6);
  });
  it('Ohne Tiefe bleibt das Gezeigte gleich groß, was dahinter liegt schrumpft kaum', () => {
    const { f } = flight.basis(start.yaw, start.pitch), ahead = (d: number) => ({ x: start.x + f.x * d, y: start.y + f.y * d, z: start.z + f.z * d }), mid = ahead(15), back = ahead(19), q = flight.lens(start, 15, flight.FLAT_FOV), size = (p: Pose, c: Point) => 1 / (far(p, c) * flight.spread(p.fov));
    expect(size(q, mid)).toBeCloseTo(size(start, mid), 6); expect(size(q, back) / size(q, mid)).toBeGreaterThan(0.96); expect(size(start, back) / size(start, mid)).toBeLessThan(0.8); expect(flight.isFlat(q)).toBe(true);
    expect(far(flight.lens(q, far(q, mid), 35), start)).toBeLessThan(1e-6);
  });
  it('Seiten blicken gerade und aus demselben Abstand auf die Stelle', () => {
    for (const s of ['front', 'back', 'left', 'right', 'top', 'bottom'] as const) { const q = flight.sided(start, spot, 9, s); expect(far(q, spot)).toBeCloseTo(9, 9); near(seen(q, spot), [0, 0]); }
    expect(flight.sided(start, spot, 9, 'front').z).toBeGreaterThan(spot.z + 8); expect(flight.sided(start, spot, 9, 'right').x).toBeGreaterThan(spot.x + 8); expect(flight.sided(start, spot, 9, 'top').y).toBeGreaterThan(spot.y + 8);
  });
  it('Eine Fahrt beginnt und endet genau, dreht den kurzen Weg und hält unterwegs Abstand', () => {
    const c = { x: 0, y: 1, z: 0 }, a = flight.sided({ ...start, yaw: 3 }, c, 8, 'front'), b = flight.orbit(a, c, 0.6, 0.3); expect(flight.between(a, b, 8, 8, 0)).toEqual(a); expect(flight.between(a, b, 8, 8, 1)).toEqual(b);
    for (const k of [0.2, 0.5, 0.8]) expect(far(flight.between(a, b, 8, 8, k), c)).toBeCloseTo(8, 6); expect(flight.turnTo(3.1, -3.1)).toBeCloseTo(0.0832, 3);
  });
});

describe('Schwelle beim Ziehen', () => {
  it('zieht nur die Schwelle ab, auch wenn schon der erste Schritt groß ist', () => {
    expect(flight.beyond(3, 0, 4)).toBeNull(); expect(flight.beyond(0, 0, 0)).toBeNull(); const a = flight.beyond(60, 0, 4)!; expect(a[0]).toBeCloseTo(56, 9); const b = flight.beyond(30, 40, 5)!; expect(b[0]).toBeCloseTo(27, 9); expect(b[1]).toBeCloseTo(36, 9);
    /* langsam und schnell kommen gleich weit */ let slow = 0, open = false, from = 0; for (let x = 1; x <= 60; x++) { if (open) { slow += x - from; from = x; } else { const d = flight.beyond(x - from, 0, 4); if (d) { open = true; slow += d[0]; from = x; } } } expect(slow).toBeCloseTo(a[0], 9);
  });
});

describe('Rad, zwei Finger, Kneifen', () => {
  const e = (o: Partial<WheelLike>): WheelLike => ({ deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, timeStamp: 0, ...o });
  it('erkennt Mäuse und Trackpads an dem, was die Browser melden', () => {
    for (const m of [{ deltaY: 100, wheelDeltaY: -120 }, { deltaY: 3, deltaMode: 1 }, { deltaY: 4.000244140625, wheelDeltaY: -12 }, { deltaY: 80, wheelDeltaY: -120 }, { deltaY: 120 }, /* Safari, Maus ohne Beschleunigung */ { deltaY: 40, wheelDeltaY: -120 }, { deltaY: -120, wheelDeltaY: 360 }]) expect(guess(e(m)), JSON.stringify(m)).toBe('mouse');
    for (const m of [{ deltaY: 2, wheelDeltaY: -6 }, { deltaX: 3, deltaY: 1 }, { deltaX: -7, wheelDeltaX: 21 }, { deltaY: 6 }]) expect(guess(e(m)), JSON.stringify(m)).toBe('trackpad');
  });
  it('bleibt bis zum Ende einer Geste dabei', () => {
    const w = new Wheel(), wheel = { deltaY: 100, wheelDeltaY: -120 }, finger = { deltaY: 2, wheelDeltaY: -6 }; expect(w.read(e({ ...finger, timeStamp: 1000 }))).toBe('scroll'); expect(w.read(e({ ...wheel, timeStamp: 1050 }))).toBe('scroll'); expect(w.read(e({ ...wheel, timeStamp: 1600 }))).toBe('wheel'); expect(w.read(e({ ...finger, ctrlKey: true, timeStamp: 3000 }))).toBe('pinch');
  });
  it('eine Einstellung geht der Erkennung vor', () => { const w = new Wheel(); expect(w.read(e({ deltaY: 2, wheelDeltaY: -6, timeStamp: 1000 }), 'mouse')).toBe('wheel'); expect(w.read(e({ deltaY: 100, wheelDeltaY: -120, timeStamp: 5000 }), 'trackpad')).toBe('scroll'); });
  it('zoomt nie in einem Satz, hin und zurück hebt sich auf', () => { for (const d of [1, 40, 100, 3000]) for (const r of ['wheel', 'pinch'] as const) { const k = factor(e({ deltaY: d }), r); expect(k).toBeGreaterThan(1); expect(k).toBeLessThan(1.35); expect(k * factor(e({ deltaY: -d }), r)).toBeCloseTo(1, 9); } });
});

interface Past { pose: Pose; free: boolean; scope: string }
/** Bild ohne Spiel: freie Kamera um den Ursprung */
function eye(): Eye & { p: Pose; loose: boolean; past: Past[] } {
  const o = {
    p: { ...start }, loose: false, past: [] as Past[], ready: true, scope: 'probe', least: 0.5, get free() { return o.loose; }, pose: () => ({ ...o.p }), set(p: Pose) { o.p = { ...p }; }, size: () => ({ w: 1000, h: 800 }), take() { o.loose = true; }, centre: () => ({ x: 0, y: 0, z: 0 }), under: () => null,
    show() { o.p = flight.framed(o.p, { x: 0, y: 0, z: 0 }, 2); }, remember() { o.past.push({ pose: { ...o.p }, free: o.loose, scope: 'probe' }); }, recall: () => o.past.pop() ?? null, get home() { return o.loose ? { label: 'Spielkamera', title: '', run: () => { o.loose = false; o.p = { ...start }; } } : null; },
  };
  return o;
}
describe('Führung der Kamera', () => {
  it('Wer sie anfasst, bekommt sie frei; zurück führt Schritt für Schritt bis zur eigenen Kamera des Bildes', () => {
    let t = 0; const o = eye(), n = new Navigator(o, () => t); n.pan(10, 0); expect(o.free).toBe(true); t += 50; n.pan(10, 0); expect(o.past.length).toBe(1); const moved = { ...o.p }; t += 5000; n.turn(30, 0); expect(o.past.length).toBe(2);
    expect(n.back()).toBe(true); expect(n.gliding).toBe(true); t += 1000; n.frame(); expect(far(o.p, moved)).toBeLessThan(1e-9); expect(n.back()).toBe(true); expect(o.free).toBe(false); expect(n.back()).toBe(false);
  });
  it('Das Bild folgt der Hand Punkt für Punkt, gleich wie weit weg', () => {
    const c = { x: 0, y: 0, z: 0 }; for (const k of [1, 0.3, 4]) { const o = eye(); o.p = flight.zoom(flight.framed(start, c, 5), c, k); const n = new Navigator(o, () => 0), a = seen(o.p, c); n.pan(40, -30); const b = seen(o.p, c); expect((b[0] - a[0]) * 400).toBeCloseTo(40, 6); expect((b[1] - a[1]) * 400).toBeCloseTo(30, 6); }
  });
});

describe('Gemerkte Ansichten', () => {
  it('gelten je Schauplatz, überstehen das Neuladen und fremde Daten', () => {
    const box = new Map<string, string>(), store = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) }, v = new Views(store); expect(v.fresh('a')).toBe('Ansicht 1'); v.save('a', 'Ansicht 1', start); v.save('b', 'Tor', start); v.save('a', 'Ansicht 1', { ...start, x: 9 });
    expect(new Views(store).of('a')).toEqual([{ scope: 'a', name: 'Ansicht 1', pose: { ...start, x: 9 } }]); expect(v.fresh('a')).toBe('Ansicht 2'); v.drop('a', 'Ansicht 1'); expect(v.of('a')).toEqual([]);
    expect(cleanViews([{ name: 'x', scope: 'a', pose: { ...start, x: NaN } }, null, 7, { name: 'y', scope: 'a', pose: { ...start, fov: 0 } }])).toEqual([]); expect(cleanViews('kaputt')).toEqual([]);
  });
  it('Vorlieben zu Kamera und Anfassern vertragen kaputte Werte', () => { expect(cleanPrefs({}).nav).toEqual(NAV); expect(cleanPrefs({ nav: { device: 'maus', speed: 99, pull: -3, space: { bone: 'quer' }, grid: { bone: 'x', film: 0 } } }).nav).toMatchObject({ device: 'auto', speed: 4, pull: 0.05, space: NAV.space, grid: { bone: 0.05, film: 0.001 } }); });
});

// ---- Anfasser ohne Spiel: Bild von 1000 × 800 Punkten, Blick auf den Ursprung
function stage(yaw: number, pitch: number, d: number, unit = 1): { v: View; g: Grip } {
  const cam = new THREE.PerspectiveCamera(35, 1000 / 800, 0.05, 400), { f } = flight.basis(yaw, pitch); cam.position.set(-f.x * d, -f.y * d, -f.z * d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const v = new View({ cam, update() {}, focus: new THREE.Vector3() } as never, { domElement: { clientWidth: 1000, clientHeight: 800 } } as never); v.unit = unit; return { v, g: new Grip({ view: v, window: undefined as never }, () => v.layer('probe'), () => 'scene') };
}
const at = (v: View, x: number, y: number, more: Partial<ViewPointer> = {}): ViewPointer => ({ x, y, button: 0, buttons: 1, shift: false, ctrl: false, alt: false, ray: v.rayAt(x, y).clone(), ground: null, ...more }), O = new THREE.Vector3(), I = new THREE.Quaternion();
const MOVE: GripShape = { move: ['x', 'y', 'z'], turn: [], size: 'none', free: 'floor' }, TURN: GripShape = { move: [], turn: ['x', 'y', 'z'], size: 'none' }, ALL: GripShape = { move: ['x', 'y', 'z'], turn: ['x', 'y', 'z'], size: 'free' };
const typing = (g: Grip) => (...l: string[]) => l.map((k) => g.key({ key: k, ctrlKey: false, metaKey: false }));

describe('Gemeinsamer Anfasser', () => {
  it('kein Griff springt, auch nicht flach, nah am Auge oder quer durch die Mitte', () => {
    let steps = 0, far = 0, turn = 0, first = 0;
    for (const shape of [MOVE, TURN]) for (const pitch of [0, 0.05, 0.6, 1.5]) for (const yaw of [0, 0.02, 0.8, 2.3]) for (const d of [0.2, 5]) {
      const { v, g } = stage(yaw, pitch, d); g.show(O, I, shape, 'world'); const m = v.scaleAt(0, 0, 0);
      for (let a = 0; a < 24; a++) for (const r of [0, 30, 50, 74]) {
        const x = 500 + Math.cos(a * 0.262) * r, y = 400 + Math.sin(a * 0.262) * r, h = g.hit(x, y); if (!h) continue; g.grab(h, at(v, x, y)); let was = g.pull(at(v, x, y)), px = x, py = y; if (!was) continue; first = Math.max(first, was.by.length(), Math.abs(was.deg));
        for (let k = 1; k < 40; k++) { const dx = Math.cos(k * 0.4 + a) * 6, dy = Math.sin(k * 0.3 + a) * 6, l = Math.hypot(dx, dy); px += dx; py += dy; const s = g.pull(at(v, px, py)); if (!s) continue; far = Math.max(far, s.by.distanceTo(was.by) / m / l); turn = Math.max(turn, Math.abs(s.deg - was.deg) / l); was = s; steps++; } g.release();
      }
    }
    expect(steps).toBeGreaterThan(5000); expect(first).toBeLessThan(1e-9); expect(far).toBeLessThan(6); expect(turn).toBeLessThan((1.2 / RING) * 57.3);
  });
  it('Griffe sind mindestens zehn sichtbare Punkte breit, auch bei verkleinertem Bild', () => {
    for (const unit of [1, 2.5]) { const { v, g } = stage(2.3, 0.5, 6, unit); g.show(O, I, MOVE, 'world'); const s = v.slope(O, { x: 1, y: 0, z: 0 }), l = Math.hypot(s.x, s.y), k = v.scaleAt(0, 0, 0) * unit * 62, x = 500 + s.x * k, y = 400 + s.y * k; let wide = 0; for (let q = -20; q <= 20; q += 0.5) if (g.hit(x - (s.y / l) * q * unit, y + (s.x / l) * q * unit)?.kind === 'axis') wide += 0.5; expect(wide).toBeGreaterThanOrEqual(10); }
  });
  it('Hin und zurück am Ring endet, wo es begann', () => {
    const { v, g } = stage(0.6, 0.9, 5), way = [[574, 380], [560, 350], [530, 330], [500, 326]] as const; g.show(O, I, TURN, 'view'); g.grab({ kind: 'turn', axis: 'z' }, at(v, 574, 400)); for (const [x, y] of way) g.pull(at(v, x, y));
    const there = g.pull(at(v, 500, 326))!.deg; expect(there).toBeGreaterThan(70); expect(there).toBeLessThan(100); for (const [x, y] of [...way].reverse()) g.pull(at(v, x, y)); expect(Math.abs(g.pull(at(v, 574, 400))!.deg)).toBeLessThan(0.5);
  });
  it('eine getippte Zahl gilt genau, mit Komma, Minus, Löschen und zwei Achsen', () => {
    const { v, g } = stage(2.3, 0.6, 6), key = typing(g), p = at(v, 500, 400); g.show(O, I, ALL, 'world'); g.grab({ kind: 'axis', axis: 'x' }, p); key('1', ',', '2', '5'); let r = g.pull(at(v, 700, 100))!; expect(r.by.x).toBeCloseTo(1.25, 9); expect(r.by.y).toBe(0); expect(g.text(r)).toBe('X 1,25| m');
    key('-'); expect(g.pull(p)!.by.x).toBeCloseTo(-1.25, 9); key('Backspace', 'Backspace', 'Backspace', 'Backspace', 'Backspace'); expect(g.pull(p)!.by.length()).toBeLessThan(1e-9); expect(key('Enter')).toEqual([null]); g.release();
    g.grab({ kind: 'plane', axis: 'y' }, p); expect(key('2', 'Tab', '3', 'Enter')).toEqual(['typed', 'typed', 'typed', 'done']); r = g.pull(p)!; expect([r.by.x, r.by.y, r.by.z]).toEqual([2, 0, 3]); g.release();
    g.grab({ kind: 'turn', axis: 'y' }, p); key('4', '5'); r = g.pull(p)!; expect(r.deg).toBe(45); expect(g.text(r)).toBe('45|°'); g.release(); g.grab({ kind: 'all' }, p); key('2'); expect(g.pull(p)!.size).toEqual({ x: 2, y: 2, z: 2 }); g.release(); expect(key('1')).toEqual([null]);
  });
  it('rastet auf glatte Werte der Welt, Strg kehrt es um', () => {
    const { v, g } = stage(2.3, 0.6, 6), p = new THREE.Vector3(0.2, 0, 0.7), off = (x: number) => Math.abs(x * 2 - Math.round(x * 2)); v.rules = () => ({ ...RULES, space: 'world', snap: true, grid: 0.5, turn: 15 }); g.show(p, I, MOVE); g.grab({ kind: 'axis', axis: 'x' }, at(v, 500, 400), { place: p });
    let r = g.pull(at(v, 380, 460))!; expect(off(p.x + r.by.x)).toBeLessThan(1e-6); expect(Math.abs(r.by.x)).toBeGreaterThan(0.2); r = g.pull(at(v, 383, 461, { ctrl: true }))!; expect(off(p.x + r.by.x)).toBeGreaterThan(0.001); g.release();
    g.show(O, I, TURN); g.grab({ kind: 'turn', axis: 'y' }, at(v, 500, 440), { turn: 7 }); r = g.pull(at(v, 540, 440))!; const a = (7 + r.deg) / 15; expect(Math.abs(a - Math.round(a))).toBeLessThan(1e-6); expect(r.deg).not.toBe(0);
  });
  it('eigene, Welt- und Blickachsen; Blickachsen bleiben waagerecht, wo nichts in die Höhe geht', () => {
    const { v, g } = stage(2.3, 0.6, 6), own = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7), axis = (s: Space, level = false) => new THREE.Vector3(1, 0, 0).applyQuaternion(g.axes(own, level, s)), { r } = flight.basis(2.3, 0.6); expect(axis('world').x).toBe(1); expect(axis('own').z).toBeCloseTo(-Math.sin(0.7), 6);
    expect(axis('view').distanceTo(new THREE.Vector3(r.x, r.y, r.z))).toBeLessThan(1e-6); expect(new THREE.Vector3(0, 1, 0).applyQuaternion(g.axes(own, true, 'view')).y).toBeCloseTo(1, 9); expect(v.slope(O, axis('view', true)).share).toBeCloseTo(1, 2);
  });
  it('ist hinter der Kamera weder zu sehen noch zu greifen', () => { const { g } = stage(0, 0, 5); g.show(new THREE.Vector3(0, 0, -20), I, MOVE, 'world'); expect(g.hit(500, 400)).toBeNull(); expect(g.root.visible).toBe(false); });
  it('Pfeiltasten nehmen die Achse, die im Bild dorthin zeigt', () => { const { v } = stage(Math.PI, 0.5, 6); expect(toward(v, O, I, ['x', 'y', 'z'], 1, 0)).toMatchObject({ axis: 'x', sign: 1 }); expect(toward(v, O, I, ['x', 'z'], 0, 1)).toMatchObject({ axis: 'z', sign: -1 }); expect(toward(v, O, I, ['x', 'y', 'z'], 0, 1)).toMatchObject({ axis: 'y', sign: 1 }); });
});

describe('Bild', () => {
  it('merkt frühere Ansichten je Schauplatz und keine doppelt', () => { const { v } = stage(2, 0.5, 6); v.remember(); v.remember(); expect(v.past.length).toBe(1); v.takeOver(); v.move(1, 0, 0); v.scope = 'buehne'; v.remember(); v.scope = 'scene'; v.move(1, 0, 0); expect(v.recall()).toMatchObject({ scope: 'scene', free: false }); expect(v.recall()).toBeNull(); });
  it('Wege auf einer flach gesehenen Ebene bleiben gleichmäßig', () => {
    const { v } = stage(2, 0.04, 6), n = { x: 0, y: 1, z: 0 }, m = v.scaleAt(0, 0, 0), a = v.across(O, n, 100, 20)!, b = v.across(O, n, 100, 21)!; expect(a.y).toBeCloseTo(0, 9); expect(a.distanceTo(b)).toBeLessThan(m * 1.6); expect(v.steep(O, n)).toBe(false);
    const { v: w } = stage(2, 1.2, 6), c = w.across(O, n, 60, 0)!; expect(w.project(c.x, c.y, c.z).x).toBeCloseTo(560, 3);
  });
});
