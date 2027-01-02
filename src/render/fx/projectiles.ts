/** Geschosse: gestochener Körper oder gezeichneter Kopf, Schweif aus der wahren Flugbahn, Bodenmarke und Licht. */
import * as THREE from 'three';
import type { Element } from '../../contracts/ids';
import type { Projectile } from '../../contracts/sim';
import type { GameSession } from '../../contracts/app';
import { lerp } from '../../core/math';
import { frontPacked } from '../core/context';
import { ELEM, TINT } from './palette';
import { actorOf } from './pool';
import { drawMaterial, InstMesh, palHex, palIndex, SolidBatch, unitQuad, zoneUniforms, type Pal } from './zonesGl';
import { SHOT, shotGeometries } from './projectilesModels';
import { HEAD, HEAD_FRAG, HEAD_VERT, TRAIL_FRAG, TRAIL_VERT, type HeadStyle } from './projectilesShader';
import { SPR, type FxKit, type FxModule } from './types';

interface Look {
  pal: Pal; body?: keyof typeof SHOT; bodyScale?: number; /** Umdrehungen je Sekunde: Roll oder Überschlag */ roll?: number; tumble?: number; /** Drehung flach um die Hochachse */ yaw?: number; /** Kette bis zur Hand des Werfers, `off` = linke Hand */ chain?: boolean | 'off'; /** Faden dieser Farbe bis zur Hand des Werfers */ thread?: string; /** Flügelschlag: Körper wechselt durch drei Stellungen */ flap?: readonly (keyof typeof SHOT)[]; head?: HeadStyle; /** Halblänge des Kopfes in m */ size?: number;
  /** 0 Striche, 1 Flamme, 2 Schlingen, 3 Blitz */ trail: 0 | 1 | 2 | 3; width: number; len: number; light: number; spark?: number; /** rollt am Boden und wächst dabei */ ball?: boolean;
}
const L: Record<string, Look> = {
  arrow: { pal: 'physical', body: 'arrow', roll: 1.2, trail: 0, width: 0.16, len: 2.4, light: 0 }, heavy_arrow: { pal: 'gold', body: 'heavy', roll: 1.6, trail: 0, width: 0.34, len: 4, light: 8 },
  thorn: { pal: 'poison', body: 'thorn', roll: 2, trail: 0, width: 0.18, len: 1.6, light: 2 }, bone: { pal: 'physical', body: 'bone', tumble: 2.4, trail: 0, width: 0.24, len: 1.4, light: 0 }, boulder: { pal: 'physical', body: 'boulder', tumble: 1, trail: 0, width: 0.6, len: 2, light: 0 },
  dagger: { pal: 'physical', body: 'dagger', roll: 0, tumble: 0, trail: 0, width: 0.2, len: 2, light: 2 }, blade: { pal: 'shadow', body: 'dagger', tumble: 3, trail: 0, width: 0.4, len: 2, light: 4 },
  ice: { pal: 'ice', body: 'ice', roll: 0.8, head: 'aura', size: 0.95, trail: 0, width: 0.24, len: 1.9, light: 7, spark: SPR.shard }, water: { pal: 'water', body: 'lance', roll: -1.6, head: 'aura', size: 1, trail: 2, width: 0.24, len: 1.9, light: 5 },
  fire: { pal: 'fire', head: 'fire', size: 0.92, trail: 1, width: 0.2, len: 1.7, light: 14, spark: SPR.streak }, shadow: { pal: 'shadow', head: 'shadow', size: 0.95, trail: 2, width: 0.3, len: 2, light: 9 }, arcane: { pal: 'arcane', head: 'arcane', size: 0.62, trail: 2, width: 0.17, len: 2.2, light: 9 },
  lightning: { pal: 'lightning', head: 'bolt', size: 1.25, trail: 3, width: 0.36, len: 3, light: 16 }, spirit: { pal: 'spirit', head: 'spirit', size: 0.85, trail: 2, width: 0.2, len: 1.8, light: 8 }, poison: { pal: 'poison', head: 'poison', size: 0.85, trail: 1, width: 0.15, len: 1.3, light: 5 },
  ice_bolt: { pal: 'ice', body: 'bolt', bodyScale: 1.35, roll: 1.6, trail: 0, width: 0.2, len: 3.4, light: 5, spark: SPR.shard }, ice_needle: { pal: 'ice', body: 'needle', bodyScale: 1.3, roll: 0.7, trail: 2, width: 0.13, len: 2.4, light: 5 }, snowball: { pal: 'snow', body: 'snowball', trail: 0, width: 0.5, len: 2.6, light: 0, ball: true },
  /** Hakons Harpune; ihre Leine zeichnet update */ harpoon: { pal: 'physical', body: 'harpoon', bodyScale: 1.25, roll: 0, trail: 0, width: 0.26, len: 3.2, light: 0 },
  /** zurückgeschleudertes Netz eines Fundstücks */ caught_net: { pal: 'smoke', body: 'net', bodyScale: 1.1, roll: 1.4, trail: 0, width: 0.2, len: 1.8, light: 0 },
  // Unterstadt
  tin_bowl: { pal: 'physical', body: 'bowl', bodyScale: 1.3, tumble: 2.2, trail: 0, width: 0.2, len: 1.6, light: 0 }, decree: { pal: 'gold', body: 'decree', bodyScale: 1.35, roll: 0.35, trail: 0, width: 0.3, len: 1.9, light: 4 }, sound_wave: { pal: 'gold', head: 'crescent', size: 1.35, trail: 0, width: 0.8, len: 1.4, light: 6 },
  // Soldaten und Hauptleute
  heavy_bolt: { pal: 'smoke', body: 'heavybolt', bodyScale: 1.2, roll: 0.9, trail: 0, width: 0.28, len: 3.4, light: 0 }, boat_hook: { pal: 'dust', body: 'hook', bodyScale: 1.15, roll: 0.8, chain: true, trail: 0, width: 0.1, len: 1.1, light: 0 }, fog_wisp: { pal: 'smoke', head: 'spirit', size: 0.95, trail: 2, width: 0.26, len: 2, light: 5 }, bell_note: { pal: 'gold', head: 'comet', size: 0.62, trail: 1, width: 0.2, len: 1.6, light: 8, spark: SPR.star }, chain_hook: { pal: 'physical', body: 'hook', bodyScale: 1.25, roll: 1.1, chain: true, trail: 0, width: 0.12, len: 1.2, light: 0 }, leash_bolas: { pal: 'dust', body: 'bolas', bodyScale: 1.05, yaw: 2.6, trail: 0, width: 0.5, len: 1.5, light: 0 }, gate_plank: { pal: 'dust', body: 'board', bodyScale: 1.05, tumble: 1.7, trail: 0, width: 0.4, len: 1.6, light: 0 },
  smith_hammer: { pal: 'gold', body: 'mallet', bodyScale: 1.45, tumble: 2.4, trail: 0, width: 0.46, len: 2.4, light: 3 },
  kettle_mallet: { pal: 'gold', body: 'mallet', bodyScale: 1.25, tumble: 1.8, trail: 0, width: 0.42, len: 2.2, light: 0 }, syringe: { pal: 'poison', body: 'syringe', bodyScale: 1.3, roll: 0.5, trail: 0, width: 0.13, len: 1.8, light: 2 }, watch_bolt: { pal: 'ice', body: 'watchbolt', bodyScale: 1.35, roll: 1.4, trail: 0, width: 0.13, len: 2.6, light: 0 }, mirror_shard: { pal: 'ice', body: 'mirror', bodyScale: 1.15, roll: 1.5, trail: 0, width: 0.2, len: 2, light: 3, spark: SPR.star },
  // Wüste: Kettenglied an Kasimirs linker Hand, Nesrins Spiegel
  link_hook: { pal: 'physical', body: 'linkhook', bodyScale: 1.15, roll: 0.8, chain: 'off', trail: 0, width: 0.14, len: 1.4, light: 3 }, mirror_disc: { pal: 'light', body: 'disc', bodyScale: 1.15, yaw: 2.2, trail: 2, width: 0.26, len: 2.4, light: 7, spark: SPR.star },
  // Land im Morgen
  smoke_ball: { pal: 'soot', head: 'puff', size: 0.82, trail: 2, width: 0.3, len: 1.7, light: 0 }, crow: { pal: 'straw', body: 'crow', flap: ['crow', 'crowmid', 'crowup', 'crowmid'], bodyScale: 1.05, trail: 0, width: 0.3, len: 1.3, light: 0 }, weaving_shuttle: { pal: 'linen', body: 'shuttle', bodyScale: 1.05, roll: 1.2, thread: '#f4ecd8', trail: 0, width: 0.3, len: 2.2, light: 0 }, house_key: { pal: 'brass', body: 'housekey', bodyScale: 0.95, tumble: 1.6, trail: 0, width: 0.22, len: 1.8, light: 3 },
  comet: { pal: 'arcane', head: 'comet', size: 1, trail: 2, width: 0.26, len: 2.4, light: 14 }, orb: { pal: 'eclipse', head: 'orb', size: 1, trail: 2, width: 0.34, len: 1.6, light: 16 }, splinter: { pal: 'arcane', head: 'shard', size: 0.68, trail: 0, width: 0.3, len: 2.4, light: 8 }, runespark: { pal: 'lightning', head: 'rune', size: 0.58, trail: 3, width: 0.2, len: 2, light: 8 }, prism: { pal: 'arcane', head: 'prism', size: 0.85, trail: 2, width: 0.22, len: 1.8, light: 12, spark: SPR.shard },
  crescent: { pal: 'physical', head: 'crescent', size: 1.1, trail: 0, width: 0.8, len: 1.4, light: 6 }, physical: { pal: 'physical', body: 'dagger', trail: 0, width: 0.18, len: 1.6, light: 0 },
};
/** Namen, die ein Wortteil in die falsche Schublade stecken würde. Die Finsterniskugel `orb` gehört allein den Gegnern. */
const FIXED: Record<string, string> = { plank_burst: 'boulder', wax_run: 'boulder', bucket_wave: 'water', cobble_burst: 'boulder', march_step: 'boulder', bow_wave: 'water', arcane_bolt: 'arcane', arcane_lance: 'arcane', arcane_missile: 'splinter', cursed_page: 'shadow', fire_bolt: 'fire', lightning_bolt: 'lightning', shadow_bolt: 'shadow', shadow_clone: 'shadow', spirit_bolt: 'spirit', soul_ray: 'spirit', echo_stag: 'shadow', water_bolt: 'water', oracle_tear: 'water', echo_tear: 'orb', heart_orb: 'orb', eclipse_orb: 'orb', echo_wave: 'crescent', ground_wave: 'crescent', ice_crack: 'ice', sound_crack: 'boulder', eclipse_wave: 'crescent', venom_dagger: 'dagger', soul_spark: 'spirit', rune_spark: 'runespark', arcane_comet: 'comet', crystal_charge: 'prism', crystal_prism: 'comet', forge_spark: 'fire', verse_star: 'arcane', shadow_scythe: 'crescent', void_thorn: 'thorn' };
const RULES: [RegExp, string][] = [[/heavy_?arrow|ballista|bolt_heavy/, 'heavy_arrow'], [/arrow|quarrel/, 'arrow'], [/thorn|spine|needle/, 'thorn'], [/bone|skull/, 'bone'], [/boulder|rock|stone|_crack/, 'boulder'], [/orb|sphere/, 'orb'], [/comet|moon/, 'comet'], [/wave|crescent|slash|arc$/, 'crescent'], [/dagger|knife|shuriken|star$/, 'dagger'], [/blade|sword|axe/, 'blade'],
  [/water|tide|salt/, 'water'], [/ice|frost|shard|crystal/, 'ice'], [/fire|flame|ember|meteor/, 'fire'], [/spirit|soul|ghost/, 'spirit'], [/arcane|missile|rune/, 'arcane'], [/lightning|spark|thunder/, 'lightning'], [/poison|venom|acid/, 'poison'], [/shadow|void|dark|curse/, 'shadow']];
