/**
 * Gelände der Waldorte: Was den Umriss eines Raums und seine Mitte unverwechselbar macht. Wasser, Fels, Klüfte und Waldzungen schneiden vom Rand her in die Lichtung,
 * auf dem Boden liegen Bachbett, Fahrspuren, Mosaik oder Laub. Angaben in Bildmaßen als Anteil des Raumradius: rechts, oben. Laufwege und die Mitte bleiben immer frei.
 */
import { exact } from '../../../../../core/exact';
import type { PropKind } from '../../../../../contracts/ids';
import { hypot, wrapAngle } from '../../../../../core/math';
import { BACK, COLLIDE, GROUND as G, SOLID, sdCircle, type Pt } from '../../canvas';
import { Stage, type RoomCtx } from '../../stage';
import type { GenRoom } from '../../plan';
import { isFlipped, isFree } from '../free_kit';
import { inView as seen, sealed, sdLine, type Spot } from './kit';

/** Bildmaße -> Welt; in freien Expeditionen manchmal spiegelverkehrt */ const inView = (r: GenRoom, v: number, u: number): Pt => seen(r, isFlipped(r) ? -v : v, u);
const spot = (q: Pt): Spot => [q.x, q.z];
/** Zunge vom Rand bis zur Spitze (v, u). Liegt dort ein Ausgang, weicht sie zur Seite aus; findet sie keinen Platz, entfällt sie. */
export function tongue(x: RoomCtx, fill: number, v: number, u: number, half: number, bend = 0): boolean {
  const { c, room: r } = x, d = Math.max(Math.min(hypot(v, u) * r.r, 7.4), r.r * 0.42 + half * 0.6), base = exact.atan2(v, u);
  for (const turn of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75]) {
    const a = base + turn, at = (k: number, s = 0): Pt => inView(r, exact.sin(a + s) * k, exact.cos(a + s) * k), tip = at(d), far = at(r.r * 1.35, bend), gone = at(r.r * 1.7, bend * 1.6), world = exact.atan2(tip.x - r.x, tip.z - r.z);
    if (x.exits.some((e) => Math.abs(wrapAngle(e - world)) < 0.42 + half / r.r)) continue;
    const seal = sealed(c), id = r.id + 1, mid = { x: (tip.x + gone.x) / 2, z: (tip.z + gone.z) / 2 };
    // In freien Expeditionen kommen die Wege von überall: Bliebe von der Zunge nur ein Rest, sucht sie eine andere Richtung
    if (isFree(r)) { let all = 0, lane = 0; c.each(sdLine([spot(tip), spot(far), spot(gone)], half), mid, r.r + half + 4, 0.9, (i) => { if (c.solid[i] || c.owner[i] !== id) return; all++; if (c.lane[i]) lane++; }); if (lane > all * 0.3) continue; }
    c.each(sdLine([spot(tip), spot(far), spot(gone)], half), mid, r.r + half + 4, 0.9, (i) => { if (c.solid[i]) { if (c.fill[i] !== SOLID.wall && !c.owner[i]) c.fill[i] = fill; return; } if (c.lane[i] || c.owner[i] !== id) return; c.solid[i] = 1; c.fill[i] = fill; seal[i] = 1; });
    if (fill === SOLID.water) c.paint(sdLine([spot(tip), spot(far)], half + 1.5), mid, r.r + half + 4, G.shallow, 0.8);
    if (fill === SOLID.void) c.paint(sdLine([spot(at(d - 2.2)), spot(tip)], half * 0.5 + 0.4), tip, half + 5, G.dirt, 1);
    return true;
  }
  return false;
}
/** Streifen quer durch den Raum, `off` = Abstand von der Mitte in m, `a` = Richtung (0 = von links nach rechts) */
export function band(x: RoomCtx, ground: number, a: number, off: number, half: number, rough = 0.7, bow = 0) {
  const r = x.room, R = r.r * 1.2, p = (t: number, s: number) => spot(inView(r, exact.cos(a) * t - exact.sin(a) * s, exact.sin(a) * t + exact.cos(a) * s)); x.c.paint(sdLine([p(-R, off), p(-R * 0.4, off + bow), p(R * 0.4, off - bow), p(R, off)], half), r, r.r * 1.4 + 4, ground, rough);
}
export const blot = (x: RoomCtx, ground: number, v: number, u: number, k: number, rough = 0.9) => { const q = inView(x.room, v * x.room.r, u * x.room.r); x.c.paint(sdCircle(q.x, q.z, k), q, k + 3, ground, rough); };
/** Niedrige Deckung am Rand der freien Mitte: hüfthoch, nie auf Laufwegen */
export function cover(x: RoomCtx, list: [kind: PropKind, v: number, u: number, rot?: number, scale?: number, variant?: number][]) {
  for (const [kind, v, u, rot = 0, scale = 1, variant] of list) { const q = inView(x.room, v * x.room.r, u * x.room.r); if (x.c.clear(q.x, q.z, (COLLIDE[kind] ?? 0.4) * scale + 0.9)) new Stage(x.c, x.rng, q.x, q.z, BACK + Math.PI, x.room.id).put(kind, 0, 0, rot, { scale, ...(variant === undefined ? {} : { variant }) }); }
}
const W = SOLID.water, K = SOLID.cliff, V = SOLID.void, F = SOLID.forest, R = SOLID.ruin;

