/** Land im Morgen: Szenen auf Feld, Wiese und im Dorf. Hier haben Menschen gelebt, und die Verlorenen kommen zurück. Vorn (+z) liegt immer die Raummitte. */
import { exact as Math } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, hypot } from '../../../../core/math';
import { BACK, GROUND } from '../canvas';
import type { RoomCtx, Stage } from '../stage';
import { slab } from './frostcrown_scenes';
import { wall } from './shared';

const G = GROUND, FLAT = { variant: 0 } as const;
/** Reihe am Rand mit Lücken, Stücke stehen leicht versetzt */
export const row = (s: Stage, kinds: readonly (PropKind | null)[], i: number, scale = 1) => { const k = kinds[i % kinds.length]; if (k && s.rng.chance(0.88)) s.put(k, s.rng.range(-0.25, 0.25), s.rng.range(-0.15, 0.2), s.rng.range(-0.12, 0.12), { scale: scale * s.rng.range(0.92, 1.08) }); };
/** Gerade Reihen quer über den Raum, außerhalb der Kampffläche; `lx` läuft die Reihe entlang */
export function rows(x: RoomCtx, rot: number, along: number, apart: number, from: number, fn: (s: Stage, lx: number, lz: number, i: number, j: number) => void, reach = 1.1) {
  const s = x.mid(rot), r = x.room.r, n = Math.ceil((r * reach) / Math.min(along, apart));
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const lx = i * along, lz = j * apart, d = hypot(lx, lz); if (d > r * from && d < r * reach) fn(s, lx, lz, i, j); }
}
/** Korn, wo Acker ist: Halme stehen in Drillreihen, abgemäht wird von der Mitte aus. Laufwege bleiben niedergetreten. */
export const wheat = (x: RoomCtx, rot: number, from = 0.56, gaps = 0.1) => rows(x, rot, 1.55, 1.7, from, (s, lx, lz) => { const p = s.w(lx, lz), c = s.c, i = c.idx(p.x, p.z); if (!c.open(p.x, p.z) || c.lane[i] || c.ground[i] !== G.field || s.rng.chance(gaps)) return; s.put('wheat', lx + s.rng.range(-0.12, 0.12), lz + s.rng.range(-0.12, 0.12), s.rng.range(-0.1, 0.1), { scale: s.rng.range(0.9, 1.1) }); });