const TINTED = new Set(['orb', 'crescent', 'arrow', 'thorn', 'dagger', 'blade', 'heavy_arrow', 'bone']), cache = new Map<string, Look>();
/** eigene Zuordnung vorhanden? */
export const hasShotLook = (look: string) => look in FIXED || look in L;
function lookOf(look: string, el: Element): Look {
  const key = look + '|' + el; let l = cache.get(key); if (l) return l; const name = FIXED[look] ?? (L[look] ? look : RULES.find(([r]) => r.test(look))?.[1] ?? el); l = L[name] ?? L.physical!;
  // Formen ohne eigenes Element übernehmen dessen Farbe (vergiftete Pfeile, Frostkugeln)
  if (TINTED.has(name) && el !== 'physical' && !(look.startsWith('eclipse') || (name === 'orb' && el === 'arcane'))) l = { ...l, pal: el, light: Math.max(4, l.light) }; else if (look.startsWith('eclipse')) l = { ...l, pal: 'eclipse' };
  cache.set(key, l); return l;
}
/** Wurfkörper ohne Projektil in der Simulation: Felswurf (fx „boulder“) und fallende Sterne (Zonen vor dem Scharfwerden) */
const LOB: Record<'boulder' | 'meteor' | 'slab' | 'snow', Look> = { snow: { pal: 'snow', body: 'snowball', tumble: 0.8, trail: 0, width: 0.45, len: 2.6, light: 0 }, slab: { pal: 'smoke', body: 'boulder', tumble: 0.9, trail: 0, width: 0.02, len: 1, light: 0 }, boulder: { pal: 'smoke', body: 'boulder', tumble: 0.7, trail: 0, width: 0.3, len: 2, light: 0 }, meteor: { pal: 'fire', body: 'meteor', tumble: 0.45, trail: 1, width: 0.62, len: 5, light: 22 } };
/**
 * Würfe der Türwärter: Körper, Abwurfhöhe, Scheitel, Schattenradius, Größe. `zone` = Fläche am Ziel, mit deren Zünden der Wurf landet (und der er folgt, wenn der Boden sie mitnimmt),
 * sonst Dauer `dur` oder Tempo `speed` in m/s.
 */
