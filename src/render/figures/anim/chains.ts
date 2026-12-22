/**
 * Nachschwingen von Umhängen, Röcken, Haaren und Ranken: Punktketten im Weltraum mit Längenerhalt und einfacher Körperkollision.
 * Der teuerste Teil jeder Figur: Alle Punkte liegen darum in flachen Feldern, gerechnet wird mit Zahlen statt mit Vektorobjekten.
 */
import * as THREE from 'three';
import type { BoneState } from './biped';
import type { ChainDef } from '../core/rig';

interface Sim {
  def: ChainDef; n: number; /** aktuelle und vorige Weltpunkte, je drei Zahlen */ x: Float64Array; o: Float64Array; len: Float64Array;
  /** Ruhelage relativ zum Elternknochen */ rest: Float64Array; /** Ruherichtung je Glied (Länge 1) */ dir: Float64Array; /** Elternknochen → Welt: drei Achsen und Ursprung */ m: Float64Array; /** Außenrichtung im Weltraum */ d: Float64Array;
  /** Ruheabstand zum seitlichen Nachbarn bei gleichem Elternknochen */ gap: Float64Array | null;
}
/** Kollisionskörper: Kapsel zwischen zwei Knochen */
export interface Capsule { a: number; b: number; r: number }

const inv = new THREE.Matrix4();
/** Anfang und Achse aller Kapseln einer Figur im Weltraum */
let capsAt = new Float64Array(6 * 16);
/** Punkt p (Versatz i) mit den Matrixelementen e nach out (Versatz k) */
function put(e: ArrayLike<number>, x: number, y: number, z: number, out: Float64Array, k: number) { out[k] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!; out[k + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!; out[k + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!; }

export class ChainSim {
  private sims: Sim[]; private fresh = true; private lx = 0; private ly = 0; private lz = 0; wind = 0; private t = Math.random() * 20; private solid: boolean;
  constructor(private S: BoneState, defs: ChainDef[], private caps: Capsule[]) {
    this.sims = defs.map((def) => {
      const n = def.count, p = S.rest[def.parent]!, pt = Array.from({ length: n + 1 }, (_, i) => (i < n ? S.rest[def.first + i]! : new THREE.Vector3(...def.tip))), rest = new Float64Array(n * 3 + 3), dir = new Float64Array(n * 3), len = new Float64Array(n), v = new THREE.Vector3();
      pt.forEach((q, i) => { v.copy(q).sub(p).toArray(rest, i * 3); if (i < n) { v.copy(pt[i + 1]!).sub(q).normalize().toArray(dir, i * 3); len[i] = q.distanceTo(pt[i + 1]!); } });
      return { def, n, x: new Float64Array(n * 3 + 3), o: new Float64Array(n * 3 + 3), len, rest, dir, m: new Float64Array(12), d: new Float64Array(3), gap: null };
    });
    for (const s of this.sims) { const o = this.sims[s.def.side]; if (o && o.def.parent === s.def.parent) s.gap = Float64Array.from({ length: Math.min(s.n, o.n) + 1 }, (_, i) => Math.hypot(s.rest[i * 3]! - o.rest[i * 3]!, s.rest[i * 3 + 1]! - o.rest[i * 3 + 1]!, s.rest[i * 3 + 2]! - o.rest[i * 3 + 2]!)); }
    this.solid = defs.some((d) => d.collide); if (caps.length * 6 > capsAt.length) capsAt = new Float64Array(caps.length * 6);
  }
  reset() { this.fresh = true; }
  /** Lage des Elternknochens einer Kette und ihre Außenrichtung im Weltraum */
  private place(s: Sim, e: ArrayLike<number>) {
    const S = this.S, k = s.def.parent, q = S.q[k]!, p = S.p[k]!, sc = S.s[k]!, m = s.m, x = q.x, y = q.y, z = q.z, w = q.w;
    const a = 1 - 2 * (y * y + z * z), b = 2 * (x * y + z * w), c = 2 * (x * z - y * w), d = 2 * (x * y - z * w), f = 1 - 2 * (x * x + z * z), g = 2 * (y * z + x * w), h = 2 * (x * z + y * w), i = 2 * (y * z - x * w), l = 1 - 2 * (x * x + y * y);
    const e0 = e[0]!, e1 = e[1]!, e2 = e[2]!, e4 = e[4]!, e5 = e[5]!, e6 = e[6]!, e8 = e[8]!, e9 = e[9]!, e10 = e[10]!, r = s.def.radial;
    m[0] = e0 * a + e4 * b + e8 * c; m[1] = e1 * a + e5 * b + e9 * c; m[2] = e2 * a + e6 * b + e10 * c; m[3] = e0 * d + e4 * f + e8 * g; m[4] = e1 * d + e5 * f + e9 * g; m[5] = e2 * d + e6 * f + e10 * g; m[6] = e0 * h + e4 * i + e8 * l; m[7] = e1 * h + e5 * i + e9 * l; m[8] = e2 * h + e6 * i + e10 * l; put(e, p.x, p.y, p.z, m, 9);
    if (r) { const rx = r[0], ry = r[1], rz = r[2], u = m[0]! * rx + m[3]! * ry + m[6]! * rz, v = m[1]! * rx + m[4]! * ry + m[7]! * rz, t = m[2]! * rx + m[5]! * ry + m[8]! * rz, n = Math.sqrt(u * u + v * v + t * t) || 1; s.d[0] = u / n; s.d[1] = v / n; s.d[2] = t / n; }
    if (sc !== 1) for (let j = 0; j < 9; j++) m[j]! *= sc;
  }
  /** Ruhepunkt j (Dreierversatz) einer Kette im Weltraum */
  private home(s: Sim, j: number, out: Float64Array) { const m = s.m, r = s.rest, x = r[j]!, y = r[j + 1]!, z = r[j + 2]!; out[j] = m[0]! * x + m[3]! * y + m[6]! * z + m[9]!; out[j + 1] = m[1]! * x + m[4]! * y + m[7]! * z + m[10]!; out[j + 2] = m[2]! * x + m[5]! * y + m[8]! * z + m[11]!; }
  /** Ruheabstand zweier Ketten an verschiedenen Knochen (Modellmaß) */
  private apart(s: Sim, o: Sim, j: number, scale: number): number { const a = s.m, b = o.m, r = s.rest, q = o.rest; let l = 0; for (let k = 0; k < 3; k++) { const d = a[k]! * r[j]! + a[k + 3]! * r[j + 1]! + a[k + 6]! * r[j + 2]! + a[k + 9]! - (b[k]! * q[j]! + b[k + 3]! * q[j + 1]! + b[k + 6]! * q[j + 2]! + b[k + 9]!); l += d * d; } return Math.sqrt(l) / scale; }
  step(world: THREE.Matrix4, dt: number, scale: number) {
    const { sims } = this; if (!sims.length) return; const e = world.elements, wx = e[12]!, wy = e[13]!, wz = e[14]!; if ((wx - this.lx) ** 2 + (wy - this.ly) ** 2 + (wz - this.lz) ** 2 > 9) this.fresh = true; this.lx = wx; this.ly = wy; this.lz = wz; this.t += dt;
    for (let i = 0; i < sims.length; i++) { const s = sims[i]!; this.place(s, e); this.home(s, 0, s.x); }
    if (this.fresh) { this.fresh = false; for (const s of sims) { for (let j = 3; j <= s.n * 3; j += 3) this.home(s, j, s.x); s.o.set(s.x); } this.write(world); return; }
    const h = Math.min(dt, 1 / 30), floor = wy + 0.02; for (let i = 0; i < sims.length; i++) this.swing(sims[i]!, h, scale);
    for (let i = 0; i < sims.length; i++) this.tie(sims[i]!, scale, floor);
    if (this.solid) this.placeCaps(e); for (let i = 0; i < sims.length; i++) if (sims[i]!.def.collide) this.collide(sims[i]!, scale, floor);
    this.write(world);
  }
  /** Schwung, Schwerkraft, Wind und Rückstellung zur Ruhelage */
  private swing(s: Sim, h: number, scale: number) {
    const { x, o, n, def, d, m, rest } = s, f = Math.min(1, h * 60), damp = Math.exp(-def.drag * h), stiff = 1 - (1 - def.stiff) ** f, tang = def.radial ? 1 - (def.radial[2] <= -1 ? 0.94 : 0.6) ** f : 0, lim = 0.35 * scale, fall = def.gravity * h * h, { t, wind } = this, dx = d[0]!, dy = d[1]!, dz = d[2]!;
    for (let i = 1, j = 3; i <= n; i++, j += 3) {
      let px = x[j]!, py = x[j + 1]!, pz = x[j + 2]!, bx = (px - o[j]!) * damp, by = (py - o[j + 1]!) * damp, bz = (pz - o[j + 2]!) * damp; o[j] = px; o[j + 1] = py; o[j + 2] = pz;
      const l2 = bx * bx + by * by + bz * bz; if (l2 > lim * lim) { const k = lim / Math.sqrt(l2); bx *= k; by *= k; bz *= k; } px += bx; py += by - fall; pz += bz;
      const g = Math.sin(t * 1.7 + def.first * 0.7 + i * 0.8) * 0.6 + Math.sin(t * 3.1 + i) * 0.3; px += g * wind * h * h; pz += g * 0.6 * wind * h * h;
      const rx = rest[j]!, ry = rest[j + 1]!, rz = rest[j + 2]!, ax = m[0]! * rx + m[3]! * ry + m[6]! * rz + m[9]!, ay = m[1]! * rx + m[4]! * ry + m[7]! * rz + m[10]!, az = m[2]! * rx + m[5]! * ry + m[8]! * rz + m[11]!, k = stiff * (1 - (0.35 * (i - 1)) / n); px += (ax - px) * k; py += (ay - py) * k; pz += (az - pz) * k;
      if (tang) { const cx = px - ax, cz = pz - az, q = cx * dx + cz * dz; px -= (cx - dx * q) * tang; py += dy * q * tang; pz -= (cz - dz * q) * tang; } // Bahnen wandern nicht seitlich aus
      x[j] = px; x[j + 1] = py; x[j + 2] = pz;
    }
  }
  /** Gliedlängen halten, seitliche Nachbarn weder auseinanderreißen noch zusammenfallen lassen */
  private tie(s: Sim, scale: number, floor: number) {
    const { x, n, len } = s, lift = s.def.lift ?? 0, sin = Math.sin(lift), cos = Math.cos(lift);
    for (let i = 1, j = 3; i <= n; i++, j += 3) {
      if (x[j + 1]! < floor) x[j + 1] = floor; const px = x[j - 3]!, py = x[j - 2]!, pz = x[j - 1]!; let cx = x[j]! - px, cy = x[j + 1]! - py, cz = x[j + 2]! - pz; const l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1, k = (len[i - 1]! * scale) / l;
      if (lift && cy > -cos * l) { const w = (sin * l) / (Math.sqrt(cx * cx + cz * cz) || 1); cx *= w; cy = -cos * l; cz *= w; } // höchster erlaubter Ausschlag
      x[j] = px + cx * k; x[j + 1] = py + cy * k; x[j + 2] = pz + cz * k;
    }
    const q = s.def.side < 0 ? undefined : this.sims[s.def.side]; if (!q) return; const y = q.x, near = this.S.s[s.def.parent]!;
    for (let i = 1, j = 3, m = Math.min(n, q.n); i <= m; i++, j += 3) {
      const want = (s.gap ? s.gap[i]! * near : this.apart(s, q, j, scale)) * scale, cx = x[j]! - y[j]!, cy = x[j + 1]! - y[j + 1]!, cz = x[j + 2]! - y[j + 2]!, l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1, k = l > want * 1.12 ? want * 1.12 : l < want * 0.7 ? want * 0.7 : 0; if (!k) continue;
      const f = ((l - k) / l) * 0.5; x[j]! -= cx * f; x[j + 1]! -= cy * f; x[j + 2]! -= cz * f; y[j]! += cx * f; y[j + 1]! += cy * f; y[j + 2]! += cz * f;
    }
  }
  /** Kapseln einmal je Figur in den Weltraum legen: Anfang und Achse */
  private placeCaps(e: ArrayLike<number>) { const { caps, S } = this, c = capsAt; for (let i = 0, j = 0; i < caps.length; i++, j += 6) { const k = caps[i]!, a = S.p[k.a]!, b = S.p[k.b]!; put(e, a.x, a.y, a.z, c, j); put(e, b.x, b.y, b.z, c, j + 3); c[j + 3]! -= c[j]!; c[j + 4]! -= c[j + 1]!; c[j + 5]! -= c[j + 2]!; } }
  /** Kollision zuletzt: mit Außenrichtung wird immer nach außen geschoben */
  private collide(s: Sim, scale: number, floor: number) {
    const { x, n, d, def } = s, { caps } = this, out_ = !!def.radial, dx = d[0]!, dy = d[1]!, dz = d[2]!, end = n * 3;
    for (let q = 0, c = 0; q < caps.length; q++, c += 6) {
      const ax = capsAt[c]!, ay = capsAt[c + 1]!, az = capsAt[c + 2]!, bx = capsAt[c + 3]!, by = capsAt[c + 4]!, bz = capsAt[c + 5]!, l2 = bx * bx + by * by + bz * bz || 1, r = (caps[q]!.r + def.pad) * scale, steep = Math.abs(by) > 1e-3 * scale;
      for (let j = 3; j <= end; j += 3) {
        let cx = x[j]! - ax, cy = x[j + 1]! - ay, cz = x[j + 2]! - az;
        if (out_) { // nächster Kapselpunkt auf gleicher Höhe, seitlicher Abstand quer zur Außenrichtung
          const t = Math.min(1.05, Math.max(-0.05, steep ? cy / by : 0)); if ((t <= -0.05 || t >= 1.05) && Math.abs(cy - by * t) > r) continue; cx -= bx * t; cy -= by * t; cz -= bz * t; const out = cx * dx + cy * dy + cz * dz; cx -= dx * out; cy = (cy - dy * out) * 0.4; cz -= dz * out;
          const lat = Math.sqrt(cx * cx + cy * cy + cz * cz) / (r * 2.3); if (lat >= 1) continue; const need = r * Math.sqrt(1 - lat * lat); if (out < need && out > -4 * r) { x[j]! += dx * (need - out); x[j + 1]! += dy * (need - out); x[j + 2]! += dz * (need - out); } continue;
        }
        const t = Math.min(1, Math.max(0, (cx * bx + cy * by + cz * bz) / l2)); cx -= bx * t; cy -= by * t; cz -= bz * t; const l = Math.sqrt(cx * cx + cy * cy + cz * cz); if (l < r && l > 1e-4) { const k = (r - l) / l; x[j]! += cx * k; x[j + 1]! += cy * k; x[j + 2]! += cz * k; }
      }
    } for (let j = 4; j <= end + 1; j += 3) if (x[j]! < floor) x[j] = floor;
  }
  /** Weltpunkte → Knochen im Modellraum */
  private write(world: THREE.Matrix4) {
    const { S, sims } = this, e = inv.copy(world).invert().elements, e0 = e[0]!, e1 = e[1]!, e2 = e[2]!, e4 = e[4]!, e5 = e[5]!, e6 = e[6]!, e8 = e[8]!, e9 = e[9]!, e10 = e[10]!, e12 = e[12]!, e13 = e[13]!, e14 = e[14]!;
    for (let c = 0; c < sims.length; c++) {
      const { def, n, x, dir } = sims[c]!, sc = S.s[def.parent]!, pq = S.q[def.parent]!; let qx = pq.x, qy = pq.y, qz = pq.z, qw = pq.w, px = e0 * x[0]! + e4 * x[1]! + e8 * x[2]! + e12, py = e1 * x[0]! + e5 * x[1]! + e9 * x[2]! + e13, pz = e2 * x[0]! + e6 * x[1]! + e10 * x[2]! + e14;
      for (let i = 0, j = 0; i < n; i++, j += 3) {
        const k = def.first + i, X = x[j + 3]!, Y = x[j + 4]!, Z = x[j + 5]!, bx = e0 * X + e4 * Y + e8 * Z + e12, by = e1 * X + e5 * Y + e9 * Z + e13, bz = e2 * X + e6 * Y + e10 * Z + e14, vx = dir[j]!, vy = dir[j + 1]!, vz = dir[j + 2]!; S.p[k]!.set(px, py, pz);
        // Ruherichtung mit der bisherigen Drehung mitnehmen, dann auf kürzestem Weg in die Gliedrichtung drehen
        const tx = 2 * (qy * vz - qz * vy), ty = 2 * (qz * vx - qx * vz), tz = 2 * (qx * vy - qy * vx), ax = vx + qw * tx + qy * tz - qz * ty, ay = vy + qw * ty + qz * tx - qx * tz, az = vz + qw * tz + qx * ty - qy * tx; let cx = bx - px, cy = by - py, cz = bz - pz; const l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1; cx /= l; cy /= l; cz /= l;
        let w = ax * cx + ay * cy + az * cz + 1, ux: number, uy: number, uz: number; if (w < 1e-8) { w = 0; if (Math.abs(ax) > Math.abs(az)) { ux = -ay; uy = ax; uz = 0; } else { ux = 0; uy = -az; uz = ay; } } else { ux = ay * cz - az * cy; uy = az * cx - ax * cz; uz = ax * cy - ay * cx; }
        const u = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz + w * w) || 1); ux *= u; uy *= u; uz *= u; w *= u; const nx = ux * qw + w * qx + uy * qz - uz * qy, ny = uy * qw + w * qy + uz * qx - ux * qz, nz = uz * qw + w * qz + ux * qy - uy * qx; qw = w * qw - ux * qx - uy * qy - uz * qz; qx = nx; qy = ny; qz = nz;
        S.q[k]!.set(qx, qy, qz, qw); S.s[k] = sc; px = bx; py = by; pz = bz;
      }
    }
  }
}
