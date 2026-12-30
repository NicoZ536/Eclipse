import type * as THREE from 'three';
import type { Shape } from '../../../../contracts/sim';
import type { Kit } from '../../../game/kit';

/** `w` Strichstärke in Bildpunkten, `fill` Deckkraft der Fläche, `dash` Länge der Striche in m */
export interface Ink { c: string; a?: number; w?: number; fill?: number; dash?: number }
const TAU = Math.PI * 2;

/**
 * Zeichenstift für Hilfslinien über dem Bild: ein Netz je Ebene, das jedes Bild neu gefüllt wird. Striche sind Bänder, die immer zur Kamera zeigen und gleich breit bleiben;
 * Linien der Grafikkarte wären auf jedem Gerät nur einen Punkt schmal.
 */
export class Pen {
  private mesh: THREE.Mesh; private pos: Float32Array; private col: Float32Array; private n = 0; private hue = new Map<string, readonly [number, number, number]>(); private group: THREE.Group; private eye: THREE.Vector3; private px = 0.01;
  /** Höhe über dem Boden */ y = 0.05; /** feste Strichstärke in m statt in Bildpunkten, für Netze, die über mehrere Bilder stehen bleiben */ fixed = 0;
  constructor(private kit: Kit, layer: string, order = 0, private room = 4096) {
    const { THREE: T } = kit; this.pos = new Float32Array(room * 3); this.col = new Float32Array(room * 4); this.group = kit.view.layer(layer); this.eye = new T.Vector3();
    this.mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, fog: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.bind(); this.group.add(this.mesh);
  }
  private bind() { const { THREE: T } = this.kit, g = this.mesh.geometry; for (const [k, a, s] of [['position', this.pos, 3], ['color', this.col, 4]] as const) { const b = new T.BufferAttribute(a, s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); } }
  set visible(on: boolean) { this.mesh.visible = on; } get visible() { return this.mesh.visible; }
  begin() { this.n = 0; const cam = this.kit.view.camera; this.eye.copy(cam.position); this.px = (2 * Math.tan((cam.fov * Math.PI) / 360)) / this.kit.view.size.h; }
  end() { const g = this.mesh.geometry; g.setDrawRange(0, this.n); for (const [k, s] of [['position', 3], ['color', 4]] as const) { const a = g.getAttribute(k) as THREE.BufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * s); a.needsUpdate = true; } }
  private rgb(c: string) { let v = this.hue.get(c); if (!v) { const k = new this.kit.THREE.Color(c); this.hue.set(c, (v = [k.r, k.g, k.b])); } return v; }
  private more() { this.room *= 2; const p = new Float32Array(this.room * 3), c = new Float32Array(this.room * 4); p.set(this.pos); c.set(this.col); this.pos = p; this.col = c; const old = this.mesh.geometry; this.mesh.geometry = new this.kit.THREE.BufferGeometry(); old.dispose(); this.bind(); }
  private put(x: number, y: number, z: number, c: readonly number[], a: number) { if (this.n >= this.room) this.more(); const i = this.n++; this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.col[i * 4] = c[0]!; this.col[i * 4 + 1] = c[1]!; this.col[i * 4 + 2] = c[2]!; this.col[i * 4 + 3] = a; }

  /** Strich zwischen zwei Punkten im Raum */
  line(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, k: Ink) {
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, l = Math.hypot(dx, dy, dz); if (l < 1e-5) return; if (k.dash && l > k.dash) { const n = Math.min(200, Math.ceil(l / k.dash)); for (let i = 0; i < n; i += 2) { const a = i / n, b = Math.min(1, (i + 1) / n); this.line(x1 + dx * a, y1 + dy * a, z1 + dz * a, x1 + dx * b, y1 + dy * b, z1 + dz * b, { ...k, dash: 0 }); } return; }
    const mx = this.eye.x - (x1 + x2) / 2, my = this.eye.y - (y1 + y2) / 2, mz = this.eye.z - (z1 + z2) / 2, far = Math.hypot(mx, my, mz); let sx = dy * mz - dz * my, sy = dz * mx - dx * mz, sz = dx * my - dy * mx; if (this.fixed) { sx = dz; sy = 0; sz = -dx; } const s = Math.hypot(sx, sy, sz) || 1, h = this.fixed ? this.fixed * (k.w ?? 1) : ((k.w ?? 1.6) * this.px * far) / 2; sx = (sx / s) * h; sy = (sy / s) * h; sz = (sz / s) * h;
    const c = this.rgb(k.c), a = k.a ?? 1; this.put(x1 + sx, y1 + sy, z1 + sz, c, a); this.put(x1 - sx, y1 - sy, z1 - sz, c, a); this.put(x2 + sx, y2 + sy, z2 + sz, c, a); this.put(x2 + sx, y2 + sy, z2 + sz, c, a); this.put(x1 - sx, y1 - sy, z1 - sz, c, a); this.put(x2 - sx, y2 - sy, z2 - sz, c, a);
  }
  /** Strich am Boden */ flat(x1: number, z1: number, x2: number, z2: number, k: Ink) { this.line(x1, this.y, z1, x2, this.y, z2, k); }
  tri(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, k: Ink, a = k.fill ?? 0) { const c = this.rgb(k.c), y = this.y - 0.01; this.put(ax, y, az, c, a); this.put(bx, y, bz, c, a); this.put(cx, y, cz, c, a); }
  /** Zug aus Punkten [x, z, …] */
  way(p: readonly number[], k: Ink, closed = false) { const n = p.length / 2; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; this.flat(p[i * 2]!, p[i * 2 + 1]!, p[j * 2]!, p[j * 2 + 1]!, k); } }
  private arcs(r: number, sweep: number) { return Math.max(3, Math.ceil((sweep / TAU) * Math.min(72, 14 + r * 9))); }
  /** Bogen um die Blickrichtung `at`; `inner` macht daraus einen Ring */
  sector(x: number, z: number, r: number, at: number, sweep: number, k: Ink, inner = 0) {
    const n = this.arcs(r, sweep), full = sweep > TAU - 1e-3, from = at - sweep / 2, P = (i: number, q: number) => { const a = from + (sweep * i) / n; return [x + Math.sin(a) * q, z + Math.cos(a) * q] as const; };
    for (let i = 0; i < n; i++) {
      const [ax, az] = P(i, r), [bx, bz] = P(i + 1, r); if (k.fill) { if (inner > 0) { const [cx, cz] = P(i, inner), [dx, dz] = P(i + 1, inner); this.tri(ax, az, bx, bz, cx, cz, k); this.tri(bx, bz, dx, dz, cx, cz, k); } else this.tri(x, z, ax, az, bx, bz, k); }
      if (k.a === 0 || (k.dash && i % 2)) continue; const flat = { ...k, dash: 0 }; this.flat(ax, az, bx, bz, flat); if (inner > 0) { const [cx, cz] = P(i, inner), [dx, dz] = P(i + 1, inner); this.flat(cx, cz, dx, dz, flat); }
    }
    if (!full && k.a !== 0) for (const i of [0, n]) { const [ax, az] = P(i, r), [bx, bz] = P(i, inner); this.flat(bx, bz, ax, az, { ...k, dash: 0 }); }
  }
  circle(x: number, z: number, r: number, k: Ink) { this.sector(x, z, r, 0, TAU, k); }
  /** Strecke mit Halbmesser, wie die Körper der Requisiten */
  capsule(x: number, z: number, dx: number, dz: number, r: number, k: Ink) {
    const l = Math.hypot(dx, dz); if (l < 1e-4) return this.circle(x, z, r, k); const at = Math.atan2(dx, dz), n = this.arcs(r, Math.PI), p: number[] = []; for (let i = 0; i <= n; i++) { const a = at - Math.PI / 2 + (Math.PI * i) / n; p.push(x + dx + Math.sin(a) * r, z + dz + Math.cos(a) * r); } for (let i = 0; i <= n; i++) { const a = at + Math.PI / 2 + (Math.PI * i) / n; p.push(x + Math.sin(a) * r, z + Math.cos(a) * r); }
    if (k.fill) for (let i = 1; i < p.length / 2 - 1; i++) this.tri(p[0]!, p[1]!, p[i * 2]!, p[i * 2 + 1]!, p[i * 2 + 2]!, p[i * 2 + 3]!, k); if (k.a !== 0) this.way(p, k, true);
  }
  /** Trefferform, genau wie `shapeHits` sie rechnet. `grow` 0..1 zeichnet nur den gefüllten Teil (Vorwarnung). */
  shape(s: Shape, x: number, z: number, rot: number, k: Ink, grow = 1) {
    const f = Math.sin(rot), g = Math.cos(rot); if (s.k === 'circle') { const o = s.offset ?? 0; this.circle(x + f * o, z + g * o, s.r * grow, k); } else if (s.k === 'ring') this.sector(x, z, s.inner + (s.r - s.inner) * grow, 0, TAU, k, s.inner); else if (s.k === 'cone') this.sector(x, z, s.r * grow, rot, s.arc, k);
    else { const o = s.offset ?? 0, l = s.l * grow, h = s.w / 2, P = (a: number, b: number) => [x + f * a + g * b, z + g * a - f * b] as const, [ax, az] = P(o, -h), [bx, bz] = P(o, h), [cx, cz] = P(o + l, h), [dx, dz] = P(o + l, -h); if (k.fill) { this.tri(ax, az, bx, bz, cx, cz, k); this.tri(ax, az, cx, cz, dx, dz, k); } if (k.a !== 0) this.way([ax, az, bx, bz, cx, cz, dx, dz], k, true); }
  }
  /** Pfeil am Boden oder in Höhe `y` */
  arrow(x: number, z: number, dx: number, dz: number, k: Ink, y = this.y) {
    const l = Math.hypot(dx, dz); if (l < 0.03) return; const ux = dx / l, uz = dz / l, h = Math.min(0.32, l * 0.45), ex = x + dx, ez = z + dz, c = this.rgb(k.c), a = k.a ?? 1; this.line(x, y, z, ex - ux * h * 0.8, y, ez - uz * h * 0.8, k); const w = h * 0.55; this.put(ex, y, ez, c, a); this.put(ex - ux * h - uz * w, y, ez - uz * h + ux * w, c, a); this.put(ex - ux * h + uz * w, y, ez - uz * h - ux * w, c, a);
  }
  /** Punkt in fester Bildgröße, etwa als Anfasser */
  dot(x: number, z: number, size: number, k: Ink, y = this.y) { const r = (size * this.px * Math.hypot(this.eye.x - x, this.eye.y - y, this.eye.z - z)) / 2, was = this.y; this.y = y; this.sector(x, z, r, 0, TAU, { ...k, fill: k.fill ?? 1 }); this.y = was; }
}
