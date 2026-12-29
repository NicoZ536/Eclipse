/**
 * Leitet die Umrisse der Requisiten und Objekte aus den gezeichneten Modellen ab: OUTLINES=neu npx vitest run tests/world.overlap.test.ts -t erzeugt
 * Nach jeder Änderung an einem Modell und für jede neue Art neu erzeugen; tests/world.overlap.test.ts vergleicht Tabelle und Modell.
 */
import * as THREE from 'three';
import '../src/sim/content';
import type { LevelMap } from '../src/contracts/sim';
import { createWorldUniforms } from '../src/render/core/world';
import { buildField } from '../src/render/environment/field';
import { createView } from '../src/render/environment/objects/kinds';
import { createMaterials } from '../src/render/environment/objects/materials';
import { Occluders } from '../src/render/environment/occluders';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx } from '../src/render/environment/types';
import { propGeometry } from '../src/render/props';
import { PropDefs } from '../src/render/props/kit';
import { qualityFor } from '../src/render/quality';
import { LAYERS, SIZE, thingKey } from '../src/sim/world/gen/outline';
import { BAND, C, FLOOR, PERSON, solidOf, weld } from './solid';

const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/** [x, z, Breite, Zellen]: Ecke in Zellen, je Zelle ein Zeichen mit den belegten Höhenstufen */
export type Row = [number, number, number, string];
/** Dünnes und Lichtes, dazu Deichseln: Hier zählt schon ein Viertel einer Zelle */ const THIN = /^(cart|roots|fern|bush|reeds|vines|thorns|bones|skull_pile|candles|fence|weapon_rack|banner|banner_torn|lantern|torch|kelp|coral|mushroom_glow|flower_bed|wheat|charred_tree|eclipse_shard|crystal_violet|crystal_blue)$/;
export const shareOf = (kind: string) => (THIN.test(kind) ? 0.25 : 0.5);
export function outline(list: THREE.BufferGeometry[], scale = 1, share = 0.5): Row {
  const hits = new Map<number, number[]>(), K = 4096; for (const g of new Set(list)) { const s = solidOf(g), own = new Map<number, number[]>();
    for (const i of s.cells) { const x = Math.floor((((i % s.w) + s.x0 + 0.5) * C * scale) / SIZE), z = Math.floor(((Math.floor(i / s.w) + s.z0 + 0.5) * C * scale) / SIZE), k = (z + K / 2) * K + x + K / 2; let n = own.get(k); if (!n) own.set(k, (n = LAYERS.map(() => 0)));
      for (let l = 0; l < LAYERS.length - 1; l++) { let on = 0; for (let b = 0; b < 32; b++) { const y = (FLOOR + (b + 0.5) * BAND) * scale; if (y >= LAYERS[l]! && y < LAYERS[l + 1]! && (s.full[i]! >>> b) & 1) on++; } if (on) n[l] = n[l]! + 1; } }
    for (const [k, n] of own) { const m = hits.get(k); hits.set(k, m ? m.map((v, i) => Math.max(v, n[i]!)) : n); } }
  // Mindestens die halbe Zelle muss in der Regel belegt sein, sonst gälte jeder Ast als Wand
  const need = (share * (SIZE / (C * scale)) ** 2) - 1e-6, cells = [...hits].map(([k, n]) => ({ x: (k % K) - K / 2, z: Math.floor(k / K) - K / 2, bits: n.reduce((s, v, l) => s | (v >= need ? 1 << l : 0), 0) })).filter((c) => c.bits);
  if (!cells.length) return [0, 0, 0, '']; const x0 = Math.min(...cells.map((c) => c.x)), z0 = Math.min(...cells.map((c) => c.z)), w = Math.max(...cells.map((c) => c.x)) - x0 + 1, h = Math.max(...cells.map((c) => c.z)) - z0 + 1, out = new Array<string>(w * h).fill('A');
  for (const c of cells) out[(c.z - z0) * w + c.x - x0] = CODE[c.bits]!; return [x0, z0, w, out.join('')];
}
/** Farbwelten, deren Schnee, Sand oder Laub ein Modell verändern kann */
const LOOKS = [THEMES.woods, THEMES.valtheris, THEMES.sanctum, THEMES.ashlands, THEMES.citadel, THEMES.frostcrown, THEMES.lightsands, THEMES.undercity];
/** Ausladendes mit dünnen Ästen oder Streben: Die Nachlese (gen/trim) sieht es genauer als der Kartenbau */
export const TWIGGY = ['tree_twisted', 'tree_dead', 'tree_pine', 'charred_tree', 'bridge_rail', 'gearwork', 'swing', 'easel'];
export const propRows = (kind: string, share = shareOf(kind)): Row[] => Array.from({ length: PropDefs[kind as keyof typeof PropDefs].n }, (_, v) => outline(LOOKS.map((t) => propGeometry(kind, v, t)), 1, share));

