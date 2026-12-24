/** Misst am gezeichneten Bild, ob Truhen und Kisten frei stehen: Rauminhalt des Modells gegen Gelände, Mauerbilder am Rand, Requisiten. */
import * as THREE from 'three';
import '../src/sim/content';
import type { LevelMap } from '../src/contracts/sim';
import { createBorders } from '../src/render/environment/borders';
import { SOFT } from '../src/render/environment/cover';
import { buildField, propY } from '../src/render/environment/field';
import { BREAK } from '../src/render/environment/objects/kinds';
import { themeOf } from '../src/render/environment/theme';
import type { EnvCtx, Placed } from '../src/render/environment/types';
import { findDef, propGeometry } from '../src/render/props';
import { qualityFor } from '../src/render/quality';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';

export interface Box { /** Truhe, zerschlagbare Kiste oder Kiste als Requisite */ what: 'chest' | 'break' | 'crate'; name: string; index: number; x: number; z: number; /** größte Tiefe, in der Fremdes im Modell steckt (m, waagrecht) */ deep: number; /** was am tiefsten steckt */ by: string; /** gesperrte Zellen unter dem Modell */ solid: number; /** Gelände über dem Boden der Kiste (m) */ slope: number; near: boolean; /** Requisiten samt Tiefe */ hits: string[] }

const UP = new THREE.Vector3(0, 1, 0), clouds = new WeakMap<THREE.BufferGeometry, Float32Array>(), STEP = 0.07;
/** Dicht abgetastete Oberfläche im Modellraum */
function cloudOf(g: THREE.BufferGeometry): Float32Array {
  const hit = clouds.get(g); if (hit) return hit; const p = g.attributes.position!.array, ix = g.index!.array, seen = new Set<number>(), out: number[] = [];
  const put = (x: number, y: number, z: number) => { const k = (Math.round(x / STEP) + 512) * 1048576 + (Math.round(y / STEP) + 512) * 1024 + Math.round(z / STEP) + 512; if (!seen.has(k)) { seen.add(k); out.push(x, y, z); } };
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i]! * 3, b = ix[i + 1]! * 3, c = ix[i + 2]! * 3, u = [0, 1, 2].map((k) => p[b + k]! - p[a + k]!), v = [0, 1, 2].map((k) => p[c + k]! - p[a + k]!); if (Math.min(p[a + 1]!, p[b + 1]!, p[c + 1]!) > 4) continue;
    const m = Math.max(1, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(u[0]! - v[0]!, u[1]! - v[1]!, u[2]! - v[2]!)) / STEP));
    for (let s = 0; s <= m; s++) for (let t = 0; t <= m - s; t++) put(p[a]! + (u[0]! * s + v[0]! * t) / m, p[a + 1]! + (u[1]! * s + v[1]! * t) / m, p[a + 2]! + (u[2]! * s + v[2]! * t) / m);
  }
  const r = new Float32Array(out); clouds.set(g, r); return r;
}
/** Umriss eines Modells von oben: je Zelle Höhe und Abstand zum eigenen Rand. Der Deckel füllt ihn, lose Bretter am Boden zählen nicht. */
interface Outline { x0: number; z0: number; w: number; h: number; top: Float32Array; rim: Float32Array; reach: number }
const CELL = 0.1, FOOT = 0.2, outlines = new Map<string, Outline>();
function outlineOf(key: string, parts: Float32Array[]): Outline {
  const hit = outlines.get(key); if (hit) return hit; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const c of parts) for (let i = 0; i < c.length; i += 3) if (c[i + 1]! > FOOT) { x0 = Math.min(x0, c[i]!); x1 = Math.max(x1, c[i]!); z0 = Math.min(z0, c[i + 2]!); z1 = Math.max(z1, c[i + 2]!); }
  x0 -= CELL; z0 -= CELL; const w = Math.ceil((x1 - x0) / CELL) + 2, h = Math.ceil((z1 - z0) / CELL) + 2, top = new Float32Array(w * h), rim = new Float32Array(w * h);
  for (const c of parts) for (let i = 0; i < c.length; i += 3) if (c[i + 1]! > FOOT) { const k = Math.floor((c[i + 2]! - z0) / CELL) * w + Math.floor((c[i]! - x0) / CELL); top[k] = Math.max(top[k]!, c[i + 1]!); }
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (top[z * w + x]) { let d = 9; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (!top[b * w + a]) d = Math.min(d, Math.hypot(a - x, b - z)); rim[z * w + x] = (d - 0.5) * CELL; }
  const r = { x0, z0, w, h, top, rim, reach: Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)) }; outlines.set(key, r); return r;
}

