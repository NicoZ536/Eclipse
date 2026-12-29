/**
 * Freie Fahrt im Nebelmeer: der Vorrat an Orten je Insel, aus dem der Startwert zieht (regions/free_kit). Die meisten stammen aus den Karten der Aufträge, die übrigen gibt es nur hier.
 * Jeder Ort bringt Umriss und Boden mit. Kurzschrift und Bildmaße: regions/wasser_kit.
 */
import type { IsleId, PropKind } from '../../../../contracts/ids';
import type { RoomType } from '../../../../contracts/sim';
import { exact } from '../../../../core/exact';
import { BACK } from '../canvas';
import type { Piece, Pool } from '../regions/free_kit';
import { FREE } from '../regions/mistsea_free';
import { G, SOLID, blob, bowl, court, spot, square, type Shape } from '../regions/mistsea_kit';
import { STORY } from '../regions/mistsea_story';
import type { RoomModule } from '../regions/types';

export interface Berth { form: Shape; floor: number }
const FORMS = new WeakMap<RoomModule, Berth>();
/** Umriss und Boden eines Orts; ohne Angabe eine unregelmäßige Fläche */ export const formOf = (m: RoomModule | undefined, floor: number): Berth => (m && FORMS.get(m)) ?? { form: blob(1.4), floor };
const own = (m: RoomModule, form: Shape, floor: number): RoomModule => { FORMS.set(m, { form, floor }); return m; };

