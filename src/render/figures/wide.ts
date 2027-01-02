import * as THREE from 'three';
import { Coded } from './core/slim';
import { finishSteps, type Steps } from './core/tables';

/* Eigene Datei, weil sie neben dem Ausdünnen (core/lod.ts) nur Filme, Inhaltspakete und der Editor brauchen */
/** Punkte je Schritt */ const BITE = 1500;
/** Ein Feld in Gleitkomma; was nicht gepackt ist, kommt unverändert zurück */
export function* wideField(name: string, a: THREE.BufferAttribute): Steps<THREE.BufferAttribute> {
  const coded = a instanceof Coded; if ((!coded && name !== 'skinWeight') || a.array instanceof Float32Array) return a;
  const size = coded ? 3 : a.itemSize, f = new Float32Array(a.count * size);
  for (let i = 0, o = 0; i < a.count; i++) { for (let k = 0; k < size; k++) f[o++] = a.getComponent(i, k); if (i % BITE === BITE - 1) yield; }
  return new THREE.BufferAttribute(f, size);
}
/** Ein Netz mit allen Feldern in Gleitkomma, für alle, die `.array` lesen oder ändern. Das Netz selbst bleibt; Position, Stoff, Knochen und Index teilen sich beide */
export function wide(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(); out.userData = g.userData; out.setIndex(g.index); out.boundingBox = g.boundingBox; out.boundingSphere = g.boundingSphere;
  for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, finishSteps(wideField(name, a as THREE.BufferAttribute))); return out;
}
