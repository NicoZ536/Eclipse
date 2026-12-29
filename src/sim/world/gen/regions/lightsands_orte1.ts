/** Handgesetzte Orte der Wüste, erster Teil: Karawanenstraße, Viertel der Lampenmacher, Straße der großen Spiegel, Kasimirs Feldlager. Aufbau: orte_kit.ts; was für jeden Raum der Wüste gilt: lightsands_kit.ts. */
import { G, SOLID, arch, bowl, lake, raum, sdBox, square, sunSpot, type MapCanvas, type Plan, type SandLook } from './lightsands_kit';
import { amWeg, reihe, type Piece } from './orte_kit';

const Q = Math.PI / 2;
type Leg = [from: string, to: string, t: number, ...Piece[]];
/** Stationen am Weg */
export const wege = (...l: Leg[]) => (c: MapCanvas, p: Plan) => { for (const [a, b, t, ...set] of l) amWeg(c, p, a, b, t, ...set); };
/** Kistenstapel, Kanten leicht verdreht */
export const stapel = (r: number, f: number, rot = 0): Piece[] => [['crate', r, f, rot + 0.1, 1.1, 2], ['crate', r + 1.25, f + 0.15, rot - 0.12, 1, 3], ['crate', r + 0.5, f + 1.15, rot + 0.5, 0.85, 1]];
/** Schlafplätze in einer Reihe */
export const matten = (n: number, r0: number, f0: number, r1: number, f1: number, rot = 0): Piece[] => reihe('straw_mat', n, r0, f0, r1, f1, rot, 0.42);