const RES = ['seaamber', 'moonwood', 'valtherite', 'tidepearl', 'emberglass', 'voidcore', 'wintersilver', 'sunglass', 'dawnamber', 'bellbrass'];
/** Je Aussehen ein Muster; die Kennung vergibt `thingKey` */
const SAMPLES: [string, Record<string, unknown>][] = [
  ...[0, 1, 2, 3, 4, 5].map((tier): [string, Record<string, unknown>] => ['chest', { tier }]), ...['urn', 'crate', 'barrel'].map((look): [string, Record<string, unknown>] => ['breakable', { look }]), ...RES.map((resource): [string, Record<string, unknown>] => ['resource', { resource }]),
  ...['shrine', 'cursed_shrine', 'blood_altar', 'lever', 'lore', 'sealed_gate', 'merchant', 'campfire', 'firebowl', 'exit_portal', 'crank', 'stand_mirror', 'wind_stone', 'hunt_board', 'hunt_camp', 'hunt_find', 'hold_ring', 'chain_bolt', 'boat', 'landing', 'signal_fire', 'flotsam', 'harbor', 'sun_cloth', 'sun_shutter', 'chime', 'tunnel', 'ice_door'].map((k): [string, Record<string, unknown>] => [k, {}]),
  ['lever', { bellows: true }], ['ice_door', { exit: true }], ['quest', { look: 'cage' }], ['quest', { look: 'arch' }],
];
export function thingRows(): Record<string, Row> {
  const theme = THEMES.woods, map = { regionId: 'woods', seed: 1, w: 8, h: 8, solid: new Uint8Array(64), fill: new Uint8Array(64), ground: new Uint8Array(64), rooms: [], props: [], lights: [], interactables: [], gates: [], spawn: { x: 4, z: 4, facing: 0 }, arena: null } as unknown as LevelMap;
  const ctx = { root: new THREE.Group(), map, field: buildField(map), theme, q: qualityFor('low'), u: createWorldUniforms(), occluders: new Occluders(), place() {}, light() {}, material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx, M = createMaterials(ctx), out: Record<string, Row> = { person: outline([PERSON]) };
  for (const [kind, data] of SAMPLES) {
    const i = { id: 1, kind, x: 4, z: 4, rot: 0, radius: 1, state: 0, prompt: 'x', hold: 0, progress: 0, roomId: 0, data } as never, v = createView(ctx, M, i); if (!v) throw new Error(`Kein Bild für ${kind}`);
    try { v.draw(i, 0.016, 0, { state: { interactables: [], actors: [] } } as never, new THREE.PerspectiveCamera()); } catch { /* Bewegung braucht die Welt; die Teile stehen trotzdem */ }
    v.root.visible = true; const g = weld(v.root), k = thingKey(i); if (!g || !k) throw new Error(`Kein Umriss für ${kind}`); out[k] = outline([g], v.root.scale.x);
  }
  return out;
}
export function table(): string {
  const line = (r: Row) => JSON.stringify(r), rows = Object.keys(PropDefs).sort().map((k) => `  ${k}: [${propRows(k).map(line).join(', ')}],`);
  return `/** Erzeugt von tools/outlines.ts aus den Modellen – nicht von Hand ändern. */
/** Ecke x, Ecke z, Breite in Zellen, je Zelle ein Zeichen: welche Höhenstufen das Modell dort füllt */
export type Outline = readonly [number, number, number, string];
/** Requisiten bei Größe 1, je Spielart */
export const OUTLINES: Readonly<Record<string, readonly Outline[]>> = {
${rows.join('\n')}
};
/** Dieselben Requisiten samt Zweigen und Streben, siehe TWIGGY in tools/outlines */
export const FINE: Readonly<Record<string, readonly Outline[]>> = {
${TWIGGY.map((k) => `  ${k}: [${propRows(k, 0.2).map(line).join(', ')}],`).join('\n')}
};
/** Objekte zum Benutzen, Schlüssel siehe thingKey (sim/world/gen/outline) */
export const THINGS: Readonly<Record<string, Outline>> = {
${Object.entries(thingRows()).map(([k, r]) => `  ${k}: ${line(r)},`).join('\n')}
};
`;
}
