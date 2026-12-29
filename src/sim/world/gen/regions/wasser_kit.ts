/**
 * Kurzschrift für Räume am Wasser (Versunkenes Heiligtum, Nebelmeer). Ein Raum besteht aus zwei Zeilen: Boden und Dinge, beide in Bildmaßen von der Raummitte aus:
 * erst Meter nach rechts, dann Meter nach hinten. Das Handy zeigt quer 13 m zu jeder Seite, 9 m nach hinten und 7 m nach vorn; dort gehört hinein, was den Ort ausmacht.
 * Boden: `B -9 2 3 4` = tiefes Becken, 3 m halb so breit, 4 m halb so tief. `o` dahinter macht es oval (`Bo`), `r` einen Ring mit Außen- und Innenmaß (`Br 0 0 9 7`), `x` richtet es an der Karte statt am Bild aus.
 * Dinge: `statue -5 6 0 1.4` = Art, rechts, hinten, Drehung, Größe. `~` davor: darf im Wasser stehen. `@` davor: fertige Gruppe aus SETS. Getrennt wird mit `|`.
 */
import type { PropKind } from '../../../../contracts/ids';
import { exact } from '../../../../core/exact';
import { BACK, COLLIDE, GROUND as G, SOLID as F, sdBox, sdCircle, sdEllipse, type Pt, type Sdf } from '../canvas';
import type { RoomCtx } from '../stage';
import { flipped, isFlipped, isFree } from './free_kit';

const D = Math.SQRT1_2, CAM = BACK + Math.PI;
/** Stelle im Bild als Versatz auf der Karte */ export const off = (rt: number, up: number): [number, number] => [(rt - up) * D, (-rt - up) * D];
const FLOOR: Record<string, number> = { S: G.shallow, T: G.tile, P: G.stone, M: G.moss, W: G.wood, D: G.dirt, A: G.ash, C: G.corrupted, H: G.sand, E: G.grass }, HOLE: Record<string, number> = { B: F.water, V: F.void, K: F.cliff, R: F.ruin };
/** Gruppen, die man auf einen Blick erkennt. Mitte ist das größte Stück */
const SETS: Record<string, string> = {
  altar: 'altar 0 0|candles -1.8 -.3|candles 1.8 -.3|urn -2.8 .3|urn 2.9 .2',
  graves: 'gravestone -3 .2|gravestone -1.5 .5|gravestone 0 .3|gravestone 1.6 .6|coffin 3.4 0 .4|candles -.7 -.8',
  books: 'archive_shelf -1.5 .4|archive_shelf 1.1 .6|lectern 3.1 -.4 -.3|book_pile -3.2 -.2|candles 4.1 .4',
  beds: 'bunk -2.6 0|bunk 0 .2|bunk 2.6 0|crate 4.4 .2 .3',
  cargo: 'crate 0 0 .2|crate 1.2 .6 -.3 .85|barrel -1.2 .4|sacks 2.8 0 .3|barrel .2 1.5',
  fish: 'net_rack 0 .4|fish_rack 2.9 0 -.3|barrel -2.2 0|nets -3.6 .4 .4',
  wreck: 'boat_wreck 0 0 .6|driftwood -2.6 -.8 1|crate 2.6 -.8 .5|kelp 1.6 2',
  camp: 'sail_tent 0 .4|sacks 2.2 -.4|woodpile -2.6 -.2 .4|lantern 1.8 -1.7',
  reef: 'coral 0 0 0 1.7|coral 1.6 -.5 1 1|coral -1.5 -.2 2 1.2|rock .4 1.4|kelp 2.6 .6',
  arms: 'weapon_rack 0 0|banner -1.9 .4|crate 1.9 -.2 .3|barrel 2.9 .3',
  cook: 'hearth 0 .4|table -2.8 -.6 .3|cask 3.4 .2|sacks -4 .8',
  green: 'garden_bench 0 .2|flower_bed -2.1 .2|flower_bed 2.1 .2|bush 3.6 .6|bush -3.6 .5',
  pumps: 'pipes 0 .3|bath_stove 2.5 .2|barrel -1.8 0|chain_link -3.6 -.4 .4 .7',
  ruin: 'pillar_broken 0 0|rubble 1.5 -.5|pillar -1.9 .6 0 1.2|blocks 3 .2 .4',
  kings: 'statue -3 0 0 1.25|brazier -1.3 -.3|brazier 1.3 -.3|statue 3 0 0 1.25',
  bath: 'bath_tub -1.4 0|bath_tub 1.3 .2|laundry 3.8 .6 -.2|urn -3 .2',
  paint: 'easel -1.3 0|easel 1.3 .2 -.3|table 3.5 0 -.3|statue -3.6 .3 0 1.2',
  bell: 'bell_frame 0 0 0 1.2|bell_rope 2.9 -.2|candles -2.2 -.4|candles 2 -1.4',
  clams: 'giant_clam 0 0 0 1.7|giant_clam 2.8 -.4 .4 .9|shells 1.2 -1.6|kelp -2 .4',
  gems: 'crystal_blue 0 0 0 2.2|crystal_blue 2 -.5 1 1.3|rock_large -2.2 .3 0 .8|crystal_blue -1.2 -1.4 2 .8',
};
const parts = (t: string) => t.split('|').filter(Boolean).map((p) => p.split(' '));
const shapeOf = (at: Pt, form: string, w: number, h: number): { f: Sdf; reach: number } => form.includes('r')
  ? { f: (x, z) => Math.max(sdCircle(at.x, at.z, w)(x, z), -sdCircle(at.x, at.z, h)(x, z)), reach: w + 2 }
  : { f: (form.includes('o') ? sdEllipse : sdBox)(at.x, at.z, w, h, form.includes('x') ? 0 : Math.PI / 4), reach: Math.max(w, h) * 1.5 + 2 };
