import * as THREE from 'three';
import type { Theme } from '../environment/theme';
import { Geo } from '../geo/Geo';
import { detailLod, shadowProxy } from '../geo/simplify';
import { splitGeometry } from '../geo/split';
import { hashString } from '../../core/rng';
import { Kit, PropDefs, type PropDef } from './kit';
import './nature';
import './ruins';
import './camp';
import './magic';
import './buildings';

/** Zusätzliche, nicht im Vertrag stehende Modelle (Randmauern, Klippen, Interaktionsobjekte …). */
export const ExtraDefs: Record<string, PropDef> = {};
export const findDef = (kind: string): PropDef | undefined => (PropDefs as Record<string, PropDef>)[kind] ?? ExtraDefs[kind];
/** `Region/Art/Variante` → Modell; `ahead.ts` legt hier ab, was ein Helfer schon gebaut hat */ export const propCache = new Map<string, THREE.BufferGeometry>(); const cache = propCache;
/** Modellgeometrie je Region, Art und Variante; wird über Kartenwechsel hinweg behalten. */
export function propGeometry(kind: string, variant: number, t: Theme): THREE.BufferGeometry {
  const d = findDef(kind); if (!d) throw new Error(`Unbekanntes Modell: ${kind}`);
  const v = ((variant % d.n) + d.n) % d.n, key = `${t.id}/${kind}/${v}`; let g = cache.get(key);
  if (!g) { const geo = new Geo(hashString(kind) % 997), kit = new Kit(geo, t, hashString(kind) + v * 101, v); d.build(kit, v); g = geo.build(); cache.set(key, g); }
  return g;
}
/** Nebenmodelle je Requisite: Schatten bzw. vereinfachte Fassung, nach Körnung zwischengespeichert */
export const propDerived = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>(); const derived = propDerived;
const derive = (g: THREE.BufferGeometry, key: string, make: () => THREE.BufferGeometry) => { let m = derived.get(g); if (!m) derived.set(g, (m = new Map())); let d = m.get(key); if (!d) m.set(key, (d = make())); return d; };
/** ohne Details unter `cell` Metern */
export const propLod = (g: THREE.BufferGeometry, cell: number) => derive(g, 'd' + cell, () => detailLod(g, cell));
/** dieselbe Fassung in Stücken, siehe geo/split.ts; Kleines besteht aus sich selbst */
export function propParts(g: THREE.BufferGeometry, cell: number): THREE.BufferGeometry[] {
  const lod = propLod(g, cell), key = `d${cell}#`, own = derived.get(g)!, out: THREE.BufferGeometry[] = []; for (let i = 0, p; (p = own.get(key + i)); i++) out.push(p); if (out.length || lod.userData.whole) return out.length ? out : [lod];
  const parts = splitGeometry(lod); if (parts.length < 2) { lod.userData.whole = true; return parts; } parts.forEach((p, i) => own.set(key + i, p)); return parts;
}
/** grobes Schattenmodell zu einer Requisite */
export const propShadow = (g: THREE.BufferGeometry, coarse = 1) => derive(g, 's' + coarse, () => shadowProxy(g, coarse));
export function clearPropCache(keep: string[] = []) { for (const [k, g] of cache) if (!keep.some((r) => k.startsWith(r + '/'))) { g.dispose(); cache.delete(k); } }
