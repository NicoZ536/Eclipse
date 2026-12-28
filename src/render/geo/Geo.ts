import * as THREE from 'three';
import type { Part } from './Part';
import { noise3 } from '../core/noise';
import { MOVE, packMove, pivotOf, turnMove, type Move } from '../core/move';

/** Oberflächenarten: bestimmen das Detailmuster im Shader. */
export const SURF = { plain: 0, stone: 1, wood: 2, leaf: 3, /** Laub: wie leaf, aber mit Blattbögen und zwei Tönen statt Strichlage (core/world.ts, `leafInk`); Schnee, Sand und Fell bleiben leaf */ foliage: 3.3, metal: 4, cloth: 5, /** Rauch und Funken: ohne Schraffur und ohne Tuschekontur */ air: 6 } as const;
export interface Paint {
  /** Grundfarbe */ c: string; /** dunkle Farbe unten/in Mulden */ lo?: string; /** Farbe nach oben gerichteter Flächen (Moos, Asche, Schnee) */ top?: string; /** 0..1 Deckung von top */ topAmt?: number;
  /** Helligkeitsstreuung je Fläche */ vary?: number; /** Kantenaufhellung */ edge?: number; /** Höhenbereich des Verlaufs lo→c */ y0?: number; y1?: number;
  surf?: number; /** Selbstleuchten 0..1 (Farbe = c) */ glow?: number; /** Leuchten nur in Rissen/Mulden */ glowC?: string; /** Windbewegung in Metern, wächst mit der Höhe */ sway?: number; gloss?: number;
  smooth?: boolean; /** Bedeutungsfarbe (Banner, Glas, Seltenes): bleibt kräftig statt zu verblassen */ vivid?: boolean; /** auch Auflage und Tiefton kräftig */ rich?: boolean; /** AO aus (Blattwerk) */ noAo?: boolean; /** Leuchtflackern */ flicker?: boolean; /** Bewegung im Vertexschritt, siehe core/move.ts */ move?: Move;
}
const tmp = new THREE.Color();
const hsl = { h: 0, s: 0, l: 0 };
/** Handkolorierung: Farbton bleibt, Helligkeit wandert Richtung Papier, Sättigung sinkt. Dunkelheit liefert die Schraffur. */
export function washColor(h: string, vivid = false): [number, number, number] { tmp.set(h).getHSL(hsl, THREE.SRGBColorSpace); if (vivid) tmp.setHSL(hsl.h, Math.min(0.7, hsl.s * 0.9), 0.36 + hsl.l * 0.46, THREE.SRGBColorSpace); else tmp.setHSL(hsl.h, Math.min(0.22, hsl.s * 0.52), 0.46 + hsl.l * 0.42, THREE.SRGBColorSpace); return [tmp.r, tmp.g, tmp.b]; }
const lumOf = (h: string) => { tmp.set(h).getHSL(hsl, THREE.SRGBColorSpace); return hsl.l; };
type RGB = [number, number, number];
const cache = new Map<string, RGB>(), raw = new Map<string, RGB>(); const L = (h: string, vivid = false) => { const k = vivid ? h + '!' : h; let c = cache.get(k); if (!c) cache.set(k, (c = washColor(h, vivid))); return c; }, R = (h: string) => { let c = raw.get(h); if (!c) { tmp.set(h); raw.set(h, (c = [tmp.r, tmp.g, tmp.b])); } return c; };

