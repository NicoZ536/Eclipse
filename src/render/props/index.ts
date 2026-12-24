import * as THREE from 'three';
import type { Theme } from '../environment/theme';
import { Geo } from '../geo/Geo';
import { detailLod, shadowProxy, shadowTwin } from '../geo/simplify';
import { keepFaces, lean, printOf, shellBy, shellOf, shellPart } from '../geo/hidden';
import { MASKS } from './maskData';
import { hashString } from '../../core/rng';
import { Kit, PropDefs, type PropDef } from './kit';
import './nature';
import './ruins';
import './camp';
import './magic';
import './homestead';
import { season } from './frost';
import './valley';
import './morning';
import './undercity';
import './doors';
import './doors2';
import './desert';
import './sea';
import './buildings';

/** Zusätzliche, nicht im Vertrag stehende Modelle (Randmauern, Klippen, Interaktionsobjekte …). */
export const ExtraDefs: Record<string, PropDef> = {};
export const findDef = (kind: string): PropDef | undefined => (PropDefs as Record<string, PropDef>)[kind] ?? ExtraDefs[kind];
/** `Region/Art/Variante` → Modell; `ahead.ts` legt hier ab, was ein Helfer schon gebaut hat */ export const propCache = new Map<string, THREE.BufferGeometry>(); const cache = propCache;
/** Modellgeometrie je Region, Art und Variante; wird über Kartenwechsel hinweg behalten. */
export function propGeometry(kind: string, variant: number, t: Theme): THREE.BufferGeometry {
  const d = findDef(kind); if (!d) throw new Error(`Unbekanntes Modell: ${kind}`);
  const v = ((variant % d.n) + d.n) % d.n, key = `${t.id}/${kind}/${v}`; let g = cache.get(key);
  if (!g) { const geo = new Geo(hashString(kind) % 997), kit = new Kit(geo, t, hashString(kind) + v * 101, v); season.dry = t.id === 'undercity'; d.build(kit, v); season.dry = false; g = geo.build(); cache.set(key, g); }
  const dark = SHADES[kind]; if (dark && !darker.has(g)) { const h = g; darker.set(h, () => { const geo = new Geo(1); dark(new Kit(geo, t, 1, v)); return geo.build(); }); } return g;
}
/** Modelle, deren Schatten ein eigener schlanker Körper mit gleichem Umriss wirft: Art → Bauplan */ export const SHADES: Record<string, (k: Kit) => void> = {};
const darker = new WeakMap<THREE.BufferGeometry, () => THREE.BufferGeometry>(), caster = (g: THREE.BufferGeometry) => { const f = darker.get(g); if (!f) return shadowTwin(g); const full = f(), twin = shadowTwin(full); full.dispose(); return twin; };
/** Nebenmodelle je Requisite: Schatten bzw. vereinfachte Fassung, nach Körnung zwischengespeichert */
export const propDerived = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>(); const derived = propDerived;
const derive = (g: THREE.BufferGeometry, key: string, make: () => THREE.BufferGeometry) => { let m = derived.get(g); if (!m) derived.set(g, (m = new Map())); let d = m.get(key); if (!d) m.set(key, (d = make())); return d; };
/** Mitschrift für `dev/verdeckt.mjs`: welche Netze um ihre verdeckten Flächen erleichtert werden sollen */ export const maskLog: { on: boolean; eyes: Set<THREE.BufferGeometry>; suns: Set<THREE.BufferGeometry> } = { on: false, eyes: new Set(), suns: new Set() };
/** ohne die Flächen, die von oben nie zu sehen sind, siehe geo/hidden.ts; ohne Liste dasselbe Netz */
const trim = (g: THREE.BufferGeometry, sun: boolean) => { if (maskLog.on) (sun ? maskLog.suns : maskLog.eyes).add(g); const m = g.index?.count ? MASKS[printOf(g)] : undefined; return m ? keepFaces(g, m) : g; };
const whole = new WeakSet<THREE.BufferGeometry>();
/** Was die Kamera von einem aufrecht stehenden Ding zu sehen bekommt (`cell` wie bei propLod, 0 = volles Modell) */
export function propSeen(g: THREE.BufferGeometry, cell = 0): THREE.BufferGeometry { const base = cell ? propLod(g, cell) : g, key = 'v' + cell, known = derived.get(g)?.get(key); if (known) { lean.set(base, known); if (!shellBy.has(known)) shellBy.set(known, () => shellPart(base, MASKS[printOf(base)]!)); return known; } if (whole.has(base) && !maskLog.on) return base; const t = trim(base, false); if (t === base) { whole.add(base); return base; } lean.set(base, t); return derive(g, key, () => t); }
/** ohne Details unter `cell` Metern */
export function propLod(g: THREE.BufferGeometry, cell: number): THREE.BufferGeometry {
  const d = derive(g, 'd' + cell, () => detailLod(g, cell)); /* auch für Fassungen aus dem Helfer; gerechnet erst, wenn ein Sichtfenster danach fragt */ if (!shellBy.has(d)) shellBy.set(d, () => { const from: number[] = []; detailLod(g, cell, undefined, from).dispose(); const s = shellOf(g); return Int8Array.from(from, (t) => s[t]!); }); return d;
}
/** grobes Schattenmodell zu einer Requisite */
export const propShadow = (g: THREE.BufferGeometry, coarse = 1) => derive(g, 's' + coarse, () => trim(shadowProxy(g, coarse), true));
/** derselbe Schatten wie vom vollen Modell, aber nur Lagen: für Bewegliches, neben dem man steht. `tilted`: auch gekippt, dann mit allen Flächen */
export const propTwin = (g: THREE.BufferGeometry, tilted = false) => derive(g, tilted ? 'tk' : 't', () => (tilted ? caster(g) : trim(caster(g), true)));
/** Auch die Nebenmodelle: Sichtfenster zeichnen sie einzeln, ohne Freigabe hielte Three.js sie samt Rechenfeldern für immer */
export function clearPropCache(keep: string[] = []) { for (const [k, g] of cache) if (!keep.some((r) => k.startsWith(r + '/'))) { g.dispose(); for (const d of derived.get(g)?.values() ?? []) d.dispose(); cache.delete(k); } }
