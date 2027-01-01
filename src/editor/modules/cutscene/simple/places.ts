/**
 * Wo ein neuer Film spielen kann: alle Schauplätze, in denen jemand stehen kann, und die leeren Bühnen.
 * Jeder Ort nennt die Einstellung, deren Kulisse er zeigt, und eine freie Fläche darin. Vorlagen rechnen in ihren Maßen: x nach rechts im Bild, z auf die Kamera zu.
 */
import type { LandPlace } from '../game';
import { type CutDoc, GROUNDS, type P3, STAGE } from '../../../../pack/shape/cutscenes';

export interface Place {
  id: string; name: string; about: string; group: 'set' | 'stage' | 'land';
  /** Kulisse: Einstellung `cut` des Films `film` */ film: string; cut: string; set: string; /** so weit ist die Kulisse in ihrem eigenen Ablauf (s) */ skip: number;
  /** Mitte der freien Fläche */ at: P3; /** Richtung zur Kamera (Grad, 0 = +z) */ turn: number;
  /** begehbar nach links und rechts, nach hinten (m) */ wide: number; deep: number;
  /** so weit darf die Kamera nach vorn und zur Seite (m) */ cam: number; side: number;
  /** Boden, wo er nicht eben ist: Höhe über `at` je Meter, Zeilen von hinten nach vorn, Mitte in der Mitte, oder als Rechnung */ floor?: number[][] | ((x: number, z: number) => number);
  /** Teile der Kulisse, die hier im Weg stehen */ without?: number[]; /** eigenes Gebiet und welche seiner Karten; null = gezeichnet */ land?: { id: string; map: number | null };
  /** passende Musik und Umgebung des Spiels, Schritte */ music: string; bed: string; step: string;
}
/** Gemessener Boden der unebenen Orte: Zentimeter über `at`, je Meter 9 × 9 Werte, von hinten nach vorn (node e2e/editor-film-f3.mjs boden) */
const CM: Record<string, string> = {
  road: '-4 -4 -4 -3 1 3 2 -8 -9|-4 -16 -3 3 1 -3 -1 -8 -8|0 -3 -1 -1 0 -1 0 -12 -8|6 -2 -3 1 0 1 1 -11 -2|5 -11 -2 1 0 0 -3 -9 3|0 -13 -5 -1 0 0 -4 -7 7|-4 -12 -4 -1 0 0 2 -7 0|-8 -7 -2 -2 -4 -2 -3 -12 15|-13 -8 -3 -5 -2 -1 -2 -3 1',
  glade: '-12 8 -6 -7 -3 -4 -5 0 21|-11 27 31 -5 0 2 -2 0 7|-16 -3 0 0 1 -1 0 -2 21|4 8 -3 0 0 1 2 -7 2|8 0 0 1 0 1 -1 -10 -9|11 7 -4 -4 -2 -2 -2 -13 -18|5 4 -8 -12 -7 -6 -9 -15 -18|-7 -1 -3 -14 -13 -10 -9 -10 -12|-14 3 9 3 -9 -13 -12 -12 -10',
  hill: '-51 -45 -40 -36 -35 -37 -41 -47 -52|-37 -30 -25 -21 -20 -21 -25 -30 -40|-28 -22 -15 -11 -9 -11 -14 -20 -31|-24 -18 -11 -6 -1 -4 -8 -15 -26|-24 -18 -10 -4 0 -3 -8 -14 -26|-25 -17 -11 -7 -2 -4 -8 -14 -26|-29 -16 -11 -8 -7 -8 -11 -16 -27|-35 -22 -17 -15 -15 -14 -17 -22 -33|-42 -31 -27 -25 -25 -23 -25 -29 -40',
  field: '-30 -20 -2 13 15 10 -2 -21 -30|-31 -21 -1 13 14 10 -4 -20 -31|-14 -7 9 18 19 19 5 -13 -25|10 18 18 21 19 22 15 -2 -12|22 24 19 17 18 17 14 8 -8|28 27 22 17 14 15 14 4 -1|25 19 20 14 14 9 11 3 -9|11 12 12 13 12 10 8 -4 -13|4 -3 5 7 9 8 0 -12 -21',
  pass: '36 17 17 22 16 17 19 21 26|17 13 8 10 11 13 10 12 30|18 3 3 11 7 6 4 5 23|14 5 5 3 3 3 2 -1 16|14 -1 1 1 5 2 2 -4 9|16 -4 1 0 -1 3 3 2 7|19 -2 -2 -2 3 -1 0 -1 12|17 0 -3 -3 -2 2 -2 -3 15|11 3 0 -2 0 -2 -4 -7 14',
  throne: '-12 -14 24 24 24 24 23 -1 -4|-20 -6 47 48 48 48 6 -1 6|-20 6 47 47 52 49 6 6 -19|-13 -9 -1 1 -1 -1 6 -13 -19|7 3 -2 -3 0 -3 -8 -14 -14|11 11 3 -10 -11 -9 -11 -9 -11|7 5 3 -6 -14 -13 -12 -13 -12|-7 -7 0 3 7 0 -11 -16 -18|-16 -8 -8 13 19 13 -9 -23 -24',
  deep: '26 6 -7 1 -4 -3 7 6 24|6 1 -6 -2 1 -2 0 5 2|-18 -14 -4 0 -1 1 -2 -12 -5|-20 -13 -1 0 1 0 0 -13 -20|-17 -13 -2 0 0 0 0 -12 -19|-1 -3 -1 -1 0 -1 -6 -14 -15|11 10 3 -7 -6 -6 -11 -9 -10|10 10 3 -8 -15 -14 -11 -11 -11|-1 -2 0 1 0 -6 -13 -15 -16',
  lamp: '13 13 13 2 -11 -4 2 -5 8|7 9 9 2 -7 -2 0 -2 -9|4 4 10 13 0 0 3 0 0|0 1 2 7 1 3 6 6 0|-7 -5 -3 1 -1 1 9 10 5|3 1 0 2 7 0 8 5 -2|7 7 5 4 1 3 5 -2 -7|0 4 9 2 1 -1 1 1 2|-12 0 13 6 -5 -5 -4 5 13',
  dark: '18 13 13 2 -11 -4 2 -5 -12|7 9 9 2 -7 -2 0 2 -9|4 4 4 12 0 0 18 0 3|0 1 2 0 1 3 6 6 0|-7 -5 -3 1 -1 1 9 10 5|3 1 0 2 7 0 8 5 -2|7 7 5 4 1 3 5 -2 -7|0 4 9 2 1 -1 1 1 2|-12 0 13 6 -5 -5 -4 5 13',
  yard: '-1 -6 -4 -4 -1 -1 4 4 33|3 -4 -3 0 -1 -1 4 5 1|-4 -8 -4 -1 0 -1 -1 0 -4|-7 -6 0 1 -4 1 -1 -8 -8|-7 -6 -2 -2 -4 -1 0 -6 -8|-2 0 0 1 -1 -1 -3 -6 -11|8 6 2 -2 -1 -1 -5 -5 -7|5 5 3 -3 -8 -6 -6 -7 -7|0 -4 -2 1 5 -3 -10 -13 -11',
};
const floorOf = (id: string): number[][] | undefined => CM[id]?.split('|').map((r) => r.split(' ').map((v) => Number(v) / 100));
/** Stufen der Großen Treppe: Kanten entlang z (m) */ const EDGES = [-2.65, -2.35, -1.85, -1.45, -1.05, -0.55, -0.15, 0.35, 0.75, 1.15], stairs = (_x: number, z: number) => Math.max(-0.47, 0.18 * (EDGES.filter((e) => e > z).length - 3));

