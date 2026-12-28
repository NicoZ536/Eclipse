/**
 * Freie Expeditionen im Versunkenen Heiligtum: der Vorrat, aus dem der Startwert die Orte zieht (free_kit). Die meisten stammen aus den Karten der Aufträge, elf gibt es nur hier.
 * Kurzschrift und Bildmaße: wasser_kit.
 */
import type { RoomType } from '../../../../contracts/sim';
import type { Piece, Pool } from './free_kit';
import { F, G, disc, hem, join, minus, oval2, pane, round, yard, type OwnRoom, type Rim, type Shape } from './sanctum_own';
import { story } from './sanctum_places1';
import { FREE1 } from './sanctum_places2';
import { FREE2 } from './sanctum_places3';
import { FREE3 } from './sanctum_places4';
import { FREE4 } from './sanctum_places5';
import type { RoomModule } from './types';

const rampart = (gaps = 0.12, w = 2.4) => ({ fill: F.wall, w, gaps }), ruined = { fill: F.ruin, w: 2.4, gaps: 0.3 };
const own = (name: string, form: Shape, floor: number, soil: string, list: string, rim: (string | null)[], o: { wall?: Rim; rough?: number } = {}) => yard(name, form, floor, soil, list, { rough: o.rough ?? 0.3, rim: o.wall, dress: (x) => hem(x, 1, 4.2, rim as never, { keep: 0.65 }) });

