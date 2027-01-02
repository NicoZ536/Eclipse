import * as THREE from 'three';
import { Coded } from './core/slim';
import { finishSteps, type Steps } from './core/tables';

/* Eigene Datei, weil außer der Bühne nur Filme, Inhaltspakete und der Editor sie brauchen */
/** Punkte je Schritt */ const BITE = 1500;
/** Felder eines Netzes wieder in Gleitkomma, für alle, die `.array` lesen oder ändern (auch `thinSteps`). Das Netz selbst bleibt; Position, Stoff, Knochen und Index teilen sich beide */
export function* wideSteps(g: THREE.BufferGeometry): Steps<THREE.BufferGeometry> {
  const out = new THREE.BufferGeometry(); out.userData = g.userData; out.setIndex(g.index); out.boundingBox = g.boundingBox; out.boundingSphere = g.boundingSphere;
  for (const [name, x] of Object.entries(g.attributes)) {
    const a = x as THREE.BufferAttribute, size = a instanceof Coded ? 3 : a.itemSize;
    if ((!(a instanceof Coded) && name !== 'skinWeight') || a.array instanceof Float32Array) { out.setAttribute(name, a); continue; }
    const f = new Float32Array(a.count * size);
    for (let i = 0, o = 0; i < a.count; i++) { for (let k = 0; k < size; k++) f[o++] = a.getComponent(i, k); if (i % BITE === BITE - 1) yield; }
    out.setAttribute(name, new THREE.BufferAttribute(f, size));
  } return out;
}
/** … am Stück */ export const wide = (g: THREE.BufferGeometry): THREE.BufferGeometry => finishSteps(wideSteps(g));