export type ReliefId = 'brook' | 'pond' | 'twin' | 'nose' | 'neck' | 'rift' | 'fingers' | 'court' | 'ruts' | 'leaves' | 'fields' | 'marsh' | 'quarry' | 'embers' | 'veins' | 'terrace' | 'boards';
export interface Relief { land(x: RoomCtx): void; /** kommt nach den Szenen, damit es ihnen keinen Platz nimmt */ low?(x: RoomCtx): void }
const RELIEFS: Record<ReliefId, Relief> = {
  /** Bachlauf quer durch die Lichtung, darin Trittsteine; an beiden Rändern wird er tief */
  brook: {
    land(x) { const a = -0.45, off = -x.room.r * 0.3; tongue(x, W, 0.8, -0.72, 2.6); tongue(x, W, -0.8, 0.12, 2.6); band(x, G.moss, a, off, 3.6, 1.2, 1.4); band(x, G.shallow, a, off, 2.1, 0.7, 1.4); for (let i = -2; i <= 2; i++) blot(x, G.stone, i * 0.09, -0.3 - i * 0.045 + (i % 2) * 0.05, 0.75, 0.2); tongue(x, K, 0.72, 0.42, 2); },
    low(x) { cover(x, [['rock', -0.52, -0.16, 0, 1.2], ['driftwood', 0.42, -0.62, 0.6, 1.3], ['reeds', -0.62, -0.02], ['reeds', 0.6, -0.5], ['rock', 0.5, -0.24, 0, 0.9]]); },
  },
  /** Teich, der von vorn rechts bis nah an die Mitte reicht */
  pond: { land(x) { blot(x, G.moss, 0.5, -0.35, 5.6, 1.4); tongue(x, W, 0.62, -0.44, 3.6, 0.2); tongue(x, F, -0.72, -0.4, 2); blot(x, G.dirt, -0.35, 0.3, 2.6, 1.6); }, low(x) { cover(x, [['reeds', 0.42, -0.62], ['reeds', 0.72, -0.05], ['log', -0.45, -0.42, 0.5, 0.9, 0], ['rock', 0.3, -0.56, 0, 1.1]]); } },
  /** Halbinsel: links und rechts Wasser, dazwischen bleibt eine Landbrücke */
  twin: { land(x) { tongue(x, W, -0.62, -0.2, 3, -0.2); tongue(x, W, 0.66, 0.16, 2.8, 0.2); band(x, G.moss, 1.3, 0, 2.6, 1.6, 1); blot(x, G.path, 0, -0.45, 2.2, 1.4); }, low(x) { cover(x, [['reeds', -0.48, -0.42], ['rock', 0.5, -0.2, 0, 1.2], ['stump', -0.46, 0.2, 0, 1.1, 0], ['reeds', 0.6, 0.42]]); } },
  /** Felsnase, um die der Raum herumführt */
  nose: { land(x) { tongue(x, K, -0.52, 0.34, 3, 0.25); tongue(x, K, 0.78, -0.52, 2.2); blot(x, G.stone, -0.25, 0.25, 3, 1.6); band(x, G.path, 0.7, -3, 1.2, 1.1, 1); }, low(x) { cover(x, [['rock', -0.36, -0.1, 0, 1.3], ['rubble', 0.45, -0.4, 0, 1.2], ['rock', 0.6, -0.2, 0, 1], ['rock', -0.6, -0.12, 0, 0.9]]); } },
  /** Hohlweg: Zwei Felsen lassen in der Mitte nur eine Pforte, dahinter wird es wieder weit */
  neck: { land(x) { tongue(x, K, -0.56, -0.04, 2.8); tongue(x, K, 0.58, -0.1, 2.8); band(x, G.path, 1.45, 0, 2.2, 1.3, 0.8); blot(x, G.stone, 0, 0, 2.4, 1.2); }, low(x) { cover(x, [['rock', -0.42, -0.4, 0, 1.2], ['rock', 0.44, 0.26, 0, 1.2], ['rubble', 0.4, -0.5, 0, 1.1], ['roots', -0.4, 0.34, 0, 1.4]]); } },
  /** Kluft: Der Boden ist aufgerissen, der Riss läuft bis nah an die Mitte aus */
  rift: { land(x) { tongue(x, V, -0.54, -0.36, 2.2, 0.35); tongue(x, V, 0.74, 0.3, 1.9, -0.3); band(x, G.dirt, 0.62, -0.6, 1, 1.1, 1.2); blot(x, G.stone, 0.35, -0.4, 2.6, 1.5); }, low(x) { cover(x, [['rubble', -0.3, -0.52, 0, 1.2], ['rock', 0.52, -0.02, 0, 1.2], ['rock', -0.56, 0.06, 0, 1]]); } },
  /** Der Wald greift mit drei Zungen in die Lichtung */
  fingers: { land(x) { tongue(x, F, -0.58, -0.42, 2.2, 0.3); tongue(x, F, 0.62, -0.4, 2.2, -0.3); tongue(x, F, -0.74, 0.32, 1.9); band(x, G.moss, 0.3, 2.6, 1.7, 1.3, 1); band(x, G.dirt, 0.3, -2.8, 1.2, 1.2, 1); }, low(x) { cover(x, [['stump', -0.36, -0.42, 0, 1.2, 0], ['log', 0.42, -0.56, 0.4, 1, 1], ['roots', 0.5, -0.12, 0, 1.6], ['fern', -0.5, -0.1]]); } },
  /** Alter Platz: Bodenmosaik mit Strahlen, an einer Seite weggebrochen, Mauerreste ragen herein */
  court: {
    land(x) {
      const r = x.room, k = r.r; tongue(x, R, 0.74, -0.42, 2.1); tongue(x, R, -0.74, -0.36, 2.1); blot(x, G.stone, 0, 0, k * 0.64, 0.7); blot(x, G.tile, 0, 0, k * 0.5, 0.2); blot(x, G.stone, 0, 0, k * 0.34, 0.1); blot(x, G.tile, 0, 0, k * 0.24, 0.1); blot(x, G.moss, 0.34, -0.34, 2.8, 1.8); blot(x, G.grass, -0.46, 0.22, 2, 1.6);
      for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.3; x.c.paint(sdLine([spot(inView(r, exact.sin(a) * k * 0.5, exact.cos(a) * k * 0.5)), spot(inView(r, exact.sin(a) * k * 0.72, exact.cos(a) * k * 0.72))], 0.7), r, k + 4, G.tile, 0.2); }
    },
    low(x) { cover(x, [['pillar_broken', -0.5, -0.24, 0.4, 0.9], ['pillar_broken', 0.52, -0.2, 2, 0.9], ['rubble', 0.38, -0.5, 0, 1.1], ['urn', -0.44, -0.44]]); },
  },
  /** Karrenplatz: zwei tiefe Fahrspuren im Bogen, dazwischen Pfützen */
  ruts: { land(x) { tongue(x, F, 0.72, -0.46, 2.1); tongue(x, F, -0.76, 0.18, 2); for (const o of [-1.5, 1.5]) band(x, G.path, 0.35, o - 1.2, 0.8, 0.5, 2.2); blot(x, G.shallow, -0.22, -0.36, 1.5, 0.8); blot(x, G.shallow, 0.3, 0.06, 1.2, 0.7); blot(x, G.shallow, -0.42, 0.02, 1, 0.6); blot(x, G.moss, 0.42, -0.34, 2.2, 1.4); }, low(x) { cover(x, [['crate', -0.46, -0.4, 0.5], ['barrel', -0.38, -0.5], ['stump', 0.5, -0.24, 0, 1, 0], ['log', 0.42, -0.6, 0.3, 0.9, 1]]); } },
  /** Laub und Moos liegen in Streifen, wie der Wind sie gelegt hat */
  leaves: { land(x) { tongue(x, K, 0.68, -0.4, 2.4, 0.2); tongue(x, F, -0.66, -0.42, 2.3); for (let i = -2; i <= 2; i++) band(x, i % 2 ? G.moss : G.path, -0.5, i * 2.6, 0.75, 0.9, 1.4); }, low(x) { cover(x, [['log', -0.4, -0.5, 0.7, 1, 0], ['rock', 0.5, -0.12, 0, 1.2], ['roots', -0.52, -0.06, 0, 1.5], ['stump', 0.36, -0.54, 0, 1, 1]]); } },
  /** Äcker mit einem Wassergraben */
  fields: { land(x) { tongue(x, W, -0.56, -0.36, 1.5, 0.5); tongue(x, F, 0.78, -0.3, 1.8); for (let i = -1; i <= 1; i++) band(x, G.field, 0.12, i * 4.4 - 1, 1.3, 0.3); band(x, G.path, 1.4, 2.4, 1, 0.8, 0.6); }, low(x) { cover(x, [['fence', -0.4, -0.5, 0.3, 1, 2], ['haystack', 0.52, -0.34, 0, 0.9, 1], ['wheat', 0.4, -0.52], ['wheat', -0.5, 0.06], ['stump', -0.34, 0.34, 0, 0.9, 0]]); } },
  /** Sumpf: flaches Wasser mit Moosinseln, an den Seiten bodenlos */
  marsh: { land(x) { tongue(x, W, 0.64, -0.34, 2.6, -0.3); tongue(x, W, -0.6, -0.48, 2.4, 0.3); tongue(x, W, -0.76, 0.28, 2); blot(x, G.shallow, 0.16, -0.2, 3.4, 1.8); blot(x, G.shallow, -0.3, 0.18, 2.4, 1.6); blot(x, G.moss, 0.1, -0.12, 1.6, 0.8); blot(x, G.moss, -0.36, 0.2, 1.1, 0.6); }, low(x) { cover(x, [['reeds', 0.44, -0.12], ['reeds', -0.42, -0.24], ['stump', 0.36, -0.46, 0, 1, 1], ['roots', -0.5, 0.04, 0, 1.5], ['mushroom_glow', 0.52, 0.2, 0, 1.1]]); } },
  /** Bruch: große Stufe im Fels, davor Geröll */
  quarry: { land(x) { tongue(x, K, 0.54, 0.3, 3.4, -0.2); tongue(x, K, -0.72, -0.44, 2.4, 0.2); blot(x, G.stone, 0.3, 0.1, 3.2, 1.8); blot(x, G.path, -0.3, -0.3, 2.8, 1.6); }, low(x) { cover(x, [['rock', 0.42, -0.18, 0, 1.4], ['rubble', 0.5, -0.4, 0, 1.3, 3], ['rock', -0.44, -0.18, 0, 1.1], ['rock', 0.3, -0.52, 0, 0.9]]); } },
  /** Brandplatz: Aschering um eine alte Feuerstelle */
  embers: { land(x) { const k = x.room.r; tongue(x, F, -0.7, -0.38, 2.2); tongue(x, K, 0.72, -0.36, 2.2); blot(x, G.dirt, 0, 0, k * 0.62, 1.4); blot(x, G.ash, 0, 0, k * 0.44, 1); blot(x, G.stone, 0, 0, k * 0.26, 0.5); blot(x, G.dirt, 0, 0, k * 0.15, 0.4); for (const [v, u] of [[0.4, -0.3], [-0.42, 0.2], [0.3, 0.36]] as const) blot(x, G.ash, v, u, 1.4, 1); }, low(x) { cover(x, [['log', -0.46, -0.3, 1.1, 0.9, 0], ['log', 0.46, -0.3, -1.1, 0.9, 1], ['stump', 0.52, 0.02, 0, 1, 0], ['bones', -0.36, -0.52]]); } },
  /** Kranker Boden: Adern laufen aus der Mitte in den Rand */
  veins: { land(x) { const r = x.room, k = r.r; tongue(x, F, 0.64, -0.42, 2.3, 0.3); tongue(x, F, -0.62, -0.34, 2.3, -0.3); blot(x, G.moss, 0, 0, k * 0.55, 2); for (let i = 0; i < 7; i++) { const a = i * 0.8976 + 0.2, at = (d: number, s: number) => spot(inView(r, exact.sin(a + s) * d * k, exact.cos(a + s) * d * k)); x.c.paint(sdLine([at(0.12, 0), at(0.42, 0.24), at(0.85, 0.05)], 0.6), r, k + 4, G.corrupted, 0.5); } blot(x, G.corrupted, 0, 0, 2, 0.8); }, low(x) { cover(x, [['roots', -0.44, -0.26, 0, 1.8], ['roots', 0.46, -0.22, 2, 1.8], ['thorns', 0.36, -0.52, 0, 1.3], ['thorns', -0.52, 0.1, 1, 1.3], ['mushroom_glow', -0.34, -0.5, 0, 1.2]]); } },
  /** Terrasse: unten Pflaster, oben Erde, dazwischen eine Kante aus Mauerresten */
  terrace: { land(x) { tongue(x, R, -0.6, 0.06, 2.4, 0.1); tongue(x, R, 0.7, -0.02, 2.2, -0.1); band(x, G.stone, 0, -x.room.r * 0.36, x.room.r * 0.3, 0.9, 0.6); band(x, G.moss, 0, 0.4, 0.8, 0.7, 0.4); blot(x, G.dirt, 0.2, 0.4, 3, 1.6); }, low(x) { cover(x, [['wall_ruin', -0.42, 0.04, 0, 0.8, 3], ['wall_ruin', 0.5, 0.02, 0.1, 0.8, 3], ['rubble', 0.42, -0.44, 0, 1], ['pillar_broken', -0.46, -0.44, 0.6, 0.9]]); } },
  /** Bretterboden mit Lücken über nassem Grund */
  boards: { land(x) { tongue(x, W, 0.7, -0.38, 2.5, 0.2); tongue(x, W, -0.72, -0.24, 2.3, -0.2); for (let i = -2; i <= 2; i++) band(x, i === 1 ? G.dirt : G.wood, 0.15, i * 2.1 - 0.6, 0.92, 0.12); blot(x, G.dirt, 0.4, 0.36, 2.2, 1.2); }, low(x) { cover(x, [['barrel', -0.48, -0.06], ['crate', 0.5, -0.12, 0.4], ['crate', 0.42, -0.3, 0.9], ['log', -0.4, -0.46, 0.2, 0.9, 1], ['reeds', 0.54, -0.5]]); } },
};