/** Sammelt eingefärbte Teile und erzeugt eine kompakte BufferGeometry (32 Byte je Punkt) mit gebackener Umgebungsverdeckung. */
export class Geo {
  tone: number[] = []; pos: number[] = []; nor: number[] = []; col: number[] = []; mat: number[] = []; mov: number[] = []; uv: number[] = []; idx: number[] = []; private noAo: boolean[] = []; /** Bewegung für alle folgenden Teile ohne eigene, siehe Kit.moving */ motion?: Move;
  constructor(public seed = 1) {}
  add(p: Part, k: Paint): this {
    if (p.uv.length !== p.f.length * 2) p.autoUV();
    const { v, f } = p, nv = v.length / 3, nf = f.length / 3, fn = new Float32Array(nf * 3), vn = new Float32Array(nv * 3), cur = new Float32Array(nv), cnt = new Float32Array(nv);
    for (let i = 0; i < nf; i++) {
      const a = f[i * 3]! * 3, b = f[i * 3 + 1]! * 3, c = f[i * 3 + 2]! * 3, ux = v[b]! - v[a]!, uy = v[b + 1]! - v[a + 1]!, uz = v[b + 2]! - v[a + 2]!, wx = v[c]! - v[a]!, wy = v[c + 1]! - v[a + 1]!, wz = v[c + 2]! - v[a + 2]!;
      const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z) || 1e-9; fn[i * 3] = x / l; fn[i * 3 + 1] = y / l; fn[i * 3 + 2] = z / l;
      for (const q of [a, b, c]) { vn[q] = vn[q]! + x; vn[q + 1] = vn[q + 1]! + y; vn[q + 2] = vn[q + 2]! + z; }
    }
    for (let i = 0; i < nv; i++) { const l = Math.hypot(vn[i * 3]!, vn[i * 3 + 1]!, vn[i * 3 + 2]!) || 1e-9; vn[i * 3]! /= l; vn[i * 3 + 1]! /= l; vn[i * 3 + 2]! /= l; }
    // Krümmung: Nachbarn unter der Tangentialebene = konvexe Kante
    for (let i = 0; i < f.length; i++) { const a = f[i]!, b = f[i % 3 === 2 ? i - 2 : i + 1]!, dx = v[b * 3]! - v[a * 3]!, dy = v[b * 3 + 1]! - v[a * 3 + 1]!, dz = v[b * 3 + 2]! - v[a * 3 + 2]!, l = Math.hypot(dx, dy, dz) || 1; cur[a]! -= (dx * vn[a * 3]! + dy * vn[a * 3 + 1]! + dz * vn[a * 3 + 2]!) / l; cnt[a]!++; }
    let lo = Infinity, hi = -Infinity; for (let i = 1; i < v.length; i += 3) { lo = Math.min(lo, v[i]!); hi = Math.max(hi, v[i]!); } lo = k.y0 ?? lo; hi = k.y1 ?? hi;
    const glows = (k.glow ?? 0) > 0.5, C = glows ? R(k.c) : L(k.c, k.vivid), D = glows ? C : C.map((x, i) => x * 0.55 + (k.lo ? L(k.lo, k.rich)[i]! : x * 0.7) * 0.45) as RGB, U = k.top ? L(k.top, k.rich) : null, G = k.glowC ? R(k.glowC) : null, vary = k.vary ?? 0.14, mv = k.move ?? this.motion, edge = k.edge ?? 0.35, s = this.seed + this.pos.length;
    // Tiefe des Verlaufs: je dunkler `lo` gegenüber `c`, desto dichter die Schraffur unten
    const deep = Math.min(0.62, Math.max(0.12, k.lo ? (lumOf(k.c) - lumOf(k.lo)) * 1.1 : 0.3)), base = 0.78 + Math.min(0.3, lumOf(k.c) * 0.5);
    const put = (vi: number, n: Float32Array, ni: number, face: number, u: number, w: number) => {
      const x = v[vi * 3]!, y = v[vi * 3 + 1]!, z = v[vi * 3 + 2]!, ny = n[ni * 3 + 1]!, c = Math.max(-1, Math.min(1, (cur[vi]! / Math.max(1, cnt[vi]!)) * 2.2));
      const t = hi > lo ? Math.min(1, Math.max(0, (y - lo) / (hi - lo))) : 1, g = 0.45 + 0.55 * Math.sqrt(t), nz = noise3(x * 2.1, y * 2.1, z * 2.1, s);
      const fv = (noise3(face * 1.37, face * 0.73, 3, s) - 0.5) * 2 * vary; let m = 1 + fv * 0.45, tn = base * (1 - deep * (1 - Math.sqrt(t))) * (1 + fv * 0.9) * (0.9 + nz * 0.2) * (1 + (c > 0 ? c * edge * 0.8 : c * 0.55)); let r = D[0] + (C[0] - D[0]) * g, gg = D[1] + (C[1] - D[1]) * g, b = D[2] + (C[2] - D[2]) * g;
      if (U) { const a = Math.min(1, Math.max(0, (ny - 0.25 + (nz - 0.5) * 0.9) * 2)) * (k.topAmt ?? 0.8); r += (U[0] - r) * a; gg += (U[1] - gg) * a; b += (U[2] - b) * a; }
      let gl = k.glow ?? 0; if (G) { const a = Math.min(1, Math.max(0, -c * 2.5 + (nz - 0.62) * 3)); r += (G[0] - r) * a; gg += (G[1] - gg) * a; b += (G[2] - b) * a; gl = Math.max(gl, a); }
      if (gl > 0.5) { m = 1; tn = 1; }
      this.pos.push(x, y, z); this.nor.push(n[ni * 3]!, ny, n[ni * 3 + 2]!); this.col.push(r * m, gg * m, b * m); this.tone.push(tn); this.mat.push(gl, k.sway ? Math.min(1, k.sway * Math.max(0, y) * 0.5) : 0, k.surf ?? 0, k.gloss ?? (k.flicker ? 1 : 0)); if (mv) { this.mov.push(...packMove(mv, x, y, z, n[ni * 3]!, ny, n[ni * 3 + 2]!)); const o = pivotOf(mv, x, y, z); if (o) [u, w] = o; } else this.mov.push(0, 0, 0, 0); this.uv.push(u, w); this.noAo.push(!!k.noAo || gl > 0.5); return this.pos.length / 3 - 1;
    };
    if (k.smooth) { const seen = new Map<string, number>(); for (let i = 0; i < f.length; i++) { const u = p.uv[i * 2]!, w = p.uv[i * 2 + 1]!, key = `${f[i]},${u.toFixed(3)},${w.toFixed(3)}`; let q = seen.get(key); if (q === undefined) seen.set(key, (q = put(f[i]!, vn, f[i]!, f[i]!, u, w))); this.idx.push(q); } }
    else for (let i = 0; i < f.length; i++) { const fi = (i / 3) | 0; this.idx.push(put(f[i]!, fn, fi, fi >> 1, p.uv[i * 2]!, p.uv[i * 2 + 1]!)); }
    return this;
  }
  /** bereits gebaute Geo einfügen */
  merge(o: Geo, x = 0, y = 0, z = 0, rot = 0, sc = 1) {
    const b = this.pos.length / 3, s = Math.sin(rot), c = Math.cos(rot);
    for (let i = 0; i < o.pos.length; i += 3) { const px = o.pos[i]! * sc, pz = o.pos[i + 2]! * sc, nx = o.nor[i]!, nz = o.nor[i + 2]!; this.pos.push(px * c + pz * s + x, o.pos[i + 1]! * sc + y, pz * c - px * s + z); this.nor.push(nx * c + nz * s, o.nor[i + 1]!, nz * c - nx * s); }
    for (let i = 0; i < o.mov.length; i += 4) { const k = o.mov[i]!, q = Math.round(k * 255); this.mov.push(k, o.mov[i + 1]! * Math.sqrt(sc), o.mov[i + 2]!, k ? turnMove(k, o.mov[i + 3]!, rot) : 0); const u = o.uv[i / 2]!, w = o.uv[i / 2 + 1]!; if (q === MOVE.turn) this.uv.push((u * c + w * s) * sc, (w * c - u * s) * sc); else if (q === MOVE.whirl) this.uv.push(u * sc, w * sc); else this.uv.push(u, w); }
    this.col.push(...o.col); this.tone.push(...o.tone); this.mat.push(...o.mat); this.noAo.push(...o.noAo); for (const i of o.idx) this.idx.push(i + b); return this;
  }
  /** Umgebungsverdeckung über ein grobes Voxelgitter */
  /** enthält Rauch, der weder Höhe noch Verdeckung mitbestimmt */
  private smoky() { for (let i = 0; i < this.mov.length; i += 4) if (Math.round(this.mov[i]! * 255) === MOVE.smoke) return true; return false; }
  private bakeAO() {
    const smoky = this.smoky();
    const P = this.pos, n = P.length / 3; if (!n) return; let x0 = 1e9, y0 = 0, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < P.length; i += 3) { if (smoky && Math.round(this.mov[(i / 3) * 4]! * 255) === MOVE.smoke) continue; x0 = Math.min(x0, P[i]!); x1 = Math.max(x1, P[i]!); y0 = Math.min(y0, P[i + 1]!); y1 = Math.max(y1, P[i + 1]!); z0 = Math.min(z0, P[i + 2]!); z1 = Math.max(z1, P[i + 2]!); }
    const vs = Math.max(0.06, Math.max(x1 - x0, y1 - y0, z1 - z0) / 30), gx = Math.ceil((x1 - x0) / vs) + 1, gy = Math.ceil((y1 - y0) / vs) + 1, gz = Math.ceil((z1 - z0) / vs) + 1, G = new Uint8Array(gx * gy * gz);
    for (let i = 0; i < this.idx.length; i += 3) {
      if (this.noAo[this.idx[i]!]) continue; const a = this.idx[i]! * 3, b = this.idx[i + 1]! * 3, c = this.idx[i + 2]! * 3, e = Math.max(Math.hypot(P[b]! - P[a]!, P[b + 1]! - P[a + 1]!, P[b + 2]! - P[a + 2]!), Math.hypot(P[c]! - P[a]!, P[c + 1]! - P[a + 1]!, P[c + 2]! - P[a + 2]!)), m = Math.min(24, Math.ceil(e / vs) + 1);
      for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const s = u / m, t = w / m, x = P[a]! + (P[b]! - P[a]!) * s + (P[c]! - P[a]!) * t, y = P[a + 1]! + (P[b + 1]! - P[a + 1]!) * s + (P[c + 1]! - P[a + 1]!) * t, z = P[a + 2]! + (P[b + 2]! - P[a + 2]!) * s + (P[c + 2]! - P[a + 2]!) * t; G[((x - x0) / vs | 0) + gx * (((y - y0) / vs | 0) + gy * ((z - z0) / vs | 0))] = 1; }
    }
    for (let i = 0; i < n; i++) {
      if (this.noAo[i]) continue; const nx = this.nor[i * 3]!, ny = this.nor[i * 3 + 1]!, nz = this.nor[i * 3 + 2]!; let occ = 0, tot = 0;
      for (let r = 0; r < 12; r++) {
        const dy = 1 - (2 * r + 1) / 12, ra = Math.sqrt(1 - dy * dy), an = r * 2.39996 + i * 0.7; let dx = Math.cos(an) * ra + nx * 1.05, ey = dy + ny * 1.05, dz = Math.sin(an) * ra + nz * 1.05; const l = Math.hypot(dx, ey, dz); if (l < 0.1) continue; dx /= l; ey /= l; dz /= l; tot++;
        for (let s = 1.6; s < 9; s += 1.1) { const X = P[i * 3]! + (dx * s + nx * 0.6) * vs, Y = P[i * 3 + 1]! + (ey * s + ny * 0.6) * vs, Z = P[i * 3 + 2]! + (dz * s + nz * 0.6) * vs; if (Y < 0) { occ += 0.75 * (1 - s / 11); break; } const q = (X - x0) / vs | 0, w = (Y - y0) / vs | 0, e = (Z - z0) / vs | 0; if (X < x0 || Y < y0 || Z < z0 || q >= gx || w >= gy || e >= gz) break; if (G[q + gx * (w + gy * e)]) { occ += 1 - s / 11; break; } }
      }
      const k = 1 - 0.82 * Math.min(1, (occ / Math.max(1, tot)) * 1.35); this.tone[i]! *= k;
    }
  }
  /** backt die Umgebungsverdeckung, ohne ein Netz zu bauen */
  shaded(): this { this.bakeAO(); return this; }
  get tris() { return this.idx.length / 3; }
  build(ao = true): THREE.BufferGeometry {
    if (ao) this.bakeAO(); const n = this.pos.length / 3, g = new THREE.BufferGeometry(), nr = new Int8Array(n * 4), c = new Uint8Array(n * 4), m = new Uint8Array(n * 4), mv = new Uint8Array(n * 4), smoky = this.smoky(), uv = new Int16Array(n * 2);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { nr[i * 4 + k] = Math.round(this.nor[i * 3 + k]! * 127); c[i * 4 + k] = Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, this.col[i * 3 + k]!)))); }
      c[i * 4 + 3] = Math.round(Math.min(1.25, Math.max(0, this.tone[i]!)) * 204);
      m[i * 4] = Math.round(Math.min(1, this.mat[i * 4]!) * 255); m[i * 4 + 1] = Math.round(Math.min(1, this.mat[i * 4 + 1]!) * 255); m[i * 4 + 2] = this.mat[i * 4 + 2]! * 40; m[i * 4 + 3] = Math.round(Math.min(1, this.mat[i * 4 + 3]!) * 255);
      for (let k = 0; k < 2; k++) uv[i * 2 + k] = Math.max(-32767, Math.min(32767, Math.round((this.uv[i * 2 + k]! / 32) * 32767)));
    }
    for (let i = 0; i < n * 4; i++) mv[i] = Math.round(this.mov[i]! * 255);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(m, 4, true)); g.setAttribute('aMove', new THREE.BufferAttribute(mv, 4, true)); g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2, true));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    // Rauch zählt fürs Bild (Kugel), nicht für Höhe und Umriss des Dings (Kasten)
    if (smoky) { const b = g.boundingBox!.makeEmpty(), p = new THREE.Vector3(); for (let i = 0; i < n; i++) if (Math.round(this.mov[i * 4]! * 255) !== MOVE.smoke) b.expandByPoint(p.fromArray(this.pos, i * 3)); }
    return g;
  }
}
