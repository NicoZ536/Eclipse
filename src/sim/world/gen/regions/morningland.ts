/** Das Land im Morgen (docs/MORGENLAND.md): ein Tal im Osten, in dem es zuerst hell wird. Unten Felder und Bleiche, dann das Dorf, oben das Sommerhaus von Karhaz mit seinem Garten. */
import '../sections/morninglandPlans';
import { dist } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, sdEllipse, type MapCanvas } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { calm } from './ashlands_scenes';
import { acre, arenaLight, clearCovers, cloths, fourCloths, homes, panes, walled, wayCloth, yard } from './morningland_light';
import { FREE } from './morningland_free';
import { vale, type Prepare } from './morningland_kit';
import { MORE_FIGHTS, MORE_KEYS, MORE_SIDES } from './morningland_rooms';
import * as S from './morningland_scenes';
import * as T from './morningland_scenes2';
import { STORY } from './morningland_story';
import { edge, focus, landmass, lining, lowFront, place, scatter, type Focus } from './shared';
import type { RegionGen, RoomModule } from './types';
import { brook, crossings, pool } from './woods_scenes';
import { FORMEN } from './morningland_formen';
import { geformt } from './orte_kit';

const G = GROUND, HEDGE = SOLID.forest;
/** Was `land` festlegt und spätere Schritte brauchen */
interface Memo { plan: Plan; water: Uint8Array; ways: Map<GenLink, T.Way>; lit: Set<GenLink>; nook: number }
const memo = new WeakMap<MapCanvas, Memo>();
/** Saal oder ummauerter Hof mit `p` Läden an den Wänden und `n` Tüchern auf der Fläche */
const hall = (x: RoomCtx, ground: number, p: number, n: number, cut = 0.3, fill: number = SOLID.wall) => { const y = yard(x, ground, { cut, fill }); if (p) panes(x, y, p); cloths(x, n); };
const garden = (x: RoomCtx, n: number, ground: number = G.grass, cut = 0.3) => hall(x, ground, 0, n, cut, HEDGE);
/** Reihen laufen quer zum Weg, nach einem Ausgang ausgerichtet */
const lay = (x: RoomCtx) => x.exits[0]! + Math.PI / 2;
const rim = (x: RoomCtx, kinds: Parameters<typeof S.row>[1], n = 13, scale = 1, margin = 0.7) => lining(x, n, margin, (s, i) => S.row(s, kinds, i, scale));