/** Orte, die es nur in freien Expeditionen gibt */
const ALONE = {
  // Alle Gräber blicken zum selben König. Er blickt über sie hinweg.
  prayers: own('Becken der Stummen Beter', join(disc(12), pane(6, 5, 0, 9)), G.stone, 'T 0 0 2.4 10|Bo -7.6 .6 3 4|Bo 7.6 .6 3 4|To 0 8 4 2.4', '~statue -7.6 2 .3 2|~statue_giant 0 10 0 1|@graves -5 7|gravestone 4 6.6 -.2|gravestone 6 6 -.3|gravestone 7.6 7 -.4|candles -2 8|candles 2 8|~reeds -8.6 -2|~reeds 8 2|~statue_broken 7.6 0 -.3 1.7', ['reeds', 'urn', null, 'pillar_broken'], { wall: rampart(0.3) }),
  // Ein steinerner Reif zählt die Gezeiten. Zwei Stunden fehlen ihm.
  tidewheel: own('Das Gezeitenrad', disc(13), G.stone, 'Sr 0 0 11 7.6|T 0 9 1.4 3|T 9 0 3 1.4|T -9 0 3 1.4|Bc 0 0 3.2 3', '~obelisk 0 0 0 2|rune_stone -5.6 6 .3 1.5|rune_stone 5.6 6 -.3 1.5|gearwork 0 9.6 0 1.3|rune_stone -9.4 2 .6 1.3|rune_stone 9.4 2 -.6 1.3|@reef -8 -5|crystal_blue 7 -5 0 1.2', ['rune_stone', null, 'reeds', 'kelp', null], { wall: ruined }),
  // Die Reihen waren einmal vollständig. Die Köpfe nahm niemand mit.
  headless: own('Allee der Kopflosen Heiligen', join(pane(7.4, 13), disc(8, 0, -2)), G.moss, 'P 0 0 3 12|Tx 0 0 2 2|So -6 -3 2 2.6', '~statue_broken -5 8 .4 1.7|~statue_broken 5 8 -.4 1.7|statue_broken -5 4 .4 1.6|statue 5 4 -.4 1.5|statue_broken -5.4 0 .5 1.5|statue_broken 5.4 0 -.5 1.5|~statue 0 12 0 1.7|candles -3.4 6|candles 3.4 2|skull_pile 6 -4', ['vines', 'fern', null, 'rubble'], { wall: rampart(0.2) }),
  bells: own('Halle der Stillen Glocken', join(pane(12, 9), pane(5, 4, -8, -6), pane(4, 5, 7, 8)), G.stone, 'T 0 0 4 4|Bo 7.6 -1 2.8 3|W -6 5.6 4 2', '~bell_frame -5 7 0 1.6|bell_frame 6.6 7 -.3 1.2|bell_rope -1 7|chain_link -8 1 .4 .9|~chain_pillar 7.6 -1 0 1.3|crate -9 3 .3|candles 3 5|@ruin -8 -5', ['chain_pillar', null, 'vines', 'pillar_broken', null], { wall: rampart(0.1) }),
  // Zwischen den Säulen spiegelt sich der Himmel
  grove: own('Säulenwald im Flachwasser', join(oval2(14, 9), disc(8, -5, -3), disc(6, 7, 5)), G.shallow, 'P 0 0 3 9|Po 0 0 4|Po 7 6 3', '~pillar -4.6 7 0 1.7|pillar -7 5 0 1.5|pillar -9.4 2.4 0 1.6|pillar -6.4 1.6 0 1.4|~pillar 4 7.6 0 1.7|pillar 7 5.6 0 1.5|pillar 9.6 3 0 1.6|pillar_broken 7 0 0 1.4|pillar_broken -8 -3 0 1.4|crystal_blue 9 6.6 0 1.6|@reef 9 -3', ['reeds', 'reeds', null, 'pillar_broken'], { rough: 1.2 }),
  ferry: own('Kai der Letzten Fähre', join(pane(13, 7), pane(4, 5, -6, -7), pane(3, 4, 8, -7)), G.wood, 'P 0 5.6 12 1.6|B 1.4 -8 3 2.8', '~boat 1.4 -7.6 .3 1.2|crane -6.6 5.6 .4 1.2|~arch 3 7.6 0 1.4|@cargo -9 1|garden_bench 7 5 -.2|garden_bench 9.4 4.4 -.3|mooring -2 -4.6|mooring 5 -4.6|lantern 10 1|bell_rope 1 5.6', ['mooring', null, 'barrel', null, 'lantern'], { rough: 0 }),
  // Das Wasser fließt hinein, seit der erste Stein fiel. Voll wird er nicht.
  shaft: own('Der Bodenlose Schacht', disc(13.4), G.stone, 'Tr 0 0 6.6 4.4|So -9 3 2 3|So 9 -3 2 3|Vc 0 0 3.9 3.7', '~statue_giant -5 11 .2 1|~chain_pillar 5.6 9 0 1.8|chain_pillar 9.6 4 0 1.5|@ruin -9.4 -2|statue_broken 7 -6 -.4 1.4|candles -4 7|candles 3 7.4|skull_pile -8 6', ['chain_pillar', 'vines', null, 'rubble'], { wall: { fill: F.wall, w: 3, gaps: 0.02 } }),
  throne: own('Thronsaal der Flut', join(pane(11, 11.4), pane(6, 4, 0, 10)), G.tile, 'P 0 0 3 10|B -7.6 -1 2.8 4|B 7.6 -1 2.8 4|To 0 8.4 5 2.4', '~statue_giant 0 13 0 1.1|~altar 0 9.6 0 1.5|statue -6 7.6 .2 1.5|statue 6 7.6 -.2 1.5|brazier -3.6 7.6|brazier 3.6 7.6|~statue_broken -7.6 -1 .4 1.4|~coral 7.6 -1 0 1.6|banner -8.6 5|banner 8.6 5', ['pillar', null, 'banner_torn', 'pillar'], { wall: { fill: F.wall, w: 3, gaps: 0.02 }, rough: 0 }),
  waves: own('Kammer unter den Wellen', disc(7.4), G.shallow, 'Po 0 0 3|Mo 0 5 4 1.6', '~statue 0 6.6 0 1.5|crystal_blue -4.6 3 0 1.4|coral 4.6 3 1 1.4', ['coral', 'reeds', null], { wall: rampart(0.05) }),
  cache: own('Das vergessene Schleusenfach', pane(6.6, 6), G.wood, 'P 0 0 2.6', '~gearwork -2 5.4 0 1.1|cask 3 4.4 -.3|barrel 4.6 2|chain_link -4.6 1 .5 .8', ['barrel', null, 'crate'], { wall: rampart(0.02), rough: 0 }),
  grottolet: own('Grotte des letzten Tauchers', oval2(7.6, 6.6), G.dirt, 'So -3 -2 2 1.6|Po 0 0 2', '~giant_clam 0 5.6 0 1.6|anchor -4.4 2.6 .4|crystal_blue 4.6 2.6 0 1.4', ['rock', 'coral', null, 'shells'], { wall: { fill: F.cliff, w: 2.4, gaps: 0.05 }, rough: 1 }),
  waits: own('Brunnen der Stillen Runen', disc(9), G.moss, 'Po 0 0 6', '~statue 0 6.8 0 1.7|rune_stone -5.6 5 .4 1.4|rune_stone 5.6 5 -.4 1.4|rune_stone -7.4 0 .8 1.2|vines 7 -1', ['fern', 'rune_stone', null, 'candles'], { wall: ruined }),
  lampnook: own('Nische der Meereslampe', join(disc(8.4), pane(3.4, 3, 0, 8)), G.stone, 'To 0 0 3.6|So -6 -2 2 2.4', '~sun_gate 0 7.2 0 .9|brazier -4 6|brazier 4 6|coral -6.4 -1 0 1.4|garden_bench 6 2 -.8', ['candles', null, 'reeds'], { wall: rampart(0.15) }),
  sundry: own('Anleger der Trockenfüßigen', minus(pane(9.6, 7.6), pane(2.8, 3, 6.6, -6)), G.wood, 'P 0 0 3 6', '~sail_tent -4 6 .1 1.2|~stilt_hut 4 8 0 .85|@cargo -7 1|lantern 1 5|mooring 3 -5', ['barrel', null, 'mooring', 'crate'], { rough: 0 }),
} satisfies Record<string, OwnRoom>;

