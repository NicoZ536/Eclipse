import type { BufferGeometry } from 'three';
import type { LevelMap } from '../../contracts/sim';
import { findDef, propGeometry } from '../props';
import type { Field } from './field';
import type { Theme } from './theme';
import type { Placed } from './types';

/** Bewuchs und Kleinkram, durch den man anderswo hindurchläuft, zählt nicht als Hindernis */
const SOFT = new Set(['fern', 'bush', 'mushroom_glow', 'mushrooms', 'vines', 'reeds', 'roots', 'bones', 'candles', 'skull_pile', 'bs_lily', 'be_edge', 'bl_crust']);
const CELL = 0.2, /** ab dieser Höhe hält man etwas für ein Hindernis */ LOW = 0.28, HIGH = 1.7;

/** Grundriss eines Modells: belegte Rasterzellen (x, z) und je Zelle, in welchen Höhenstufen dort etwas ist */
interface Plan { xz: Float32Array; bits: Uint32Array }
const BAND = 0.15, FLOOR = -0.6, TOP = FLOOR + BAND * 32, plans = new WeakMap<BufferGeometry, Plan>();
function planOf(g: BufferGeometry): Plan {
  const had = plans.get(g); if (had) return had; const p = g.attributes.position!.array, ix = g.index!.array; if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox!, x0 = Math.floor(b.min.x / CELL), z0 = Math.floor(b.min.z / CELL), W = Math.floor(b.max.x / CELL) - x0 + 1, H = Math.floor(b.max.z / CELL) - z0 + 1, on = new Uint32Array(W * H); let n = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i]! * 3, q = ix[i + 1]! * 3, c = ix[i + 2]! * 3, ax = p[a]!, ay = p[a + 1]!, az = p[a + 2]!, ux = p[q]! - ax, uy = p[q + 1]! - ay, uz = p[q + 2]! - az, vx = p[c]! - ax, vy = p[c + 1]! - ay, vz = p[c + 2]! - az;
    if (Math.min(ay, ay + uy, ay + vy) >= TOP || Math.max(ay, ay + uy, ay + vy) < FLOOR) continue;
    const m = Math.max(1, Math.ceil(Math.max(Math.abs(ux), Math.abs(uz), Math.abs(vx), Math.abs(vz), Math.abs(ux - vx), Math.abs(uz - vz), Math.abs(uy), Math.abs(vy), Math.abs(uy - vy)) / (BAND * 0.9)));
    for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const y = Math.floor((ay + (uy * u + vy * v) / m - FLOOR) / BAND); if (y < 0 || y > 31) continue; const X = Math.min(W - 1, Math.max(0, Math.floor((ax + (ux * u + vx * v) / m) / CELL) - x0)), Z = Math.min(H - 1, Math.max(0, Math.floor((az + (uz * u + vz * v) / m) / CELL) - z0)), k = Z * W + X; if (!on[k]) n++; on[k] = on[k]! | (1 << y); }
  }
  const r: Plan = { xz: new Float32Array(n * 2), bits: new Uint32Array(n) }; n = 0; for (let k = 0; k < on.length; k++) if (on[k]) { r.xz[n * 2] = (x0 + (k % W) + 0.5) * CELL; r.xz[n * 2 + 1] = (z0 + Math.floor(k / W) + 0.5) * CELL; r.bits[n++] = on[k]!; } plans.set(g, r); return r;
}

/** Raster dessen, was am Boden sichtbar im Weg steht: Grundrisse der gezeichneten Modelle in Knie- bis Kopfhöhe. */
export class Cover {
  private readonly on: Uint8Array; private readonly W: number; private readonly H: number;
  /** `inner`: so weit vom Rand entfernt zählt auf begehbarem Grund noch etwas mit */
  constructor(map: LevelMap, private readonly field: Field, private readonly theme: Theme, private readonly inner = 1e9) { this.W = Math.ceil(map.w / CELL); this.H = Math.ceil(map.h / CELL); this.on = new Uint8Array(this.W * this.H); }
  /** `firm`: sperrt laut Karte, auch wenn die Art sonst als Bewuchs gilt */ add(p: Placed, firm = false) {
    const d = findDef(p.kind); if (!d || (!firm && SOFT.has(p.kind))) return; const s = this.field.sdAt(p.x, p.z); if (s > 6 || s < -this.inner) return;
    const k = p.scale ?? 1, sy = p.sy ?? k, y = p.y ?? this.field.heightAt(p.x, p.z) - 0.03, lo = Math.max(0, Math.round(((LOW - y) / sy - FLOOR) / BAND)), hi = Math.min(32, Math.round(((HIGH - y) / sy - FLOOR) / BAND)); if (hi <= lo) return;
    const band = ((hi > 31 ? 0xffffffff : 2 ** hi - 1) - (2 ** lo - 1)) | 0, { xz, bits } = planOf(propGeometry(p.kind, p.variant, this.theme)), c = Math.cos(p.rot) * k, n = Math.sin(p.rot) * k;
    for (let i = 0; i < bits.length; i++) { if (!(bits[i]! & band)) continue; const a = xz[i * 2]!, b = xz[i * 2 + 1]!, x = Math.floor((p.x + a * c + b * n) / CELL), z = Math.floor((p.z + b * c - a * n) / CELL); if (x >= 0 && z >= 0 && x < this.W && z < this.H) this.on[z * this.W + x] = 1; }
  }
  /** Abstand zum nächsten sichtbaren Hindernis, höchstens `max` */
  dist(x: number, z: number, max: number): number {
    let best = max * max; for (let j = Math.max(0, Math.floor((z - max) / CELL)); j <= Math.min(this.H - 1, Math.floor((z + max) / CELL)); j++) for (let i = Math.max(0, Math.floor((x - max) / CELL)); i <= Math.min(this.W - 1, Math.floor((x + max) / CELL)); i++) if (this.on[j * this.W + i]) { const dx = Math.max(0, Math.abs((i + 0.5) * CELL - x) - CELL / 2), dz = Math.max(0, Math.abs((j + 0.5) * CELL - z) - CELL / 2), d = dx * dx + dz * dz; if (d < best) best = d; }
    return Math.sqrt(best);
  }
}
