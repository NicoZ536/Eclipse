/** Land im Morgen: Szenen auf Feld, Wiese und im Dorf. Hier haben Menschen gelebt, und die Verlorenen kommen zurück. Vorn (+z) liegt immer die Raummitte. */
import { exact } from '../../../../core/exact';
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

// ------------------------------------------------------------ Felder

// ------------------------------------------------------------ Wäsche und Bach
/** Waschplatz: Zuber, Bretter und ein Korb. Eine Wäscherin hat ihre Schürze liegen lassen. */
export const tubs = (s: Stage) => { slab(s, 3.4, 2, G.wood, -1.4); s.put('barrel', -2.4, -2, 0, { scale: 1.15 }); s.put('barrel', -1.2, -2.3, 0, { scale: 1.05 }); s.put('barrel', 2.6, -1.6, 0, { scale: 1.15 }); s.put('table', 0.9, -2, 0.05); s.put('crate', -2.6, -0.5, 0.2); s.put('urn', 0.1, -0.7); s.put('garden_bench', 2.4, 0.2, -0.3); };
/** Steg am Wasser mit Schilf, ein guter Platz zum Angeln */
export const jetty = (s: Stage) => { slab(s, 1.6, 2.4, G.wood, -0.8); s.put('garden_bench', -2.6, -0.6, 0.6); s.put('barrel', 2.1, -1.2); s.put('urn', 2.5, -0.3); s.put('reeds', -3.4, -1.9); s.put('reeds', 3.2, -2.2); s.put('reeds', 3.7, 0.1); s.put('lantern', -1.9, -2.2); };
/** Mühlenhof: Säcke, ein Ersatzstein und der Karren für die Bäckerei */
export const millYard = (s: Stage) => { slab(s, 3.8, 2.2, G.dirt, -1.4); s.put('millstone', -2.4, -1.8, 0.2, { variant: 1 }); s.put('flour_sacks', 0.4, -2.3, 0.1, FLAT); s.put('flour_sacks', 2.2, -2.1, -0.2, { variant: 1 }); s.put('cart', 3.3, 0, 0.9, { scale: 0.9 }); s.put('barrel', -0.6, -0.4); };

// ------------------------------------------------------------ Obst und Garten
/** Mosterei: Presse aus zwei Steinen, Fässer in Reihe */
export const press = (s: Stage) => { slab(s, 4, 2.6, G.stone, -1.3); s.put('millstone', -1.2, -2, 0, { variant: 1 }); for (const i of [0, 1, 2]) s.put('barrel', 1.3 + i * 1.05, -2.6, 0, { scale: 1.1 }); s.put('barrel', 1.8, -1.6); s.put('crate', -3.2, -1.6, 0.2); s.put('crate', -3.3, -0.5, 0.5); s.put('table', 0.9, 0, 0.1); s.put('urn', 2.5, 0); };
/** Gemüsegarten hinter einem Zaun, Gießkanne und Korb stehen bereit */
export const kitchenGarden = (s: Stage) => { s.paint(3.6, G.field, 0.5, 0, -1.6); s.put('fence', -1.75, -3.5); s.put('fence', 1.75, -3.5); for (const [x, z] of [[-2.2, -2.3], [0.2, -2.3], [2.5, -2.3], [-1, -0.9]] as const) s.put('flower_bed', x, z, 0); s.put('barrel', 3.3, -0.8); s.put('crate', 1.8, -0.7, 0.3, { scale: 0.8 }); };

// ------------------------------------------------------------ Dorf
/** Vor der Haustür: Bank, Blumen, ein Fass für den Regen */
export const doorstep = (s: Stage) => { const z = 2.5; s.put('flower_bed', -2.9, z + 0.9, 0, { scale: 0.7 }); s.put('barrel', 3.4, z - 0.6); s.put('garden_bench', 0, z + 0.55, 0, { scale: 0.85 }); s.put('urn', 3.3, z + 0.4); };

// ------------------------------------------------------------ Schlafplätze der Verlorenen

// ------------------------------------------------------------ Reesas Hügel
/** Eine Bank, ein Stein und der Blick nach Osten. Vor hundert Jahren hat hier ein Kind den letzten Sonnenaufgang gesehen. */
export function lookout(x: RoomCtx) {
  const free = Array.from({ length: 9 }, (_, i) => Math.PI / 2 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU) / 18).find((a) => x.exits.every((e) => Math.abs(exact.atan2(exact.sin(e - a), exact.cos(e - a))) > 0.45)) ?? BACK, s = x.at(free, wall(x, free) - 2.6);
  s.paint(3, G.stone, 0.8); s.put('garden_bench', 0, 0.4, Math.PI, { tall: true }); s.put('rune_stone', -2.2, -0.4, 0.4, { light: false }); s.put('lantern', 1.8, 0); s.put('flower_bed', 2.9, 0.8, 0.5, { scale: 0.8 }); s.put('flower_bed', -3.2, 0.9, -0.5, { scale: 0.8 });
}
