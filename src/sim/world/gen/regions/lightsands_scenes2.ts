/** Wüste am Leuchtturm: Szenen der Leute, die am Licht gewohnt haben – Reisende, Lampenmacher, Schreiber, Tote – und Kasimirs Lager. Vorn (+z) liegt die Raummitte. */
import { exact as Math } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, dist } from '../../../../core/math';
import { BACK, GROUND, type MapCanvas } from '../canvas';
import type { RoomCtx, Stage } from '../stage';
import { bayList, drift, floor, row, towerOf } from './lightsands_scenes';
import { bestAxis, landmark, lining, place, wall } from './shared';

const G = GROUND, DARK = { light: false } as const;
type Scene = (s: Stage) => void;

// ------------------------------------------------------------ Reisende und Händler
/** Wohnzelt: Matte, Krug und eine Lampe, der Eingang zeigt zum Licht */
export const tent: Scene = (s) => { s.paint(3, G.path, 1.2, 0, -0.6); if (!landmark(s, 'dune_tent', -1.7, 1.5, { ground: G.sand, rot: 0.1 })) s.put('dune_tent', 0, -1); s.put('straw_mat', 1.7, 0.2, 0.3); s.put('brass_lamp', 1.9, -1.4); s.put('urn', -2.1, -0.4); s.put('urn', -2.5, -1, 0, { scale: 1.2 }); s.put('crate', -2.6, 0.5, 0.4, { scale: 0.8 }); };
/** Zwei Zelte Rücken an Rücken, dazwischen die Kochstelle */
export const tents: Scene = (s) => { s.paint(3.6, G.path, 1.4, 0, -1); landmark(s, 'dune_tent', -2.4, 1.5, { lx: -2.2, rot: 0.35, ground: G.sand }); landmark(s, 'dune_tent', -2.4, 1.5, { lx: 2.2, rot: -0.35, scale: 0.9, ground: G.sand }); s.put('campfire', 0, -0.4, 0, DARK); s.put('straw_mat', -1.7, 0.4, 0.8); s.put('straw_mat', 1.6, 0.5, -0.6); s.put('brass_lamp', 0, -2.4); s.put('urn', 3.7, -0.7); s.put('urn', 3.3, -0.1, 0, { scale: 0.8 }); };
/** Händlerwagen, bis zur Achse im Sand: Die Ladung wurde abgeladen und nie wieder aufgeladen */
export const wagon: Scene = (s) => { s.put('cart', -0.4, -1.4, 0.4, { scale: 1.1 }); drift(s, -1.2, -0.4, 0.9); s.put('crate', 1.7, -2, 0.1); s.put('crate', 2.7, -1.7, 0.4); s.put('crate', 2, -0.8, 0.8, { scale: 0.8 }); s.put('urn', -2.4, -0.2); s.put('urn', -2.9, -0.8, 0, { scale: 1.2 }); s.put('bones', 0.9, 0.7, 0.6); s.put('barrel', -2.8, -2.2); };
/** Rastende Karawane: Packsättel im Halbkreis um ein kaltes Feuer, die Tiere liegen noch, wo sie lagen */
export const caravan: Scene = (s) => { s.paint(3.4, G.path, 1.4, 0, -0.8); s.put('cart', -2.6, -2.3, 0.9); s.put('cart', 2.5, -2.5, -0.7); s.put('campfire', 0, -0.2, 0, { ...DARK, variant: 1 }); for (const [x, z, a] of [[-1.9, 0.5, 0.4], [1.8, 0.6, -0.5], [0.2, -2.1, 0]] as const) s.put('bones', x, z, a, { scale: 1.3 }); s.put('crate', 0.1, -3.1, 0.2); s.put('banner_torn', -0.9, -3.3, 0.1); s.put('urn', 3.8, -0.9); s.put('fur_rug', 3, 0.3, 0.5); };
/** Verkaufsstand: zwei Tische unter einer Plane, die Waren stehen noch da */
export const stall: Scene = (s) => { floor(s, 3.8, 2.4, G.slab, -1.4); s.put('table', -1.5, -1.4, 0.05); s.put('table', 1.1, -1.4, -0.05); s.put('dune_tent', 0, -3.4, 0, { scale: 0.8 }); for (const [x, z] of [[-3.1, -1.5], [-3.4, -0.8], [2.9, -1], [3.4, -1.7]] as const) s.put('urn', x, z, 0, { scale: s.rng.range(0.8, 1.2) }); s.put('brass_lamp', -2.7, -2.9); s.put('fur_rug', 0, 0.2, 0.2); s.put('crate', 3.4, -2.8, 0.3); };
/** Brunnen mit Trögen und Krügen; der Eimer liegt trocken daneben */
export const well: Scene = (s) => { s.paint(3.2, G.slab, 0.9, 0, -1); s.put('well', 0, -1.3, 0, { tall: true }); s.put('log', 2.6, -1, 1.5, { scale: 0.8, variant: 0 }); s.put('urn', -1.8, -0.6); s.put('urn', -2.2, -1.3, 0, { scale: 1.2 }); s.put('urn', -1.7, -2.2, 0, { scale: 0.9 }); s.put('brass_lamp', 1.7, -2.6); s.put('barrel', 2.9, -2.4); };
/** Unterstand der Lasttiere: Ringe, Geschirr, Futter */
export const stable: Scene = (s) => { floor(s, 4, 2.4, G.path, -1.6); for (const i of [-1, 0, 1]) s.put('fence', i * 2.8, -3, 0); s.put('mooring', -2.6, -1.4); s.put('mooring', 0.1, -1.4); s.put('mooring', 2.7, -1.4); s.put('flour_sacks', 3.9, -2.2, 0.4); s.put('bones', -1.4, -0.6, 0.8, { scale: 1.3 }); s.put('log', 1.4, 0.1, 0.1, { scale: 0.8, variant: 0 }); s.put('urn', -3.8, -0.7); };
/** Vorräte: Ölkrüge in Reihen, sauber gezählt */
export const jars: Scene = (s) => { floor(s, 3.6, 2.4, G.slab, -1.5); for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) if (s.rng.chance(0.88)) s.put('urn', i * 0.85 - 2.3, -3 + k * 0.9, 0, { scale: 1.15 }); s.put('barrel', 2.5, -2.9); s.put('barrel', 3.3, -2.5); s.put('crate', 2.8, -1.4, 0.2); s.put('lectern', -2.8, -0.8, 0.4); s.put('urn', 1.2, -0.5, 1.2); drift(s, 0.4, -1.2, 0.6); };