// ------------------------------------------------------------ Felder
/** Halb beladener Erntewagen: Die Schnitter sind zum Frühstück gegangen */
export const harvestCart = (s: Stage) => { s.paint(3.2, G.field, 1, 0, -0.8); s.put('cart', -0.6, -1.2, 0.5); s.put('haystack', -3.3, -1.8, 0, { scale: 0.9 }); s.put('haystack', 2, -2.3, 0.6, { scale: 1.05 }); s.put('haystack', 3.7, -0.7, 1, { scale: 0.6 }); s.put('barrel', 1.6, 0.4); s.put('fence', -0.4, -3.4); };
/** Garben, zum Trocknen gegeneinandergestellt */
export const sheaves = (s: Stage) => { for (const [x, z, k] of [[-2.6, -2.2, 0.85], [0, -2.8, 0.95], [2.6, -2, 0.8], [-1.2, -0.2, 0.6], [1.6, 0, 0.62]] as const) s.put('haystack', x, z, s.rng.range(0, TAU), { scale: k }); };
/** Vesper der Schnitter: Brot, Krug und Laterne liegen auf Kisten bereit, Baumstämme sind die Bänke */
export const vesper = (s: Stage) => { s.paint(2.8, G.dirt, 1, 0, -0.8); s.put('table', 0, -1, 0); s.put('log', 0, -2.5, 0, { ...FLAT, scale: 0.8 }); s.put('log', 0, 0.5, 0, { ...FLAT, scale: 0.8 }); s.put('barrel', 2.3, -1.6); s.put('crate', 2.2, -0.4, 0.3); s.put('lantern', -2.1, -1.2); s.put('urn', -2.4, -0.2); s.put('haystack', -3.3, -2.8, 0, { scale: 0.8 }); };
/** Hier stand eine Vogelscheuche. Jetzt ist nur noch ihr Pfahl da, und das Stroh liegt am Boden. */
export const emptyStake = (s: Stage) => { s.paint(2.4, G.field, 0.8, 0, -1); s.put('banner_torn', 0, -1.6); s.put('straw_mat', 0.4, -0.6, 0.7); s.put('fence', -2.4, -2.6, 0.2); s.put('fence', 2.2, -2.8, -0.2); s.put('crate', 2.2, -1.1, 0.5, { scale: 0.8 }); s.put('urn', -1.9, -1.2); };
/** Schafpferch: Wendel, der Hirte, hat seine Tiere hier gezählt */
export const fold = (s: Stage) => { s.paint(3.6, G.dirt, 1.2, 0, -1.6); s.put('fence', -1.75, -3.6); s.put('fence', 1.75, -3.6); s.put('fence', -3.5, -1.9, Math.PI / 2); s.put('fence', 3.5, -1.9, Math.PI / 2); s.put('fence', -1.9, -0.2); s.put('haystack', 1.8, -2.4, 0, { scale: 0.7 }); s.put('barrel', -2.4, -2.6); s.put('straw_mat', -0.6, -1.7, 0.4); };
/** Schlafplatz des Hirten: Matte, Laterne, Decke, und der Blick geht auf die Herde */
export const shepherd = (s: Stage) => { s.put('tent', -1.4, -1.8, 0.3); s.put('campfire', 1.4, -0.3, 0, { light: false, variant: 1 }); s.put('log', 2.8, 0, 1.5, { ...FLAT, scale: 0.7 }); s.put('fur_rug', -0.6, 0.6, 0.2); s.put('lantern', 0.6, -2); s.put('barrel', 2.9, -2); };

// ------------------------------------------------------------ Wäsche und Bach
/** Leinen mit Bettlaken, in Reihen über die Wiese gespannt; so weit auseinander, dass man hindurchläuft */
export const lines = (x: RoomCtx, rot: number, from = 0.52) => rows(x, rot, 3.15, 3.4, from, (s, lx, lz, i, j) => { if ((i * 2 + j * 3 + 40) % 7 === 0) return; s.put('cloth_line', lx, lz, 0, { variant: i + j + 20 }); }, 1.02);
/** Waschplatz: Zuber, Bretter und ein Korb. Eine Wäscherin hat ihre Schürze liegen lassen. */
export const tubs = (s: Stage) => { slab(s, 3.4, 2, G.wood, -1.4); s.put('barrel', -2.4, -2, 0, { scale: 1.15 }); s.put('barrel', -1.2, -2.3, 0, { scale: 1.05 }); s.put('barrel', 2.6, -1.6, 0, { scale: 1.15 }); s.put('table', 0.9, -2, 0.05); s.put('crate', -2.6, -0.5, 0.2); s.put('urn', 0.1, -0.7); s.put('garden_bench', 2.4, 0.2, -0.3); };
/** Zwei Leinen und ein voller Korb: So stark ist das Laken, das Albrecht jede Nacht neu waschen lässt */
export const drying = (s: Stage) => { s.put('cloth_line', -1.6, -2.6, 0.05); s.put('cloth_line', 1.7, -2.6, -0.05); s.put('cloth_line', 0, -0.9, 0); s.put('crate', -3.1, -1.1, 0.3); s.put('crate', 3, -1.2, -0.2, { scale: 0.85 }); s.put('barrel', 3.7, -2.4); };
/** Steg am Wasser mit Schilf, ein guter Platz zum Angeln */
export const jetty = (s: Stage) => { slab(s, 1.6, 2.4, G.wood, -0.8); s.put('garden_bench', -2.6, -0.6, 0.6); s.put('barrel', 2.1, -1.2); s.put('urn', 2.5, -0.3); s.put('reeds', -3.4, -1.9); s.put('reeds', 3.2, -2.2); s.put('reeds', 3.7, 0.1); s.put('lantern', -1.9, -2.2); };
/** Mühlenhof: Säcke, ein Ersatzstein und der Karren für die Bäckerei */
export const millYard = (s: Stage) => { slab(s, 3.8, 2.2, G.dirt, -1.4); s.put('millstone', -2.4, -1.8, 0.2, { variant: 1 }); s.put('flour_sacks', 0.4, -2.3, 0.1, FLAT); s.put('flour_sacks', 2.2, -2.1, -0.2, { variant: 1 }); s.put('cart', 3.3, 0, 0.9, { scale: 0.9 }); s.put('barrel', -0.6, -0.4); };

