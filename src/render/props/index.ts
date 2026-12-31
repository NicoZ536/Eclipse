import * as THREE from 'three';
import type { Theme } from '../environment/theme';
import { Geo } from '../geo/Geo';
import { detailLod, shadowProxy, shadowTwin } from '../geo/simplify';
import { PLANS, stagedGeometry, stagePlan } from '../geo/stages';
import { hashString } from '../../core/rng';
import { hold, layDown, restNow, wake, wakeSteps } from '../core/rest';
import type { Steps } from '../figures/core/tables';
import { Kit, PropDefs, type PropDef } from './kit';
import { planOf } from './plans';
import './nature';
import './ruins';
import './camp';
import './magic';
import './homestead';
import { DYES, season } from './frost';
import { ICED, THAWED } from '../../sim/world/gen/canvas';
import './buildings';
import './pathAltar';

/** Zusätzliche, nicht im Vertrag stehende Modelle (Randmauern, Klippen, Interaktionsobjekte …). */
export const ExtraDefs: Record<string, PropDef> = {};
/** `undefined`: Dieses Modell gibt es nicht. Fehlt nur sein nachgeladener Teil (./plans), wirft das: Ein Ding darf nie still wegbleiben. */
export function findDef(kind: string): PropDef | undefined {
  const d = (PropDefs as Record<string, PropDef>)[kind] ?? ExtraDefs[kind], plan = d ? null : planOf(kind);
  if (plan) throw new Error(`Bauplan nicht geladen: ${kind} (${plan})`);
  return d;
}
/** `Region/Art/Variante` → Modell; `ahead.ts` legt hier ab, was ein Helfer schon gebaut hat */ export const propCache = new Map<string, THREE.BufferGeometry>(); const cache = propCache;
/** Modelle aus Dateien des Generators; setzt props/imported.ts, im Helfer bleibt es leer. `null`: bisheriges Modell */
export const importedProps: { of: ((kind: string, variant: number, t: Theme, /** trägt Schnee, siehe ICED */ cold: boolean) => { name: string; /** hängt am Bauplan oder am Schnee: aufgetaut und vereist sind zwei Netze */ keeps: boolean; build(plan: () => Geo): THREE.BufferGeometry } | null) | null } = { of: null };
/**
 * Was der Bauplan zu einem Modell aus dem Generator beisteuert, je Art: `as` = Spielart, deren Datei gilt; `dye` = eigene Stofffarben dieser Spielart (Seltenheit);
 * `extra` = Teile des Baukastens, die leuchten, funkeln, rauchen oder ihre Farbe vom Zustand haben. Der Helfer braucht es nicht.
 */