// ------------------------------------------------------------ Lampenmacher und Licht
/** Werkbank der Lampenmacher: Messing, Öl, halbfertige Lampen */
export const lampBench: Scene = (s) => { floor(s, 3.8, 2.6, G.path, -1.4, 0.5); s.put('table', -0.9, -1.8, 0.05); s.put('table', 1.4, -1.8, -0.05); for (const [x, z, k] of [[-2.7, -2.4, 1], [-3.2, -1.5, 0.8], [2.9, -2.4, 1.1], [3.4, -1.4, 0.7], [0.2, -3, 1.2]] as const) s.put('brass_lamp', x, z, 0, { scale: k, ...(k > 0.9 && k < 1.15 ? {} : DARK) }); s.put('crate', -2.4, -0.3, 0.3); s.put('urn', 2.3, -0.4); s.put('straw_mat', 0.2, 0.1, 0.1); };
/** Glasofen: gebrannt wird nichts mehr, Bruch liegt vor der Klappe */
export const kiln: Scene = (s) => { s.paint(3.4, G.dirt, 1, 0, -1); if (!landmark(s, 'charcoal_kiln', -2.2, 1.8, { ground: G.dirt })) s.put('hearth', 0, -2.4); s.put('bellows', 2.6, -1.8, -0.6); s.put('crate', -2.9, -1.2, 0.2); s.put('crate', -3, -0.2, 0.5, { scale: 0.8 }); s.put('crystal_blue', 1.9, -0.2, 0, { scale: 0.5, ...DARK }); s.put('urn', -1.7, 0.2); s.put('firewood', 3.4, -0.5, 0.3, { scale: 0.8 }); };
/** Drei blinde Spiegel auf Sockeln, sie sehen alle zum Turm */
export const mirrors: Scene = (s) => { floor(s, 3.8, 1.6, G.slab, -1.8); for (const [i, k] of [[-1, 1.15], [0, 1.35], [1, 1.1]] as const) { s.put('blind_mirror', i * 2.6, -2 - (i ? 0 : 0.5), 0, { scale: k }); } s.put('rubble', 1.4, -0.5, 0, { scale: 0.7 }); s.put('brass_lamp', -1.3, -1.1); drift(s, 2.4, -1, 0.7); };
/** Gestürzter Spiegel: Der Rahmen liegt, daneben hat jemand die Scherben sortiert */
export const fallenMirror: Scene = (s) => { s.paint(2.8, G.slab, 1, 0, -1); s.put('blind_mirror', -0.8, -2.2, 0.7, { scale: 1.2 }); s.put('rubble', 1.2, -1.6); s.put('pillar_broken', 2.4, -2.4); s.put('crate', -2.6, -0.9, 0.2, { scale: 0.8 }); s.put('book_pile', 1.6, -0.1, 0.4, { scale: 0.7 }); drift(s, 0.2, -0.6, 0.8); };
/** Nische mit Lampen: Für jeden, der heimkam, eine */
export const lampShrine: Scene = (s) => { floor(s, 3, 2, G.tile, -1.6); landmark(s, 'statue', -2.8, 0.8, { scale: 1.3, ground: G.tile }); for (const [x, z] of [[-1.7, -2.5], [1.7, -2.5], [-2.4, -1.2], [2.4, -1.2]] as const) s.put('brass_lamp', x, z, 0, { scale: 0.9 }); s.put('candles', -0.9, -1.4, 0, DARK); s.put('candles', 0.9, -1.4); s.put('urn', 0, -1.2); };

