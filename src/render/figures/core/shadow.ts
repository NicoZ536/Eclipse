/** Grobes Schattennetz: neuer Index auf dieselben Punkte. Punkte eines Rasterwürfels fallen zusammen, aber nur bei gleichem Hauptknochen, damit Glieder in Bewegung getrennt bleiben. */
import * as THREE from 'three';
import { layDown } from '../../core/rest';
import { pick } from './lod';
import { madeOrder, orderSteps } from './order';
import { borrowTable, finishSteps, returnTable, type Steps } from './tables';

const cache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Normalen braucht der Schattendurchgang nicht */ const NAMES = ['position', 'skinIndex', 'skinWeight'] as const;
/** Wird die Vorlage selbst nie gezeichnet (`userData.unseen`), bekommt das Schattennetz eigene Felder nur mit seinen Punkten: Sonst läge das volle Netz allein für den Schatten auf der Grafikkarte. */
export function* shadowSteps(g: THREE.BufferGeometry, height: number, rows = 34): Steps<THREE.BufferGeometry> {
  const known = cache.get(g); if (known) return known;
  const P = g.getAttribute('position').array, B = g.getAttribute('skinIndex').array, n = P.length / 3, src = madeOrder(g), body = (g.userData.body as number | undefined) ?? src.length, cell = height / rows, table = borrowTable(n), rep = new Int32Array(n), map = new Int32Array(n).fill(-1), round = Math.round;
  const at = (i: number) => { if (map[i]! >= 0) return map[i]!; const k = (((round(P[i * 3]! / cell) + 4096) * 8192 + round(P[i * 3 + 1]! / cell) + 4096) * 8192 + round(P[i * 3 + 2]! / cell) + 4096) * 256 + B[i * 4]!, fresh = table.size, q = table.id(k); if (q === fresh) rep[q] = i; return (map[i] = rep[q]!); };
  const seen = borrowTable(body / 3), ix = new Int32Array(body); let m = 0; yield;
  for (let i = 0; i < body; i += 3) {
    if (i % 2400 === 2397) yield; const a = at(src[i]!), b = at(src[i + 1]!), c = at(src[i + 2]!); if (a === b || b === c || a === c) continue;
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c), fresh = seen.size; if (seen.id((lo * n + (a + b + c - lo - hi)) * n + hi) !== fresh) continue; ix[m] = a; ix[m + 1] = b; ix[m + 2] = c; m += 3; // Vorder- und Rückseite dünner Teile zählen nur einmal
  }
  returnTable(table); returnTable(seen); yield; const out = new THREE.BufferGeometry(); let top = n;
  if (g.userData.unseen) { map.fill(-1); top = 0; for (let i = 0; i < m; i++) { const v = ix[i]!; if (map[v]! < 0) { map[v] = top; rep[top++] = v; } ix[i] = map[v]!; } for (const name of NAMES) out.setAttribute(name, pick(g.getAttribute(name) as THREE.BufferAttribute, rep, top)); }
  else for (const name of NAMES) out.setAttribute(name, g.getAttribute(name));
  yield; const used = ix.subarray(0, m); yield* orderSteps(used, 0, m, top); yield; out.setIndex(new THREE.BufferAttribute(top > 65535 ? new Uint32Array(used) : new Uint16Array(used), 1)); layDown([out]); if (!cache.has(g)) cache.set(g, out); return cache.get(g)!;
}
/** Das Schattennetz gilt auch für diese Vorlage: Sie tritt an die Stelle der bisherigen */
export function handShadow(from: THREE.BufferGeometry, to: THREE.BufferGeometry): void { const s = cache.get(from); if (s && !cache.has(to)) cache.set(to, s); }
/** Das Schattennetz, falls es schon gebaut ist */ export const knownShadow = (g: THREE.BufferGeometry): THREE.BufferGeometry | undefined => cache.get(g);
export const shadowGeometry = (g: THREE.BufferGeometry, height: number, rows = 34): THREE.BufferGeometry => cache.get(g) ?? finishSteps(shadowSteps(g, height, rows));