// ------------------------------------------------------------ Obst und Garten
/** Reihen aus Apfelbäumen, unten steht das Gras hoch */
export const orchard = (x: RoomCtx, rot: number, from = 0.6) => rows(x, rot, 4.3, 4.3, from, (s, lx, lz) => { if (s.rng.chance(0.14)) return; s.put('apple_tree', lx + s.rng.range(-0.3, 0.3), lz + s.rng.range(-0.3, 0.3), s.rng.range(0, TAU), { scale: s.rng.range(0.9, 1.15) }); });
/** Apfelernte: volle Kisten unter dem Baum, eine ist umgefallen */
export const picking = (s: Stage) => { s.put('apple_tree', -1.6, -2.6, 0, { scale: 1.2 }); s.put('crate', 0.6, -2.4, 0.1); s.put('crate', 1.8, -2.5, 0.3); s.put('crate', 1.2, -1.3, 0.8, { scale: 0.85 }); s.put('barrel', 3, -1.8); s.put('garden_bench', -2.2, 0, 0.3); s.put('cart', 3.7, -0.1, -0.7, { scale: 0.85 }); };
/** Linns Schaukel zwischen zwei alten Apfelbäumen, daneben die Bank, von der aus jemand zugesehen hat */
export const linnsSwing = (s: Stage) => { s.paint(2, G.dirt, 0.8, 0, 0.2); s.put('apple_tree', -3.1, -1.8, 0, { scale: 1.3 }); s.put('apple_tree', 3.2, -2, 1, { scale: 1.25 }); s.put('swing', 0, -0.9, 0, { tall: true }); s.put('garden_bench', 3.2, 0.5, -0.8); s.put('flower_bed', -3.1, 0.6, 0.3); s.put('straw_mat', 1.7, -2.9, 0.5); };
/** Mosterei: Presse aus zwei Steinen, Fässer in Reihe */
export const press = (s: Stage) => { slab(s, 4, 2.6, G.stone, -1.3); s.put('millstone', -1.2, -2, 0, { variant: 1 }); for (const i of [0, 1, 2]) s.put('barrel', 1.3 + i * 1.05, -2.6, 0, { scale: 1.1 }); s.put('barrel', 1.8, -1.6); s.put('crate', -3.2, -1.6, 0.2); s.put('crate', -3.3, -0.5, 0.5); s.put('table', 0.9, 0, 0.1); s.put('urn', 2.5, 0); };
/** Bienenkörbe auf einem Brett, davor Blumen. Die Bienen waren immer hier, nur der Imker weiß seinen Namen nicht mehr. */
export const hives = (s: Stage) => { s.paint(3.4, G.moss, 1, 0, -1.6); for (const i of [-1, 0, 1]) s.put('beehive', i * 1.7, -2.4, s.rng.range(-0.1, 0.1), { scale: s.rng.range(0.95, 1.1) }); s.put('flower_bed', -1.4, -0.9); s.put('flower_bed', 1.4, -0.9); s.put('barrel', 3.6, -2); s.put('garden_bench', -3.6, -1.1, 1); };
/** Beete in zwei Reihen, sauber geharkt */
export const beds = (s: Stage) => { for (const z of [-2.6, -1]) for (const i of [-1, 0, 1]) s.put('flower_bed', i * 2.5, z, 0, { variant: i + 1 + (z < -2 ? 1 : 0) }); s.put('urn', -3.9, -1.8); s.put('urn', 3.9, -1.8); s.put('barrel', 3.4, 0.2, 0, { scale: 0.8 }); };
/** Gemüsegarten hinter einem Zaun, Gießkanne und Korb stehen bereit */
export const kitchenGarden = (s: Stage) => { s.paint(3.6, G.field, 0.5, 0, -1.6); s.put('fence', -1.75, -3.5); s.put('fence', 1.75, -3.5); for (const [x, z] of [[-2.2, -2.3], [0.2, -2.3], [2.5, -2.3], [-1, -0.9]] as const) s.put('flower_bed', x, z, 0); s.put('barrel', 3.3, -0.8); s.put('crate', 1.8, -0.7, 0.3, { scale: 0.8 }); };