// ------------------------------------------------------------ Schreiber
/** Zeichentische: Hier wurde berechnet, wie weit ein Spiegel trägt */
export const drafts: Scene = (s) => { floor(s, 4, 2.8, G.tile, -1.5); s.put('drafting_table', -1.7, -1.6, 0.15); s.put('drafting_table', 1.6, -1.7, -0.2); s.put('book_pile', 0, -2.6, 0.3); s.put('book_pile', 3.2, -0.6, 1, { scale: 0.8 }); s.put('brass_lamp', -3.1, -2.4); s.put('crate', -3.3, -0.7, 0.3, { scale: 0.8 }); s.put('fur_rug', 0, -0.4, 0.1); };
/** Regalwand voller Rollen und Briefe */
export const shelves: Scene = (s) => { floor(s, 4.2, 2.8, G.tile, -1.5); for (const i of [-1.5, -0.5, 0.5, 1.5]) s.put('archive_shelf', i * 2, -3, s.rng.range(-0.04, 0.04)); s.put('book_pile', -2.2, -1.2, 0.5); s.put('book_pile', 1.2, -1.5, 1.4, { scale: 0.8 }); s.put('lectern', 0, -0.6); s.put('candles', 2.6, -1.3); drift(s, -3, -2, 0.8); };
/** Stehpult neben einem Bett: Wer hier schrieb, ging nicht mehr nach Hause */
export const clerk: Scene = (s) => { floor(s, 3.2, 2.4, G.tile, -1.3); s.put('drafting_table', -1.2, -1.9, 0.1); s.put('straw_mat', 1.8, -1.6, 1.5); s.put('book_pile', -2.9, -1.2, 0.3); s.put('brass_lamp', 0.3, -2.7); s.put('urn', 3, -0.6); s.put('crate', 2.9, -2.8, 0.1); };