/** Halbmesser einer offenen Mitte (Form `c`): Der Weg führt außen herum, siehe `core` in types.ts */
export const coreOf = (soil: string): { core?: number } => { const m = /[A-Z]c 0 [\d.]+ ([\d.]+)/.exec(soil); return m ? { core: +m[1]! } : {}; };
/** Boden eines Raums */
export function ground(x: RoomCtx, text: string) {
  /* Am Start hält der Kartenbau 7 m frei; vier Helden genügen 4,8 m, dazu die Wege hinaus */ if (x.room.slot === 'start') { const { c, room: r } = x; c.keep(sdCircle(r.x, r.z, r.r), r, r.r, 0); c.keep(sdCircle(r.x, r.z, isFree(r) ? 6.2 : 4.8), r, 8); for (const l of x.plan.links) if (l.a === r || l.b === r) c.keepPath(l.pts, 1.6); }
  for (const [k, ...n] of parts(text)) {
    const [rt, up, w, h = w] = n.map(Number) as [number, number, number, number?], form = k!.slice(1), turn = isFlipped(x.room), o = form.includes('x') ? (turn ? [up, rt] as const : [rt, up] as const) : off(turn ? -rt : rt, up), at = { x: x.room.x + o[0], z: x.room.z + o[1] }, hole = HOLE[k![0]!], g = FLOOR[k![0]!], /* schmaler verschwände das Wasser unter seiner eigenen Kante */ min = hole === F.water && !form.includes('r') ? 2.7 : 0, { f: raw, reach } = shapeOf(at, form, Math.max(min, w), Math.max(min, h!)), f = turn ? flipped(at, raw) : raw;
    if (hole !== undefined) { /* Bleibt zwischen den Laufwegen nur ein Rest übrig, wäre es kein Becken mehr, sondern ein Rinnsal */ if (form.includes('c')) x.c.keep(f, at, reach, 0); /* quer durch ein Becken geschnitten sähe es zerstückelt aus */ const least = isFree(x.room) && !form.includes('c') ? 0.62 : 0.4; let all = 0, free = 0; x.c.each(f, at, reach, 0, (i) => { all++; if (!x.c.lane[i] && !x.c.solid[i]) free++; }); if (free > 14 && free > all * least) x.c.block(f, at, reach, hole, 0); } else x.c.each(f, at, reach, k![0] === 'M' || k![0] === 'D' ? 1.2 : 0, (i) => { if (!x.c.solid[i] && x.c.owner[i] === x.room.id + 1) x.c.ground[i] = g!; });
  }
}
/** Säumt Kanten und Wände: anderswo stünde es nur im Weg */ const EDGING = /^(bridge_rail|fence|net_rack|fish_rack|pipes)$/;
/** Steht auf Pfählen oder lag schon immer im Wasser */ const WET = new Set<PropKind>(['stilt_hut', 'ship_stern', 'boat_wreck', 'sea_stack', 'mast', 'bell_tower', 'bell_frame', 'anchor']);
/** Dinge eines Raums; Gruppen drehen sich nicht mit, sie blicken immer in die Kamera */
export function things(x: RoomCtx, text: string, rt = 0, up = 0, wet = false) {
  const turn = isFlipped(x.room) ? -1 : 1;
  for (const [k, a, b, rot = '0', scale = '1'] of parts(text)) {
    if (k![0] === '@') { things(x, SETS[k!.slice(1)]!, rt + +a!, up + +b!); continue; }
    const inSolid = wet || k![0] === '~', kind = (k![0] === '~' ? k!.slice(1) : k!) as PropKind, [dx, dz] = off((rt + +a!) * turn, up + +b!); const put = (r: number, u: number, k = 1, over = inSolid) => { const [ex, ez] = off(r * turn, u); return x.c.prop(kind, x.room.x + dx + ex, x.room.z + dz + ez, { rot: CAM + +rot * turn, scale: +scale * k, ...(over ? { inSolid: true } : {}), ...(+a! || +b! > 3.2 || !inSolid ? {} : /* Wahrzeichen im Mittelbecken */ { onLane: true, tall: true }) }); };
    if (put(0, 0) || isFree(x.room) || x.plan.free || EDGING.test(kind) || (COLLIDE[kind] ?? 0) * +scale < 0.75) continue;
    // Großes, das ein Ausgang verdrängt, sucht sich daneben Platz: Es gibt dem Raum seinen Namen
    search: for (const [k, over] of [[1, inSolid], [0.85, inSolid], ...(WET.has(kind) ? [[1, true] as const] : []), [0.7, inSolid || WET.has(kind)]] as const) for (const d of [0.7, 1.4, 2.2, 3, 3.8, 4.8, 6]) for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6, r = exact.sin(t) * d, u = exact.cos(t) * d, h = up + +b! + u; if (h > Math.max(9.4, up + +b! + 0.4) || h < (+b! + up > 3 ? 3 : -8) || Math.abs(rt + +a! + r) > 11.5) continue; if (put(r, u, k, over)) break search; }
  }
}
