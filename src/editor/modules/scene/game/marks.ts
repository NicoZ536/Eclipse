import type * as T from 'three';
import type { Kit } from '../../../game/kit';
import type { Hit } from '../../../game/view';

/** Umriss eines Bereichs oder Verlauf eines Wegs, Koordinaten in der Welt */
export type Line = { kind: 'circle'; at: [number, number, number]; r: number; rz?: number; yaw?: number } | { kind: 'box'; at: [number, number, number]; size: [number, number, number]; yaw: number } | { kind: 'way'; points: [number, number, number][]; closed?: boolean } | { kind: 'eye'; at: [number, number, number]; yaw: number; pitch: number; fov: number };
/** Symbol eines Objekts ohne eigenes Bild (Licht, Auslöser, Spawnpunkt …) */
export interface Mark { ref: string; /** Pfad des Zeichens, 16er Raster */ icon: string; x: number; y: number; z: number; color: string; lines?: Line[]; faint?: boolean; /** gesperrt: zu sehen, aber nicht anzuklicken */ dead?: boolean; /** Ding der Karte: kleiner, damit es das Bild nicht zudeckt */ small?: boolean; /** tritt zurück, solange eine Figur dort steht */ shy?: boolean }
const SIZE = 26, SMALL = 0.65, FAR = 70, MOST = 220, RAD = Math.PI / 180;