// ------------------------------------------------------------ Tote und Götterbilder
/** Sarkophage, jeder mit einer Lampe am Kopfende */
export const tombs: Scene = (s) => { floor(s, 4, 2.6, G.tile, -1.4); for (const i of [-1, 0, 1]) { s.put('coffin', i * 2.6, -2, 0); s.put('brass_lamp', i * 2.6 + 0.95, -3.1, 0, { scale: 0.85, ...(i ? {} : DARK) }); } s.put('urn', -1.3, -0.6); s.put('urn', 1.3, -0.6, 0, { scale: 0.8 }); s.put('candles', -3.7, -0.7, 0, DARK); };
/** Gräber im Sand: Steine in Reihen, alle zum Turm gewandt */
export const graves: Scene = (s) => { for (let k = 0; k < 2; k++) for (let i = -2; i <= 2; i++) if (s.rng.chance(0.84)) s.put('gravestone', i * 1.6 + k * 0.5, -0.6 - k * 1.9, s.rng.range(-0.16, 0.16)); s.put('brass_lamp', -3.7, -1.6, 0, { scale: 0.8 }); s.put('candles', 1.2, 0.5); s.put('urn', 3.9, -0.9); drift(s, 1.2, -2, 0.9); };
/** Zwei Wächterfiguren, eine bis zur Brust im Sand */
export const guardians: Scene = (s) => { floor(s, 3.8, 1.8, G.slab, -2); landmark(s, 'statue', -2.3, 0.8, { lx: -2.1, rot: 0.1, scale: 1.4, ground: G.slab }); s.put('statue_broken', 2.1, -2.2, -0.15, { scale: 1.2 }); s.put('brass_lamp', 0, -2.6); s.put('urn', -0.7, -1.1); drift(s, 2, -1, 1); s.put('rubble', 3.7, -1, 0, { scale: 0.8 }); };
/** Ein Koloss, den die Düne geschluckt hat: nur Kopf und Hand schauen heraus */
export const colossus: Scene = (s) => { if (!landmark(s, 'buried_colossus', -2.6, 2.3, { ground: G.sand })) s.put('statue_broken', 0, -1.6, 0, { scale: 1.5 }); s.put('rubble', -3.1, -0.6); s.put('rock', 3.3, -0.9); s.put('brass_lamp', 2.4, 0.2); s.put('urn', -1.5, 0.5); };
/** Gerippe eines Tiers, das größer war als die Zelte */
export const ribs: Scene = (s) => { s.put('giant_ribs', 0, -1.8, 0.3, { scale: 1.1 }); s.put('bones', -2.4, 0.2, 0.5, { scale: 1.3 }); s.put('bones', 2.2, 0.4, 2); s.put('skull_pile', 3, -1.4, 0, { scale: 0.8 }); s.put('rock', -3.4, -1.7); };
/** Geborstene Säulenreihe, ein Sturz liegt noch oben */
export const columns: Scene = (s) => { floor(s, 4.4, 1.6, G.slab, -1.8); for (const [i, k] of [[-2, 'pillar'], [-1, 'pillar_broken'], [0, 'pillar'], [1, 'pillar'], [2, 'pillar_broken']] as const) s.put(k, i * 1.9, -2.2, 0, { scale: 1.15 }); s.put('rubble', -1.2, -0.6, 0.5); s.put('log', 1.4, -0.4, 0.2, { scale: 0.7 }); drift(s, 3, -1.4, 0.9); };
/** Tote Bäume um eine Mulde: Früher stand hier Wasser */
export const grove: Scene = (s) => { s.paint(3, G.dirt, 1.2, 0, -1); for (const [x, z, k] of [[-2.9, -1.8, 1.1], [-1, -3, 1.3], [1.4, -2.6, 1], [3.1, -1.5, 1.2]] as const) s.put('dead_palm', x, z, s.rng.range(0, TAU), { scale: k }); s.put('stump', 1.9, -0.2); s.put('log', -1.4, -0.5, 0.6, { scale: 0.9 }); s.put('urn', 0.2, -1.4); };
/** Haus, bis zum Fenster voll Sand */
export const house: Scene = (s) => { if (!landmark(s, 'house_ruin', -3, 2.8, { ground: G.sand, scale: 0.95 })) s.put('wall_ruin', 0, -2.6); drift(s, -2.2, -0.8, 1.1); s.put('table', 2.8, -0.6, 0.4); s.put('urn', -2.9, 0.2); s.put('brass_lamp', 1.7, 0.2, 0, DARK); };
/** Boot im Sand: Der See reichte einmal bis hierher */
export const boat: Scene = (s) => { s.put('boat_wreck', -0.2, -1.7, 0.7); drift(s, 1.2, -0.8, 1.1); s.put('net_rack', 3, -2.3, -0.3); s.put('mooring', -2.9, -0.7); s.put('barrel', 2.6, -0.2); s.put('bones', -1.8, 0.5, 1, { scale: 0.8 }); };