interface Throw { l: Look; /** zeigt mit der Spitze in Flugrichtung statt zu trudeln */ aimed?: boolean; /** so viele zugleich, leicht gestreut */ n?: number; /** Farbe über dem Modell */ tint?: string; /** verlässt dieses Teil der Figur statt ihrer Mitte */ hand?: 'hand' | 'weaponTip'; /** weitere Körper; welcher fliegt, entscheidet die Nummer der Fläche am Ziel (dieselbe Wahl wie beim Aufschlag) */ more?: Look[]; /** Seil bis zum Werfer */ cord?: string; /** kommt vom Ende der Bahn (Richtung und Reichweite des Ereignisses) zurück */ back?: boolean; /** fliegt so viele Meter weit weg, in Richtung des Ereignisses, sonst nach hinten im Bild */ away?: number; /** kommt vom zweiten Punkt des Ereignisses her */ from2?: boolean; from: number; to?: number; arc: number; blot: number; scale: number; zone?: string; dur?: number; speed?: number }
const THROW: Record<string, Throw> = {
  // Gewöhnliche Gegner: Was vom Himmel fällt oder am Ziel zerplatzt, hat zuvor Bogen oder Hand verlassen
  arrow_flight: { l: { pal: 'physical', body: 'arrow', trail: 0, width: 0.16, len: 2.4, light: 0 }, hand: 'hand', aimed: true, n: 3, from: 1.5, to: 0.3, arc: 4.6, blot: 0.35, scale: 1, zone: 'arrow_rain' },
  bolt_up: { l: { pal: 'ice', body: 'bolt', bodyScale: 1.35, trail: 0, width: 0.2, len: 3.4, light: 5 }, hand: 'hand', aimed: true, from: 1.6, to: 8, arc: 0.3, blot: 0.3, scale: 1, dur: 0.42 },
  oil_throw: { l: { pal: 'oil', body: 'glob', trail: 2, width: 0.34, len: 2, light: 0 }, hand: 'hand', tint: '#3a2f4a', from: 1.8, to: 0.3, arc: 2.4, blot: 0.8, scale: 1.1, zone: 'oil_splash' },
  wax_throw: { l: { pal: 'light', body: 'blob', trail: 2, width: 0.24, len: 1.8, light: 6 }, hand: 'weaponTip', from: 1.8, to: 0.3, arc: 2.2, blot: 0.6, scale: 1, zone: 'wax_pool' },
  millstone_throw: { l: { pal: 'smoke', body: 'wheel', tumble: 1.5, trail: 0, width: 0.4, len: 2.4, light: 0 }, from: 2.8, arc: 3, blot: 1.3, scale: 1, zone: 'millstone_drop' },
  millstone_back: { l: { pal: 'smoke', body: 'wheel', tumble: 1.2, trail: 0, width: 0.1, len: 1, light: 0 }, from: 1, to: 1.4, arc: 0.2, blot: 1.1, scale: 0.95, speed: 15 },
  trap_toss: { l: { pal: 'physical', body: 'trap', tumble: 1.6, trail: 0, width: 0.3, len: 1.8, light: 0 }, from: 2.4, to: 0.1, arc: 1.8, blot: 0.8, scale: 1, dur: 0.5 },
  snuff_throw: { l: { pal: 'soot', body: 'soot', tumble: 0.9, trail: 0, width: 0.5, len: 2.4, light: 0 }, from: 2.8, to: 1, arc: 3.2, blot: 1.2, scale: 1.25, zone: 'snuff' },
  bucket_throw: { l: { pal: 'water', body: 'glob', trail: 2, width: 0.4, len: 2.4, light: 0 }, from: 2.6, arc: 2.8, blot: 1.2, scale: 1.5, zone: 'plinth_ice' },
  net_throw: { l: { pal: 'smoke', body: 'net', roll: 1.1, trail: 0, width: 0.2, len: 1.6, light: 0 }, from: 2.6, to: 0.3, arc: 2.6, blot: 1.5, scale: 1.5, zone: 'fish_net' },
  coal_throw: { l: { pal: 'fire', body: 'coal', tumble: 1.3, trail: 1, width: 0.42, len: 2.6, light: 10 }, from: 3, to: 0.2, arc: 2.6, blot: 0.9, scale: 1.3, zone: 'coal_spill' },
  // Hauptleute und Soldaten
  pennant_throw: { l: { pal: 'soot', body: 'pennant', roll: 0.6, trail: 0, width: 0.3, len: 2.4, light: 0 }, from: 2.4, to: 0.2, arc: 3.4, blot: 0.8, scale: 1.05, zone: 'pennant_drop' },
  ether_throw: { l: { pal: 'ether', body: 'vial', tumble: 1.5, trail: 2, width: 0.2, len: 1.6, light: 0 }, from: 2, to: 0.2, arc: 2.6, blot: 0.7, scale: 1.35, zone: 'ether_cloud' },
  flask_set: { l: { pal: 'heal', body: 'flask', tumble: 1, trail: 0, width: 0.3, len: 1.6, light: 5 }, from: 1.8, to: 0.8, arc: 2.2, blot: 0.7, scale: 1, dur: 0.42 },
  barrel_toss: { l: { pal: 'smoke', body: 'barrel', tumble: 1.6, trail: 0, width: 0.3, len: 1.6, light: 0 }, from: 1.8, to: 0.45, arc: 1.6, blot: 0.8, scale: 0.96, zone: 'powder_barrel' },
  shackle_throw: { l: { pal: 'smoke', body: 'cuff', yaw: 2.4, trail: 0, width: 0.2, len: 1.6, light: 0 }, cord: '#8b8996', from: 1.9, to: 0.9, arc: 0.5, blot: 0.5, scale: 1.2, dur: 0.26 },
  anchor_throw: { l: { pal: 'smoke', body: 'anchor', roll: 0.4, trail: 0, width: 0.4, len: 2, light: 0 }, cord: '#b99a68', from: 1.8, to: 0.25, arc: 0.7, blot: 0.9, scale: 1.25, dur: 0.34 },
  anchor_haul: { l: { pal: 'water', body: 'anchor', roll: 0.3, trail: 2, width: 0.3, len: 2, light: 0 }, back: true, from: 0.4, to: 1.2, arc: 0.1, blot: 0.8, scale: 1.25, dur: 0.46 },
  bandage_beam: { l: { pal: 'dust', body: 'bandage', tumble: 1.4, trail: 2, width: 0.2, len: 2.4, light: 0 }, from: 1.4, to: 1, arc: 1, blot: 0.4, scale: 1, dur: 0.42 },
  stores_toss: { l: { pal: 'smoke', body: 'crate', tumble: 0.8, trail: 0, width: 0.3, len: 1.6, light: 0 }, more: [{ pal: 'gold', body: 'cheese', tumble: 1.2, trail: 0, width: 0.3, len: 1.6, light: 0 }, { pal: 'dust', body: 'sausage', tumble: 1.1, roll: 0.5, trail: 0, width: 0.2, len: 1.4, light: 0 }], from: 2.4, to: 0.4, arc: 3.2, blot: 1, scale: 1.2, zone: 'stores_drop' },
  /** Kasimir verschüttet Licht aus dem Gefäß */ jar_spill: { l: { pal: 'light', body: 'blob', trail: 2, width: 0.34, len: 2.6, light: 9 }, from: 2.4, to: 0.3, arc: 3.4, blot: 0.8, scale: 1.25, zone: 'light_drop' },
  // Land im Morgen: Bund, abgerissenes und übergeworfenes Tuch, auffliegende Krähe
  keys_thrown: { l: { pal: 'brass', body: 'keyring', roll: 0.7, tumble: 0.9, trail: 0, width: 0.36, len: 2.4, light: 6 }, from: 4.2, to: 0.3, arc: 4, blot: 1, scale: 1.35, zone: 'keys_landing' },
  veil_torn: { l: { pal: 'linen', body: 'veil', tumble: 0.55, yaw: 0.3, trail: 0, width: 0.02, len: 1, light: 0 }, away: 3, from: 1.7, to: 0.15, arc: 1, blot: 0.8, scale: 0.8, dur: 0.8 },
  cover_closed: { l: { pal: 'plum', body: 'veil', tumble: 0.5, yaw: 0.4, trail: 0, width: 0.02, len: 1, light: 0 }, from2: true, from: 2.8, to: 0.5, arc: 2.2, blot: 1.2, scale: 1.3, dur: 0.36 },
  scarecrow_wakes: { l: { pal: 'soot', body: 'crow', flap: ['crow', 'crowmid', 'crowup', 'crowmid'], trail: 0, width: 0.02, len: 1, light: 0 }, away: 7, from: 3, to: 8, arc: 0.6, blot: 0.4, scale: 1, dur: 1.1 },
  clapper_throw: { l: { pal: 'gold', body: 'clapper', tumble: 1.6, trail: 0, width: 0.36, len: 2.8, light: 0 }, from: 2.6, to: 2.4, arc: 6.4, blot: 0.8, scale: 1.4, dur: 1.05 },
};
/** Was schon beim Ausholen in der Hand liegt: Brocken, die der Werfer erst packt und dann schleudert */
const HELD: Record<string, { body: keyof typeof SHOT; scale: number }> = { co_boulder: { body: 'boulder', scale: 1.05 }, bc_hurl: { body: 'boulder', scale: 0.8 } };
/** Einflug von links oben im Bild (die Kamera dreht sich nie), je Meter Höhe */
const FROM = [-0.5, 0.28] as const, FALL = 0.62, HIGH = 13, isMeteor = (look: string) => look === 'meteor' || look === 'ash_meteor';
/** Kette aus zwei Strichen: dunkler Rand, heller Kern */ const CHAIN = [[0.13, '#4a4854'], [0.055, '#a9a7b4']] as const;
interface Lob { v: Vis; /** Spitze voran, Farbe */ aimed?: boolean; tint?: THREE.Color; x: number; z: number; x2: number; z2: number; t: number; dur: number; seen: number; /** Starthöhe, Scheitel, Schattenradius */ from: number; arc: number; blot: number; /** Höhe am Ziel */ to?: number; /** Fläche am Ziel, der er folgt */ zone?: number; cord?: string }
const N = 13, CAP = 72, FADE = 0.22;
interface Vis { id: number; l: Look; pts: Float32Array; n: number; x: number; y: number; z: number; dir: number; age: number; out: number; seen: number; seed: number; foe: boolean; scale: number; emit: number; /** Drehung der rollenden Kugel */ spin: number }