type Extra = Partial<Pick<Place, 'floor' | 'without' | 'skip' | 'side'>>;
const set = (id: string, name: string, about: string, src: [film: string, cut: string, set: string], at: P3, turn: number, room: [wide: number, deep: number, cam: number], sound: [music: string, bed: string, step: string], more: Extra = {}): Place => ({ id, name, about, group: 'set', film: src[0], cut: src[1], set: src[2], skip: 2, at, turn, wide: room[0], deep: room[1], cam: room[2], side: room[0] + 2.5, music: sound[0], bed: sound[1], step: sound[2], ...(CM[id] ? { floor: floorOf(id) } : {}), ...more });

const SETS: Place[] = [
  set('court', 'Hof der Zuflucht', 'Nacht, am Lagerfeuer', ['k_woods', 'g1', 'court'], [0, 0, 4], 0, [3.2, 1.2, 6.5], ['hub', 'bed_hub', 'foot_stone']),
  set('road', 'Alte Straße', 'Nacht im Wald', ['kette', '8', 'road'], [0, 0.04, -1], 0, [3, 4, 6], ['woods', 'bed_woods', 'foot_stone']),
  set('b_woods', 'Waldrand', 'Heller Wald am Morgen', ['b_woods', 'b_woods_1', 'b_woods'], [0, 0, -4.2], 0, [2, 3, 5.5], ['woods', 'bed_woods', 'foot_grass']),
  set('glade', 'Lichtung', 'Tief im Wald, Nacht', ['kette', '6a', 'glade'], [0, 0, 1], 20, [3, 2, 5.5], ['woods', 'bed_woods', 'foot_grass'], { skip: 1.5 }),
  set('hill', 'Hügel', 'Kornfeld im Abendlicht', ['kette', '1b', 'hill'], [0, 3.41, 0], 180, [3.4, 2, 5], ['hub', 'bed_woods', 'foot_grass']),
  set('garden', 'Garten', 'Haus und Bank im Morgenlicht', ['m_close', 'm1', 'garden'], [0, 0, 2.4], 0, [3.6, 1, 6], ['morningland', 'bed_morningland', 'foot_grass']),
  set('b_citadel', 'Lager am Portal', 'Zelte unter Sternen', ['b_citadel', 'b_citadel_portal', 'b_citadel'], [40, 0, 1], 0, [3, 1.6, 6], ['hub', 'bed_hub', 'foot_stone']),
  set('j_open', 'Werkstatt am Jagdbrett', 'Schmiede der Zuflucht', ['j_open', 'j_open_end', 'j_open'], [0, 0, 1.8], 0, [2.8, 1, 5], ['hub', 'bed_hub', 'foot_stone']),
  set('h_kater', 'Hof bei Nacht', 'Gizmo sitzt auf dem Tisch', ['h_kater', 'h_kater_3', 'h_kater'], [-4.4, 0, -0.3], 0, [2.2, 1.2, 5], ['hub', 'bed_hub', 'foot_stone']),
  set('yard', 'Winterhof', 'Schnee vor alten Mauern', ['kette', '2a', 'yard'], [0, 0, 0.4], 0, [3.2, 2, 5], ['valtheris', 'bed_frostcrown', 'step_snow']),
  set('pass', 'Frostpass', 'Blick auf die Winterburg', ['f_close', 'p5', 'pass'], [0, 0.02, 6], 0, [2.6, 2, 6], ['frostcrown', 'bed_frostcrown', 'step_snow']),
  set('dunes', 'Dünen', 'Lampen in der Wüste', ['f_sands', 'l1', 'dunes'], [0, 0, 0.6], 0, [3.2, 1.6, 6], ['lightsands', 'bed_lightsands', 'foot_dirt']),
  set('gate', 'Tor', 'Ruinen von Valtheris', ['kette', '6b', 'gate'], [0.3, 0, 2.3], -12, [2.8, 0.7, 5], ['valtheris', 'bed_valtheris', 'foot_stone'], { skip: 1.5 }),
  set('b_valtheris', 'Königstor', 'Fackeln vor dem Gitter', ['b_valtheris', 'b_valtheris_4', 'b_valtheris'], [0, 0, -0.2], 0, [3, 1.2, 5], ['valtheris', 'bed_valtheris', 'foot_stone']),
  set('field', 'Nachtfeld', 'Alte Fahnen, kahle Bäume', ['kette', '5b', 'field'], [0, -0.1, -1], 0, [3, 2.6, 6], ['woods', 'bed_woods', 'foot_grass']),
  set('b_ashlands', 'Kinderzimmer', 'Fürst Karhaz’ altes Haus', ['b_ashlands', 'b_ashlands_zimmer', 'b_ashlands'], [0.3, 0, 0.3], 0, [1.5, 0.6, 3.05], ['ashlands', 'bed_undercity', 'foot_wood'], { side: 1.9 }),
  set('cellar', 'Keller', 'Offene Tür ins Licht', ['u_close', 'u3', 'cellar'], [0, 0, 3.4], 0, [2.4, 1.2, 5], ['undercity', 'bed_undercity', 'foot_stone'], { side: 3.6 }),
  set('forge', 'Schmiede', 'Vor der Esse', ['kette', '3a', 'forge'], [0, 0, 2.9], 0, [2.4, 1, 3.6], ['ashlands', 'em_forge', 'foot_stone'], { skip: 1 }),
  set('tower', 'Turm', 'Glutschalen über dem Land', ['kette', '3d', 'tower'], [0, 0, 1.6], 0, [2.4, 1, 4.5], ['citadel', 'bed_citadel', 'foot_stone'], { skip: 1 }),
  set('throne', 'Thronsaal', 'Glut neben dem leeren Thron', ['kette', '6d', 'throne'], [0, 0, 2.2], 0, [2.8, 1, 5.5], ['ashlands', 'bed_ashlands', 'foot_stone'], { skip: 1.5 }),
  set('c_close', 'Auf der Himmelskette', 'Über den Wolken', ['c_close', 'c_close_hammer', 'c_close'], [0, 0, 2.3], 0, [2.4, 0.8, 4.2], ['skychain', 'bed_skychain', 'foot_stone']),
  set('n_close', 'Deck im Nebelmeer', 'Auf See', ['n_close', 'n_close_boats', 'n_close'], [0, 2.8, -5.4], 0, [1.9, 2, 4.4], ['mistsea', 'bed_mistsea', 'foot_wood'], { side: 2.6 }),
  set('deep', 'Unter Wasser', 'Beim Ertrunkenen Orakel', ['kette', '6c', 'deep'], [0, 0, 0.8], 0, [2.8, 1.6, 6], ['sanctum', 'bed_sanctum', 'step_water'], { skip: 1.4 }),
  set('s_joren', 'Große Treppe', 'Im Versunkenen Heiligtum', ['s_joren', 's_joren_platz', 's_joren'], [0, 0.36, -1.1], 0, [2.4, 1, 4], ['sanctum', 'bed_sanctum', 'step_water'], { floor: stairs, side: 3, without: [7] }),
  set('lamp', 'Laternenschein', 'Gräber bei Nacht', ['kette', '7b', 'lamp'], [0, 0, 0], 0, [2.8, 2, 5], ['title', 'bed_woods', 'foot_dirt']),
  set('dark', 'Dunkel', 'Fast ohne Licht', ['kette', '7a', 'dark'], [0, 0, 0], 0, [2.8, 2, 5], ['title', 'bed_citadel', 'foot_dirt']),
];
const SOUNDS: Record<string, [string, string, string]> = { meadow: ['hub', 'bed_woods', 'foot_grass'], snow: ['frostcrown', 'bed_frostcrown', 'step_snow'], sand: ['lightsands', 'bed_lightsands', 'foot_dirt'], stone: ['valtheris', 'bed_valtheris', 'foot_stone'], ash: ['ashlands', 'bed_ashlands', 'step_ash'], night: ['woods', 'bed_woods', 'foot_grass'], void: ['title', 'bed_citadel', 'foot_stone'] };
const STAGES = Object.entries(GROUNDS).map(([id, name]): Place => { const [music, bed, step] = SOUNDS[id] ?? SOUNDS.meadow!; return { id: `stage_${id}`, name, about: 'Leere Bühne', group: 'stage', film: STAGE, cut: id, set: STAGE, skip: 0, at: [0, 0, 0], turn: 0, wide: 4.5, deep: 4, cam: 8, side: 7, music, bed, step }; });
export const PLACES: readonly Place[] = [...SETS, ...STAGES];
/** Räume eigener Gebiete; der Assistent fragt das Spiel danach, sobald er aufgeht */ let lands: readonly Place[] = [];
const STEPS: Record<string, string> = { woods: 'foot_grass', ashlands: 'step_ash', sanctum: 'step_water', frostcrown: 'step_snow', lightsands: 'foot_dirt', mistsea: 'foot_wood', morningland: 'foot_grass' };
export function setLands(l: readonly LandPlace[]): readonly Place[] { lands = l.map((x): Place => ({ id: x.cut, name: x.name, about: x.region, group: 'land', land: { id: x.id, map: x.map }, film: STAGE, cut: x.cut, set: STAGE, skip: 0, at: [0, 0, 0], turn: 0, wide: x.wide, deep: x.deep, cam: x.cam, side: x.wide + 2, floor: x.floor, music: x.base, bed: `bed_${x.base}`, step: STEPS[x.base] ?? 'foot_stone' })); return lands; }
export const placeOf = (id: string): Place => PLACES.find((p) => p.id === id) ?? lands.find((p) => p.id === id) ?? PLACES[0]!;

