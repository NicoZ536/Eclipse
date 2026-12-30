/**
 * Gemeinsamer Anfasser für Szene, Knochen, Film und Werkstatt: Pfeile, Ebenen, Ringe, Größe und Mitte.
 * Er zeichnet, findet den Griff unter der Maus und rechnet den Mausweg in Meter, Grad und Faktoren um. Was damit geschieht, entscheidet der Besitzer.
 * Alle Maße in Bildpunkten. Kein Griff springt: Jeder Weg beginnt bei null und wächst je Bildpunkt höchstens um einen festen Betrag.
 */
import * as THREE from 'three';
import './grip.css';
import type { Kit } from './kit';
import { STUB, type View, type ViewPointer } from './view';

export type Axis = 'x' | 'y' | 'z';
export type GripKind = 'scene' | 'bone' | 'film' | 'shape';
/** eigene Achsen des Gewählten, Achsen der Welt, Achsen des Blicks (rechts, hoch, zum Auge) */ export type Space = 'own' | 'world' | 'view';
/** Einstellungen, wie sie die Leiste im Bild zeigt; Raster in m, Winkel in Grad, Größe als Faktor */ export interface GripRules { space: Space; snap: boolean; grid: number; turn: number; scale: number }
export type GripPart = { kind: 'axis' | 'plane' | 'turn' | 'size'; axis: Axis } | { kind: 'free' | 'all' };
/** Welche Griffe es gibt */ export interface GripShape { move: readonly Axis[]; turn: readonly Axis[]; size: 'none' | 'uniform' | 'free'; /** Mitte zieht frei am Boden oder in der Ebene des Bildes */ free?: 'floor' | 'view' | null; /** Blickachsen bleiben waagerecht, weil das Gewählte sich nicht heben lässt */ level?: boolean }
/** Ergebnis eines Ziehens, immer gemessen vom Greifen an */
export interface Pulled { kind: 'move' | 'turn' | 'size'; part: GripPart; /** Weg im Raum (m) */ by: THREE.Vector3; /** Drehachse im Raum */ dir: THREE.Vector3; /** Winkel um sie, rechts herum (Grad) */ deg: number; /** Faktor je Achse */ size: { x: number; y: number; z: number } }
/** Was der Rahmen des Editors vom sichtbaren Anfasser weiß */
export interface GripSeat {
  readonly kind: GripKind; /** Achsen, die hier zur Wahl stehen */ readonly spaces: readonly Space[]; /** Ort im Raum */ readonly at: THREE.Vector3; readonly dragging: boolean;
  /** Taste während des Ziehens: Ziffern setzen den genauen Wert, `done` = fertig (Eingabetaste) */ key(e: KeyboardEvent): 'typed' | 'done' | null;
  /** Schiebt oder dreht das Gewählte um einen kleinen Schritt, gesehen im Bild: −1, 0, 1 nach rechts und nach oben */ nudge?(right: number, up: number, fine: boolean): boolean;
}
/** Ausgangswerte, an denen das Raster ausgerichtet wird; fehlen sie, zählt der Weg */ export interface GripBase { place?: THREE.Vector3; turn?: number; size?: { x: number; y: number; z: number } }

