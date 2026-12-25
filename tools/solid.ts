/** Gezeichnete Modelle als gefüllte Würfel: Grundlage der Umrisstabelle (tools/outlines.ts) und der Messung (tests/overlap.kit.ts). */
import * as THREE from 'three';
import { stageInfo } from '../src/render/geo/stages';

/** Kante eines Würfels, Höhe eines Bandes und Unterkante des untersten, im Maß des Modells */
export const C = 0.1, BAND = 0.15, FLOOR = -0.6;
/** Würfel eines Modells im eigenen Maß: je Zelle ein Bitfeld über die Höhe, `core` ohne die äußerste Schicht */
export interface Solid { x0: number; z0: number; w: number; h: number; full: Uint32Array; core: Uint32Array; cells: Uint32Array; reach: number }
const solids = new WeakMap<THREE.BufferGeometry, Solid>();
export function solidOf(g: THREE.BufferGeometry): Solid {
  const known = solids.get(g); if (known) return known; const p = g.attributes.position!.array, ix = g.index!.array; let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9;
  for (let i = 0; i < ix.length; i++) { const k = ix[i]! * 3; ax = Math.min(ax, p[k]!); bx = Math.max(bx, p[k]!); az = Math.min(az, p[k + 2]!); bz = Math.max(bz, p[k + 2]!); }
  const x0 = Math.floor(ax / C) - 1, z0 = Math.floor(az / C) - 1, w = Math.floor(bx / C) - x0 + 2, h = Math.floor(bz / C) - z0 + 2, full = new Uint32Array(Math.max(1, w * h));
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i]! * 3, b = ix[i + 1]! * 3, c = ix[i + 2]! * 3, X = p[a]!, Y = p[a + 1]!, Z = p[a + 2]!, ux = p[b]! - X, uy = p[b + 1]! - Y, uz = p[b + 2]! - Z, vx = p[c]! - X, vy = p[c + 1]! - Y, vz = p[c + 2]! - Z;
    if (Math.abs(uy * vz - uz * vy) + Math.abs(uz * vx - ux * vz) + Math.abs(ux * vy - uy * vx) < 1e-7) continue; // Rauch und Funken liegen als leere Dreiecke im Modell
    if (Math.min(Y, Y + uy, Y + vy) > FLOOR + BAND * 32 || Math.max(Y, Y + uy, Y + vy) < FLOOR) continue;
    const m = Math.max(1, Math.ceil(Math.max(Math.abs(ux), Math.abs(uz), Math.abs(vx), Math.abs(vz), Math.abs(ux - vx), Math.abs(uz - vz), Math.abs(uy) / 1.5, Math.abs(vy) / 1.5, Math.abs(uy - vy) / 1.5) / (C * 0.8)));
    for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const y = Math.floor((Y + (uy * u + vy * v) / m - FLOOR) / BAND); if (y < 0 || y > 31) continue; const k = (Math.floor((Z + (uz * u + vz * v) / m) / C) - z0) * w + Math.floor((X + (ux * u + vx * v) / m) / C) - x0; full[k] = full[k]! | (1 << y); }
  }
  // Innen füllen: was in einem Höhenband von außen nicht zu erreichen ist, gehört zum Körper
  const out = new Uint8Array(w * h), stack: number[] = [];
  for (let b = 0; b < 32; b++) { const bit = 1 << b; if (!full.some((v) => v & bit)) continue; out.fill(0); stack.push(0); out[0] = 1; while (stack.length) { const i = stack.pop()!, x = i % w; for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (n >= 0 && n < out.length && !out[n] && !(full[n]! & bit)) { out[n] = 1; stack.push(n); } } for (let i = 0; i < out.length; i++) if (!out[i]) full[i] = full[i]! | bit; }
  const core = new Uint32Array(w * h), cells: number[] = []; let reach = 0; for (let i = 0; i < full.length; i++) if (full[i]) { cells.push(i); const x = i % w; core[i] = full[i]! & (x ? full[i - 1]! : 0) & (x < w - 1 ? full[i + 1]! : 0) & (full[i - w] ?? 0) & (full[i + w] ?? 0); reach = Math.max(reach, Math.hypot((x + x0 + 0.5) * C, (Math.floor(i / w) + z0 + 0.5) * C)); }
  const s: Solid = { x0, z0, w, h, full, core, cells: Uint32Array.from(cells), reach }; solids.set(g, s); return s;
}

/** Fasst die gezeichneten Teile eines Objekts zusammen, bezogen auf seinen Standort; Lichtschein zählt nicht */
export function weld(root: THREE.Object3D): THREE.BufferGeometry | null {
  const pos: number[] = [], idx: number[] = [], inv = new THREE.Matrix4(), v = new THREE.Vector3(); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible || (m.material as THREE.Material).type === 'ShaderMaterial' || !m.geometry.index) return; const at = pos.length / 3, p = m.geometry.attributes.position!, M = inv.clone().multiply(m.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); } const near = stageInfo(m.geometry), all = m.geometry.index.array; /* Detailstufen: nur die feinste Dreiecksliste */ for (const i of near ? all.subarray(0, near.count[0]! + near.under[0]!) : all) idx.push(at + i); });
  if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
/** Platz eines Menschen */
export const PERSON = new THREE.CylinderGeometry(0.3, 0.3, 1.75, 12).translate(0, 0.875, 0);