const RAD = Math.PI / 180;
/** Höhe des Bodens über `at` an einer Stelle der Fläche */
export function floorAt(p: Place, x: number, z: number): number {
  const g = p.floor; if (!g) return 0; if (typeof g === 'function') return g(x, z); const nz = g.length - 1, nx = g[0]!.length - 1, u = Math.min(nx, Math.max(0, x + nx / 2)), v = Math.min(nz, Math.max(0, z + nz / 2)), i = Math.min(nx - 1, Math.floor(u)), j = Math.min(nz - 1, Math.floor(v)), a = u - i, b = v - j;
  return (g[j]![i]! * (1 - a) + g[j]![i + 1]! * a) * (1 - b) + (g[j + 1]![i]! * (1 - a) + g[j + 1]![i + 1]! * a) * b;
}
const round = (x: number) => Math.round(x * 1000) / 1000;
/** Stelle der Fläche in der Welt; `up` = Höhe über `at`, ohne Angabe auf dem Boden */
export function spot(p: Place, x: number, z: number, up = floorAt(p, x, z)): P3 { const s = Math.sin(p.turn * RAD), c = Math.cos(p.turn * RAD); return [round(p.at[0] + c * x + s * z), round(p.at[1] + up), round(p.at[2] - s * x + c * z)]; }
/** Kulisse des Orts als Einstellung: Sie steht still, wo sie am schönsten ist, und ihre eigenen Darsteller machen Platz. Wind, Feuer und Wolken laufen weiter. */
export const sceneCut = (p: Place, id: string, shot: number, dur: number): CutDoc => ({ id, dur, set: p.set, film: p.film, cut: p.cut, shot, ...(p.group !== 'set' ? {} : { skip: p.skip, speed: 0, bare: p.without ?? [] }) });
