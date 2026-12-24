/** Lageplan der alten Straße in Straßenmaßen: `u` = nach oben im Bild, `v` = nach rechts (Meter). */
import type { Gate, InteractableKind, RoomType } from '../../../contracts/sim';
import { GROUND as G, type Pt } from './canvas';

export const SIZE = 226;
const O = 196, D = Math.SQRT1_2;
/** Straßenmaß -> Welt. Die Kamera blickt immer entlang (-x, -z). */
export const at = (u: number, v: number): Pt => ({ x: O - u * D + v * D, z: O - u * D - v * D });
export const START = { u: 0, v: 0 };
/** Ufer hinter der Brücke: Hier stehen die Schützen */
export const SHORE = { u: 111.6, v: 3, r: 4.6 };
export const RIVER = { u: 99, half: 8.5 };

/** Orte der Mission; die Reihenfolge ist die der Räume auf der Karte. */
export type PlaceId = 'road' | 'cart' | 'gorge' | 'hollow' | 'bridge' | 'inn' | 'yard' | 'shrine' | 'windfall' | 'cross' | 'block' | 'cache';
interface Thing { kind: InteractableKind; u: number; v: number; rot?: number; radius?: number; prompt?: string; hold?: number; data?: Record<string, unknown> }
interface Place { id: PlaceId; name: string; type: RoomType; u: number; v: number; r: number; /** Breite im Verhältnis zur Tiefe */ wide?: number; rough?: number; /** freie Fläche im Verhältnis zum Radius */ open?: number; things?: Thing[] }
export const PLACES: Place[] = [
  { id: 'road', name: 'Die alte Straße', type: 'start', u: 1, v: 0, r: 7, open: 0.7 },
  { id: 'cart', name: 'Der umgestürzte Karren', type: 'combat', u: 37, v: 4, r: 8.5, things: [
    // Die Kisten sind vom Karren gerutscht und liegen quer; bricht eine, rutscht der Stapel weg
    { kind: 'breakable', u: 27.5, v: 2.6, data: { stack: true } }, { kind: 'breakable', u: 27.4, v: 3.7, data: { stack: true } }, { kind: 'breakable', u: 27.7, v: 4.8, data: { stack: true } }, { kind: 'breakable', u: 28.6, v: 3.1, data: { stack: true } }, { kind: 'breakable', u: 28.7, v: 4.2, data: { stack: true } },
    { kind: 'breakable', u: 34, v: 9.6, data: { look: 'barrel' } }, { kind: 'breakable', u: 35.2, v: 10.2, data: { look: 'barrel' } }] },
  { id: 'gorge', name: 'Die Hohlgasse', type: 'combat', u: 57, v: -5, r: 7.5 },
  { id: 'hollow', name: 'Die Senke am Wegkreuz', type: 'combat', u: 78, v: 1, r: 10.5, open: 0.68 },
  { id: 'bridge', name: 'Die Brücke am Totenbach', type: 'combat', u: 99, v: 3, r: 8 },
  { id: 'inn', name: 'Das alte Rasthaus', type: 'camp', u: 127, v: 0, r: 9.4, wide: 1.2, open: 0.42, things: [
    /* vor der Hauswand, nicht darin */ { kind: 'chest', u: 129.1, v: -5.6, prompt: 'Truhe öffnen', hold: 0.6, data: { tier: 2, event: 'prolog_chest' } },
    { kind: 'event', u: 124.6, v: 7.4, radius: 1.3, prompt: 'Aus dem Brunnen trinken', hold: 0.6, data: { event: 'prolog_well' } },
    { kind: 'lever', u: 133.2, v: 6.2, prompt: 'Hebel umlegen', hold: 0.4, data: { event: 'prolog_lever' } }] },
  { id: 'yard', name: 'Der Hof', type: 'combat', u: 148, v: 1, r: 10, wide: 1.1, open: 0.72, rough: 0.9, things: [{ kind: 'breakable', u: 151, v: -7.4 }, { kind: 'breakable', u: 152.1, v: -6.4 }, { kind: 'breakable', u: 146, v: 9.6, data: { look: 'barrel' } }] },
  { id: 'shrine', name: 'Der alte Sonnenschrein', type: 'shrine', u: 168, v: -6, r: 7.5, things: [{ kind: 'shrine', u: 171.6, v: -8.4, radius: 1, prompt: 'Den Schrein berühren', hold: 0.8, data: { event: 'prolog_shrine' } }] },
  { id: 'windfall', name: 'Der Windbruch', type: 'combat', u: 188, v: 1, r: 8.5, open: 0.6 },
  { id: 'cross', name: 'Die Wegkreuzung', type: 'event', u: 207, v: 2, r: 7, open: 0.6, things: [{ kind: 'campfire', u: 206.4, v: 6, radius: 1.1, prompt: 'Am Feuer rasten', hold: 1, data: { prop: true, event: 'prolog_fire' } }] },
  { id: 'block', name: 'Die Straßensperre', type: 'boss', u: 236, v: 1, r: 13.5, open: 0.74 },
  { id: 'cache', name: 'Das Versteck am Hang', type: 'treasure', u: 210, v: -17.5, r: 5.4, things: [
    { kind: 'chest', u: 212.6, v: -19.2, prompt: 'Truhe öffnen', hold: 0.6, data: { tier: 1, event: 'prolog_cache' } }, { kind: 'resource', u: 209.2, v: -21, prompt: 'Abbauen', hold: 1, data: { resource: 'moonwood', amount: 4 } }] },
];
export const placeId = (id: PlaceId) => PLACES.findIndex((p) => p.id === id);
export const LINKS: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [9, 11]];