// ------------------------------------------------------------ Dorf
/** Gedeckter Frühstückstisch: Brot, Honig, sechs Teller. Es fehlt nur, dass jemand die Tücher abnimmt. */
export const breakfast = (s: Stage) => { slab(s, 3.6, 2.4, G.stone, -1.2); s.put('long_table', 0, -1.3, 0); s.put('garden_bench', -0.95, -2.5, 0, { scale: 0.9 }); s.put('garden_bench', 0.95, -2.5, 0, { scale: 0.9 }); s.put('garden_bench', 0, 0, Math.PI, { scale: 0.9 }); s.put('candles', 2.3, -1.2); s.put('urn', -2.5, -1.6); s.put('crate', 3.2, -2.4, 0.2); s.put('flower_bed', -3.4, -2.8, Math.PI / 2); };
/** Vor der Haustür: Bank, Blumen, ein Fass für den Regen */
export const doorstep = (s: Stage) => { const z = 2.5; s.put('flower_bed', -2.9, z + 0.9, 0, { scale: 0.7 }); s.put('barrel', 3.4, z - 0.6); s.put('garden_bench', 0, z + 0.55, 0, { scale: 0.85 }); s.put('urn', 3.3, z + 0.4); };
/** Dorfbrunnen mit Bank und Laterne; hier trifft man sich morgens */
export const wellPlace = (s: Stage) => { s.paint(2.8, G.stone, 0.6, 0, -0.8); s.put('well', 0, -1.4); s.put('garden_bench', -2.5, -0.6, 0.7); s.put('barrel', 1.9, -1.9); s.put('lantern', 2.3, -0.7); s.put('urn', -1.5, 0.1); };
/** Backhaus: Mehl, Teigtisch und Holz neben dem gemauerten Ofen */
export const bakery = (s: Stage) => { slab(s, 3.8, 2.6, G.tile, -1.3); s.put('forge_ruin', 0, -3.4, 0, { inSolid: true, light: '#ffb35c' }); s.put('table', -2.8, -1.2, 0.2); s.put('flour_sacks', 2.9, -1.9, -0.2, { variant: 1 }); s.put('barrel', 3.8, -0.8); s.put('urn', -1.3, -0.4); s.put('crate', -3.8, -2.2, 0.1); };
/** Schulbänke im Freien: Heute lernen hier die Verlorenen ihre eigenen Namen wieder */
export const school = (s: Stage) => { slab(s, 3.6, 2.8, G.dirt, -1.2); s.put('rune_stone', 0, -3.1, 0, { light: false, scale: 1.2 }); s.put('table', 1.9, -2.7, 0.1, { scale: 0.8 }); for (const z of [-1.5, 0]) for (const k of [-1, 1]) s.put('garden_bench', k * 1.35, z, Math.PI, { scale: 0.85 }); s.put('banner', -2.6, -2.9); s.put('urn', 3.3, -1.9); };
/** Marktstände für Eier, Käse und Honig */
export const stalls = (s: Stage) => { slab(s, 4, 2.4, G.stone, -1.2); s.put('tent', -2.3, -2.2, 0.1); s.put('table', 1, -1.8, 0); s.put('crate', 2.9, -2.4, 0.2); s.put('crate', 3.1, -1.2, 0.5); s.put('beehive', -0.6, -2.4, 0, { scale: 0.8 }); s.put('barrel', -0.3, -0.9); s.put('urn', 1.9, -0.6); };
/** Ernte-Festplatz: lange Tafel, Strohballen als Sitze, Wimpel */
export const feastTable = (s: Stage) => { s.put('long_table', -1.7, -1.8, 0.08); s.put('long_table', 1.8, -1.8, -0.06); s.put('haystack', -2.8, -0.2, 0, { scale: 0.5 }); s.put('haystack', 0, -0.2, 0, { scale: 0.5 }); s.put('haystack', 2.8, -0.2, 0, { scale: 0.5 }); s.put('banner', -3.7, -2.8); s.put('banner', 3.8, -2.8); s.put('barrel', 0, -3.2); };