/** Orte, die es nur auf der großen Fahrt gibt */
const ALONE: Record<string, RoomModule> = {
  // Heringsholm
  stand: own(spot('Stand am Pfahlhaus', 'Wo 0 0 6 5|So 6 -3 2.4 2', '~stilt_hut -3 7 .1 .85|sail_tent 4 5 -.3|@fish -6 2|barrel 6 2|lantern 0 4.6'), blob(1), G.grass),
  graves: own(spot('Gedenkplatz der Seeleute', 'Po 0 0 5 4|So -6 -2 2 2.4', 'figurehead 0 6 0 1.7|candles -2 5|candles 2 5|gravestone -5 4 .3|gravestone 5 4 -.3|anchor 6.4 1 -.4 1.3|garden_bench -6 1 .9'), blob(1.4), G.grass),
  yard: own(spot('Bootswerft im Schilf', 'Wo 0 0 8 6|B 7.4 -1 2.8 3', 'boat -5 5 .4 1.4|~boat 7.4 -1 .2 1.1|woodpile 1 6.6 0 1.2|crane 5 5.6 -.4 1.1|@arms -7.4 0|reeds -8 -3|mooring 4 -3'), square(1, 1, 0.3), G.grass),
  meadow: own(spot('Wiese hinter den Häusern', 'Do 0 0 5 4|So 7 -2 3 2.6', '~stilt_hut -5 7 .2 .95|laundry 1 6.4 0|laundry 4.4 6 -.1|hen 3 3|hen 5 1|haystack -7.4 1 0 1.1|fence 8 3 1.2|flower_bed -3 5|reeds 8 -2'), blob(1.8, 1.1, 0.9), G.grass),
  creels: own(spot('Platz der leeren Netze', 'Do 0 0 7 5|So 6.6 -3 4 2.6|W -5 6 4 2', '~boat_wreck 6 4.6 .4 1.3|~stilt_hut -4 7.4 0 .95|@fish 1 6.6|net_rack -7.4 1.6 .7 1.3|buoy -6 -2 0 .9|nets 7.6 1 -.7|kelp 7 -3'), blob(1.4), G.grass),
  // Glockenriff
  circle: own(spot('Steinkreis der Lotsen', 'To 0 0 5 5', 'rune_stone -5.4 4 .5 1.5|monolith 0 6.6 0 1.3|rune_stone 5.4 4 -.5 1.5|rune_stone -7 0 .9 1.3|rune_stone 7 0 -.9 1.3|brazier 2.6 6'), blob(1), G.stone),
  chapel: own(spot('Kapelle der Lotsen', 'To 0 0 5 4|So -6 -2 2 2.6', '~arch_broken 0 6.6 0 1.1|bell_frame -5 4 .3 1.1|@altar 3 5|coral -6 -2 0 1.5|lantern 6 1'), blob(1.4), G.stone),
  gulls: own(spot('Nester der Sturmmöwen', 'Do 0 0 6 4|So -7 -3 3 2.4|Vo 7.6 0 2.8 3', 'sea_stack -4.6 6 0 1.6|sea_stack 4 7 0 1.2|bones -2 5|bones 1 5.4 1|driftwood -7 1 .8|rock_large 7 5 0 .9|bones 5 -4'), bowl(SOLID.cliff, 2), G.stone),
  surf: own(spot('Brandung am Rückgrat', 'So 0 -3 9 3|Bo 7.6 2 2.8 3|Do -4 4 4 2.4', '~ship_stern -3 8.2 .1 .8|sea_stack 5 7 0 1.4|~coral 7.6 2 0 2|kelp -6 -3|kelp 2 -4|@reef -8 2|shells 4 -2'), blob(2.2), G.stone),
  clams: own(spot('Muschelbank', 'Ho 0 0 9 7|So 7 -3 3.4 3|So -7 3 3 2.4', '@clams -4 6|giant_clam 5.4 5.4 -.3 2|giant_clam -7.6 3 .5 1.5|shells 6 -2 0 1.5|shells -5 -4 0 1.5|coral 8.4 1 0 1.8|kelp -7 1'), blob(1.8), G.stone),
  // Vor Gesches großem Schlag schützen nur Felsen (ai/bosses/fog_ringer): Mindestens vier stehen immer, auch wenn ein Weg einen verdrängt
  bells: own({ ...spot('Gesches Glockenplatz', 'To 0 0 11 9|Pr 0 0 7.6 6.4|Vo -10.4 5 2.6 2.6', ''), dress: (x) => {
    const { c, room: r } = x, D = Math.SQRT1_2, put = (kind: PropKind, rt: number, up: number, scale: number, turn = 0) => c.prop(kind, r.x + (rt - up) * D, r.z + (-rt - up) * D, { rot: BACK + Math.PI + turn, scale, tall: true }); let n = 0;
    const rock = (rt: number, up: number) => { if (n >= 5) return; const q = put('sea_stack', rt, up, 1.05, rt); if (q) { n++; (c.held ??= new Set()).add(q); } };
    for (const [rt, up] of [[-7.4, 1.6], [7.4, 1.6], [-5.4, -5], [5.4, -5], [-5, 6], [5, 6], [-8, -2], [8, -2], [0, -7.4], [0, 7]] as const) rock(rt, up);
    for (let i = 0; i < 36 && n < 5; i++) { const a = i * 2.4, d = 6.2 + (i % 4) * 0.8; rock(exact.sin(a) * d, exact.cos(a) * d); }
    if (!put('bell_tower', -1, 10, 1.2)) put('bell_frame', 8.6, 5, 1.4, -0.4); put('bell_frame', 3.4, 8.4, 1.1, -0.2); put('lantern', -3, 8, 1); put('rune_stone', -8, 5, 1.2, 0.4); put('bell_rope', 9.4, -0.4, 1);
  } }, blob(1.2), G.stone),
  // Wrackstrand
  planks: own(spot('Altar aus Planken', 'Wo 0 0 5 4', 'altar 0 5.4 0 1.4|mast -4 6 .2 1|figurehead 4.4 5 -.3 1.3|candles -2 4.4|candles 2.2 4.4|driftwood -6 0 .8'), blob(1.6), G.sand),
  hull: own(spot('Unter dem umgedrehten Rumpf', 'Wo 0 0 6 5', 'ship_rib -5 4 .3 1.2|ship_rib -5.6 1.6 .3 1.1|ship_rib 5 4 -.3 1.2|ship_rib 5.6 1.6 -.3 1.1|~ship_stern 0 8 0 .8|lantern 0 5|sacks -2.4 5'), court(1, 0.95, 0.3), G.sand),
  masts: own(spot('Mastenwald', 'So 5 -3 5 2.6|Do -3 2 5 3', 'mast -6.4 5 .3 1.5|mast -2 7 0 1.3|mast 3 6.4 -.1 1.5|mast 7 3.6 -.4 1.2|chain_link -7 0 .4|driftwood 6 -2 .5|sail_tent -8 2 .9|@wreck 7 0'), blob(1.8), G.sand),
  // Er sägt die Schiffe klein, eines nach dem anderen, und das größte hebt er sich auf
  harm: own(spot('Harms Abwrackplatz', 'Do 0 0 11 9|S 9 -4 3 3|Wo 0 7 6 2.4|Bo -9 -2 2.8 3', '~ship_stern -3 10 .1 1.1|crane 7 6.4 -.4 1.2|woodpile -8 5 .4 1.2|woodpile -3 7 .1|ship_rib 10 2 -.4 1.3|ship_rib 9 -.6 -.4 1.1|~ship_rib -9 -1 .4 1.2|anchor -6 -5 .4 1.4|weapon_rack 2.4 7.4|chain_link 6 -5 .5'), blob(1.4), G.sand),
  // Runas Wacht
  fleet: own(spot('Gräber der Flotte', 'Po 0 0 6 5|Vo -8 -1 2.8 3', 'figurehead 0 6.6 0 1.8|gravestone -5.4 5 .3 1.3|gravestone -3 6 .1 1.3|gravestone 3 6 -.1 1.3|gravestone 5.4 5 -.3 1.3|~chain_pillar -8 2.4 0 1.2|candles -1.6 5|candles 1.6 5|banner_torn 7.6 2 -.5 1.3'), blob(1.8), G.dirt),
  powder: own(spot('Pulverdeck', 'S 0 -7 8 1.4|B 8 1 2.8 3', '~ship_stern -2 8 0 .85|barrel -6 5|barrel -5 6|barrel -7 4|barrel 3 6|barrel 4.2 5.4|cask 6 4.6 -.4 1.2|@arms -8 0|~buoy 8 1|chain_link 5 -3 .5'), square(1, 0.95, 0.3), G.wood),
  charts: own(spot('Runas Kartenraum', 'T 0 0 3 3', 'drafting_table -3 5 .1|archive_shelf 1 6 0 1.1|telescope 4.6 4.4 -.4 1.1|lectern -5.4 2.6 .5|book_pile 5.4 1|lantern -1 5'), square(1, 1, 0.25), G.wood),
  galley: own(spot('Bordküche', 'T 0 5 3 1.6', 'hearth 0 6 0 1.2|table -4 4 .3|barrel 3 5|barrel 4.2 4.4|sacks 5 2.4|bunk -6 0 1.2|lantern 2 6'), square(1, 1, 0.25), G.wood),
  purse: own(spot('Zahlmeisterei', 'D 0 0 2.6 2.6', '~gatehouse 0 8.4 0 .6|cage -4.4 4 .2 1.2|@cargo 3.6 4.6|table -5.6 1 .9|lantern 1 5'), square(1, 1, 0.3), G.wood),
  sails: own(spot('Segelkammer', 'S -5 -2 2 2', 'mast -4 5 .2 1.1|mast 4 5.4 -.2 1.1|sail_tent 0 5.6 0 1.1|sacks -5.6 2|sacks 5.6 2 .6|chain_link 5 -1'), blob(1), G.wood),
  // Küste
  pier: spot('Steg an der Küste', 'W 0 0 14 5|Eo -5 5 3 2', '~stilt_hut 4.6 6.6 -.2 .9|net_rack -5 5 .3 1.3|@fish -6 1|lantern -1.6 5|lantern 6 -2|barrel 6 2|garden_bench 0 6|nets -4 -3 .6'),
};
const ALL = { ...FREE, ...STORY };
/** Zieht den Ort `Karte.Zeichen` aus den Karten der Aufträge; Bauart ist die Karte */
const p = (list: string): Piece[] => list.split(' ').map((s) => {
  const [id, k] = s.split('.') as [string, string?], look = ALL[`sea_${id}`]; if (!k) { const m = ALONE[id]; if (!m) throw new Error(`Ort fehlt: ${s}`); return { m, kin: id }; }
  const m = look?.rooms[k]; if (!m) throw new Error(`Ort fehlt: ${s}`); return { m: own(m, look.shape?.[k] ?? blob(1.4), look.floor ?? G.grass), kin: id };
});
const pool = (start: string, fight: string, key: string, sides: Partial<Record<RoomType, string>>, camp = ''): Pool => ({ chief: true, start: p(start), fight: p(fight), key: key ? p(key) : [], camp: camp ? p(camp) : [], secret: [], sides: Object.fromEntries(Object.entries(sides).map(([t, l]) => [t, p(l)])) });