/** Symbole und Umrisse über dem Bild. Die Symbole bleiben gleich groß und lassen sich anklicken. */
export class Marks {
  private list: readonly Mark[] = []; private sprites = new Map<string, T.Sprite>(); private icons = new Group2<T.SpriteMaterial>(); private wire: T.LineSegments | null = null; private group: T.Group;
  constructor(private kit: Kit) { this.group = new kit.THREE.Group(); kit.on('frame', () => this.draw()); kit.view.pickers.add((_r, x, y) => this.pick(x, y)); }
  set(l: readonly Mark[]) { this.list = l; const keep = new Set(l.map((m) => m.ref)); for (const [k, s] of this.sprites) if (!keep.has(k)) { this.group.remove(s); this.sprites.delete(k); } this.wires(); }
  /** Lage eines Symbols während des Ziehens */
  nudge(ref: string, at: { x: number; y: number; z: number }) { const m = this.list.find((q) => q.ref === ref); if (!m) return; const dx = at.x - m.x, dy = at.y - m.y, dz = at.z - m.z; m.x = at.x; m.y = at.y; m.z = at.z; for (const l of m.lines ?? []) if (l.kind !== 'way') { l.at[0] += dx; l.at[1] += dy; l.at[2] += dz; } this.wires(); }
  private material(m: Mark): T.SpriteMaterial {
    return this.icons.get(`${m.icon}/${m.color}/${m.faint}`, () => { const { THREE } = this.kit, c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.globalAlpha = m.faint ? 0.5 : 1; x.fillStyle = '#15131cdd'; x.strokeStyle = m.color; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 29, 0, 7); x.fill(); x.stroke(); x.translate(12, 12); x.scale(2.5, 2.5); x.lineWidth = 1.6; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(m.icon)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true }); });
  }
  private wires() {
    const { THREE } = this.kit; if (this.wire) { this.group.remove(this.wire); this.wire.geometry.dispose(); (this.wire.material as T.Material).dispose(); this.wire = null; } const pos: number[] = [], col: number[] = [], c = new THREE.Color();
    const seg = (a: readonly number[], b: readonly number[]) => { pos.push(a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!); col.push(c.r, c.g, c.b, c.r, c.g, c.b); };
    for (const m of this.list) { c.set(m.color); for (const l of m.lines ?? []) {
      if (l.kind === 'circle') { const cs = Math.cos((l.yaw ?? 0) * RAD), sn = Math.sin((l.yaw ?? 0) * RAD), p = (i: number) => { const a = (i / 48) * Math.PI * 2, u = Math.sin(a) * l.r, v = Math.cos(a) * (l.rz ?? l.r); return [l.at[0] + u * cs + v * sn, l.at[1] + 0.06, l.at[2] + v * cs - u * sn]; }; for (let i = 0; i < 48; i++) seg(p(i), p(i + 1)); }
      else if (l.kind === 'box') { const cs = Math.cos(l.yaw * RAD), sn = Math.sin(l.yaw * RAD), q = (sx: number, y: number, sz: number) => { const u = (sx * l.size[0]) / 2, v = (sz * l.size[2]) / 2; return [l.at[0] + u * cs + v * sn, l.at[1] + 0.06 + y * l.size[1], l.at[2] + v * cs - u * sn]; }, r: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; r.forEach(([a, b], i) => { const [d, e] = r[(i + 1) % 4]!; seg(q(a, 0, b), q(d, 0, e)); seg(q(a, 1, b), q(d, 1, e)); seg(q(a, 0, b), q(a, 1, b)); }); }
      else if (l.kind === 'way') { l.points.forEach((p, i) => { const n = l.points[i + 1] ?? (l.closed && l.points.length > 2 ? l.points[0] : undefined); if (!n) return; seg(p, n); const dx = n[0] - p[0], dz = n[2] - p[2], d = Math.hypot(dx, dz) || 1, mx = (p[0] + n[0]) / 2, mz = (p[2] + n[2]) / 2, ux = (dx / d) * 0.5, uz = (dz / d) * 0.5; seg([mx + ux, p[1], mz + uz], [mx - ux - uz, p[1], mz - uz + ux]); seg([mx + ux, p[1], mz + uz], [mx - ux + uz, p[1], mz - uz - ux]); }); }
      else { const cp = Math.cos(l.pitch * RAD), f = [Math.sin(l.yaw * RAD) * cp, -Math.sin(l.pitch * RAD), Math.cos(l.yaw * RAD) * cp], r = [Math.cos(l.yaw * RAD), 0, -Math.sin(l.yaw * RAD)], u = [f[1]! * r[2]! - f[2]! * r[1]!, f[2]! * r[0]! - f[0]! * r[2]!, f[0]! * r[1]! - f[1]! * r[0]!], d = 3, h = Math.tan((l.fov / 2) * RAD) * d, w = h * 1.6, q = (a: number, b: number) => [0, 1, 2].map((i) => l.at[i]! + f[i]! * d + r[i]! * a * w + u[i]! * b * h), k = [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)]; k.forEach((p, i) => { seg(l.at, p); seg(p, k[(i + 1) % 4]!); }); }
    } }
    if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); this.wire = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthTest: false })); this.wire.frustumCulled = false; this.group.add(this.wire);
  }
  private draw() {
    const { kit } = this, layer = kit.view.layer('marks'); if (this.group.parent !== layer) layer.add(this.group); const on = kit.gate.editing() && !!kit.world; this.group.visible = on; if (!on) return; const cam = kit.view.camera.position; let n = 0;
    for (const m of this.list) { const d = Math.hypot(m.x - cam.x, m.y - cam.y, m.z - cam.z); let s = this.sprites.get(m.ref); if (d > FAR || n >= MOST || (m.shy && kit.world!.state.actors.some((a) => Math.hypot(a.x - m.x, a.z - m.z) < 1.8))) { if (s) s.visible = false; continue; } n++; if (!s) { s = new kit.THREE.Sprite(this.material(m)); s.renderOrder = 5; this.sprites.set(m.ref, s); this.group.add(s); } s.visible = true; s.material = this.material(m); s.position.set(m.x, m.y, m.z); s.scale.setScalar(kit.view.scaleAt(m.x, m.y, m.z) * SIZE * (m.small ? SMALL : 1)); }
  }
  private pick(x: number, y: number): Hit | null { if (!this.kit.world) return null; let best: Hit | null = null, near = SIZE / 2 + 2; for (const m of this.list) { if (m.dead || !this.sprites.get(m.ref)?.visible) continue; const p = this.kit.view.project(m.x, m.y, m.z); if (!p.visible) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < near) { near = d; best = { ref: m.ref, /* Symbole liegen über allem */ distance: d * 1e-4 }; } } return best; }
}
class Group2<V> { private m = new Map<string, V>(); get(k: string, make: () => V): V { let v = this.m.get(k); if (!v) this.m.set(k, (v = make())); return v; } }