export function createProjectiles(kit: FxKit, /** aus `shotSteps` */ models = shotGeometries()): FxModule {
  const { ctx } = kit, time = { value: 0 }, u = zoneUniforms(ctx, time), heads = new InstMesh(ctx.scene, unitQuad(), drawMaterial(u, HEAD_VERT, HEAD_FRAG), CAP * 2, ['iPos', 'iDir', 'iSt'], 9), H = heads.data, bodies = new SolidBatch(ctx, models, CAP);
  // Schweife: ein dynamisches Netz aus Bändern fester Länge
  const V = CAP * N * 2, T = frontPacked(new Float32Array(V * 12)), geo = new THREE.BufferGeometry(), buf = new THREE.InterleavedBuffer(T, 12).setUsage(THREE.DynamicDrawUsage), span = { start: 0, count: 0 }, ix: number[] = [];
  for (let r = 0; r < CAP; r++) for (let i = 0; i < N - 1; i++) { const a = (r * N + i) * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  geo.setIndex(ix); ['aPos', 'aTan', 'aSt'].forEach((n, i) => geo.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); const tmat = drawMaterial(u, TRAIL_VERT, TRAIL_FRAG), trail = new THREE.Mesh(geo, tmat); trail.frustumCulled = false; trail.matrixAutoUpdate = false; trail.renderOrder = 8; trail.visible = false; ctx.scene.add(trail);
  const hand = new THREE.Vector3(), live = new Map<number, Vis>(), free: Vis[] = [], white = new THREE.Color(1, 1, 1); let tick = 0, ribbons = 0;

  const head = (v: Vis, style: number, x: number, y: number, z: number, size: number, a: number) => { const o = heads.push(); if (o < 0) return; H[o] = x; H[o + 1] = y; H[o + 2] = z; H[o + 3] = style; H[o + 4] = Math.sin(v.dir); H[o + 5] = Math.cos(v.dir); H[o + 6] = size; H[o + 7] = v.seed; H[o + 8] = palIndex(v.l.pal); H[o + 9] = v.age; H[o + 10] = v.foe ? 1 : 0; H[o + 11] = a; };
  function ribbon(v: Vis) {
    if (ribbons >= CAP || v.n < 1) return; const base = ribbons++ * N * 2, k = v.out < 0 ? 1 : 1 - v.out / FADE, P = v.pts, seg = v.l.len / (N - 2), tip = v.out < 0 ? Math.min(1, Math.hypot(v.x - P[0]!, v.y - P[1]!, v.z - P[2]!) / seg) : 1, code = v.l.trail * 32 + palIndex(v.l.pal), wid = v.l.width * v.scale;
    for (let i = 0; i < N; i++) {
      // Punkt 0 = Kopf, danach die Stützpunkte der Bahn; fehlende fallen auf den letzten
      const j = Math.min(i - 1, v.n - 1) * 3, x = i ? P[j]! : v.x, y = i ? P[j + 1]! : v.y, z = i ? P[j + 2]! : v.z, q = Math.min(i, v.n - 1) * 3, nx = P[q]!, ny = P[q + 1]!, nz = P[q + 2]!; let tx = x - nx, ty = y - ny, tz = z - nz; if (tx * tx + ty * ty + tz * tz < 1e-6) { tx = Math.sin(v.dir); ty = 0; tz = Math.cos(v.dir); }
      const uu = Math.min(1, i > v.n ? 1 : i ? (i - 1 + tip) / (N - 2) : 0), full = Math.min(1, uu * ((N - 2) / Math.max(1, Math.min(N - 2, v.n - 1 + tip))));
      for (let s = 0; s < 2; s++) { const o = (base + i * 2 + s) * 12; T[o] = x; T[o + 1] = y; T[o + 2] = z; T[o + 3] = s ? 1 : -1; T[o + 4] = tx; T[o + 5] = ty; T[o + 6] = tz; T[o + 7] = wid; T[o + 8] = code; T[o + 9] = full; T[o + 10] = v.seed; T[o + 11] = k; }
    }
  }
  /** Stellvertreter für den Bodenschatten eines noch fernen Sterns */ const dummy = { dir: 0, seed: 0, l: LOB.meteor, age: 0, foe: false } as Vis;
  const lobs: Lob[] = [], stars = new Map<number, Lob>(); let lobId = -1;
  const make = (l: Look, dir: number, seed: number, foe: boolean, scale: number): Vis => { const v = free.pop() ?? ({ pts: new Float32Array(N * 3) } as Vis); v.id = lobId--; v.l = l; v.n = 0; v.dir = dir; v.age = 0; v.out = -1; v.seed = seed; v.foe = foe; v.emit = 0; v.scale = scale; live.set(v.id, v); return v; };
  /** Körper in der Luft: Modell, Schweif, Bodenschatten (k = 0 oben … 1 Aufprall), Staub oder Flammen im Flug */
  function air(v: Vis, gx: number, gz: number, k: number, r: number, dt: number, /** Neigung eines Geschosses, das mit der Spitze voran fliegt */ nose?: number, tint = white) {
    const l = v.l, t = v.age * Math.PI * 2; v.age += dt; v.seen = tick; track(v); bodies.put(SHOT[l.flap ? l.flap[Math.floor(v.age * 15) % l.flap.length]! : l.body!], v.x, v.y, v.z, v.dir + (l.yaw ?? 0) * t, nose ?? (l.tumble ?? 0) * t, l.flap || nose !== undefined ? 0 : l.roll ? l.roll * t : 0.35 * t, v.scale * (l.bodyScale ?? 1), tint); head(v, HEAD.blot, gx, ctx.heightAt(gx, gz) + 0.06, gz, r * (0.45 + 0.55 * k), 0.25 + 0.65 * k); if (l.light) ctx.lights.hold(v.x, v.y, v.z, palHex(l.pal)[1], l.light, 9);
    if (nose !== undefined || (v.emit -= dt) > 0) return; v.emit = 0.035; if (l.trail === 1) { kit.emit({ sprite: SPR.flame, n: 1, x: v.x, y: v.y + 0.5, z: v.z, r: 0.35, up: [1.5, 3], life: [0.2, 0.35], size: [0.7, 1.1], grow: 0.4, color: ELEM.fire.main, color2: ELEM.fire.dark, hdr: 1.25 }); kit.emit({ sprite: SPR.streak, n: 1, x: v.x, y: v.y, z: v.z, r: 0.3, up: [1, 4], life: [0.3, 0.5], size: [0.14, 0.26], stretch: 1.4, color: '#ffb040', hdr: 1.8 }); }
    else if (l.pal === 'oil' || l.body === 'blob') return; else if (l.pal === 'water') { kit.debris({ shape: 'drop', n: 2, x: v.x, y: v.y, z: v.z, r: 0.35, speed: [0.3, 1.4], up: [-0.6, 1], life: [0.5, 0.8], size: [0.1, 0.24], color: '#a8def0', lo: '#2d5f78' }); }
    else if (l.body === 'soot') { kit.emit({ sprite: SPR.smoke, n: 2, x: v.x, y: v.y, z: v.z, r: 0.3, life: [0.4, 0.7], size: [0.6, 1], grow: 1.5, color: '#3a3448', color2: '#120f1a', alpha: 0.85 }); }
    else if (l.body === 'wheel') { kit.emit({ sprite: SPR.smoke, n: 1, x: v.x, y: v.y, z: v.z, r: 0.6, life: [0.35, 0.6], size: [0.6, 1], grow: 1.5, color: '#f0e6d0', color2: '#a8977c', alpha: 0.8 }); }
    else if (l.body === 'net' || l.body === 'trap' || l.body === 'clapper' || SHOT[l.body!] >= SHOT.heavybolt) return;
    else if (l.pal === 'snow') { kit.debris({ shape: 'rock', n: 1, x: v.x, y: v.y, z: v.z, r: 0.5, speed: [0.3, 1.2], up: [-0.5, 0.8], life: [0.6, 0.9], size: [0.08, 0.18], color: '#eef4fb', lo: '#7d8cbe' }); kit.emit({ sprite: SPR.smoke, n: 1, x: v.x, y: v.y, z: v.z, r: 0.4, life: [0.35, 0.55], size: [0.6, 0.95], grow: 1.5, color: '#eef4fb', color2: '#7d8cbe', alpha: 0.85 }); }
    else kit.emit({ sprite: SPR.smoke, n: 1, x: v.x, y: v.y, z: v.z, r: 0.2, life: [0.3, 0.45], size: [0.4, 0.65], grow: 1.5, color: TINT.dust, color2: TINT.dustLo, alpha: 0.8 });
  }
  function start(p: Projectile): Vis {
    const v = free.pop() ?? ({ pts: new Float32Array(N * 3) } as Vis), l = lookOf(p.look, p.element); v.id = p.id; v.l = l; v.n = 0; v.dir = p.dir; v.age = 0; v.out = -1; v.seed = (p.id * 0.618) % 1; v.foe = p.team === 'foes'; v.emit = 0; v.spin = 0; v.seen = 0; v.scale = Math.min(1.7, Math.max(0.8, l.head === 'orb' || l.head === 'comet' || l.head === 'crescent' ? p.radius / 0.5 : 0.75 + p.radius * 0.72)); live.set(p.id, v); return v;
  }
  /** Schneekugel: nimmt auf ihrem Weg Schnee auf, hinter ihr bleibt eine Furche */
  const grown = (v: Vis) => 0.5 + 0.55 * Math.min(1, v.age / 1.1);
  function roll(v: Vis, p: Projectile, x: number, z: number, gy: number, dt: number) {
    const r = p.radius * grown(v); bodies.put(SHOT.snowball, x, v.y, z, p.dir, v.spin, 0, r * 1.06, white); if ((v.emit -= dt) > 0) return; v.emit = 0.055; const sx = Math.sin(p.dir), sz = Math.cos(p.dir), bx = x - sx * r, bz = z - sz * r;
    kit.decal({ sprite: SPR.splat, x: bx, z: bz, r: r * 0.95, color: '#7d8cbe', life: 1.9, alpha: 0.6, from: 0.9 }); kit.debris({ shape: 'rock', n: 2, x: bx, y: 0.3, z: bz, r: r * 0.7, dir: p.dir + Math.PI, spread: 1.3, speed: [0.8, 3], up: [1.4, 3.6], life: [0.5, 0.8], size: [0.08, 0.2], color: '#eef4fb', lo: '#7d8cbe' }); for (const q of [-1, 1]) kit.emit({ sprite: SPR.smoke, n: 1, x: x + sz * q * r * 0.9, y: 0.25, z: z - sx * q * r * 0.9, dir: p.dir + q * 1.9, spread: 0.3, speed: [1, 2.4], up: [0.3, 0.8], drag: 2.4, life: [0.4, 0.65], size: [0.5, 0.85], grow: 1.5, color: '#eef4fb', color2: '#7d8cbe', alpha: 0.85 });
  }
  function track(v: Vis) {
    const P = v.pts, seg = v.l.len / (N - 2); if (!v.n) { P[0] = v.x; P[1] = v.y; P[2] = v.z; v.n = 1; return; }
    let d = Math.hypot(v.x - P[0]!, v.y - P[1]!, v.z - P[2]!); if (d > 4) { v.n = 0; return track(v); }
    while (d >= seg) { P.copyWithin(3, 0, (N - 1) * 3); const k = seg / d; P[0] = P[3]! + (v.x - P[3]!) * k; P[1] = P[4]! + (v.y - P[4]!) * k; P[2] = P[5]! + (v.z - P[5]!) * k; v.n = Math.min(N, v.n + 1); d -= seg; }
  }
  /** Abwurfstelle: Hand oder Waffenspitze dessen, der dort steht und wirft; sonst wie angegeben */
  const off = (s: GameSession, x: number, z: number, from: number, part: 'hand' | 'weaponTip') => { const a = s.state.actors.find((o) => !o.dead && Math.abs(o.x - x) + Math.abs(o.z - z) < 0.05), f = a && ctx.figure(a.id); if (!f) return { x, z, from }; const h = f.socket(part, hand); return { x: h.x, z: h.z, from: Math.max(0.5, h.y - ctx.heightAt(h.x, h.z)) }; };
  return {
    handle(e, s) {
      if (e.type !== 'fx') return;
      if (e.fx === 'snow_load' && e.x2 !== undefined && e.z2 !== undefined && lobs.length <= 24) { // landet genau dann, wenn die Fläche am Ziel zündet
        let dur = 1; for (const z of s.state.zones) if (z.look === 'snow_load' && z.t < z.arm && Math.abs(z.x - e.x2) + Math.abs(z.z - e.z2) < 0.3) dur = z.arm - z.t; lobs.push({ v: make(LOB.snow, Math.atan2(e.x2 - e.x, e.z2 - e.z), Math.random(), true, 0.95), x: e.x, z: e.z, x2: e.x2, z2: e.z2, t: 0, dur, seen: 0, from: 3.6, arc: 3.4, blot: 1.3 }); return; }
      const th = THROW[e.fx]; if (th) {
        if (lobs.length > 24 || (th.from2 && e.x2 === undefined)) return; const up = e.x2 === undefined && !th.back && !th.away, out = e.dir ?? 3.93, x1 = th.from2 ? e.x2! : th.back ? e.x + Math.sin(e.dir ?? 0) * e.r : e.x, z1 = th.from2 ? e.z2! : th.back ? e.z + Math.cos(e.dir ?? 0) * e.r : e.z, x2 = th.from2 ? e.x : th.away ? e.x + Math.sin(out) * th.away : e.x2 ?? e.x, z2 = th.from2 ? e.z : th.away ? e.z + Math.cos(out) * th.away : e.z2 ?? e.z, L = Math.hypot(x2 - x1, z2 - z1); let dur = th.dur ?? (th.speed ? Math.max(0.12, L / th.speed) : 1), zone = 0;
        if (th.zone) for (const z of s.state.zones) if (z.look === th.zone && z.t < z.arm && Math.abs(z.x - x2) + Math.abs(z.z - z2) < 0.6) { dur = z.arm - z.t; zone = z.id; } const look = th.more && zone % 3 ? th.more[(zone % 3) - 1]! : th.l, dir = up ? 0.8 : Math.atan2(x2 - x1, z2 - z1), tint = th.tint ? new THREE.Color(th.tint) : undefined, o = th.hand ? off(s, x1, z1, th.from, th.hand) : { x: x1, z: z1, from: th.from };
        for (let i = 0, n = th.n ?? 1; i < n; i++) { /* Mehrere landen verteilt und einen Hauch nacheinander */ const g = dir + (i / n) * 6.283, wide = n > 1 ? 0.9 : 0, v = make(look, dir, Math.random(), !up, th.scale); lobs.push({ v, aimed: th.aimed, tint, x: o.x, z: o.z, x2: x2 + Math.sin(g) * wide, z2: z2 + Math.cos(g) * wide, t: -i * 0.05, dur, seen: 0, from: o.from, to: th.to, arc: th.arc * (1 - i * 0.08), blot: th.blot, zone: n > 1 ? 0 : zone, cord: th.cord }); } return; }
      if (e.fx === 'syn_landslide') { // Schollen kippen aus dem Boden und rutschen nach außen
        for (let i = 0; i < 9 && lobs.length < 24; i++) { const a = (i / 9) * 6.283 + Math.random() * 0.4, r0 = e.r * (0.25 + 0.2 * Math.random()), r1 = e.r * (0.7 + 0.3 * Math.random()), s = Math.sin(a), c = Math.cos(a); lobs.push({ v: make(LOB.slab, a, Math.random(), false, 0.45 + 0.4 * Math.random()), x: e.x + s * r0, z: e.z + c * r0, x2: e.x + s * r1, z2: e.z + c * r1, t: 0, dur: 0.42 + 0.2 * Math.random(), seen: 0, from: 0, arc: 0.9 + 0.8 * Math.random(), blot: 0.5 }); }
        return;
      }
      if (e.fx !== 'boulder' || e.x2 === undefined || e.z2 === undefined || lobs.length > 24) return; const v = make(LOB.boulder, Math.atan2(e.x2 - e.x, e.z2 - e.z), Math.random(), true, 1.05), b = off(s, e.x, e.z, 3.1, 'hand'); lobs.push({ v, x: b.x, z: b.z, x2: e.x2, z2: e.z2, t: 0, dur: 0.95, seen: 0, from: b.from, arc: 2.6, blot: 0.95 });
    },
    update(dt, s) {
      time.value = (time.value + dt) % 3600; tick++; heads.begin(); bodies.begin(); ribbons = 0;
      if (s) for (const p of s.state.projectiles) {
        if (p.mem?.hidden) continue; const v = live.get(p.id) ?? start(p), l = v.l, x = lerp(p.px, p.x, s.alpha), z = lerp(p.pz, p.z, s.alpha), gy = ctx.heightAt(x, z); if (l.ball) v.spin += Math.min(1, v.seen ? Math.hypot(x - v.x, z - v.z) : 0) / Math.max(0.3, p.radius * grown(v));
        v.x = x; v.z = z; v.y = gy + (l.ball ? p.radius * grown(v) * 0.9 : p.y || 1.1); v.dir = p.dir; v.age += dt; v.seen = tick; track(v); const pop = Math.min(1, 0.45 + v.age * 7), sc = v.scale * pop;
        head(v, HEAD.mark, x, gy + 0.06, z, 0.5 + p.radius * 0.75, v.foe ? 1 : 0.45);
        if (l.ball) roll(v, p, x, z, gy, dt); else if (l.body) { const t = v.age * Math.PI * 2; if (l.flap) { v.y += 0.16 * Math.sin(v.age * 23); bodies.put(SHOT[l.flap[Math.floor((v.age + v.seed) * 15) % l.flap.length]!], x, v.y, z, p.dir + 0.16 * Math.sin(v.age * 9), 0, 0.22 * Math.sin(v.age * 11), sc * (l.bodyScale ?? 1), white); } else bodies.put(SHOT[l.body], x, v.y, z, p.dir + (l.yaw ?? 0) * t, (l.tumble ?? 0) * t, (l.roll ?? 0) * t, sc * (l.bodyScale ?? 1), white); }
        if (l.body === 'harpoon') { const a = actorOf(s.state.actors, p.ownerId), f = a && ctx.figure(a.id), h = f ? f.socket('hand', hand) : hand.set(a?.x ?? x, 1.9, a?.z ?? z), bx = x - Math.sin(p.dir) * 1.6, bz = z - Math.cos(p.dir) * 1.6, sag = Math.max(0, 0.7 - v.age * 1.4), mx = (h.x + bx) / 2, mz = (h.z + bz) / 2, my = (h.y + v.y) / 2 - sag; kit.link(h.x, h.y, h.z, mx, my, mz, '#8a6a44', 0.06, 0.2); kit.link(mx, my, mz, bx, v.y, bz, '#8a6a44', 0.06, 0.7); } // Leine von der Hand bis zum Schaft
        if (l.thread) { const a = actorOf(s.state.actors, p.ownerId), f = a && ctx.figure(a.id), h = f ? f.socket('hand', hand) : hand.set(a?.x ?? x, 1.9, a?.z ?? z), side = 0.3 * Math.sin(v.age * 13), mx = (h.x + x) / 2 + Math.cos(p.dir) * side, mz = (h.z + z) / 2 - Math.sin(p.dir) * side, my = (h.y + v.y) / 2 - Math.max(0.1, 0.6 - v.age); kit.link(h.x, h.y, h.z, mx, my, mz, l.thread, 0.045, 0.2); kit.link(mx, my, mz, x, v.y, z, l.thread, 0.045, 0.6); } // Faden des Weberschiffchens
        if (l.chain) { const a = actorOf(s.state.actors, p.ownerId), f = a && ctx.figure(a.id), h = f ? f.socket(l.chain === 'off' ? 'offhand' : 'hand', hand) : hand.set(a?.x ?? x, 1.3, a?.z ?? z), sag = Math.max(0, 0.5 - v.age), mx = (h.x + x) / 2 + Math.cos(p.dir) * 0.16 * Math.sin(v.age * 34), mz = (h.z + z) / 2 - Math.sin(p.dir) * 0.16 * Math.sin(v.age * 34), my = (h.y + v.y) / 2 - sag; for (const [w, c] of CHAIN) { kit.link(h.x, h.y, h.z, mx, my, mz, c, w, 0.2); kit.link(mx, my, mz, x, v.y, z, c, w, 0.6); } } // Kette des Kettenwerfers
        if (l.head) head(v, HEAD[l.head], x, v.y, z, (l.size ?? 0.8) * sc, 1);
        if (l.light) ctx.lights.hold(x, v.y, z, palHex(l.pal)[1], l.light, 6);
        if (l.spark !== undefined && (v.emit -= dt) <= 0) { v.emit = 0.05; const c = palHex(l.pal); kit.emit({ sprite: l.spark, n: 1, x, y: v.y, z, r: 0.12, dir: p.dir + Math.PI, spread: 0.7, speed: [0.5, 2], up: [-0.4, 1], gravity: 4, life: [0.25, 0.5], size: [0.05, 0.12], color: c[0], color2: c[1], hdr: 1.8, stretch: 1.5, spin: 3 }); }
      }
      if (s) for (const a of s.state.actors) { // in der Hand, vom Packen bis zum Loslassen
        const o = a.action?.phase === 'windup' && !a.dead ? HELD[a.action.id] : undefined, f = o && ctx.figure(a.id); if (!o || !f) continue; const k = Math.min(1, (a.action!.t / a.action!.windup - 0.3) / 0.15); if (k <= 0) continue; f.socket('hand', hand); bodies.put(SHOT[o.body], hand.x, hand.y + 0.15 * o.scale, hand.z, a.facing, 0.4, 0.2, o.scale * k, white);
      }
      // Felswurf: Bogen von der Schulter des Werfers bis zum Einschlag der Zone
      for (let i = 0; i < lobs.length; ) { const q = lobs[i]!; q.t += dt; if (q.t < 0) { q.v.seen = tick; i++; continue; } const k = q.t / q.dur; if (k >= 1) { lobs[i] = lobs[lobs.length - 1]!; lobs.pop(); continue; } if (q.zone) { const z = s?.state.zones.find((o) => o.id === q.zone); if (z) { q.x2 = z.x; q.z2 = z.z; } } const x = lerp(q.x, q.x2, k), z = lerp(q.z, q.z2, k), g0 = ctx.heightAt(x, z); q.v.x = x; q.v.z = z; q.v.y = g0 + lerp(q.from, q.to ?? (q.from ? 0.4 : 0.05), k) + 4 * q.arc * k * (1 - k); air(q.v, x, z, k * k, q.blot, dt, q.aimed ? -Math.atan2((q.to ?? 0.4) - q.from + 4 * q.arc * (1 - 2 * k), Math.max(0.1, Math.hypot(q.x2 - q.x, q.z2 - q.z))) : undefined, q.tint); if (q.cord) kit.link(q.x, ctx.heightAt(q.x, q.z) + 1.3, q.z, q.v.x, q.v.y, q.v.z, q.cord, 0.07, 0.4); i++; }
      // Sterne: der Bodenschatten wächst über die ganze Ankündigung, der Brocken stürzt am Ende schräg von links oben herein
      if (s) for (const z of s.state.zones) {
        if (!isMeteor(z.look) || z.t >= z.arm || z.shape.k !== 'circle') continue; const left = z.arm - z.t, k = 1 - Math.min(1, left / FALL), g0 = ctx.heightAt(z.x, z.z); let q = stars.get(z.id);
        if (left > FALL) { dummy.seed = (z.id * 0.618) % 1; head(dummy, HEAD.blot, z.x, g0 + 0.06, z.z, z.shape.r * 0.42 * (z.t / z.arm + 0.2), 0.5 * Math.min(1, z.t * 4)); continue; }
        if (!q) stars.set(z.id, (q = { v: make(LOB.meteor, z.id, (z.id * 0.618) % 1, z.team === 'foes', 0.62 + z.shape.r * 0.2), x: z.x, z: z.z, x2: 0, z2: 0, t: 0, dur: 0, seen: 0, from: 0, arc: 0, blot: 0 })); q.seen = tick; const off = (1 - k) * HIGH; q.v.x = z.x + off * FROM[0]; q.v.z = z.z + off * FROM[1]; q.v.y = g0 + 0.3 + off; air(q.v, z.x, z.z, k, z.shape.r * 0.42, dt);
      }
      if (stars.size) for (const [id, q] of stars) if (q.seen !== tick) stars.delete(id);
      for (const v of live.values()) { if (v.seen !== tick) { v.out = v.out < 0 ? 0 : v.out + dt; if (v.out >= FADE) { live.delete(v.id); if (free.length < 48) free.push(v); continue; } } ribbon(v); }
      heads.end(); bodies.end(); trail.visible = ribbons > 0; geo.setDrawRange(0, ribbons * (N - 1) * 6); if (ribbons) { span.start = 0; span.count = ribbons * N * 24; buf.updateRanges.length = 0; buf.updateRanges.push(span); buf.needsUpdate = true; }
    },
    reset() { live.clear(); lobs.length = 0; stars.clear(); heads.begin(); heads.end(); bodies.begin(); bodies.end(); trail.visible = false; },
    dispose() { live.clear(); heads.dispose(); bodies.dispose(); ctx.scene.remove(trail); geo.dispose(); tmat.dispose(); },
  };
}