/** Maße in Bildpunkten */ export const LONG = 86, RING = 70, QUAD: readonly [number, number] = [22, 42], BOX = 106; /** So nah an der Linie gilt der Griff als getroffen: 16 Punkte breit */ const NEAR = 8, MID = 10; /** Zeigt ein Pfeil steiler zum Auge, läge seine Spitze auf der Mitte */ const FACING = Math.max(STUB, 0.2);
const AXES: readonly Axis[] = ['x', 'y', 'z'], OTHER: Record<Axis, [Axis, Axis]> = { x: ['y', 'z'], y: ['z', 'x'], z: ['x', 'y'] }, RAD = Math.PI / 180;
export const COLOR: Record<Axis | 'hot' | 'free', number> = { x: 0xf0705a, y: 0x78cf6c, z: 0x5f9cf8, hot: 0xffd35c, free: 0xf4eee2 };
const UNIT: Record<Axis, THREE.Vector3> = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }, UP = UNIT.y;
const de = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 3 }), two = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 }), one = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }), tidy = (v: number) => Math.round(v * 1e5) / 1e5 || 0;
export const partId = (h: GripPart | null) => (h ? h.kind + ('axis' in h ? h.axis : '') : '');
export const snapped = (v: number, step: number) => (step > 0 ? tidy(Math.round(v / step) * step) : v);
/** Abstand eines Punkts zu einer Strecke im Bild */
function toLine(x: number, y: number, a: { x: number; y: number }, b: { x: number; y: number }) { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l)) : 0; return Math.hypot(x - a.x - dx * t, y - a.y - dy * t); }
/** Liegt die Maus in einem Vieleck? */
function inside(x: number, y: number, c: { x: number; y: number }[]) { let on = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) { const u = c[i]!, v = c[j]!; if (u.y > y !== v.y > y && x < ((v.x - u.x) * (y - u.y)) / (v.y - u.y) + u.x) on = !on; } return on; }
const onMac = (w: Window | undefined) => /Mac|iPhone|iPad/.test(w?.navigator?.platform ?? '');

/** Winkel aus dem Mausweg an einem Ring. Von der Seite gesehen zählt der Weg längs des Rings, sonst folgt der Winkel der Maus um die Mitte. Ein Bildpunkt zählt nie viel mehr als ein Bildpunkt auf dem Ring: Auch quer durch die Mitte dreht nichts ruckartig weg, und derselbe Weg zurück führt zum selben Winkel. */
export class RingPull {
  private line: { x: number; y: number } | null = null; private su = { x: 1, y: 0 }; private sw = { x: 0, y: 1 }; private squash = 1; private last = 0; private m: { x: number; y: number }; angle = 0; /** Richtung des Rings, an der gegriffen wurde */ readonly from = new THREE.Vector3();
  constructor(view: View, at: THREE.Vector3, axis: THREE.Vector3, p: { x: number; y: number }, private radius: number) {
    const eye = view.camera.position.clone().sub(at).normalize(), s = Math.abs(eye.dot(axis)), front = eye.clone().addScaledVector(axis, -eye.dot(axis)); if (front.lengthSq() < 1e-8) front.set(1, 0, 0).addScaledVector(axis, -axis.x); if (front.lengthSq() < 1e-8) front.set(0, 1, 0); front.normalize();
    const u = new THREE.Vector3().crossVectors(front, axis).normalize(), w = new THREE.Vector3().crossVectors(axis, u).normalize(), unit = (d: THREE.Vector3) => { const q = view.slope(at, d), l = Math.hypot(q.x, q.y) || 1; return { x: q.x / l, y: q.y / l }; }, c = view.project(at.x, at.y, at.z); this.m = { x: p.x - c.x, y: p.y - c.y };
    if (s < 0.25) { this.line = unit(new THREE.Vector3().crossVectors(axis, front)); this.from.copy(front); return; }
    this.su = unit(u); this.sw = unit(w); this.squash = Math.max(s, 0.4); this.last = this.face(); const a = Math.atan2((this.m.x * this.sw.x + this.m.y * this.sw.y) / Math.max(s, 0.05), this.m.x * this.su.x + this.m.y * this.su.y); this.from.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
  }
  private face() { return Math.atan2((this.m.x * this.sw.x + this.m.y * this.sw.y) / this.squash, this.m.x * this.su.x + this.m.y * this.su.y); }
  /** Weg der Maus seit dem letzten Mal */
  step(dx: number, dy: number): number {
    if (!dx && !dy) return this.angle; this.m.x += dx; this.m.y += dy; if (this.line) return (this.angle += (dx * this.line.x + dy * this.line.y) / this.radius);
    const most = (Math.hypot(dx, dy) / this.radius) * 1.15; /* mitten im Ring sagt die Richtung nichts: Dort bleibt der Winkel stehen */ if (Math.hypot(this.m.x, this.m.y) > this.radius * 0.3) { const now = this.face(); let d = now - this.last; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); this.last = now; this.angle += Math.max(-most, Math.min(most, d)); } return this.angle;
  }
}