const fights: RoomModule[] = [
  // ---- Felder
  {
    // Das Korn ist reif, aber niemand erntet es: Bei Dunkelheit sieht keiner die Sense.
    name: 'Das reife Weizenfeld', zone: [0, 0.6], shape: (x) => { acre(x, lay(x)); cloths(x, 3); }, dress: (x) => { place(x, 3.6, S.emptyStake); S.wheat(x, lay(x)); rim(x, ['fence', null, 'bush'], 9); },
  },
  { name: 'Stoppelfeld mit Garben', zone: [0, 0.6], shape: (x) => { acre(x, lay(x)); cloths(x, 3); }, dress: (x) => { place(x, 3.8, S.sheaves, S.harvestCart, S.sheaves); S.wheat(x, lay(x), 0.95, 0.3); rim(x, ['haystack', null, 'fence', null], 10, 0.7, 1); } },
  { name: 'Vesperplatz der Schnitter', zone: [0, 0.6], shape: (x) => { x.mid().paint(5, G.dirt, 2); cloths(x, 3); }, dress: (x) => { place(x, 3.8, S.vesper, S.harvestCart, S.sheaves); rim(x, ['apple_tree', 'fence', null, 'bush'], 11, 1, 1); } },
  { name: 'Wendels Schafweide', zone: [0, 0.7], shape: (x) => cloths(x, 3), dress: (x) => { place(x, 4, S.fold); place(x, 3.4, S.shepherd, S.fold); rim(x, ['fence', 'bush', 'fence', 'rock'], 14, 1, 0.8); } },
  {
    // Zweihundert Laken. Albrecht lässt jede Nacht so viele waschen, wie am Tag heruntergerissen werden.
    name: 'Die große Bleiche', zone: [0, 0.65], shape: (x) => cloths(x, 4), dress: (x) => { place(x, 3.6, S.tubs); S.lines(x, lay(x)); rim(x, ['bush', null, 'crate', null, 'barrel'], 11); },
  },
  { name: 'Waschplatz am Mühlbach', zone: [0, 0.7], shape: (x) => { pool(x, x.spots[0]!, 4.6, 0.6); cloths(x, 3); }, dress: (x) => { place(x, 4.4, S.jetty); place(x, 3.8, S.tubs, S.drying); rim(x, ['reeds', 'bush', 'rock', null], 12); } },
  { name: 'Mühle am Bach', zone: [0, 0.75], shape: (x) => { x.mid().paint(5.4, G.dirt, 2); homes(x, [2], S.doorstep); if (x.spots.length > 1) pool(x, x.spots[1]!, 3.4, 0.4); cloths(x, 2); }, dress: (x) => { place(x, 3.6, S.millYard, S.jetty, S.harvestCart); rim(x, ['fence', 'flour_sacks', null, 'bush'], 11, 0.9); } },
  // ---- Obstwiesen
  {
    // Die Schaukel bewegt sich noch, wenn der Wind von Osten kommt.
    name: 'Linns Schaukel', shape: (x) => { x.mid().paint(5, G.moss, 2); cloths(x, 3); }, dress: (x) => { place(x, 3.8, S.linnsSwing); place(x, 3.6, S.picking); S.orchard(x, lay(x), 0.72); rim(x, ['flower_bed', null, 'bush'], 10, 0.9); },
  },
  { name: 'Obstwiese in der Ernte', zone: [0, 0.8], shape: (x) => cloths(x, 3), dress: (x) => { place(x, 3.8, S.picking, S.vesper); S.orchard(x, lay(x), 0.66); rim(x, ['crate', 'fence', null, 'bush'], 10); } },
  { name: 'Hof der Mosterei', zone: [0.1, 0.8], shape: (x) => { x.mid().paint(5.6, G.stone, 1.8); homes(x, [1], S.doorstep); cloths(x, 2); }, dress: (x) => { place(x, 3.8, S.press, S.picking, S.press); rim(x, ['barrel', 'apple_tree', null, 'fence'], 11); } },
  {
    // Der Imker pflegt seine Körbe, obwohl er nicht mehr weiß, wem sie gehören.
    name: 'Garten der Bienenkörbe', shape: (x) => { x.mid().paint(5, G.moss, 2); cloths(x, 3); }, dress: (x) => { place(x, 3.6, S.hives, S.beds, S.hives); rim(x, ['flower_bed', 'apple_tree', 'flower_bed', 'fence'], 13, 0.9); },
  },
  // ---- Dorf
  { name: 'Dorfanger am Brunnen', core: 1.4, zone: [0.2, 0.85], shape: (x) => { x.mid().paint(6, G.stone, 1.6); homes(x, [2, 1], S.doorstep); cloths(x, 1); }, dress: (x) => { x.mid(BACK + Math.PI).put('well', 0, 0, 0, { tall: true }); place(x, 3.4, S.stalls, S.kitchenGarden); rim(x, ['fence', 'lantern', 'flower_bed', null], 11); } },
  { name: 'Straße der geschlossenen Läden', zone: [0.2, 0.85], shape: (x) => { x.mid().paint(6, G.path, 2); homes(x, [2, 1], S.doorstep); cloths(x, 1); }, dress: (x) => { place(x, 3.6, S.wellPlace, S.kitchenGarden, S.stalls); rim(x, ['fence', null, 'barrel', 'flower_bed'], 11); } },
  {
    // Sechs Teller, Brot und Honig. Albrecht deckt jeden Morgen und wartet, dass Linn herunterkommt.
    name: 'Der gedeckte Frühstückstisch', zone: [0.3, 1], shape: (x) => hall(x, G.stone, 2, 2, 0.4), dress: (x) => { place(x, 3.8, S.breakfast, S.wellPlace, S.breakfast); rim(x, ['flower_bed', 'urn', null, 'garden_bench'], 12, 0.95); },
  },
  {
    // Wer sich erinnert hat, legt sich hier ins Stroh. Darum hat Mechthild die Fenster verhängt.
    name: 'Scheune der Schlafenden', zone: [0.15, 0.9], shape: (x) => hall(x, G.wood, 3, 1, 0.16), dress: (x) => { place(x, 3.6, S.sleepers, S.sheaves, S.sleepers); rim(x, ['haystack', 'pillar', null, 'crate', 'pillar'], 13, 0.75); },
  },
  { name: 'Wiese der Schlafenden', shape: (x) => { x.mid().paint(5, G.moss, 2.4); cloths(x, 4); }, dress: (x) => { place(x, 3.6, S.sleepers, S.sleepers, S.shepherd); rim(x, ['flower_bed', 'bush', 'apple_tree', null], 12); } },
  { name: 'Friedhof der neuen Namen', zone: [0.2, 1], shape: (x) => garden(x, 3, G.grass, 0.4), dress: (x) => { place(x, 3.8, S.names, T.farewell, S.names); rim(x, ['gravestone', 'flower_bed', null, 'bush'], 13, 0.9); } },
  {
    // Von hier aus hat Reesa mit sieben Jahren den letzten Sonnenaufgang gesehen.
    name: 'Reesas Hügel', shape: (x) => { x.mid().paint(5.4, G.moss, 2); cloths(x, 3); }, dress: (x) => { S.lookout(x); place(x, 3.4, S.shepherd, S.sleepers); rim(x, ['rock', 'flower_bed', 'bush', null], 12); },
  },
  { name: 'Schule unter freiem Himmel', zone: [0.2, 0.9], shape: (x) => { x.mid().paint(5.6, G.dirt, 2); homes(x, [2], S.doorstep); cloths(x, 2); }, dress: (x) => { place(x, 3.8, S.school, S.wellPlace, S.beds); rim(x, ['fence', 'bush', 'fence', 'urn'], 12); } },
  { name: 'Festplatz des Erntefests', zone: [0.1, 0.85], shape: (x) => { x.mid().paint(6, G.dirt, 2.4); cloths(x, 4); }, dress: (x) => { place(x, 3.8, S.feastTable, S.stalls, S.feastTable); rim(x, ['banner', 'haystack', null, 'barrel'], 12, 0.8); } },
  // ---- Garten des Sommerhauses
  { name: 'Rosengarten des Sommerhauses', zone: [0.5, 1], shape: (x) => { garden(x, 3, G.path); }, dress: (x) => { place(x, 3.6, T.bower, S.beds, T.monument); rim(x, ['flower_bed', 'urn', 'flower_bed', 'bush'], 16, 0.95); } },
  { name: 'Hof der Gewächshäuser', zone: [0.45, 1], shape: (x) => hall(x, G.tile, 2, 2, 0.24), dress: (x) => { place(x, 3.8, T.glasshouse, S.beds, T.glasshouse); rim(x, ['urn', 'flower_bed', null, 'barrel'], 13, 0.9); } },
  { name: 'Ententeich im Park', zone: [0.4, 1], shape: (x) => { pool(x, x.spots[0]!, 5, 0.4); cloths(x, 3); }, dress: (x) => { place(x, 4.6, S.jetty); place(x, 3.6, T.bower, T.monument); rim(x, ['reeds', 'bush', 'flower_bed', 'garden_bench'], 13); } },
  {
    // Hier hat Albrecht die Wagen eingeteilt. An der Wand hängt noch der Haken für das Geschirr des Schlittens.
    name: 'Kutschhof', zone: [0.4, 1], shape: (x) => hall(x, G.stone, 2, 2, 0.2), dress: (x) => { place(x, 3.8, T.coaches, S.harvestCart, T.pantry); rim(x, ['barrel', 'crate', null, 'lantern', 'fence'], 12); },
  },
  { name: 'Musikplatz im Park', zone: [0.45, 1], shape: (x) => { garden(x, 4, G.grass, 0.5); x.mid().paint(5.4, G.tile, 0.8); }, dress: (x) => { place(x, 3.8, T.bandstand, S.beds, T.bower); rim(x, ['garden_bench', 'flower_bed', 'lantern', 'bush'], 13, 0.95); } },
  ...MORE_FIGHTS,
];