// ------------------------------------------------------------ Kasimir
/** Schmiedeplatz der neuen Kette: zwei Glieder sind fertig, das dritte liegt offen da */
export const chainForge: Scene = (s) => { floor(s, 4, 2.8, G.stone, -1.4); if (!landmark(s, 'cold_forge', -2.6, 1.4, { ground: G.stone })) s.put('cold_forge', 0, -2); s.put('chain_link', -2.9, -1.8, 0.3); s.put('chain_link', 2.8, -1.9, 1.2); s.put('chain_link', 2.3, 0, 0.5, { scale: 0.8 }); s.put('bellows', -2.4, -3.2, 0.4); s.put('crate', 3.9, -0.7, 0.2); s.put('torch', -3.7, -0.4); };
/** Feldherrnzelt: Karten auf dem Tisch, Banner davor */
export const command: Scene = (s) => { floor(s, 4, 2.6, G.path, -1.4); landmark(s, 'tent', -2.8, 1.4, { scale: 1.2, ground: G.path }); s.put('banner', -2.4, -2.4, 0.1, { scale: 1.15 }); s.put('banner', 2.4, -2.4, -0.1, { scale: 1.15 }); s.put('table', 1.6, -0.6, 0.2); s.put('weapon_rack', -3.6, -1.2, 0.5); s.put('torch', -1.6, -0.6); s.put('crate', 3.6, -1.3, 0.4); };
/** Gestohlenes Licht: Lampen in Käfigen, an Ketten gesichert */
export const stolen: Scene = (s) => { floor(s, 3.8, 2.4, G.stone, -1.5); for (const i of [-1, 1]) { s.put('cage', i * 1.7, -2.3, i * 0.1); s.put('brass_lamp', i * 1.7, -0.9, 0, { scale: 1.1 }); s.put('chain_pillar', i * 3.6, -1.6, 0, { scale: 0.8 }); } s.put('chain_link', 0, -0.9, 0.4, { scale: 0.7 }); s.put('crate', 0, -3, 0.1); };
/** Vorräte der Soldaten */
export const depot: Scene = (s) => { floor(s, 3.8, 2.4, G.path, -1.5); for (const i of [0, 1, 2]) for (const k of [0, 1]) if (i + k < 3) s.put('crate', -2.6 + i * 1.2, -3 + k * 1.15, s.rng.range(-0.1, 0.1)); s.put('flour_sacks', 2, -2.7, 0.2); s.put('weapon_rack', 3.7, -1.5, -0.5); s.put('barrel', 1.2, -1.2); s.put('banner', 0.8, -3.4, 0); s.put('torch', -3.4, -0.6); };