/** Zieht den Ort `Karte.Zeichen` aus den Karten der Aufträge; Bauart ist die Karte */
function pieces(arena: RoomModule) {
  const all = { ...story(arena), ...FREE1, ...FREE2, ...FREE3, ...FREE4 };
  return (list: string): Piece[] => list.split(' ').map((s) => { const [id, k] = s.split('.') as [string, string?]; if (!k) return { m: ALONE[id as keyof typeof ALONE], kin: id }; const m = all[`q_${id}`]?.rooms[k]; if (!m) throw new Error(`Ort fehlt: ${s}`); return { m, kin: id }; });
}
export function sanctumPool(arena: RoomModule): Pool {
  const p = pieces(arena), sides: Partial<Record<RoomType, Piece[]>> = {
    treasure: p('sanctum_altars.G sanctum_cook.G sanctum_copper.G cit_divers.E sanctum_organ.H sanctum_liar.G'), shrine: p('lampnook sanctum_stars.B sanctum_pilgrims.B'),
    event: p('ash_netman.A ash_corals.G sanctum_salt.G sanctum_shell.H ash_corals.K sanctum_blankets.G'), merchant: p('sundry ash_netman.C sanctum_ferryman.G'), puzzle: p('waits cit_divers.A sanctum_organ.G'),
  };
  return {
    start: p('sanctum_sluices.S ash_netman.S sanctum_pilgrims.S sanctum_copper.S sanctum_liar.S sanctum_wells.S sanctum_salt.S sanctum_painters.S'),
    fight: p('prayers tidewheel headless bells grove ferry sanctum_sluices.C sanctum_pearls.B sanctum_water.B sanctum_painters.A sanctum_painters.D sanctum_altars.A sanctum_altars.B sanctum_crystals.A sanctum_crystals.C sanctum_ferryman.A sanctum_ferryman.B sanctum_liar.C sanctum_copper.B sanctum_copper.C sanctum_blackwater.C ash_corals.A ash_corals.C ash_netman.B ash_netman.D cit_divers.B sanctum_wedding.B sanctum_organ.C sanctum_blankets.C sanctum_wells.B sanctum_cook.A sanctum_cook.C sanctum_stars.A'),
    key: p('shaft throne sanctum_altars.D sanctum_crystals.E sanctum_liar.D sanctum_pearls.E sanctum_water.E sanctum_cook.D'), camp: p('sanctum_pilgrims.D sanctum_wedding.C cit_divers.C sanctum_water.C'), secret: p('waves cache grottolet'), sides,
  };
}