export const PIER = ALONE.pier!;
export const POOLS: Record<IsleId, Pool> = {
  holm: pool('net.S families.S dill.S pilot.S', 'yard meadow creels net.B net.C families.A families.C dill.A dill.C dill.E pilot.X bottles.E', 'net.E', { merchant: 'stand', event: 'dill.B families.E bottles.S', treasure: 'net.K bottles.K', shrine: 'graves' }),
  reef: pool('lures.S bells.S beacon.S', 'gulls surf bells.A bells.C lures.A lures.C lures.E nephews.A nephews.C dark.A dark.C crab.E pilot.A pilot.E beacon.C clams', 'bells', { event: 'nephews.B crab.K', puzzle: 'circle', treasure: 'crab.D dark.B', shrine: 'chapel beacon.K' }),
  wrecks: pool('keel.S hearts.S amber.S', 'masts keel.A keel.C keel.E hearts.A hearts.C hearts.E amber.A amber.C bottles.A bottles.C pilot.C', 'harm', { treasure: 'hearts.K amber.B keel.D keel.B', event: 'bells.D hull', shrine: 'planks' }),
  watch: pool('runa.S', 'fleet powder runa.A runa.B', '', { event: 'charts galley', treasure: 'purse sails' }, 'runa.C'),
};
/** Was eine Insel überragt, wenn das Wahrzeichen eines Orts einem Weg weichen musste */
export const CROWNS: Record<IsleId, readonly (readonly [PropKind, number])[]> = {
  holm: [['net_rack', 1.6], ['mast', 1.3], ['stilt_hut', 0.8], ['sail_tent', 1.2]], reef: [['sea_stack', 1.4], ['crystal_blue', 2.2], ['bell_frame', 1.3], ['coral', 2.6]],
  wrecks: [['ship_rib', 1.4], ['mast', 1.3], ['figurehead', 1.7], ['anchor', 2]], watch: [['mast', 1.3], ['figurehead', 1.7], ['chain_pillar', 1.5]],
};
/** Kleines am Ufer rundum */
export const RIMS: Record<IsleId, readonly (PropKind | null)[]> = { holm: ['reeds', 'rock', null, 'barrel', 'reeds', 'fence', null], reef: ['rock', 'kelp', null, 'rock_large', 'shells', null], wrecks: ['driftwood', null, 'rock', 'shells', 'barrel', null], watch: ['mooring', 'barrel', null, 'rock', 'crate', null] };
