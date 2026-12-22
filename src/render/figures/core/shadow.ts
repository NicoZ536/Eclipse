/** Grobes Schattennetz: neuer Index auf dieselben Punkte. Punkte eines Rasterwürfels fallen zusammen, aber nur bei gleichem Hauptknochen, damit Glieder in Bewegung getrennt bleiben. */
import * as THREE from 'three';

const cache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
export function shadowGeometry(g: THREE.BufferGeometry, height: number, rows = 34): THREE.BufferGeometry {
  let out = cache.get(g); if (out) return out;
  const p = g.getAttribute('position'), si = g.getAttribute('skinIndex'), src = g.index!, body = (g.userData.body as number | undefined) ?? src.count, cell = height / rows, rep = new Map<string, number>(), map = new Int32Array(p.count).fill(-1);
  const at = (i: number) => { if (map[i]! >= 0) return map[i]!; const k = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)},${si.getX(i)}`; let r = rep.get(k); if (r === undefined) rep.set(k, (r = i)); return (map[i] = r); };
  const ix: number[] = [], seen = new Set<string>();
  for (let i = 0; i < body; i += 3) { const a = at(src.getX(i)), b = at(src.getX(i + 1)), c = at(src.getX(i + 2)); if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); ix.push(a, b, c); } // Vorder- und Rückseite dünner Teile zählen nur einmal
  out = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'skinIndex', 'skinWeight']) out.setAttribute(n, g.getAttribute(n)); out.setIndex(ix); cache.set(g, out); return out;
}