// ------------------------------------------------------------ ganze Räume
/** Spiegelstraße: zwei Reihen blinder Spiegel, beiderseits der Straße; einige fehlen, einige sind umgestürzt */
export function mirrorStreet(x: RoomCtx) {
  const n = x.room.r * 0.9, s = x.mid(bestAxis(x, [-1, 1].flatMap((k) => [-1, -0.6, -0.2, 0.2, 0.6, 1].map((i): [number, number, number] => [k * 6.6, i * n, 0.9])))); for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const z = ((i - 2.5) / 2.5) * n, gone = (i * 5 + k + 7) % 6 === 2; s.put(gone ? 'rubble' : 'blind_mirror', k * 6.6, z, -k * 1.57 + (gone ? 1 : k * 0.25), { scale: gone ? 0.9 : 1.3 }); if (i % 2 && !gone) s.put('brass_lamp', k * 7.6, z + 1.7, 0, i % 4 === 1 ? {} : DARK); }
}
/** Säulenhof: Reihe entlang der Mauer, dahinter Schatten */
export function arcade(x: RoomCtx, rot: number, off: number, step = 3.3, kinds: [PropKind, PropKind] = ['pillar', 'pillar_broken']) {
  const s = x.mid(rot), n = Math.floor((x.room.r * 0.72) / step); for (const side of [-1, 1]) for (let i = -n; i <= n; i++) { s.put(kinds[(i * 3 + side + 9) % 4 ? 0 : 1]!, side * off, i * step, 0, { scale: 1.1 }); s.put(kinds[(i * 5 + side + 11) % 4 ? 0 : 1]!, i * step, side * off, 0, { scale: 1.1 }); }
}
/** Lampen auf kleinen Sockeln, im Kreis um die Mitte */
export function lampRing(x: RoomCtx, n: number, d: number, lit = 2) { x.rim(n, d, (s, i) => { s.put('plinth', 0, 0, 0, { collide: 0 }); s.put('brass_lamp', 0, 0, 0, { scale: 1.1, ...(i % lit ? DARK : {}) }); }, 0.34); }
/** Gräberfeld: Reihen über den ganzen Raum, jeder Stein sieht zum Turm */
export function cemetery(x: RoomCtx) {
  const { c, plan, room: r } = x, t = towerOf(plan), s = x.mid(Math.atan2(t.x - r.x, t.z - r.z)); for (let i = -4; i <= 4; i++) for (let k = -3; k <= 3; k++) { const lx = i * 2.3 + (k & 1) * 1.1, lz = k * 3, d = Math.hypot(lx, lz); if (d < r.r * 0.48 || d > r.r - 1.6 || !s.rng.chance(0.72)) continue; const q = s.w(lx, lz); if (c.clear(q.x, q.z, 0.9)) s.put(s.rng.chance(0.12) ? 'coffin' : 'gravestone', lx, lz, s.rng.range(-0.1, 0.1)); }
}
/** Start: das eigene Zelt im Rücken, zwei Lampen weisen auf die Straße */
export function threshold(x: RoomCtx) {
  const s = x.mid(x.exits[0]!); for (const k of [-1, 1]) for (const z of [7.6, 10.4]) s.put('brass_lamp', k * 2.9, z, 0, { tall: true });
  place(x, 1.8, tent, (q) => { q.put('cart', 0, 0, 1.2); q.put('urn', 2, 0.1); q.put('crate', -2, 0.2, 0.3); }); lining(x, 14, 0.5, (q, i) => row(q, ['rock', 'pillar_broken', null, 'dead_palm', 'urn'], i));
}
/** Schlafkammer eines Lampenmachers, zugemauert, als der Sand kam: An der Wand brennt seit hundert Jahren ein Docht */
export function chamber(x: RoomCtx) {
  const r = x.room.r, free = Array.from({ length: 14 }, (_, i) => BACK + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU) / 14).filter((a) => x.exits.every((e) => Math.cos(e - a) < 0.8) && Math.cos(a - x.spots[0]!) < 0.7), put = (i: number, d: number, fn: Scene) => { const a = free[i]; if (a !== undefined) fn(x.at(a, Math.min(wall(x, a) - d, r))); };
  put(0, 0.9, (s) => { s.put('table', 0, 0, 0, { scale: 0.8 }); s.put('brass_lamp', 1.2, 0.1, 0, { tall: true }); }); put(2, 0.9, (s) => s.put('straw_mat', 0, 0.2, 0.2)); put(3, 0.6, (s) => { s.put('brass_lamp', 0, 0, 0, { tall: true }); s.put('urn', 0.8, 0.1); }); put(5, 0.7, (s) => s.put('archive_shelf', 0, 0, 0, { scale: 0.8, tall: true })); put(7, 0.8, (s) => { s.put('urn', 0, 0); s.put('urn', 0.7, 0.2, 0, { scale: 0.7 }); });
}
/** Am Turm: Lampen und Spiegel am Rand, hinten stehen die Säulen des alten Vorhofs bis an den Turmfuß */
export function forecourt(x: RoomCtx) {
  const { c, room: r } = x, taken = (q: { x: number; z: number }) => c.interactables.some((i) => i.kind === 'stand_mirror' && dist(i.x, i.z, q.x, q.z) < 2.6);
  x.rim(28, r.r - 0.6, (s, i, a) => { if (taken(s)) return; const hind = Math.cos(a - BACK); row(s, hind > 0.93 ? ['brass_lamp', null, null] : hind > 0.1 ? ['pillar', 'brass_lamp', 'pillar_broken', 'urn', 'blind_mirror'] : ['rubble', 'urn', null, 'pillar_broken', 'brass_lamp'], i); }, 0.34);
}
/** Mulde neben der Straße: Rest eines Lagers, Gerippe, Stein oder toter Baum */
export function dressBays(c: MapCanvas, stage: (x: number, z: number, rot: number) => Stage) {
  const list: Scene[] = c.rng.shuffle([(s) => { s.put('dune_tent', 0, -1, 0.2); s.put('bones', 1.6, 0.8); s.put('urn', -1.7, 0.4); }, (s) => { s.put('giant_ribs', 0, -0.6, 0.4, { scale: 0.75 }); s.put('bones', 1.9, 1); }, (s) => { s.put('blind_mirror', 0, -1.6, 0, { scale: 1.3 }); s.put('rubble', 1.5, -0.8, 0, { scale: 0.8 }); s.put('brass_lamp', -1.4, -1); }, (s) => { s.put('dead_palm', -1, -1.4, 0, { scale: 1.2 }); s.put('dead_palm', 1.3, -1.8, 0, { scale: 0.9 }); s.put('stump', 0.8, 0.2); s.put('rock', -2, 0.5); }, (s) => { s.put('cart', 0, -1, 0.7); s.put('crate', 1.8, -0.2, 0.3); s.put('urn', -1.7, 0.2); }, (s) => { s.put('obelisk', 0, -1.4, 0, { scale: 1.1 }); s.put('urn', -1.1, -0.4); s.put('candles', 0.8, -0.3); }, (s) => { s.put('boat_wreck', 0, -0.8, 0.8, { scale: 0.85 }); s.put('mooring', 2, 0.6); }, (s) => { for (const i of [-1, 0, 1]) s.put('gravestone', i * 1.4, -1.2, i * 0.1); s.put('brass_lamp', 1.6, 0.2, 0, { scale: 0.8 }); }]);
  bayList(c).forEach((b, i) => list[i % list.length]!(stage(b.x, b.z, b.rot)));
}