// ------------------------------------------------------------ Schlafplätze der Verlorenen
/** Strohmatten in einer Reihe, alle nach Osten ausgerichtet: Hier legt sich hin, wer sich erinnert hat. Jeder hat etwas mitgebracht. */
export const sleepers = (s: Stage) => { const east = Math.PI / 2 - s.rot; for (const [x, z] of [[-3, -2.4], [-1, -2.6], [1, -2.4], [3, -2.6], [-2, -0.7], [2, -0.8]] as const) { if (s.rng.chance(0.1)) continue; s.put('straw_mat', x, z, east); if (s.rng.chance(0.6)) s.put(s.rng.pick<PropKind>(['urn', 'candles', 'crate']), x + 0.75, z - 0.75, 0, { scale: 0.6, light: false }); } s.put('flower_bed', 0, 0.6, 0, { scale: 0.7 }); };
/** Grabsteine mit frischen Namen. Die Verlorenen haben sie selbst hineingeschrieben, als sie ihnen wieder einfielen. */
export const names = (s: Stage) => { s.paint(3.6, G.moss, 1, 0, -1.4); for (let r = 0; r < 2; r++) for (const i of [-1.5, -0.5, 0.5, 1.5]) { s.put('gravestone', i * 1.9, -2.9 + r * 2, s.rng.range(-0.08, 0.08)); if (s.rng.chance(0.55)) s.put('flower_bed', i * 1.9, -2.2 + r * 2, 0, { scale: 0.35 }); } s.put('candles', 0, -0.2, 0, { light: false }); s.put('garden_bench', 3.8, 0.3, -0.6); };

// ------------------------------------------------------------ Reesas Hügel
/** Eine Bank, ein Stein und der Blick nach Osten. Vor hundert Jahren hat hier ein Kind den letzten Sonnenaufgang gesehen. */
export function lookout(x: RoomCtx) {
  const free = Array.from({ length: 9 }, (_, i) => Math.PI / 2 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU) / 18).find((a) => x.exits.every((e) => Math.abs(Math.atan2(Math.sin(e - a), Math.cos(e - a))) > 0.45)) ?? BACK, s = x.at(free, wall(x, free) - 2.6);
  s.paint(3, G.stone, 0.8); s.put('garden_bench', 0, 0.4, Math.PI, { tall: true }); s.put('rune_stone', -2.2, -0.4, 0.4, { light: false }); s.put('lantern', 1.8, 0); s.put('flower_bed', 2.9, 0.8, 0.5, { scale: 0.8 }); s.put('flower_bed', -3.2, 0.9, -0.5, { scale: 0.8 });
}
