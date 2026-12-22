/** Nachschwingen von Umhängen, Röcken, Haaren und Ranken: Punktketten im Weltraum mit Längenerhalt und einfacher Körperkollision. */
import * as THREE from 'three';
import type { BoneState } from './biped';
import type { ChainDef } from '../core/rig';

const V = THREE.Vector3, Q = THREE.Quaternion;
const a = new V(), b = new V(), c = new V(), d = new V(), inv = new THREE.Matrix4(), q = new Q(), wq = new Q();
interface Sim { def: ChainDef; /** aktuelle und vorige Weltpunkte */ x: THREE.Vector3[]; o: THREE.Vector3[]; len: number[] }
/** Kollisionskörper: Kapsel zwischen zwei Knochen */
export interface Capsule { a: number; b: number; r: number }

export class ChainSim {
  private sims: Sim[]; private fresh = true; private last = new V(); wind = 0; private t = Math.random() * 20;
  constructor(private S: BoneState, defs: ChainDef[], private caps: Capsule[]) {
    this.sims = defs.map((def) => { const n = def.count + 1, pt = (i: number) => (i < def.count ? S.rest[def.first + i]! : new V(...def.tip)); return { def, x: Array.from({ length: n }, () => new V()), o: Array.from({ length: n }, () => new V()), len: Array.from({ length: def.count }, (_, i) => pt(i).distanceTo(pt(i + 1))) }; });
  }
  reset() { this.fresh = true; }
  /** Ruhepunkt i+1 aus der Lage des Elternknochens der Kette */
  private restPoint(s: Sim, i: number, out: THREE.Vector3) { const S = this.S, p = s.def.parent, r = i < s.def.count ? S.rest[s.def.first + i]! : out.set(...s.def.tip); return out.copy(r).sub(S.rest[p]!).multiplyScalar(S.s[p]!).applyQuaternion(S.q[p]!).add(S.p[p]!); }
  step(world: THREE.Matrix4, dt: number, scale: number) {
    if (!this.sims.length) return; const S = this.S; c.setFromMatrixPosition(world); if (this.fresh || c.distanceToSquared(this.last) > 9) this.fresh = true; this.last.copy(c); this.t += dt;
    const h = Math.min(dt, 1 / 30), f = Math.min(1, h * 60), floor = world.elements[13]! + 0.02;
    for (const s of this.sims) {
      const n = s.def.count; this.restPoint(s, 0, a).applyMatrix4(world); s.x[0]!.copy(a);
      if (this.fresh) { for (let i = 1; i <= n; i++) { this.restPoint(s, i, s.x[i]!).applyMatrix4(world); s.o[i]!.copy(s.x[i]!); } continue; }
      const damp = Math.exp(-s.def.drag * h), stiff = 1 - (1 - s.def.stiff) ** f, rad0 = s.def.radial, tang = rad0 ? 1 - (rad0[2] <= -1 ? 0.94 : 0.6) ** f : 0; if (rad0) d.set(...rad0).applyQuaternion(S.q[s.def.parent]!).transformDirection(world);
      for (let i = 1; i <= n; i++) {
        const x = s.x[i]!, o = s.o[i]!; b.copy(x).sub(o).multiplyScalar(damp); o.copy(x); const lim = 0.35 * scale; if (b.lengthSq() > lim * lim) b.setLength(lim); x.add(b); x.y -= s.def.gravity * h * h;
        const g = Math.sin(this.t * 1.7 + s.def.first * 0.7 + i * 0.8) * 0.6 + Math.sin(this.t * 3.1 + i) * 0.3; x.x += g * this.wind * h * h; x.z += g * 0.6 * this.wind * h * h;
        this.restPoint(s, i, a).applyMatrix4(world); x.lerp(a, stiff * (1 - (0.35 * (i - 1)) / n));
        if (tang) { c.copy(x).sub(a); c.y = 0; c.addScaledVector(d, -c.dot(d)); x.addScaledVector(c, -tang); } // Bahnen wandern nicht seitlich aus
      }
    }
    if (this.fresh) { this.fresh = false; this.write(world); return; }
    for (const s of this.sims) {
      const n = s.def.count; for (let i = 1; i <= n; i++) { const x = s.x[i]!, p = s.x[i - 1]!; if (x.y < floor) x.y = floor; c.copy(x).sub(p); const l = c.length() || 1; if (s.def.lift) { const lo = -Math.cos(s.def.lift) * l; if (c.y > lo) { const flat = Math.hypot(c.x, c.z) || 1, w = (Math.sin(s.def.lift) * l) / flat; c.set(c.x * w, lo, c.z * w); } } x.copy(p).addScaledVector(c, (s.len[i - 1]! * scale) / l); }
      if (s.def.side >= 0) { const o = this.sims[s.def.side]!; for (let i = 1; i <= Math.min(n, o.def.count); i++) { this.restPoint(s, i, a); this.restPoint(o, i, b); const want = a.distanceTo(b) * scale; c.copy(s.x[i]!).sub(o.x[i]!); const l = c.length() || 1, k = l > want * 1.12 ? want * 1.12 : l < want * 0.7 ? want * 0.7 : 0; if (k) { c.multiplyScalar(((l - k) / l) * 0.5); s.x[i]!.sub(c); o.x[i]!.add(c); } } }
    }
    // Kollision zuletzt: Kapseln in Weltkoordinaten; mit Außenrichtung wird immer nach außen geschoben
    for (const s of this.sims) { if (!s.def.collide) continue; const n = s.def.count, rad = s.def.radial;
      if (rad) d.set(...rad).applyQuaternion(S.q[s.def.parent]!).transformDirection(world);
      for (const k of this.caps) {
        a.copy(S.p[k.a]!).applyMatrix4(world); b.copy(S.p[k.b]!).applyMatrix4(world).sub(a); const l2 = b.lengthSq() || 1, r = (k.r + s.def.pad) * scale;
        for (let i = 1; i <= n; i++) { const x = s.x[i]!; c.copy(x).sub(a);
          if (rad) { // nächster Kapselpunkt auf gleicher Höhe, seitlicher Abstand quer zur Außenrichtung
            const t = Math.min(1.05, Math.max(-0.05, Math.abs(b.y) > 1e-3 * scale ? c.y / b.y : 0)); if ((t <= -0.05 || t >= 1.05) && Math.abs(c.y - b.y * t) > r) continue; c.addScaledVector(b, -t); const out = c.dot(d); c.addScaledVector(d, -out); c.y *= 0.4; const lat = c.length() / (r * 2.3); if (lat >= 1) continue; const need = r * Math.sqrt(1 - lat * lat); if (out < need && out > -4 * r) x.addScaledVector(d, need - out); continue;
          }
          const t = Math.min(1, Math.max(0, c.dot(b) / l2)); c.addScaledVector(b, -t); const l = c.length(); if (l < r && l > 1e-4) x.addScaledVector(c, (r - l) / l); }
      } for (let i = 1; i <= n; i++) if (s.x[i]!.y < floor) s.x[i]!.y = floor;
    }
    this.write(world);
  }
  /** Weltpunkte → Knochen im Modellraum */
  private write(world: THREE.Matrix4) {
    const S = this.S; inv.copy(world).invert(); wq.identity();
    for (const s of this.sims) { const n = s.def.count, pq = S.q[s.def.parent]!;
      let prev = d.copy(s.x[0]!).applyMatrix4(inv); q.copy(pq);
      for (let i = 0; i < n; i++) { const k = s.def.first + i; b.copy(s.x[i + 1]!).applyMatrix4(inv); S.p[k]!.copy(prev);
        const r0 = S.rest[k]!, r1 = i + 1 < n ? S.rest[k + 1]! : c.set(...s.def.tip); a.copy(r1).sub(r0).normalize().applyQuaternion(q); c.copy(b).sub(prev).normalize(); wq.setFromUnitVectors(a, c); S.q[k]!.copy(wq).multiply(q); q.copy(S.q[k]!); S.s[k] = S.s[s.def.parent]!; prev = d.copy(b); }
    }
  }
}