/** Kasimirs Spur. Fünf Lagerplätze an einer versandeten Straße, jeder größer als der davor. Licht: eine Laterne je Lager, und die nächste sieht man schon. */
export const TRAIL: SandLook = {
  land(c) { lake(c, { x: 88, z: 14 }, 13, SOLID.cliff, 2); lake(c, { x: 24, z: 48 }, 11, SOLID.cliff, 2); lake(c, { x: 108, z: 66 }, 9, SOLID.ruin, 2); },
  rooms: {
    // Das eigene Zelt steht noch, der Karren ist gepackt
    S: raum('Zelt am Rand der Dünen', {
      umriss: [[-2, -1, 11, 8.4, 0, 'rund'], [3, 2, 9, 6, -0.2, 'rund']],
      floor: [[G.path, -3, -3, 5, 3.4, 1.2, 0, 'rund'], [G.slab, 6, 1, 5, 2, 1.2, -0.2]],
      tall: [['dune_tent', -7.8, -5, 0.4, 1.1, 0], ['dead_palm', 4, -7.4, 0.4, 1.3, 0], ['brass_lamp', 8.2, -4.2, 0, 1.1, 0], ['brass_lamp', 4.4, 7.4, 0, 1.1, 0]],
      set: [['cart', -8.8, 1.8, 0.9, 1, 1], ['campfire', -2.2, -7, 0, 0.9, 1], ['fur_rug', -4.4, -6.2, 0.3, 0.95, 1020], ['urn', -9.6, -2.6, 0, 1.2], ['urn', -9.8, -1.6, 0, 0.9], ['crate', -6.8, 4.4, 0.4, 1, 2], ['sand_drift', -2, 7.6, 0, 1.1, 0], ['banner_torn', 0.6, -7.8, 0.1]],
    }),
    // Felle am Rand, in der Mitte der Kessel. Der Eintopf ist noch warm
    A: raum('Das Suppenlager', {
      umriss: [[0, -2, 13, 9, 0, 'rund'], [4, 5, 8, 6, 0.2, 'rund']],
      riss: [[SOLID.ruin, 6.6, 8.6, 3.6, 1.3, 0.35, -0.2]],
      mark: [-2.8, -6.2],
      floor: [[G.path, 0, -5.4, 8, 3.6, 1.2, 0, 'rund'], [G.dirt, 0.4, -5.4, 2.6, 1.8, 0.5, 0, 'rund'], [G.path, -4.4, 6, 5.4, 2.4, 1, 0, 'rund']],
      tall: [['tent', 5, -6.8, -0.2, 1.3, 1], ['banner', 1.6, -8, 0.1, 1.15, 0], ['brass_lamp', 8.8, -4, 0, 1.15, 0]],
      set: [['campfire', 0.6, -5.2, 0, 1.1, 0], ['long_table', -6.6, -8.2, 0.3, 1, 0], ['log', -1, -3.6, 0.3, 0.7, 0], ['log', 2.6, -3.8, -0.4, 0.7, 0], ['urn', 2.2, -6, 0, 1.2], ['barrel', 8.6, -5.6, 0, 1, 0], ['fur_rug', -8.4, 4.4, 0.4, 0.95, 1020], ['fur_rug', -5.8, 5, 0.1, 0.95, 1020], ['fur_rug', -3.2, 5.4, -0.2, 0.95, 1020], ['fur_rug', -6.8, 7.2, 0.3, 0.95, 1020], ['fur_rug', -4, 7.6, 0, 0.95, 1020], ['weapon_rack', -9.8, 1.6, 1.3, 1], ['brass_lamp', -1.4, 7, 0.6, 1, 2], ['sacks', 2.6, 6.8, 0.3], ['bones', 5.2, 6.2, 0.5, 1.2]],
    }, { stones: 2 }),
    // Hier fiel ihnen das erste Lasttier um. Zwei Wagen gab die Düne nicht mehr her
    B: raum('Kamm der verwehten Karren', {
      umriss: [[0, -1, 11.4, 6.4, -0.2, 'rund'], [2, 4, 6, 6, 0, 'rund']],
      riss: [[SOLID.forest, -9.4, -6, 3.4, 1.4, 0.35, -0.3, 'rund']],
      floor: [[G.slab, 0, 0, 8, 1.8, 1.6, 0.1], [G.dirt, 3, -5, 4, 2.4, 1, 0, 'rund']],
      tall: [['giant_ribs', 3.2, -7.2, 0.4, 0.95, 0]],
      set: [['cart', -5, -4.6, 0.8, 1.15, 0], ['sand_drift', -8, -3.4, 0, 1.2, 0], ['banner_torn', -2, -6.6, 0.2], ['cart', -7.8, 4.8, 0.5, 1.1, 1], ['crate', -4.8, 5.4, 0.4, 1, 2], ['bones', 7.4, -4, 1, 1.4], ['sand_drift', 4.6, 7.8, 0, 1.2, 2]],
    }, { stones: 2 }),
    // Nur wer vom Weg abkam, kennt die zwei Palmen
    K: raum('Der vergessene Rastplatz', {
      umriss: [[0, 0, 8.4, 6.4, 0.3, 'rund'], [-3, 2, 5, 5, 0, 'rund']],
      floor: [[G.dirt, 1, 1.6, 4.4, 3, 1, 0, 'rund'], [G.path, -5, 1, 3, 2.4, 0.8, 0, 'rund']],
      tall: [['dune_tent', -5.8, 1.2, 0.9, 1, 2], ['dead_palm', -7, -3, 2, 1.3, 0], ['dead_palm', 6.8, 0.6, 4, 1.3, 0]],
      set: [['campfire', -1.6, 4.4, 0, 0.9, 1], ['urn', 0.8, 5.4, 0, 1.2], ['log', 3.6, 4.6, -0.6, 0.8, 0], ['urn', -7.4, 3.6, 0, 1.1]],
    }),
    // Das Segel eines Schiffs, das hier nie gefahren ist. Darunter war Platz für alle Lampen
    C: raum('Lager unter dem Segel', {
      umriss: [[-1, -1, 13, 8.6, 0.15, 'rund'], [3, 5, 7, 7, 0, 'rund']],
      riss: [[SOLID.forest, 11, 7, 4.6, 2.6, 0.35, 0, 'rund']],
      mark: [7, 1.4],
      floor: [[G.wood, 4.6, -5.4, 4.4, 2.4, 0.4], [G.path, 5, 0, 4.4, 3.4, 1, 0, 'rund'], [G.slab, -6, 1, 5, 2, 1.6, -0.5]],
      tall: [['mast', 4, -4, 0.15, 1.1, 0], ['sail_tent', 8.6, -4.8, -0.5, 1.15, 0], ['sail_tent', -0.6, -7, 0.3, 1.05, 1]],
      set: [...stapel(4.8, -5.8, -0.2), ['crate', 1.8, -5, 0.2, 1, 3], ['brass_lamp', 1.8, -3.4, 0, 1, 2], ['brass_lamp', 5.6, -2.6, 0.8, 0.9, 2], ['weapon_rack', -8.4, 2, 1.1, 1], ['fur_rug', -7.6, 4.8, 0.4, 0.95, 1020], ['fur_rug', -5, 5.6, 0.1, 0.95, 1020], ['fur_rug', -6.6, 7.4, 0.3, 0.95, 1020], ['campfire', 4.8, 6.4, 0, 0.9, 1], ['log', 6.8, 5.8, 0.6, 0.7, 0]],
    }, { stones: 2 }),
    // Zwei Felswände, ein Turm, und jeder, der durchwill, muss darunter vorbei
    D: raum('Der Hohlweg der Späher', {
      umriss: [[0, 0, 7.4, 9.6, -0.35, 'rund'], [4, -3, 6, 5, 0, 'rund']],
      riss: [[SOLID.cliff, 8.4, 5.6, 2.6, 2.4, 0.35, 0.3, 'rund'], [SOLID.cliff, -8.4, -4.4, 2, 3, 0.35, 0.3, 'rund']],
      floor: [[G.slab, -1, 0, 2.4, 9, 1.4, -0.35], [G.path, 4.6, -3.4, 3.4, 2.6, 0.8, 0, 'rund']],
      tall: [['tower_ruin', 4.8, -5, -0.3, 0.78, 1], ['banner', 1.6, -5, 0.1, 1.1, 0]],
      set: [['fence', 2.6, 5, -0.3, 1, 0], ['fence', 5, 4, -0.5, 1, 1], ['weapon_rack', 7.4, -1.4, -1.1, 1], ['campfire', 4.2, -0.6, 0, 0.85, 1], ['barrel', 6.6, 1.4, 0, 1, 3], ['bones', 1.6, 7.6, 0.8, 1.2], ['rock_large', -5.4, -2.4, 0.2, 0.7, 1]],
    }, { stones: 2 }),
    // Sein eigenes Zelt. Auf dem Tisch liegen die Namen aller Lampenmacher
    E: raum('Kasimirs letztes Lager', {
      umriss: [[0, 0, 13.6, 11, 0, 'rund'], [-4, -3, 10, 9, 0.4, 'rund']],
      riss: [[SOLID.void, -13, 4, 4, 5, 0.35, 0, 'rund']],
      mark: [2.6, 4.4],
      floor: [[G.path, 0, 0, 7, 6, 1.2, 0, 'rund'], [G.wood, -3, -3.4, 4, 3, 0.3, 0.1]],
      tall: [['tent', -3, -4, 0.2, 1.3, 1], ['banner', 0.2, -4.8, 0.1, 1.15, 0], ['banner', -6, -2, 0.3, 1.15, 1], ['torch', -0.6, -2.8, 0, 1.2]],
      set: [['drafting_table', 1.8, -5.4, -0.2, 1, 0], ['fur_rug', -2.4, -0.8, 0.1, 1, 1020], ['weapon_rack', -5.4, 1.6, 1.2, 1], ['campfire', -3, 4.4, 0, 1, 0], ['log', -5, 4, 1.3, 0.7, 0], ['log', -2.4, 6.2, 0.2, 0.7, 0], ['book_pile', 4.6, 4, 0.4, 0.8, 1020], ['urn', 1, 6.4, 0, 1.1], ['crate', 4.4, 6.2, 0.4, 1, 2]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['brass_lamp', 3.2, 0, 0, 1.1, 0], ['pillar_broken', -3.4, 0.4, 0.2, 1]], ['A', 'B', 0.4, ['obelisk', 3.8, 0, 0.2, 1.1, 0], ['bones', -3.2, 0.6]], ['A', 'B', 0.85, ['cart', -4, 0, 0.7, 1, 0], ['sand_drift', -5, 0.8, 0, 1]],
    ['B', 'C', 0.5, ['brass_lamp', -3.2, 0, 0, 1.1, 0], ['dead_palm', 3.8, 0.4, 0.4, 1.3, 0]], ['C', 'D', 0.5, ['fence', 3.4, 0, Q, 1, 0], ['banner', -3.6, 0, 0, 1]], ['D', 'E', 0.45, ['skull_pile', 3.3, 0], ['banner', -3.3, 0, 0, 1], ['banner', 3.3, 1.6, 0, 1]],
  ),
};

/** Die Lampenmacher. Ein gemauertes Viertel, Hof an Hof, jeder mit einem Schritt der Arbeit: abladen, füllen, blasen, lagern, zählen, verkaufen. Licht: Öfen, dann Glas, dann das offene Tor. */
export const LAMPERS: SandLook = {
  base: SOLID.ruin, route: 'ortho', bare: true,
  land(c, p) { c.tint(sdBox(64, 92, 24, 34, 0), { x: 64, z: 92 }, 44, SOLID.wall); lake(c, { x: 64, z: 92 }, 13, SOLID.ruin, 1); for (const r of p.rooms) c.tint(sdBox(r.x, r.z, r.r + 4, r.r + 4, 0), r, r.r * 1.5 + 6, SOLID.wall); },
  shape: { _: square(0.98, 0.98, 0.1), S: square(1, 0.9, 0.3), B: square(1.1, 0.86, 0.1), D: square(0.9, 1.08, 0.1) },
  rooms: {
    // Das erste Regal steht schon vor dem Bogen: Hier wird Glas gemacht
    S: raum('Das Tor des Viertels', {
      view: 'karte',
      floor: [[G.slab, 0, 0, 9, 8, 0.8], [G.tile, 0, -5, 2, 6, 0.2], [G.sand, 5, 5, 5, 4, 1.4, 0, 'rund']],
      tall: [['glass_orbs', -7.4, -3, 0.785, 1.2, 0], ['brass_lamp', -3.2, -8, 0, 1.2, 0], ['brass_lamp', 3.4, -7, 0, 1.2, 0]],
      set: [['cart', -8.4, 2.4, 0.9, 1.1, 0], ['urn', -4.4, 6.4, 0, 1.2], ['urn', -5.4, 6.8, 0, 1], ['crate', 7.6, -4.8, 0.1, 1, 3], ['crate', 8, -3.2, 0.3, 0.9, 2], ['urn', -5.6, -6.6, 0, 1.3], ['sand_drift', 5, 6.4, 0, 1.3, 0]],
      more(_s, x) { arch(x, 8.4, 1.4); },
    }),
    // Ein Kran hebt keine Kisten mehr, sondern einen Käfig
    A: raum('Hof mit dem Ladekran', {
      view: 'karte', mark: [-5, 2],
      floor: [[G.slab, 0, 0, 12, 12, 0.4], [G.wood, -7.4, 0, 4, 5.4, 0.1], [G.tile, 0, 0, 1.8, 12, 0.4], [G.dirt, 7, 5, 3.6, 4, 1.2, 0, 'rund']],
      tall: [['crane', -6.4, -2.8, 0.5, 1.2, 0], ['gearwork', -10.4, 4.4, Q, 1, 0]],
      set: [...stapel(-6.4, 7.4), ['crate', -9.6, 8.6, 0.1, 1, 2], ['crate', 5.4, -7.6, 0.1, 1.1, 2], ['crate', 6.8, -7.5, 0, 1.1, 3], ['crate', 6, -6.2, 0.3, 1, 1], ['chain_link', 8.4, -1.4, -Q, 0.75, 1], ['cart', 6, 6, 0.7, 1.1, 1], ['barrel', 8.6, 7.6, 0, 1, 0], ['sacks', -9.4, 0.4, 0.8], ['urn', 4.6, 2.6, 0, 1.2]],
    }, { crank: false, stones: 2 }),
    // Lampe neben Lampe an der langen Wand, gegenüber das Öl dafür
    B: raum('Gasse der Öllampen', {
      view: 'karte',
      riss: [[SOLID.void, 6.8, 6, 3, 1.7, 0.35, 0.785, 'rund']],
      floor: [[G.slab, 0, 0, 10, 8, 0.4], [G.path, 4.4, -5, 5, 2.2, 0.5], [G.tile, 3, 0, 8, 1.6, 0.3], [G.dirt, -6, 1, 3, 4, 0.8, 0, 'rund']],
      tall: [['brass_lamp', 1.6, -6.4, 0, 1.2, 0], ['brass_lamp', 4, -6.6, 0, 1.35, 1], ['brass_lamp', 6.4, -6.4, 0, 1.2, 0], ['cask', -7.4, 0.6, Q, 1, 0], ['cloth_line', -4, -5.2, 0.4, 1, 1]],
      set: [['table', 3.4, -4.4, 0.05, 1, 1], ['brass_lamp', 5.4, -4.2, 0, 1, 2], ['urn', -6.6, 4, 0, 1.4], ['urn', -5.6, 4.8, 0, 1.2], ['urn', -7, 5.4, 0, 1], ['urn', -4.6, 3.4, 0, 1.3], ['crate', 8.4, -5, 0.2, 1, 3], ['barrel', -8.8, -3, 0, 1, 0]],
    }, { stones: 2 }),
    // Zwei Glasöfen und ein Meiler; der große brennt seit Kasimir Tag und Nacht
    C: raum('Der Hof der Glasöfen', {
      view: 'karte', mark: [-0.6, -4.8],
      riss: [[SOLID.void, 5.4, 8.4, 4, 1.7, 0.35, 0, 'rund']],
      floor: [[G.stone, 0, 0, 12, 12, 0.3], [G.dirt, -1, -5.4, 8, 4, 1, 0, 'rund'], [G.slab, 0, 0.6, 12, 1.7, 0.4]],
      tall: [['glass_kiln', 4.4, -7, -0.2, 1.2, 0], ['glass_kiln', -4.6, -6, 0.5, 0.9, 1], ['charcoal_kiln', -7, 7, 1.2, 0.9, 0], ['wind_stone', 7.4, 7.6, 0, 1.05], ['wind_stone', 0.4, 9.4, 0, 1.05]],
      set: [['firewood', -8.4, -4.4, Q, 1, 0], ['glass_orbs', 9.6, -4.4, -Q, 1, 0], ['glass_orbs', -4, 5.4, 0.4, 1, 1], ['barrel', 7.6, -8.6, 0, 1, 0], ['cage', -9.4, 4, 0.8, 0.9, 0], ['urn', -5.4, -9, 0, 1.2]],
    }, { stones: 2 }),
    // Fünf Regale voller Gläser. Am letzten steht: nur für Kasimir
    D: raum('Das Glaslager', {
      view: 'karte',
      floor: [[G.tile, 0, 0, 9, 11, 0.2], [G.wood, 6.4, -1, 2.4, 9, 0.1], [G.slab, -3, 4, 4, 4, 1, 0, 'rund']],
      tall: [...[-8, -4.8, -1.6].map((f, i): Piece => ['glass_orbs', 7.8, f, -Q, 1.15, i === 1 ? 1 : 0]), ['glass_orbs', -2.6, -9, 0, 1.2, 0], ['glass_orbs', 1, -9, 0, 1.2, 0], ['pillar', -7.4, -6.6, 0, 1, 0]],
      set: [['crate', 5.6, 4.4, 0.1, 1, 2], ['crate', 6.9, 4.4, 0, 1, 3], ['crate', 6.2, 5.6, 0.3, 0.9, 1], ['urn', 4.8, -5.4, 0, 1], ['sand_drift', -6, 6.6, 0, 1.2, 1], ['brass_lamp', -6.6, -3.6, 0, 1.1, 0]],
    }, { stones: 2 }),
    // Ein langer Tisch und eine Wand voller Bücher: Der Aufseher zählt jedes Glas zweimal
    E: raum('Die Zählstube des Aufsehers', {
      view: 'karte', mark: [-4.8, -4.8],
      riss: [[SOLID.ruin, -4, 8.4, 3.4, 1.2, 0.35]],
      floor: [[G.slab, 0, 0, 12, 12, 0.4], [G.tile, 0, 0, 6.4, 6.4, 0.1, 0.785], [G.wood, 7.4, -6.8, 4.4, 4, 0.1]],
      tall: [['archive_shelf', 4.4, -9.4, 0, 1.1, 1], ['archive_shelf', 7.4, -9.4, 0, 1.1, 0], ['archive_shelf', 10.4, -6.6, -Q, 1.1, 2], ['banner', 10.6, -3.6, -Q, 1.2, 0]],
      set: [['long_table', 6.8, -5.6, 0, 1.1, 1], ['lectern', 4, -6, 0.4, 1.1, 0], ['glass_orbs', 9.6, 4, -Q, 1, 0], ['chain_pillar', -8.6, -5, 0.785, 0.95, 0], ['crate', 7.6, 7.6, 0.1, 1, 3], ['book_pile', 9, -2, 0.5, 0.8, 1020], ['urn', 4, 8.6, 0, 1.2]],
    }, { stones: 2 }),
    // Hinter dem Tor ist wieder Wüste. Davor verkaufte man die Lampen, die man dort braucht
    X: raum('Der Platz vor dem Osttor', {
      view: 'karte',
      riss: [[SOLID.void, 0, 10.4, 3.4, 1.6, 0.35, 0.3, 'rund']],
      floor: [[G.slab, 0, 0, 13, 11, 0.8], [G.tile, -1, -1, 5.4, 5.4, 0.2, 0, 'rund'], [G.path, -8, 4.4, 3.4, 4.4, 0.8]],
      tall: [['gatehouse', -6.8, -4.2, 0.785, 0.8, 0], ['dune_tent', -9, 5, Q, 1.1, 1], ['obelisk', 2, -9.4, 0.2, 1, 2]],
      set: [['table', -6.2, 3.6, Q, 1, 1], ['table', -6.2, 6.6, Q, 1, 0], ['brass_lamp', -4.6, 8.6, 0, 1.1, 0], ['urn', -4.4, 5.4, 0, 1.1], ['brass_lamp', -1.6, -6.6, 0, 1.2, 0], ['brass_lamp', -7.6, 0.2, 0, 1.2, 0], ['crate', 6.2, 5.6, 0.2, 1, 2], ['cart', 3.4, 8.2, 0.4, 1, 1], ['sundial', 1.4, 3.6, 0, 1.2, 1]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['brass_lamp', 3.1, 0, 0, 1.1, 0], ['urn', -3.2, 0, 0, 1.3], ['urn', -3.2, 1, 0, 1]], ['A', 'B', 0.3, ['crate', 3.3, 0, 0.1, 1.1, 2], ['crate', 3.3, 1.3, 0, 1, 3]], ['A', 'B', 0.75, ['brass_lamp', -3.1, 0, 0, 1.1, 1]],
    ['B', 'C', 0.5, ['pillar', 3.4, 0, 0, 1, 0], ['pillar', -3.4, 0, 0, 1, 0]], ['C', 'D', 0.5, ['firewood', 3.5, 0, Q, 0.9], ['brass_lamp', -3.1, 0, 0, 1.1, 0]], ['D', 'E', 0.35, ['glass_orbs', 3.6, 0, -Q, 0.9, 1], ['barrel', -3.2, 0, 0, 1, 0]], ['D', 'E', 0.75, ['banner', 3.2, 0, 0], ['banner', -3.2, 0, 0]],
    ['E', 'X', 0.5, ['brass_lamp', 3.1, 0, 0, 1.1, 0], ['brass_lamp', -3.1, 0, 0, 1.1, 1]],
  ),
};

/** Die drei großen Spiegel. Runde Plattformen, dazwischen alles, was beim Bauen und beim Vergessen liegen blieb. Licht: Jeder Platz sieht den Turm. */
export const MIRRORS: SandLook = {
  land(c) { lake(c, { x: 94, z: 108 }, 12, SOLID.cliff, 2); lake(c, { x: 60, z: 40 }, 12, SOLID.cliff, 2); lake(c, { x: 128, z: 100 }, 10, SOLID.ruin, 2); },
  shape: { A: bowl(SOLID.ruin, 2.4), C: bowl(SOLID.wall, 1.6), E: bowl(SOLID.wall, 2.6) },
  rooms: {
    // Die Treppe führte einmal zu einem Tempel. Oben ist jetzt nur Himmel
    S: raum('Die ausgetretene Treppe', {
      umriss: [[0, 0, 9.4, 7.4, 0, 'rund'], [-3, -4, 5, 5, 0.4]],
      floor: [[G.slab, -2, -2, 5.4, 5.4, 0.8, 0.4], [G.tile, 0, 1, 3, 3, 0.3, 0.4]],
      tall: [['stairs', 4.6, -7.4, -0.2, 1.5, 0], ['pillar', 8.4, -5.8, 0, 1.1, 0], ['brass_lamp', 0.8, -8, 0, 1.2, 0]],
      set: [['pillar_broken', -8, 2.6, 0.4, 1.1, 1], ['statue_broken', 8, 1.8, -0.7, 1, 1], ['sand_drift', -6.4, 5.6, 0, 1.3, 0], ['rubble', 3, 7.6, 0.2, 0.9], ['urn', 7.6, -3.4, 0, 1.2]],
    }),
    // Rund um den Spiegel steht noch das Gerüst, von dem hundert Jahre niemand mehr stieg
    A: raum('Platz des ersten Spiegels', {
      riss: [[SOLID.void, -9.6, 5, 3.4, 3, 0.35, 0, 'rund']],
      floor: [[G.slab, 0, 0, 11.4, 11.4, 0.6, 0, 'rund'], [G.tile, 0, -5, 3.6, 3, 0.1, 0, 'rund'], [G.wood, 6.6, -6, 2.6, 2, 0.2, 0.3], [G.sand, 6, 7, 5, 3, 1.6, 0, 'rund']],
      tall: [['prop_beam', 5.8, -5, -0.3, 1.3, 0], ['obelisk', -7.6, -4.6, 0.3, 1.2, 0]],
      set: [['crate', 4.4, -6.6, 0.3, 1, 2], ['barrel', 8.2, -4.4, 0, 1, 0], ['urn', -5.4, -3.2, 0, 1.2], ['pillar_broken', -4.4, 8.4, 0.6, 1.1, 0], ['blind_mirror', 9.6, 1.4, -0.9, 1.1, 2], ['log', 3.6, -4, 0.3, 0.8, 0]],
    }, { crank: false, mark: sunSpot, stones: 2 }),
    // Hier zerschlug jemand, was er nicht tragen konnte
    B: raum('Gasse der zerbrochenen Linsen', {
      umriss: [[0, 0, 7, 10, -0.2, 'rund'], [4, -2, 6, 5, 0.3, 'rund']],
      riss: [[SOLID.forest, -6.6, 5, 2.6, 2, 0.35, 0, 'rund']],
      floor: [[G.slab, 0, 0, 3, 9.4, 1.2, -0.25], [G.tile, 5, -3.4, 2.8, 2.4, 0.4, 0.3]],
      tall: [['statue', -3.6, -4.8, 0.4, 1.5, 2], ['blind_mirror', 1, -7, 0, 1.4, 1], ['blind_mirror', -6, -0.8, 0.9, 1.2, 0]],
      set: [['blind_mirror', -5, 3.4, 1.2, 1.2, 2], ['blind_mirror', 6.4, 1.6, -1.2, 1.2, 2], ['rubble', -3.4, 5.2, 0.3], ['urn', -4.8, 1.2, 0, 1.2], ['pillar_broken', 0.6, 8.4, 0.4, 1, 0]],
    }, { stones: 2 }),
    // Zwei Säulenreihen führten das Auge genau auf den Spiegel zu
    C: raum('Platz des zweiten Spiegels', {
      riss: [[SOLID.cliff, 1, 9.6, 4.4, 1.4, 0.35, 0, 'rund']],
      floor: [[G.slab, 0, 0, 12.4, 12.4, 0.5, 0, 'rund'], [G.tile, 0, -5, 2.6, 6, 0.1], [G.stone, 0, 0, 5.4, 5.4, 0.2, 0, 'rund'], [G.tile, 0, 0, 3.6, 3.6, 0.1, 0, 'rund']],
      tall: [['pillar', -5.4, -4.4, 0, 1.15, 0], ['pillar', -6, -8, 0, 1.15, 1], ['pillar', 5.4, -4.4, 0, 1.15, 0], ['pillar', 6, -8, 0, 1.15, 2], ['statue', -9.4, -4.4, 0.8, 1.4, 1]],
      set: [['pillar_broken', -5, 7.4, 0.2, 1.1, 0], ['gearwork', 10.6, -2, -1.2, 0.9, 1], ['urn', 8.4, -5, 0, 1.4], ['brass_lamp', -3.4, 8, 0, 1.2, 0], ['urn', -11, 0.6, 0, 1.3], ['pillar_broken', 9.6, 6.4, 1, 1.1, 1]],
    }, { mark: sunSpot, stones: 2 }),
    // Die Zeichnung für den vierten Spiegel hängt noch am Tisch
    D: raum('Die Werkstatt im Sand', {
      umriss: [[0, -1, 9.8, 7.8, 0.1, 'rund'], [0, 4, 8, 5, -0.2, 'rund']],
      riss: [[SOLID.void, 1, 8.6, 4.6, 1.6, 0.35, 0, 'rund']],
      floor: [[G.wood, -1, 1.8, 7, 2.6, 0.2, -0.05], [G.slab, 5, -1, 3.4, 3, 1, 0, 'rund'], [G.dirt, -7, 0, 2.4, 2.4, 0.8, 0, 'rund']],
      tall: [['gearwork', -7.6, 0.4, 0.8, 1.05, 1], ['drafting_table', -3, 4.4, 0.4, 1.2, 0], ['prop_beam', 8, -0.4, -0.8, 1.2, 2]],
      set: [['glass_orbs', 7.6, 3.8, -1, 0.9, 0], ['blind_mirror', 4, 4.6, -0.6, 1.2, 1], ['crate', -6.4, 3.8, 0.3, 1, 2], ['brass_lamp', -2.6, -6.2, 0, 1.1, 0], ['urn', -4.6, -6.4, 0, 1.2]],
    }, { stones: 2 }),
    // Der Riese hielt den Spiegel einst selbst. Jetzt sitzt er daneben und wartet
    E: raum('Platz des dritten Spiegels', {
      mark: [4.4, -5.4],
      floor: [[G.slab, 0, 0, 13.4, 13.4, 0.5, 0, 'rund'], [G.stone, 0, 0, 7.6, 7.6, 0.1, 0, 'rund'], [G.tile, 0, 0, 4.4, 4.4, 0.1, 0, 'rund'], [G.sand, -9, 7, 4.4, 3.4, 1.4, 0, 'rund']],
      tall: [['statue_giant', -7.4, -5.6, 0.4, 0.85, 0], ['pillar', -2, -8, 0, 1.1, 0], ['pillar', 3.4, -8, 0, 1.1, 2]],
      set: [['urn', -3.6, -6, 0, 1.4], ['urn', 5, -7, 0, 1.4], ['pillar_broken', 9.4, 5, 0.4, 1.1, 0], ['urn', 8, 7, 0, 1.2], ['rubble', 3.6, 9, 0.3], ['brass_lamp', -11, -1.4, 0, 1.2, 0]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['blind_mirror', 3.4, 0, -1.2, 1.1, 0], ['pillar_broken', -3.3, 0.4, 0.2, 1]], ['A', 'B', 0.35, ['wall_ruin', 3.7, 0, Q, 0.8, 0], ['urn', -3.1, 0, 0, 1.2]], ['A', 'B', 0.75, ['blind_mirror', -3.4, 0, 1.2, 1.1, 1], ['rubble', 3.3, 0.6]],
    ['B', 'C', 0.5, ['brass_lamp', 3.1, 0, 0, 1.1, 0], ['wall_ruin', -3.7, 0, Q, 0.8, 0]], ['C', 'D', 0.5, ['blind_mirror', 3.4, 0, -1.2, 1.1, 2], ['crate', -3.2, 0, 0.2, 1, 2]], ['D', 'E', 0.35, ['obelisk', 3.6, 0, 0.1, 0.9, 1], ['urn', -3.1, 0, 0, 1.2]], ['D', 'E', 0.75, ['pillar', 3.4, 0, 0, 1, 0], ['pillar', -3.4, 0, 0, 1, 0]],
  ),
};