/** Jeder Siegelraum öffnet eines der beiden Gartentore. */
const keys: RoomModule[] = [
  { name: 'Kapelle der letzten Nacht', shape: (x) => hall(x, G.tile, 2, 2, 0.34), dress: (x) => { T.gardenGate(x); place(x, 3.6, T.altar); place(x, 3.8, T.pews, T.farewell, T.pews); rim(x, ['pillar', 'candles', null, 'pillar', 'flower_bed'], 15, 0.95); } },
  { name: 'Gesindeküche des Sommerhauses', shape: (x) => hall(x, G.tile, 2, 2, 0.2), dress: (x) => { T.gardenGate(x); place(x, 4, T.kitchen); place(x, 3.8, T.staffTable, T.pantry, T.linen); rim(x, ['barrel', null, 'urn', 'crate'], 14); } },
  { name: 'Garten der großen Sonnenuhr', core: 2.6, shape: (x) => { garden(x, 4, G.grass, 0.5); x.mid().paint(6, G.stone, 0.8); x.mid().paint(3.4, G.tile, 0.4); }, dress: (x) => { T.gardenGate(x); x.mid(BACK + Math.PI).put('sundial', 0, 0, 0, { scale: 2.6, tall: true }); place(x, 3.4, T.monument, T.bower, S.beds); rim(x, ['flower_bed', 'urn', 'flower_bed', 'garden_bench'], 16, 0.9); } },
  { name: 'Färberhof der Tuchmacher', shape: (x) => hall(x, G.stone, 2, 2, 0.24), dress: (x) => { T.gardenGate(x); place(x, 3.8, T.vats, T.weaving, T.vats, S.drying); rim(x, ['barrel', 'crate', null, 'urn'], 14); } },
  { name: 'Dorfplatz vor dem Gartentor', shape: (x) => { x.mid().paint(7, G.stone, 1.4); homes(x, [1, 1], S.doorstep); cloths(x, 2); }, dress: (x) => { T.gardenGate(x); place(x, 3.8, S.wellPlace, S.stalls, S.bakery); rim(x, ['barrel', 'fence', 'barrel', null], 14); } },
  ...MORE_KEYS,
];