type Pts = [number, number][];
/** Die Straße in Abschnitten */
export const ROAD: { pts: Pts; half: number; ground?: number; rough?: number }[] = [
  { pts: [[-9, -1], [0, 0], [8, 0.6], [15, 3.6], [21, 4.4]], half: 3.4 }, { pts: [[20, 4.4], [26, 3.4], [31, 3.6]], half: 2.4, rough: 0.5 }, { pts: [[30, 3.6], [40, 2.8], [47, -2.6]], half: 3 },
  { pts: [[46, -2.2], [57, -5], [66, -2.4]], half: 2.6, rough: 0.6 }, { pts: [[65, -2.6], [78, 1], [89, 2.8]], half: 3 },
  { pts: [[88, 3], [109, 3]], half: 1.75, ground: G.wood, rough: 0 }, { pts: [[108, 3], [120, 1.4], [127, 0]], half: 2.4, rough: 0.6 },
  { pts: [[126, 0], [137, 1], [148, 1]], half: 2.2, rough: 0.3 }, { pts: [[148, 1], [159, -2], [168, -5]], half: 2.4, rough: 0.6 },
  { pts: [[168, -5], [178, -2.6], [188, 1], [198, 2.4], [207, 2]], half: 2.8 }, { pts: [[207, 2], [216, 3.6], [224, 2]], half: 2.9 },
];
/** Der Weg zum Versteck und das kurze Stück, das im Dickicht endet */
export const SIDE: Pts[] = [[[207, 2], [206.5, -5], [208.4, -11.5], [210, -17]]];

/** Sperren über die Straße, in der Reihenfolge der Tore auf der Karte */
export type BarId = 'stack' | 'gorge' | 'cross' | 'hollow' | 'bridge' | 'yardIn' | 'yardOut' | 'trunk' | 'windfall' | 'blockIn';
export interface Bar { id: BarId; u: number; v: number; look: Gate['look']; closed: boolean; turn?: number; /** feste Länge: sperrt nicht die ganze Straße */ len?: number }
export const BARS: Bar[] = [
  { id: 'stack', u: 28.2, v: 3.5, look: 'hidden', closed: true }, { id: 'gorge', u: 66, v: -2.4, look: 'thorns', closed: true },
  { id: 'cross', u: 83.5, v: -6.6, look: 'cross', closed: false, len: 3.4 }, { id: 'hollow', u: 90, v: 3, look: 'thorns', closed: true },
  { id: 'bridge', u: 116.4, v: 1.9, look: 'thorns', closed: true }, { id: 'yardIn', u: 137, v: 1, look: 'portcullis', closed: true },
  { id: 'yardOut', u: 159, v: -2, look: 'thorns', closed: true }, { id: 'trunk', u: 181.4, v: -4.4, look: 'trunk', closed: false, len: 4.2, turn: 0.2 },
  { id: 'windfall', u: 198.6, v: 2.4, look: 'thorns', closed: true }, { id: 'blockIn', u: 221.4, v: 2.8, look: 'thorns', closed: false },
];
export const barIndex = (id: BarId) => BARS.findIndex((b) => b.id === id);