export interface Blend { as?(v: number): number; dye?(t: Theme, v: number): Partial<Theme>; extra?(k: Kit, v: number): void }
export const blends: Record<string, Blend> = {};
/** Länder ohne Winter und ohne vereiste Türen: Dort trägt keine Requisite Schnee oder Eis, gleich welche Spielart die Karte nennt */
const MILD = new Set<string>(['citadel', 'morningland', 'skychain']);
/** Modellgeometrie je Region, Art und Variante; wird über Kartenwechsel hinweg behalten. */
export function propGeometry(kind: string, variant: number, t: Theme): THREE.BufferGeometry {
  const d = findDef(kind); if (!d) throw new Error(`Unbekanntes Modell: ${kind}`);
  const v = ((variant % d.n) + d.n) % d.n;
  const thaw = ICED.has(kind) && (variant >= THAWED /* Randgelände zählt seine Spielarten beliebig hoch */ || MILD.has(t.id)), dye = thaw ? Math.floor(Math.max(0, variant - THAWED) / d.n) % DYES.length : -1, key = `${t.id}/${kind}/${v}${thaw ? `t${dye}` : ''}`;
  const plan = () => { const geo = new Geo(hashString(kind) % 997), kit = new Kit(geo, t, hashString(kind) + v * 101, v); kit.thaw = thaw; season.dry = thaw || t.id === 'undercity'; season.dye = thaw ? DYES[dye]! : null; d.build(kit, v); season.dry = false; season.dye = null; return geo; };
  const file = importedProps.of?.(kind, v, t, ICED.has(kind) && !thaw && t.id !== 'undercity'); if (file) { const at = `${file.keeps ? key : `${t.id}/${kind}/${v}`}#${file.name}`; let made = cache.get(at); if (!made) cache.set(at, (made = shelf.take?.(at) ?? file.build(plan))); return made; }
  let g = cache.get(key); if (!g) cache.set(key, (g = shelf.take?.(key) ?? plan().build()));
  return g;
}
/** Nur im Helfer: fertige Netze vom letzten Mal (app/propStore.ts), samt ihren Nebenmodellen */ export const shelf: { take: ((key: string) => THREE.BufferGeometry | null) | null } = { take: null };
/** Nebenmodelle je Requisite: Schatten bzw. vereinfachte Fassung, nach Körnung zwischengespeichert */
export const propDerived = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>(); const derived = propDerived;
const derive = (g: THREE.BufferGeometry, key: string, make: () => THREE.BufferGeometry) => { let m = derived.get(g); if (!m) derived.set(g, (m = new Map())); let d = m.get(key); if (!d) m.set(key, (d = make())); return d; };
/** ohne Details unter `cell` Metern; `under` = mit nach unten zeigenden Flächen (Kamera nahe am Boden) */
export const propLod = (g: THREE.BufferGeometry, cell: number, under = false) => derive(g, (under ? 'u' : 'd') + cell, () => detailLod(g, cell, undefined, under));
/** mit allen Detailstufen, siehe geo/stages.ts */
export const propStages = (g: THREE.BufferGeometry, tier?: keyof typeof PLANS) => { const p = stagePlan(tier); const d = derive(g, 'n' + p.mid, () => stagedGeometry(g, p)); origin.set(d, g); return d; };
/** Vorlage eines Modells mit Stufen: Schatten entstehen immer aus ihr, so liegen sie auch im Paket des Helfers bei ihr */ const origin = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>(), plain = (g: THREE.BufferGeometry) => origin.get(g) ?? g;
/** grobes Schattenmodell zu einer Requisite */
export const propShadow = (g: THREE.BufferGeometry, coarse = 1) => derive(plain(g), 's' + coarse, () => shadowProxy(plain(g), coarse));
/** derselbe Schatten wie vom vollen Modell, aber nur Lagen: für Bewegliches, neben dem man steht */
export const propTwin = (g: THREE.BufferGeometry) => derive(plain(g), 't', () => shadowTwin(plain(g)));
/** Auch die Nebenmodelle: Sichtfenster zeichnen sie einzeln, ohne Freigabe hielte Three.js sie samt Rechenfeldern für immer */
export function clearPropCache(keep: string[] = []) { for (const [k, g] of cache) if (!keep.some((r) => k.startsWith(r + '/'))) { g.dispose(); for (const d of derived.get(g)?.values() ?? []) d.dispose(); cache.delete(k); } }

/** So viel (Byte) ruht höchstens zusammen */ const TRAY = 1e6;
const weigh = (g: THREE.BufferGeometry) => { let n = g.index?.count ?? 0; for (const k in g.attributes) n += g.attributes[k]!.count * 6; return n; };
function* trays(list: Iterable<THREE.BufferGeometry>): Generator<THREE.BufferGeometry[]> { let l: THREE.BufferGeometry[] = [], n = 0; for (const g of list) { l.push(g); if ((n += weigh(g)) > TRAY) { yield l; l = []; n = 0; } } if (l.length) yield l; }
const stock = (region: string, here: boolean) => [...cache].flatMap(([k, g]) => (k.startsWith(region + '/') === here ? [g] : [])), sides = (l: THREE.BufferGeometry[]) => l.flatMap((g) => [...(derived.get(g)?.values() ?? [])]);
/** Gleich geht es in dieses Gebiet: Was es zum Zeichnen braucht, packt der Helfer schon aus */ export const wakeProps = (region: string): void => wake(sides(stock(region, true)));
/** Vor dem Aufbau: darauf warten, und die Modelle anderer Gebiete dürfen ruhen (core/rest.ts) */
export function* settleProps(region: string): Steps { const others = sides(stock(region, false)); hold(others, false); restNow(others); const own = sides(stock(region, true)); hold(own, true); yield* wakeSteps(own); }
/** Nach dem Aufbau: Die Vorlagen braucht niemand mehr. Was daraus entstand, bleibt wach, solange man hier ist, denn die Sichtfenster schneiden daraus. */
export function* restProps(region: string): Steps { const own = stock(region, true); for (const l of trays(own)) { layDown(l); restNow(l); yield; } for (const l of trays(sides(own))) { layDown(l, true); yield; } }