/** Was hinter einem Raum aufragt, dessen Szenen keinen Blickfang haben */
const TREE: Focus = { kind: 'apple_tree', size: 0.6, scale: 1.6 }, HOME: Focus = { kind: 'farmhouse', size: 3.2, scale: 0.9 }, KING: Focus = { kind: 'statue', size: 0.8, scale: 1.6 };
const built = (c: MapCanvas, r: { x: number; z: number; r: number }) => c.props.some((q) => q.kind === 'farmhouse' && dist(q.x, q.z, r.x, r.z) < r.r + 5);
const loom = (c: MapCanvas, r: GenRoom): Focus => (built(c, r) || r.slot === 'camp' ? TREE : r.depth > 0.75 ? KING : r.depth > 0.25 ? HOME : TREE);
const wood = (x: RoomCtx) => { yard(x, G.wood, { cut: 0.2 }); }, green = (x: RoomCtx) => { x.mid().paint(3.6, G.moss, 1.4); }, earth = (x: RoomCtx) => { x.mid().paint(4, G.dirt, 1.6); }, paved = (x: RoomCtx) => { yard(x, G.stone, { cut: 0.4 }); };

export const morningland: RegionGen = {
  glow: ['#ffcf7a', '#9cc0ee'],
  route: 'organic', base: SOLID.forest, ground: G.grass, gate: 'portcullis', fights, keys,
  land(c, p) {
    // Sanfte Hügel zwischen den Höfen, der Mühlbach läuft quer durchs Tal
    landmass(c, SOLID.cliff, 40, 0.74, 61); const water = brook(c, p); memo.set(c, { plan: p, water, ways: T.castWays(c, p), lit: new Set(), nook: c.rng.int(0, 5) }); calm(c);
  },
  room(c, r, x) {
    if (r.slot === 'boss') { c.tint(sdCircle(r.x, r.z, r.r + 7), r, r.r + 10, HEDGE, 1.2); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.tile, 0, r.id + 1); return; }
    if (r.slot === 'secret') { wood(x); return; }
    const a = c.rng.range(0, 3); c.carve(sdEllipse(r.x, r.z, r.r * 1.07, r.r * c.rng.range(0.94, 1.02), a), r, r.r + 4, G.grass, r.r > 9 ? 1.5 : 1, r.id + 1);
  },
  link(c, l) {
    const m = memo.get(c)!; c.carvePath(l.pts, l.width / 2 + 0.6, G.grass, 1);
    // Zwischen den Höfen öffnet sich das Land: Der Weg bekommt breite Ränder, an den Toren bleibt er schmal
    const wide = l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r + 7 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r + 7); if (l.kind !== 'secret' && wide.length > 2) c.carvePath(wide, l.width / 2 + 3, m.ways.get(l)?.name === 'Weg durchs Korn' ? G.field : G.grass, 1.6);
    c.keepPath(l.pts, l.kind === 'main' ? 2.3 : l.kind === 'side' ? 2 : 1.2); c.paintPath(l.trail, l.kind === 'main' ? 1.5 : l.kind === 'side' ? 1 : 0.4, l.kind === 'main' ? G.path : G.dirt, 0.7);
    if (l === m.plan.links[m.plan.links.length - 1]) crossings(c, m.plan, m.water);
  },
  start: { name: 'Der Hohlweg im Dunst', shape: (x) => x.mid().paint(5, G.moss, 1.8), dress: (x) => { place(x, 2.6, S.shepherd, S.sheaves); for (const e of x.exits) for (const k of [-0.42, 0.42]) x.at(e + k, x.room.r - 2).put('lantern', 0, 0); rim(x, ['fence', 'bush', 'rock', null], 12); } },
  camp: { name: 'Lagerplatz unter dem Apfelbaum', shape: (x) => { x.c.keep(sdCircle(x.room.x, x.room.z, 4.6), x.room, 6); earth(x); cloths(x, 1); }, dress: (x) => { place(x, 2.2, S.picking, S.shepherd); rim(x, ['apple_tree', 'bush', null, 'fence'], 11); } },
  secret: { name: 'Linns Versteck im Heu', dress: T.hayloft },
  boss: { name: 'Der Wintergarten', shape: (x) => { const rot = arenaLight(x); T.hallFloor(x, rot); }, dress: T.hallDress },
  mini: {
    // Jeden Tag ein neues Tuch, damit keiner von ihnen im Licht verschwindet. So hat Albrecht es ihr erklärt.
    name: 'Mechthilds Webhaus', boss: 'cloth_weaver', shape: (x) => { yard(x, G.wood, { cut: 0.3 }); fourCloths(x); },
    dress: (x) => { T.gardenGate(x); place(x, 1.5, T.weaving, T.finished, T.weaving); rim(x, ['loom', 'crate', 'urn', null, 'pillar'], 16, 0.8, 0.6); },
  },
  sides: {
    treasure: [
      { name: 'Apfelkeller', shape: (x) => { yard(x, G.stone, { cut: 0.24 }); }, dress: (x) => { place(x, 3, S.press, S.picking); rim(x, ['barrel', 'crate', null], 11); } },
      { name: 'Mehlkammer der Müllerin', shape: wood, dress: (x) => { place(x, 3, S.millYard, S.bakery); rim(x, ['flour_sacks', null, 'barrel'], 10, 0.8); } },
      { name: 'Leinenkammer', shape: wood, dress: (x) => { place(x, 3, T.linen, T.weaving); rim(x, ['crate', null, 'urn'], 10); } },
      { name: 'Heuwiese mit altem Karren', shape: earth, dress: (x) => { place(x, 3, S.harvestCart, S.sheaves); rim(x, ['fence', 'bush', null], 11); } },
      { name: 'Schuppen des Gärtners', shape: (x) => { yard(x, G.tile, { cut: 0.3, fill: HEDGE }); }, dress: (x) => { place(x, 3.2, T.glasshouse, S.kitchenGarden); rim(x, ['urn', 'flower_bed', 'bush'], 11, 0.9); } },
      ...MORE_SIDES.treasure,
    ],
    shrine: [
      { name: 'Bildstock am Feldrain', shape: green, dress: (x) => { place(x, 3, S.names, S.beds); rim(x, ['bush', 'flower_bed', null, 'apple_tree'], 12); } },
      { name: 'Andacht der Schnitter', shape: paved, dress: (x) => { place(x, 3.2, T.pews, S.sheaves); rim(x, ['candles', 'pillar', 'flower_bed'], 11, 0.9); } },
      { name: 'Quelle im Apfelgarten', shape: (x) => { green(x); if (x.spots[1] !== undefined) pool(x, x.spots[1], 2.8, -0.4); }, dress: (x) => { S.orchard(x, 0.6, 0.78); rim(x, ['reeds', 'bush', null, 'rock'], 11); } },
      ...MORE_SIDES.shrine,
    ],
    event: [
      { name: 'Garten hinter dem Haus', shape: earth, dress: (x) => { place(x, 3, S.kitchenGarden, S.drying); rim(x, ['fence', 'flower_bed', null], 11); } },
      { name: 'Wiese am Bach', shape: (x) => { if (x.spots[2] !== undefined) pool(x, x.spots[2], 2.6, -0.6); }, dress: (x) => { place(x, 3, S.hives); rim(x, ['reeds', 'bush', 'flower_bed', null], 12); } },
      { name: 'Alter Hof', shape: (x) => { x.mid().paint(4.6, G.stone, 1.6); }, dress: (x) => { place(x, 3, S.wellPlace, S.millYard); rim(x, ['fence', 'barrel', null, 'apple_tree'], 11); } },
      { name: 'Obstgarten am Hang', shape: green, dress: (x) => { place(x, 3, S.picking); S.orchard(x, 0.3, 0.8); rim(x, ['bush', null, 'fence'], 10); } },
      { name: 'Platz vor der Kapelle', shape: paved, dress: (x) => { place(x, 3.2, T.farewell, S.names); rim(x, ['pillar', 'flower_bed', 'candles', null], 11, 0.9); } },
      { name: 'Laube im Park', shape: (x) => { yard(x, G.grass, { cut: 0.44, fill: HEDGE }); }, dress: (x) => { place(x, 3.2, T.bower, S.beds); rim(x, ['flower_bed', 'bush', 'urn'], 12, 0.9); } },
    ],
    merchant: [
      { name: 'Marktplatz', shape: (x) => { x.mid().paint(5.4, G.stone, 1.4); }, dress: (x) => { place(x, 3, S.stalls, S.wellPlace); rim(x, ['barrel', 'lantern', 'crate', null], 11); } },
      { name: 'Rastplatz am Fuhrweg', shape: earth, dress: (x) => { place(x, 3, S.harvestCart, S.shepherd); rim(x, ['fence', 'bush', null], 11); } },
      { name: 'Backhaus', shape: (x) => { yard(x, G.tile, { cut: 0.3 }); }, dress: (x) => { place(x, 3.2, S.bakery, S.breakfast); rim(x, ['barrel', 'flour_sacks', null], 10, 0.85); } },
    ],
    puzzle: [
      { name: 'Hof der Turmuhr', shape: paved, dress: (x) => { place(x, 2.8, S.wellPlace); rim(x, ['pillar', 'urn', 'flower_bed'], 12, 0.95); } },
      { name: 'Tanzplatz der Dorfkinder', shape: (x) => { x.mid().paint(5.4, G.dirt, 1); }, dress: (x) => { place(x, 2.8, S.school); rim(x, ['banner', 'fence', 'bush'], 12); } },
      { name: 'Heckengarten', shape: (x) => { yard(x, G.moss, { cut: 0.5, fill: HEDGE }); }, dress: (x) => { place(x, 2.8, T.monument); rim(x, ['bush', 'flower_bed', 'bush', 'urn'], 14, 0.95); } },
      ...MORE_SIDES.puzzle,
    ],
  },
  wayside(s: Stage, l, i, side, half) {
    const { c } = s, m = memo.get(c)!; if (!m.lit.has(l)) { m.lit.add(l); const n = wayCloth(c, l); if (n) T.NOOKS[m.nook++ % T.NOOKS.length]!(n); }
    if (m.water[c.idx(s.x, s.z)]) return;
    if (l.kind === 'secret') { if (side > 0 === (i % 2 === 0)) s.put('straw_mat', side * (half + 0.1), 0, 0, { scale: 0.6 }); return; }
    // vor Sonnenaufgang haben die Diener an jedem Weg Laternen stehen lassen
    if (i % 5 === 1 && side > 0) s.put('lantern', side * (half + 0.35), 0.6);
    m.ways.get(l)?.dress(s, i, side, side * (half + 0.1));
  },
  finish(c, p) {
    T.tracks(c, p); T.meadows(c); focus(c, { ...p, rooms: p.rooms.filter((r) => !walled.has(r)) } /* Säle tragen ihre Mauern, dort gräbt nichts Nischen neben die Läden */, G.moss, (r) => loom(c, r)); lowFront(c);
    edge(c, 3, 0.26, ['bush', 'apple_tree', 'bush', 'stump'], { fill: [SOLID.forest], scale: [0.8, 1.15] }); edge(c, 3, 0.3, ['rock', 'rock_large', 'bush'], { fill: [SOLID.cliff], scale: [0.7, 1] }); edge(c, 2.4, 0.42, ['reeds'], { fill: [SOLID.water] });
    const still = (x: number, z: number) => p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * (r === p.boss ? 1.1 : 0.62)); scatter(c, 3, 0.3, 9, 23, ['fern', 'bush', 'fern'], (g, x, z) => (g === G.grass || g === G.moss) && !still(x, z), [0.5, 0.85]);
    clearCovers(c);
  },
};
// Je Auftrag ein eigenes Stück des Tals (gen/sections/morningland)
const prepare: Prepare = (c, p, water, ways) => { memo.set(c, { plan: p, water, ways, lit: new Set(), nook: c.rng.int(0, 5) }); };
morningland.sections = Object.fromEntries(Object.entries({ ...STORY, ...FREE }).map(([id, l]) => [`q_${id}`, vale({ ...l, rooms: geformt(l.rooms, FORMEN[id], ['reeds', 'reeds', 'rock']) }, morningland, prepare)]));