interface Held { part: GripPart; at: THREE.Vector3; q: THREE.Quaternion; k: number; x: number; y: number; px: number; py: number; base: GripBase; dir: THREE.Vector3; steep: boolean; ring: RingPull | null; typed: string[]; slot: number; slots: { axis: Axis; dir: THREE.Vector3 }[]; last: ViewPointer }
interface Piece { part: GripPart; o: THREE.Group; mats: THREE.MeshBasicMaterial[]; color: number; opacity: number; back?: THREE.MeshBasicMaterial; under: THREE.MeshBasicMaterial }

export class Grip {
  /** Ort und Achsen im Bild; `null` = nicht zu sehen */ frame: { p: THREE.Vector3; q: THREE.Quaternion } | null = null; hot: GripPart | null = null; readonly root = new THREE.Group();
  private pieces: Piece[] = []; private shape: GripShape = { move: [], turn: [], size: 'none' }; private built = ''; private held: Held | null = null; private pie: THREE.Mesh; private rim: THREE.LineSegments; private tag: HTMLElement | null = null; private big!: HTMLElement; private small!: HTMLElement;
  constructor(private kit: Pick<Kit, 'view' | 'window'>, private layer: () => THREE.Group, readonly kind: () => GripKind) {
    this.root.name = 'grip'; this.root.visible = false; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(74 * 3), 3)); geo.setIndex(Array.from({ length: 72 }, (_, i) => [0, i + 1, i + 2]).flat());
    this.pie = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: COLOR.hot, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); const line = new THREE.BufferGeometry(); line.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); this.rim = new THREE.LineSegments(line, new THREE.LineBasicMaterial({ color: COLOR.hot, transparent: true, depthTest: false })); for (const o of [this.pie, this.rim]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 13; this.root.add(o); }
    const doc = kit.window?.document; if (doc?.body) { this.tag = doc.createElement('div'); this.tag.className = 'ed-grip-tag'; this.tag.hidden = true; this.big = doc.createElement('b'); this.small = doc.createElement('small'); this.tag.append(this.big, this.small); doc.body.append(this.tag); }
  }
  get view() { return this.kit.view; } get dragging() { return !!this.held; } get part() { return this.held?.part ?? null; } get rules(): GripRules { return this.view.rules(this.kind()); }
  /** Größe eines Bildpunkts am Anfasser, in Metern; bei verkleinertem Bild entsprechend mehr */ private scale(p: THREE.Vector3) { return this.view.scaleAt(p.x, p.y, p.z) * this.view.unit; }

  // ---- Lage und Aussehen
  /** Achsen des Anfassers zu einer Lage */
  axes(own: THREE.Quaternion, level = false, space = this.rules.space): THREE.Quaternion {
    if (space === 'own') return own.clone(); if (space === 'world') return new THREE.Quaternion(); const cam = this.view.camera; if (!level) return cam.quaternion.clone(); const r = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion); return new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-r.z, r.x));
  }
  /** Nach jedem Bild: Lage und Griffe. Während des Ziehens bleiben die Achsen, wie sie beim Greifen standen. */
  show(p: THREE.Vector3 | null, own: THREE.Quaternion, shape: GripShape, space?: Space) {
    const g = this.layer(); if (this.root.parent !== g) g.add(this.root); const eye = this.view.camera, ahead = p ? eye.getWorldDirection(new THREE.Vector3()).dot(p.clone().sub(eye.position)) : -1;
    if (!p || ahead < 0.02) { this.root.visible = false; if (!this.held) this.frame = null; return; } this.shape = shape; const q = this.held ? this.held.q : this.axes(own, shape.level, space); this.frame = { p: p.clone(), q: q.clone() }; this.build(); const k = this.scale(p); this.root.visible = true; this.root.position.copy(p); this.root.quaternion.copy(q); this.root.scale.setScalar(k);
    const hot = partId(this.held?.part ?? this.hot), look = eye.position.clone().sub(p).normalize().applyQuaternion(q.clone().invert());
    for (const x of this.pieces) {
      const on = partId(x.part) === hot; for (const m of x.mats) { m.color.setHex(on ? COLOR.hot : x.color); m.opacity = on ? 1 : x.opacity; } x.o.visible = this.held ? on : !this.blunt(x.part, this.frame.p, q);
      if (x.part.kind === 'turn') { const a = UNIT[x.part.axis], s = look.dot(a), f = look.clone().addScaledVector(a, -s); if (f.lengthSq() > 1e-6) { f.normalize(); x.o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(f, a), f, a)); } x.back!.color.setHex(on ? COLOR.hot : x.color); x.back!.opacity = Math.abs(s) > 0.8 ? x.opacity : on ? 0.45 : 0.22; }
    }
    this.sweep(q);
  }
  hide() { if (this.held) this.cancel(); this.frame = null; this.root.visible = false; }
  private build() {
    const s = this.shape, key = [s.move.join(''), s.turn.join(''), s.size, s.free ?? ''].join('/'); if (key === this.built) return; this.built = key; this.free();
    const wide = !!s.move.length, material = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), along = (g: THREE.BufferGeometry, a: Axis) => (a === 'x' ? g.rotateZ(-Math.PI / 2) : a === 'z' ? g.rotateX(Math.PI / 2) : g);
    /** `under`: dunkler Saum, damit ein Griff auch auf hellem Grund zu sehen ist */
    const add = (part: GripPart, color: number, opacity: number, geos: THREE.BufferGeometry[], under: THREE.BufferGeometry[]) => { const o = new THREE.Group(), mat = material(color, opacity), dark = material(0x14101c, 0.55), put = (g: THREE.BufferGeometry, m: THREE.Material, order: number) => { const x = new THREE.Mesh(g, m); x.renderOrder = order; x.frustumCulled = false; o.add(x); return x; }; for (const g of under) put(g, dark, 10); for (const g of geos) put(g, mat, 11); this.root.add(o); const piece: Piece = { part, o, mats: [mat], color, opacity, under: dark }; this.pieces.push(piece); return { piece, put, material }; };
    for (const a of s.turn) { const half = (tube: number) => new THREE.TorusGeometry(RING, tube, 6, 44, Math.PI), x = add({ kind: 'turn', axis: a }, COLOR[a], 0.95, [half(1.7)], [half(3)]), back = (x.piece.back = x.material(COLOR[a], 0.22)); x.put(half(1.2).rotateZ(Math.PI), back, 10); }
    const stick = (a: Axis, from: number, to: number, r: number) => along(new THREE.CylinderGeometry(r, r, to - from, 8).translate(0, (from + to) / 2, 0), a);
    for (const a of s.move) add({ kind: 'axis', axis: a }, COLOR[a], 0.97, [stick(a, 12, LONG - 16, 1.6), along(new THREE.ConeGeometry(6.5, 19, 16).translate(0, LONG - 8, 0), a)], [stick(a, 12, LONG - 16, 2.9), along(new THREE.ConeGeometry(8.4, 23, 16).translate(0, LONG - 8, 0), a)]);
    for (const n of AXES) { const [a, b] = OTHER[n]; if (!s.move.includes(a) || !s.move.includes(b)) continue; const side = QUAD[1] - QUAD[0], m = (QUAD[0] + QUAD[1]) / 2, g = (w: number) => { const x = new THREE.PlaneGeometry(w, w); if (n === 'y') x.rotateX(-Math.PI / 2); else if (n === 'x') x.rotateY(Math.PI / 2); return x.translate(n === 'x' ? 0 : m, n === 'y' ? 0 : m, n === 'z' ? 0 : m); }; add({ kind: 'plane', axis: n }, COLOR[n], 0.6, [g(side)], [g(side + 3)]); }
    if (s.size !== 'none') { const at = wide ? BOX : LONG - 6, cube = (w: number) => new THREE.BoxGeometry(w, w, w); if (s.size === 'free') for (const a of AXES) add({ kind: 'size', axis: a }, COLOR[a], 0.97, [along(cube(12).translate(0, at, 0), a), ...(wide ? [] : [stick(a, 14, at - 6, 1.6)])], [along(cube(15).translate(0, at, 0), a), ...(wide ? [] : [stick(a, 14, at - 6, 2.9)])]); add({ kind: 'all' }, COLOR.free, 0.97, [cube(14)], [cube(17)]); }
    else if (s.free && s.move.length > 1) add({ kind: 'free' }, COLOR.free, 0.95, [new THREE.SphereGeometry(7, 16, 12)], [new THREE.SphereGeometry(8.6, 16, 12)]);
  }
  private free() { for (const x of this.pieces) { this.root.remove(x.o); x.o.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); for (const m of [...x.mats, x.under, ...(x.back ? [x.back] : [])]) m.dispose(); } this.pieces = []; }
  /** Winkelbogen: von der Stelle, an der gegriffen wurde, bis zur jetzigen */
  private sweep(q: THREE.Quaternion) {
    const h = this.held, on = h?.part.kind === 'turn' && !!h.ring && this.began; this.pie.visible = this.rim.visible = on; if (!on || !h?.ring) return; const back = q.clone().invert(), a = h.dir.clone().applyQuaternion(back), s = h.ring.from.clone().applyQuaternion(back), t = new THREE.Vector3().crossVectors(a, s), deg = Math.max(-360, Math.min(360, this.deg)), pos = this.pie.geometry.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3(), put = (i: number, r: number) => { v.copy(s).multiplyScalar(Math.cos(r) * RING).addScaledVector(t, Math.sin(r) * RING); return i; };
    pos.setXYZ(0, 0, 0, 0); for (let i = 0; i <= 72; i++) { put(i, (deg * RAD * i) / 72); pos.setXYZ(i + 1, v.x, v.y, v.z); } pos.needsUpdate = true; const l = this.rim.geometry.getAttribute('position') as THREE.BufferAttribute; put(0, 0); l.setXYZ(0, 0, 0, 0); l.setXYZ(1, v.x, v.y, v.z); put(0, deg * RAD); l.setXYZ(2, 0, 0, 0); l.setXYZ(3, v.x, v.y, v.z); l.needsUpdate = true;
  }

  // ---- Greifen
  private world(p: THREE.Vector3, q: THREE.Quaternion, k: number, x: number, y: number, z: number) { const v = new THREE.Vector3(x, y, z).multiplyScalar(k).applyQuaternion(q).add(p); return this.view.project(v.x, v.y, v.z); }
  /** Zeigt der Griff fast genau aufs Auge oder steht die Ebene auf der Kante? Dann ist er weder zu sehen noch zu greifen. */
  private blunt(h: GripPart, at: THREE.Vector3, q: THREE.Quaternion) { if (h.kind === 'axis' || h.kind === 'size') return this.view.slope(at, UNIT[h.axis].clone().applyQuaternion(q)).share < FACING; if (h.kind !== 'plane') return false; const e = this.view.camera.position.clone().sub(at).normalize(); return Math.abs(e.dot(UNIT[h.axis].clone().applyQuaternion(q))) < 0.16; }
  /** Griff unter der Maus */ hit(x: number, y: number): GripPart | null { return this.probe(x, y)?.part ?? null; }
  /** Griff unter der Maus mit seinem Abstand in sichtbaren Bildpunkten */
  probe(x: number, y: number): { part: GripPart; far: number } | null {
    const f = this.frame; if (!f || !this.root.visible) return null; const u = this.view.unit, k = this.scale(f.p), on = (a: Axis, d: number) => this.world(f.p, f.q, k, a === 'x' ? d : 0, a === 'y' ? d : 0, a === 'z' ? d : 0), mid = this.view.project(f.p.x, f.p.y, f.p.z), arms = this.shape.move.length > 0; let best: GripPart | null = null, near = NEAR; const take = (part: GripPart, d: number) => { if (d / u < near) { near = d / u; best = part; } };
    for (const { part: h } of this.pieces) {
      if (this.blunt(h, f.p, f.q)) continue;
      if (h.kind === 'free' || h.kind === 'all') { const d = Math.hypot(mid.x - x, mid.y - y) / u; if (d < MID) return { part: h, far: d }; }
      else if (h.kind === 'axis') take(h, toLine(x, y, on(h.axis, 14), on(h.axis, LONG + 2)));
      else if (h.kind === 'size') { const c = on(h.axis, arms ? BOX : LONG - 6); take(h, Math.max(0, Math.hypot(c.x - x, c.y - y) - 4 * u)); if (!arms) take(h, toLine(x, y, on(h.axis, 14), c)); }
      else if (h.kind === 'plane') { const [a, b] = OTHER[h.axis], at = (p: number, q: number) => this.world(f.p, f.q, k, a === 'x' ? p : b === 'x' ? q : 0, a === 'y' ? p : b === 'y' ? q : 0, a === 'z' ? p : b === 'z' ? q : 0); if (inside(x, y, [at(QUAD[0], QUAD[0]), at(QUAD[1], QUAD[0]), at(QUAD[1], QUAD[1]), at(QUAD[0], QUAD[1])])) take(h, 2.5 * u); }
      else if (h.kind === 'turn') { /* nur die vordere Hälfte, außer man blickt von oben auf den Ring */ const eye = this.view.camera.position.clone().sub(f.p).normalize().applyQuaternion(f.q.clone().invert()), open = Math.abs(eye.dot(UNIT[h.axis])) > 0.8, [a, b] = OTHER[h.axis]; let last: { x: number; y: number } | null = null; for (let i = 0; i <= 48; i++) { const r = (i / 48) * Math.PI * 2, v = UNIT[a].clone().multiplyScalar(Math.cos(r)).addScaledVector(UNIT[b], Math.sin(r)); if (!open && v.dot(eye) < -0.04) { last = null; continue; } v.multiplyScalar(RING); const c = this.world(f.p, f.q, k, v.x, v.y, v.z); if (last) take(h, toLine(x, y, last, c) + 1.5 * u); last = c; } }
    }
    return best ? { part: best, far: near } : null;
  }
  /** Beginnt ein Ziehen. Bis zur ersten Bewegung ändert sich nichts. */
  grab(part: GripPart, p: ViewPointer, base: GripBase = {}) {
    const f = this.frame; if (!f) return false; const { view } = this, q = f.q.clone(), at = f.p.clone(), dir = 'axis' in part ? UNIT[part.axis].clone().applyQuaternion(q) : this.shape.free === 'view' ? view.camera.getWorldDirection(new THREE.Vector3()).negate() : UP.clone(), world = (a: Axis) => ({ axis: a, dir: UNIT[a].clone().applyQuaternion(q) });
    const slots = part.kind === 'plane' ? OTHER[part.axis].slice().sort().map((a) => world(a as Axis)) : part.kind === 'free' ? (this.shape.free === 'view' ? AXES : (['x', 'z'] as const)).map((a) => ({ axis: a, dir: UNIT[a].clone() })) : 'axis' in part ? [world(part.axis)] : [];
    this.held = { part, at, q, k: this.scale(at), x: p.x, y: p.y, px: p.x, py: p.y, base, dir, steep: view.steep(at, dir), ring: part.kind === 'turn' ? new RingPull(view, at, dir, p, RING * view.unit) : null, typed: [''], slot: 0, slots, last: p }; this.began = false; this.deg = 0; return true;
  }
  /** Hat sich seit dem Greifen etwas bewegt? */ began = false; private deg = 0;
  /** Rechnet den Stand des Zeigers in Weg, Winkel oder Faktor um. */
  pull(p: ViewPointer): Pulled | null {
    const h = this.held; if (!h) return null; this.began = true; h.last = p; const { view } = this, r = this.rules, snap = r.snap !== p.ctrl, dx = p.x - h.x, dy = p.y - h.y, out: Pulled = { kind: 'move', part: h.part, by: new THREE.Vector3(), dir: h.dir.clone(), deg: 0, size: { x: 1, y: 1, z: 1 } }, typed = this.numbers();
    if (h.ring) { const a = h.ring.step(p.x - h.px, p.y - h.py) / RAD; h.px = p.x; h.py = p.y; const from = h.base.turn ?? 0; out.kind = 'turn'; out.deg = typed ? typed[0]! : snap ? tidy(snapped(from + a, r.turn) - from) : a; this.deg = out.deg; }
    else if (h.part.kind === 'size' || h.part.kind === 'all') {
      out.kind = 'size'; const was = h.base.size, a = h.part.kind === 'size' ? h.part.axis : 'x'; let k = h.part.kind === 'size' ? 1 + view.along(h.at, h.dir, dx, dy) / (h.k * LONG) : Math.exp((dx - dy) / 160 / view.unit); if (typed) k = typed[0]!; else if (snap) { const b = was?.[a] ?? 1; k = Math.max(r.scale, snapped(b * k, r.scale)) / b; } k = Math.max(0.02, k); out.size = h.part.kind === 'all' ? { x: k, y: k, z: k } : { x: 1, y: 1, z: 1, [a]: k };
    } else if (typed) h.slots.forEach((s, i) => out.by.addScaledVector(s.dir, typed[i] ?? 0));
    else {
      if (h.part.kind === 'axis') out.by.copy(h.dir).multiplyScalar(view.along(h.at, h.dir, dx, dy)); else { const m = view.across(h.at, h.dir, dx, dy, h.steep); if (!m) return null; out.by.copy(m); }
      if (snap) { const s = h.base.place, line = h.part.kind === 'axis' ? [h.dir] : h.part.kind === 'plane' ? h.slots.map((x) => x.dir) : this.shape.free === 'view' ? [] : h.slots.map((x) => x.dir), by = out.by.clone(); /* auf das Raster der Welt, wenn die Achse in ihr liegt; sonst zählt der Weg selbst */ if (!line.length) for (const a of AXES) line.push(UNIT[a]); out.by.set(0, 0, 0); for (const d of line) { const on = AXES.find((a) => Math.abs(d[a]) > 0.99999), l = by.dot(d), from = s && on ? s[on] * d[on] : 0; out.by.addScaledVector(d, snapped(from + l, r.grid) - from); } }
    }
    return out;
  }
  /** Der letzte Stand noch einmal, etwa nach einer getippten Ziffer */ get last(): ViewPointer | null { return this.held?.last ?? null; }
  release() { this.held = null; this.pie.visible = this.rim.visible = false; if (this.tag) this.tag.hidden = true; } cancel() { this.release(); }

  // ---- Zahl eintippen
  private numbers(): number[] | null { const h = this.held; if (!h || h.typed.every((t) => !t || t === '-')) return null; return h.typed.map((t) => Number(t.replace(',', '.')) || 0); }
  key(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey'>): 'typed' | 'done' | null {
    const h = this.held; if (!h || (e.metaKey && !/^\d$/.test(e.key))) return null; const k = e.key, now = h.typed[h.slot] ?? ''; if (k === 'Enter') return h.typed.some(Boolean) ? 'done' : null;
    if (/^\d$/.test(k)) h.typed[h.slot] = now.length < 9 ? now + k : now; else if (k === ',' || k === '.') { if (now.includes(',')) return 'typed'; h.typed[h.slot] = `${now || '0'},`; } else if (k === '-') h.typed[h.slot] = now.startsWith('-') ? now.slice(1) : `-${now}`; else if (k === '+') h.typed[h.slot] = now.replace('-', ''); else if (k === 'Backspace') { if (!h.typed.some(Boolean)) return null; h.typed[h.slot] = now.slice(0, -1); } else if (k === 'Tab' && h.slots.length > 1) { h.slot = (h.slot + 1) % h.slots.length; h.typed[h.slot] ??= ''; } else return null; for (let i = 0; i < h.slot; i++) h.typed[i] ??= ''; return 'typed';
  }

  // ---- Anzeige neben der Maus
  /** Was gerade geschieht, in Worten: Weg, Winkel oder Größe */
  text(p: Pulled): string {
    const h = this.held; if (!h) return ''; const view = this.rules.space === 'view' && h.part.kind !== 'free', name = (a: Axis) => (view ? { x: 'Rechts', y: 'Hoch', z: 'Tiefe' }[a] : a.toUpperCase()), some = h.typed.some(Boolean), open = (i: number) => `${h.typed[i] || '0'}${i === h.slot ? '|' : ''}`;
    if (p.kind === 'turn') return some ? `${open(0)}°` : `${one.format(p.deg)}°`; if (p.kind === 'size') return `× ${some ? open(0) : two.format('axis' in p.part ? p.size[p.part.axis] : p.size.x)}`; return h.slots.map((s, i) => `${name(s.axis)} ${some ? open(i) : de.format(p.by.dot(s.dir))}`).join('  ') + ' m';
  }
  /** Weg oder Winkel neben der Maus, darunter klein, was dabei hilft. `extra` nennt den neuen Wert. */
  say(p: ViewPointer, pulled: Pulled, extra = '') {
    const t = this.tag; if (!t) return; const mac = onMac(this.kit.window), at = p.raw ?? p, u = this.view.unit, { w, h } = this.view.size; this.big.textContent = this.text(pulled) + (extra ? `  → ${extra}` : ''); this.small.textContent = this.held?.typed.some(Boolean) ? `Eingabe übernimmt${this.held.slots.length > 1 ? ' · Tab: nächste Achse' : ''}` : `${mac ? '⌥' : 'Alt'}: feiner · ${mac ? '⌘' : 'Strg'}: ${this.rules.snap ? 'frei' : 'rasten'} · Zahl tippen`; t.hidden = false;
    const tw = t.offsetWidth * u, th = t.offsetHeight * u, x = at.x + 20 * u, y = at.y + 18 * u; Object.assign(t.style, { transform: `scale(${u})`, left: `${x + tw > w ? Math.max(2, at.x - tw - 14 * u) : x}px`, top: `${y + th > h ? Math.max(2, at.y - th - 12 * u) : y}px` });
  }
  dispose() { this.release(); this.free(); this.built = ''; this.root.removeFromParent(); for (const o of [this.pie, this.rim]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } this.tag?.remove(); this.tag = null; }
}
/** Achse des Anfassers, die im Bild am ehesten nach rechts und oben zeigt, mit Vorzeichen: für die Pfeiltasten */
export function toward(view: View, at: THREE.Vector3, q: THREE.Quaternion, axes: readonly Axis[], right: number, up: number): { axis: Axis; dir: THREE.Vector3; sign: number } | null {
  let best: { axis: Axis; dir: THREE.Vector3; sign: number } | null = null, top = 0; for (const a of axes) { const dir = UNIT[a].clone().applyQuaternion(q), s = view.slope(at, dir), l = Math.hypot(s.x, s.y); if (s.share < STUB || !l) continue; /* bei Gleichstand die erste Achse waagerecht, die letzte in die Tiefe */ const fit = (s.x * right - s.y * up) / l, even = right ? (a === 'x' ? 1.02 : 1) : a === 'x' ? 1 : 1.02; if (Math.abs(fit) * even > top) { top = Math.abs(fit) * even; best = { axis: a, dir, sign: Math.sign(fit) }; } } return best;
}