/** Alle Truhen und Kisten einer Karte mit dem, was in ihnen steckt. `quality` bestimmt den Bewuchs am Rand. */
export function boxesOf(map: LevelMap, quality: 'low' | 'high' = 'high'): Box[] {
  const field = buildField(map), theme = themeOf(map), things: { p: Placed; own: number }[] = map.props.map((p, own) => ({ p: { ...p, y: propY(field, p) }, own }));
  createBorders({ map, field, theme, q: qualityFor(quality), root: new THREE.Group(), place: (p: Placed) => things.push({ p, own: -1 }), light() {} } as unknown as EnvCtx);
  const M = new THREE.Matrix4(), solids = things.filter(({ p }) => findDef(p.kind) && !SOFT.has(p.kind)).map(({ p, own }) => {
    const g = propGeometry(p.kind, p.variant, theme); if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, s = p.scale ?? 1, r = Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z)) * s + 0.3;
    return { p, own, g, r, m: () => M.compose(new THREE.Vector3(p.x, p.y ?? field.heightAt(p.x, p.z) - 0.03, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.tx ?? 0, p.rot, p.tz ?? 0, 'YXZ')), new THREE.Vector3(s, p.sy ?? s, s)).clone() };
  });
  // Truhen und Zerbrechliches stehen auch einander im Weg
  const looks = map.interactables.map((i, n) => {
    if (i.kind === 'chest') { const t = Math.min(5, Math.max(0, Math.round(Number(i.data.tier) || 0))); return { kind: 'i_chest', v: t, rot: i.rot, scale: 1.12, name: `Truhe ${t}`, what: 'chest' as const }; }
    if (i.kind === 'breakable') { const id = n + 1, k = BREAK.indexOf(String(i.data.look ?? i.data.kind ?? '')), v = k >= 0 ? k : id % 3; return { kind: 'i_break', v, rot: i.rot + ((id * 1.7) % 6), scale: 1, name: BREAK[v]!, what: 'break' as const }; } return null;
  });
  looks.forEach((l, n) => { if (!l) return; const i = map.interactables[n]!, p: Placed = { kind: l.kind, variant: l.v, x: i.x, z: i.z, rot: l.rot, scale: l.scale, y: field.heightAt(i.x, i.z) - 0.02 }, g = propGeometry(l.kind, l.v, theme); solids.push({ p, own: -2 - n, g, r: 1.3, m: () => M.compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(UP, p.rot), new THREE.Vector3(l.scale, l.scale, l.scale)).clone() }); });
  const seen = flood(walkMask(map, 0.45), map.w, map.spawn.x, map.spawn.z), out: Box[] = [], v = new THREE.Vector3();
  const measure = (what: Box['what'], name: string, index: number, x: number, z: number, rot: number, scale: number, y: number, b: Outline, own: number, reach: number) => {
    const to = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, rot), new THREE.Vector3(scale, scale, scale)), back = to.clone().invert(), R = b.reach * scale; let deep = 0, by = '', slope = 0; const cells = new Set<number>(), hits: string[] = [];
    for (const o of solids) {
      if ((own !== -1 && o.own === own) || Math.hypot(o.p.x - x, o.p.z - z) > o.r + R) continue; const m = back.clone().multiply(o.m()), c = cloudOf(o.g); let d = 0;
      for (let i = 0; i < c.length; i += 3) { v.set(c[i]!, c[i + 1]!, c[i + 2]!).applyMatrix4(m); if (v.y < FOOT) continue; const a = Math.floor((v.x - b.x0) / CELL), e = Math.floor((v.z - b.z0) / CELL); if (a < 0 || e < 0 || a >= b.w || e >= b.h) continue; const k = e * b.w + a; if (v.y < b.top[k]! - 0.04 && b.rim[k]! * scale > d) d = b.rim[k]! * scale; }
      if (d > 0.03) hits.push(`${o.p.kind}${o.own === -1 ? '*' : ''}@${o.p.x.toFixed(1)},${o.p.z.toFixed(1)} ${d.toFixed(2)}`); if (d > deep) { deep = d; by = o.p.kind; }
    }
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { if (!b.top[j * b.w + i]) continue; v.set(b.x0 + (i + 0.5) * CELL, 0, b.z0 + (j + 0.5) * CELL).applyMatrix4(to); if (field.solidAt(v.x, v.z)) cells.add(Math.floor(v.z) * map.w + Math.floor(v.x)); slope = Math.max(slope, field.heightAt(v.x, v.z) - y); }
    out.push({ what, name, index, x, z, deep, by, solid: cells.size, slope, near: reached(seen, map.w, x, z, reach), hits });
  };
  looks.forEach((l, n) => {
    if (!l) return; const i = map.interactables[n]!, parts = [cloudOf(propGeometry(l.kind, l.v, theme))]; if (l.what === 'chest') parts.push(cloudOf(propGeometry('i_chest_lid', l.v, theme)).map((q, k) => q + [0, 0.62, -0.4][k % 3]!));
    measure(l.what, l.name, n, i.x, i.z, l.rot, l.scale, field.heightAt(i.x, i.z) - 0.02, outlineOf(`${l.kind}${l.v}`, parts), -2 - n, i.radius + 0.9);
  });
  map.props.forEach((p, n) => { if (p.kind === 'crate' || p.kind === 'barrel') measure('crate', `${p.kind} ${p.variant}`, n, p.x, p.z, p.rot, p.scale, propY(field, p), outlineOf(`${p.kind}${p.variant}`, [cloudOf(propGeometry(p.kind, p.variant, theme))]), n, 1.8); });
  return out;
}