/** Welcher Raum welches Gelände hat. Innerhalb eines Auftrags wiederholt sich möglichst keines. */
const MAP: Record<string, Record<string, ReliefId>> = {
  q_woods_fog: { S: 'leaves', A: 'veins', F: 'pond', B: 'rift', D: 'fingers', H: 'court', E: 'terrace' },
  q_woods_cutters: { S: 'ruts', A: 'brook', B: 'embers', C: 'quarry', E: 'twin', H: 'rift', F: 'pond' },
  q_woods_hunter: { S: 'nose', A: 'fingers', B: 'neck', C: 'nose', D: 'quarry', F: 'rift', E: 'embers' },
  q_woods_thorns: { S: 'fingers', A: 'veins', B: 'neck', C: 'court', F: 'terrace', D: 'fingers', E: 'leaves' },
  q_woods_stag: { S: 'pond', A: 'court', L: 'brook', R: 'terrace', M: 'embers', N: 'nose' },
  q_woods_letters: { S: 'brook', A: 'twin', B: 'neck', C: 'marsh', E: 'nose', D: 'pond' },
  q_woods_herbs: { S: 'fields', A: 'court', B: 'terrace', C: 'fields', D: 'pond', E: 'brook' },
  q_woods_wagon: { S: 'quarry', A: 'ruts', B: 'twin', C: 'nose', H: 'boards', E: 'pond' },
  q_woods_flour: { S: 'twin', A: 'brook', B: 'fields', C: 'ruts', D: 'pond' },
  q_woods_scouts: { S: 'leaves', A: 'embers', B: 'rift', C: 'terrace', D: 'court', E: 'nose' },
  q_woods_graves: { S: 'ruts', A: 'terrace', B: 'nose', C: 'rift', D: 'veins' },
  q_woods_roots: { S: 'nose', A: 'marsh', B: 'twin', C: 'veins', H: 'nose', D: 'boards', E: 'pond' },
  q_woods_greymaw: { S: 'fingers', A: 'ruts', B: 'fields', C: 'quarry', E: 'brook', D: 'pond' },
  q_woods_piper: { S: 'pond', A: 'marsh', B: 'twin', C: 'fingers', D: 'neck', E: 'pond' },
  q_valtheris_carpenters: { S: 'brook', A: 'ruts', B: 'boards', E: 'twin' },
  q_valtheris_honey: { S: 'quarry', A: 'fields', B: 'brook', C: 'leaves', F: 'pond', D: 'ruts' },
  q_valtheris_ambush: { S: 'quarry', A: 'embers', B: 'court', C: 'ruts', D: 'quarry', E: 'terrace' },
  q_valtheris_post: { S: 'twin', A: 'quarry', B: 'neck', C: 'embers', D: 'rift' },
  q_valtheris_poacher: { S: 'leaves', A: 'nose', B: 'neck', E: 'pond', C: 'quarry', D: 'embers' },
  q_sanctum_resin: { S: 'ruts', A: 'fingers', B: 'veins', C: 'brook', E: 'rift' },
  q_sanctum_mushrooms: { S: 'nose', A: 'fingers', B: 'veins', C: 'pond', D: 'marsh', E: 'brook' },
  q_ash_colliers: { S: 'fingers', A: 'embers', B: 'quarry', C: 'fingers', E: 'ruts' },
  q_cit_forest: { S: 'rift', A: 'rift', B: 'court', C: 'veins', D: 'neck', E: 'leaves' },
  q_frost_resin: { S: 'brook', A: 'quarry', B: 'leaves', C: 'embers', E: 'brook', D: 'fingers' },
  q_doors_mill: { S: 'fields', A: 'quarry', B: 'embers', C: 'pond', D: 'neck', E: 'nose' },
  q_doors_lodge: { S: 'quarry', A: 'leaves', B: 'neck', C: 'nose', D: 'embers', E: 'fingers' },
  q_doors_dough: { S: 'twin', A: 'veins', B: 'neck', C: 'ruts', E: 'fields' },
  q_doors_collector: { S: 'leaves', A: 'brook', B: 'neck', C: 'pond', D: 'rift', E: 'embers' },
  q_sands_handles: { S: 'ruts', A: 'fields', B: 'leaves', C: 'quarry', E: 'ruts', X: 'nose' },
  q_cellar_moss: { S: 'fingers', A: 'nose', B: 'brook', C: 'veins', E: 'twin', X: 'marsh' },
  q_morning_roses: { S: 'fingers', A: 'leaves', B: 'neck', C: 'fingers', D: 'quarry', E: 'court' },
};
/** Kennung eines Auftragsorts (`q_woods_fog`) und Raum (`A`) */
export const reliefOf = (place: string, room: string): Relief | undefined => { const id = MAP[place]?.[room]; return id && RELIEFS[id]; };
