import * as THREE from 'three';
import type { Theme } from '../environment/theme';
import { Geo } from '../geo/Geo';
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
const cache = new Map<string, THREE.BufferGeometry>();
/** Modellgeometrie je Region, Art und Variante; wird über Kartenwechsel hinweg behalten. */
export function propGeometry(kind: string, variant: number, t: Theme): THREE.BufferGeometry {
  const d = findDef(kind); if (!d) throw new Error(`Unbekanntes Modell: ${kind}`);
  const v = ((variant % d.n) + d.n) % d.n, key = `${t.id}/${kind}/${v}`; let g = cache.get(key);
  if (!g) { const geo = new Geo(hashString(kind) % 997), kit = new Kit(geo, t, hashString(kind) + v * 101, v); d.build(kit, v); g = geo.build(); cache.set(key, g); }
  return g;
}
export function clearPropCache(keep: string[] = []) { for (const [k, g] of cache) if (!keep.some((r) => k.startsWith(r + '/'))) { g.dispose(); cache.delete(k); } }
