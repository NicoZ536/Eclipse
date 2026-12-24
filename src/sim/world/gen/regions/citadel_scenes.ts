/**
 * Werkzeug der Zitadelle: gebrochene Schollen, Wege aus bleichem Palaststein, Risse und Paare.
 * Bodensprache: Stein und Platten sind gebaut (Weg, Platz), Erde und Kruste sind die nackte Scholle, Verderbnis ist ein Riss.
 */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, clamp, dist, lerp, wrapAngle, hypot } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, type MapCanvas, type PropOpts, type Pt, type Sdf } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { wall } from './shared';

const G = GROUND;
export const polar = (o: Pt, ang: number, d: number): Pt => ({ x: o.x + exact.sin(ang) * d, z: o.z + exact.cos(ang) * d });

// ------------------------------------------------------------ Formen
/** Beliebiges Vieleck, gerade scharfe Kanten. */
export const sdPoly = (v: Pt[]): Sdf => {
  const e = v.map((a, i) => { const b = v[(i || v.length) - 1]!, ex = b.x - a.x, ez = b.z - a.z; return { x: a.x, z: a.z, bz: b.z, ex, ez, q: 1 / (ex * ex + ez * ez) }; });
  return (x, z) => {
    let d = Infinity, inside = false;
    for (const k of e) {
      const wx = x - k.x, wz = z - k.z, t = clamp((wx * k.ex + wz * k.ez) * k.q, 0, 1), px = wx - k.ex * t, pz = wz - k.ez * t; d = Math.min(d, px * px + pz * pz);
      if (k.z > z !== k.bz > z && x < (k.ex * wz) / k.ez + k.x) inside = !inside;
    }
    return inside ? -Math.sqrt(d) : Math.sqrt(d);
  };
};
/** Mandelform eines Auges: halbe Länge a, halbe Höhe b, Spitzen auf der lokalen x-Achse. */
export const lens = (at: Pt, a: number, b: number, rot: number): Sdf => {
  const R = (a * a + b * b) / (2 * b), off = R - b, c = exact.cos(rot), s = exact.sin(rot);
  return (x, z) => { const dx = x - at.x, dz = z - at.z, u = dx * c - dz * s, v = dx * s + dz * c; return Math.max(hypot(u, v - off), hypot(u, v + off)) - R; };
};
/** Bruchstück: Vieleck mit ungleich langen Kanten, Eckabstand zwischen lo und hi. */
export function crag(c: MapCanvas, at: Pt, lo: number, hi: number, n = c.rng.int(9, 13)): Sdf {
  const off = c.rng.range(0, TAU), sd = sdPoly(Array.from({ length: n }, (_, i) => polar(at, off + ((i + c.rng.range(-0.34, 0.34)) / n) * TAU, c.rng.range(lo, hi)))), core = lo * 0.5 - 1.5;
  return (x, z) => { const d = Math.sqrt((x - at.x) ** 2 + (z - at.z) ** 2); return d > hi + 1.5 ? d - hi : d < core ? d - core - 1.5 : sd(x, z); }; // nur der Randstreifen braucht das Vieleck
}
/** Splitter: spitz in Richtung `rot`, hinten stumpf */
export const shard = (c: MapCanvas, at: Pt, rot: number, m: number): Sdf => sdPoly([1, 0.52, 0.42, 0.74, 0.5, 0.38].map((k, i) => polar(at, rot + (i / 6) * TAU, k * m * c.rng.range(0.8, 1.05))));
export const both = (...l: Sdf[]): Sdf => (x, z) => { let d = Infinity; for (const f of l) d = Math.min(d, f(x, z)); return d; };

// ------------------------------------------------------------ Boden
/** Gibt dem Raum seinen Umriss; bereits gelegte Brücken behalten ihren Belag. */
export function lay(x: RoomCtx, sd: Sdf, ground: number = G.dirt, rough = 0.5) {
  const { c, room: r } = x; c.each(sd, r, r.r * 1.5 + 4, rough, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = ground; } c.owner[i] = r.id + 1; });
}
/** Gebrochene Scholle als Raumumriss */
export const floe = (x: RoomCtx, lo = 0.9, hi = 1.18, n?: number): Sdf => crag(x.c, x.room, x.room.r * lo, x.room.r * hi, n);
/** Beißt eine runde Lücke in den Rand: aus der Scheibe wird ein Halbmond. */
export function bite(x: RoomCtx, ang: number | undefined, d: number, rad: number) {
  if (ang === undefined) return; const p = polar(x.room, ang, d); x.c.block(crag(x.c, p, rad * 0.86, rad * 1.1), p, rad + 2, SOLID.void, 0.4);
}
/** Färbt nur den eigenen Raumboden, Brücken bleiben unberührt. */
export function tone(x: RoomCtx, sd: Sdf, ground: number, rough = 0) { const { c, room: r } = x; c.each(sd, r, r.r * 1.6, rough, (i) => { if (!c.solid[i] && c.owner[i] === r.id + 1) c.ground[i] = ground; }); }
/** Palaststein von jedem sichtbaren Ausgang zur Mitte, leicht versetzt statt schnurgerade. */
export function ways(x: RoomCtx, half = 1.8) {
  const { c, room: r } = x;
  for (const l of x.plan.links) {
    if (l.kind === 'secret' || (l.a !== r && l.b !== r)) continue;
    const pts: Pt[] = []; for (const q of l.a === r ? l.pts : [...l.pts].reverse()) { const d = dist(q.x, q.z, r.x, r.z); if (d > r.r * 1.3) break; const k = Math.min(1, d / 4) * Math.min(1, Math.max(0, r.r * 1.1 - d) / 3); pts.push({ x: q.x + (c.noise(q.x, q.z, 6, 61) - 0.5) * 3 * k, z: q.z + (c.noise(q.x, q.z, 6, 62) - 0.5) * 3 * k }); }
    if (pts.length > 1) c.paintPath(pts, l.kind === 'main' ? half : half * 0.72, G.stone, 0.6);
  }
}
/** Gepflasterter Platz mit ausgebrochenem Rand; (lx, lz) verschiebt ihn aus der Mitte. */
export function plaza(x: RoomCtx, rad: number, lx = 0, lz = 0) {
  const p = { x: x.room.x + lx, z: x.room.z + lz }; tone(x, crag(x.c, p, rad * 0.9, rad * 1.16), G.stone, 0.9); tone(x, crag(x.c, p, rad * 0.66, rad * 0.82), G.tile, 0.5);
}
/** Bogenstück eines großen Bodenzeichens, mit Lücken */
export const arc = (at: Pt, rad: number, half: number, gaps: (t: number) => boolean): Sdf => (x, z) => (gaps(exact.atan2(x - at.x, z - at.z)) ? 9 : Math.abs(hypot(x - at.x, z - at.z) - rad) - half);
/** Schwarze Sonne als Bodensiegel: dunkle Scheibe, ungleich lange Strahlen aus bleichem Stein. */
export function seal(x: RoomCtx, disc: number, reach: number, n: number) {
  const { c, room: r } = x, len = Array.from({ length: n }, (_, i) => (c.rng.chance(0.14) ? 0.5 : i % 2 ? 0.76 : 1) * c.rng.range(0.9, 1)), off = c.rng.range(0, TAU);
  tone(x, sdCircle(r.x, r.z, reach + 0.6), G.dirt, 0.6);
  tone(x, (px, pz) => { const t = (wrapAngle(exact.atan2(px - r.x, pz - r.z) - off) / TAU + 1) * n, k = Math.round(t), f = Math.abs(t - k) * 2; return hypot(px - r.x, pz - r.z) - lerp(lerp(disc, reach, len[k % n]!), disc + 0.4, Math.min(1, f * 1.2)); }, G.tile);
  tone(x, sdCircle(r.x, r.z, disc), G.corrupted);
}
/** Riss im Boden: gezackte Linie von Abstand d0 nach d1 */
export function vein(x: RoomCtx, ang: number, d0: number, d1: number, half = 0.62) {
  const n = Math.max(3, Math.round(Math.abs(d1 - d0) / 1.7)), pts: Pt[] = []; let t = ang;
  for (let i = 0; i <= n; i++) { const d = lerp(d0, d1, i / n); pts.push(polar(x.room, t, d)); t += x.rng.range(-1, 1) / Math.max(2.4, Math.abs(d)); } x.c.paintPath(pts, half, G.corrupted);
}
/** Vorn brechen Keile aus der Scholle; an der Spitze läuft der Riss weiter, von unten strahlt Gold. */
export function splits(x: RoomCtx, n: number, depth = 3.2, avoid: number[] = []) {
  const { c, room: r, rng } = x, cand = Array.from({ length: 16 }, (_, i) => wrapAngle(BACK + Math.PI + ((i - 7.5) / 7.5) * 1.75)).filter((a) => ![...x.exits, ...avoid].some((e) => Math.abs(wrapAngle(e - a)) < 0.52)), used: number[] = [];
  for (const a of rng.shuffle(cand)) {
    if (used.length >= n) return; if (used.some((u) => Math.abs(wrapAngle(u - a)) < 0.6)) continue; used.push(a);
    const e = wall(x, a), d = depth * rng.range(0.75, 1.15), w = rng.range(0.15, 0.27) * (8 / r.r + 0.3), tip = polar(r, a + rng.range(-0.08, 0.08), e - d);
    c.block(sdPoly([polar(r, a - w, e + 4), polar(r, a - w * 0.55, e - d * 0.45), tip, polar(r, a + w * 0.8, e - d * 0.3), polar(r, a + w * 1.2, e + 4)]), polar(r, a, e), 7, SOLID.void);
    vein(x, a, e - d + 0.6, e - d - rng.range(2, 3.4)); if (used.length === 1) { const q = polar(r, a, e - d * 0.2); c.light(q.x, q.z, '#ffd58a', 13, 10, 0.4, 0.08); }
  }
}
/** Rückwand hinter dem Raum: Mauerrest mit Lücken, nur auf der Bildrückseite. */
export function apse(x: RoomCtx, half: number, thick: number, fill: number = SOLID.wall) {
  const { c, room: r } = x, t = rearmost(x, 0.5) + c.rng.range(-0.12, 0.12); if (exact.cos(t - BACK) < 0.25) return;
  c.each(sdCircle(r.x, r.z, r.r * 1.25 + thick), r, r.r * 1.3 + thick + 1, 0, (i, px, pz) => {
    const a = Math.abs(wrapAngle(exact.atan2(px - r.x, pz - r.z) - t)) / half; if (a >= 1 || !c.solid[i]) return;
    if (hypot(px - r.x, pz - r.z) < r.r * 1.1 + thick * Math.sqrt(1 - a * a) * clamp((0.8 - c.noise(px, pz, 5, 51)) * 3, -0.6, 1.25)) c.fill[i] = fill;
  });
}

// ------------------------------------------------------------ Lage
/** Freier Abstand zu allen Räumen und Brücken; hinter Rätselräumen bleibt Platz für die Kammer. */
export function gap(p: Plan, x: number, z: number, skip?: GenRoom): number {
  let s = 1e3; const near = (ox: number, oz: number, r: number) => { const dx = ox - x, dz = oz - z, d = dx * dx + dz * dz, m = s + r; if (m > 0 && d < m * m) s = Math.sqrt(d) - r; };
  for (const r of p.rooms) if (r !== skip) near(r.x, r.z, r.r + (r.type === 'puzzle' ? 8 : 0));
  for (const l of p.links) for (const q of l.pts) if (!skip || (q.x - skip.x) ** 2 + (q.z - skip.z) ** 2 >= skip.r * skip.r) near(q.x, q.z, l.width / 2);
  return s;
}
/** Sichtbare Zugänge (Geheimgänge verraten sich nicht). */
export function mouths(x: RoomCtx): number[] {
  const r = x.room; return x.plan.links.filter((l) => l.kind !== 'secret' && (l.a === r || l.b === r)).map((l) => { const pts = l.a === r ? l.pts : [...l.pts].reverse(), q = pts.find((o) => dist(o.x, o.z, r.x, r.z) >= r.r * 0.9) ?? pts[pts.length - 1]!; return exact.atan2(q.x - r.x, q.z - r.z); });
}
/** Länge der Augenwinkel der Arena in Raumradien */
export const EYE = 1.48;
/** Richtung der Augenwinkel der Bossarena: weit weg von Brücken und Kartenrand, möglichst quer im Bild. */
export function eyeAxis(p: Plan): number {
  const b = p.boss, d = b.r * EYE; let best = 0, bs = -Infinity;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI; let s = Infinity;
    for (const k of [0, Math.PI]) { const q = polar(b, a + k, d); s = Math.min(s, gap(p, q.x, q.z, b), q.x - 3, q.z - 3, p.w - 3 - q.x, p.h - 3 - q.z); }
    s = Math.min(s, 6) + Math.abs(exact.sin(a - BACK)) * 2.5; if (s > bs) { bs = s; best = a; }
  }
  return best;
}
/** Achse, deren beide Enden am weitesten von den Ausgängen entfernt liegen */
export function quiet(x: RoomCtx): number {
  let best = 0, bs = -1; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI; let s = 9; for (const e of x.exits) s = Math.min(s, Math.abs(wrapAngle(e - a)), Math.abs(wrapAngle(e - a - Math.PI))); if (s > bs + 1e-6) { bs = s; best = a; } } return best;
}
/** Bis zu n Richtungen, die `clear` rad Abstand zu allen Ausgängen und `space` rad untereinander halten, hinten zuerst. */
export function free(x: RoomCtx, n: number, clear: number, space: number): number[] {
  const out: number[] = []; for (let i = 0; i < 72 && out.length < n; i++) { const a = wrapAngle(BACK + (i % 2 ? 1 : -1) * ((i + 1) >> 1) * (TAU / 72)); if (!x.exits.some((e) => Math.abs(wrapAngle(e - a)) < clear) && !out.some((o) => Math.abs(wrapAngle(o - a)) < space)) out.push(a); } return out;
}
/** Freie Richtung, die im Bild am weitesten hinten liegt */
export const rearmost = (x: RoomCtx, clear = 0.6): number => free(x, 1, clear, 0)[0] ?? x.spots[0]!;
/** Kommt ein Punkt des Wegs näher als d an (x, z)? */
export const touches = (l: GenLink, at: Pt, d: number) => l.pts.some((q) => (q.x - at.x) ** 2 + (q.z - at.z) ** 2 < d * d);
/** Kanzel auf langen Brücken: Punkt in der Mitte oder null */
export function pulpit(p: Plan, l: GenLink): Pt | null {
  const out = l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r); if (l.kind !== 'main' || out.length < 11) return null;
  const m = out[out.length >> 1]!; for (const r of p.rooms) if (dist(r.x, r.z, m.x, m.z) < r.r + 10) return null;
  return p.links.some((k) => k !== l && touches(k, m, 13)) ? null : m;
}
/** So weit (rad) wenden sich seitliche Szenen der festen Kamera zu */
const TURN = 0.5;
/** Szenen auf freie Richtungen verteilen, `margin` Meter vor der echten Kante; vorn bleibt die Bühne offen. Seitliche Szenen drehen sich halb zum Betrachter. */
export function stand(x: RoomCtx, margin: number, ...list: ((s: Stage) => void)[]) {
  let n = 0; for (const f of list) for (let a = x.spot(); ; a = x.spot()) {
    if (a === undefined || (n && exact.cos(a - BACK) < -0.55)) return; const d = Math.min(wall(x, a - 0.2), wall(x, a), wall(x, a + 0.2)) - margin; if (d < x.room.r * 0.5) continue;
    const s = x.at(a, d); f(new Stage(s.c, s.rng, s.x, s.z, s.rot + clamp(wrapAngle(BACK + Math.PI - s.rot), -TURN, TURN), s.roomId)); n++; break;
  }
}

// ------------------------------------------------------------ Paare und Randstücke
/** Was dem zweiten eines Paars zustoßen kann */
const FALLEN: Partial<Record<PropKind, PropKind>> = { statue: 'statue_broken', pillar: 'pillar_broken', obelisk: 'rune_stone', banner: 'banner_torn' };
/** Zwei Requisiten, die einander meinen, aber nie exakt spiegeln – entweder beide oder keine. */
export function pair(s: Stage, kind: PropKind | [PropKind, PropKind], lx: number, lz: number, rot = 0, o: PropOpts = {}): boolean {
  const [l, r0] = Array.isArray(kind) ? kind : [kind, kind], { rng } = s, lit = s.c.lights.length, a = s.put(l, -lx, lz, rot + rng.range(-0.08, 0.08), { variant: 0, ...o }); if (!a) return false;
  const r = (!Array.isArray(kind) && rng.chance(0.4) && FALLEN[r0]) || r0, q = { variant: 1, ...o, scale: (o.scale ?? 1) * rng.range(0.84, 1.04) };
  if (r === 'statue_broken') q.variant = 0; // nur das Haupt liegt am Sockel: lange Trümmer lägen im Weg
  if (s.put(r, lx + rng.range(-0.05, 0.4), lz + rng.range(-0.4, 0.4), -rot + rng.range(-0.24, 0.24), q) || s.put(r, lx, lz, -rot, q)) return true;
  s.c.props.pop(); a.x = -999; s.c.lights.length = lit; return false; // auch aus dem Kollisionsraster heraus
}
/** Paar an den Hauptzugängen; `skip` lässt einzelne aus, damit es nicht überall gleich aussieht */
export function flank(x: RoomCtx, kind: PropKind | [PropKind, PropKind], d: number, side = 3.9, skip = 0.3, o: PropOpts = {}) { for (const e of mouths(x)) if (!x.rng.chance(skip)) pair(x.at(e, d), kind, side, 0, 0, o); }
/** Kristallgruppe: ein großer, ein paar kleine, ein Licht */
export const druse = (s: Stage, k = 1.3) => {
  if (!s.put('crystal_violet', 0, 0, 0.3, { scale: k })) return; const f = (s.rng.chance(0.5) ? 1 : -1), w = f * Math.max(0.9, k * 0.88), low = { light: false } as const;
  s.put('crystal_violet', w * 1.15, 0.25, 0.8, { ...low, scale: k * 0.62 }); s.put('crystal_violet', -w * 0.95, 0.5, 2, { ...low, scale: k * 0.46 }); s.put('crystal_violet', w * 1.95, 0.75, 1.4, { ...low, scale: k * 0.36 }); s.put('rubble', -w * 1.8, 0.3, 1, { scale: 0.6, collide: 0 });
};
/** Schmückt den Rand: Kristalle hinten, Bruch in Häufchen ringsum, die Mitte bleibt leer. */
export function fringe(x: RoomCtx, druses = 1, litter = 5, kinds: PropKind[] = ['rubble', 'rock', 'rubble', 'obsidian']) {
  for (const a of free(x, druses + 2, 0.42, 0.9).slice(0, druses + 2)) if (druses > 0 && exact.cos(a - BACK) > 0.1) { const s = x.at(a + x.rng.range(-0.15, 0.15), wall(x, a) - 1); if (x.c.clear(s.x, s.z, 0.8) && !x.c.props.some((p) => (p.kind === 'rift' || p.kind === 'eclipse_shard') && dist(p.x, p.z, s.x, s.z) < 4)) { druse(s, x.rng.range(1, 1.5)); druses--; } }
  for (let i = 0; i < litter; i++) { const a = x.rng.range(0, TAU); if (x.exits.some((e) => Math.abs(wrapAngle(e - a)) < 0.4)) continue; const s = x.at(a, wall(x, a) - 0.9); s.put(x.rng.pick(kinds), 0, 0, x.rng.range(0, 6), { scale: x.rng.range(0.6, 1) }); s.litter(['rubble', 'bones'], 2, 1.3, 0, 0.4, { collide: 0, scale: x.rng.range(0.4, 0.8) }); }
}
/** Vertäuung: ein Kettenpfeiler am Rand, der zweite auf einer Nachbarscholle dahinter */
export function moor(x: RoomCtx, ang: number) {
  const { c, room: r } = x, e = wall(x, ang), far = polar(r, ang, e + 6.2); x.at(ang, e - 1).put('chain_pillar', 0, 0);
  if (!c.inside(far.x, far.z, 6) || gap(x.plan, far.x, far.z, r) < 4.5) return;
  c.tint(crag(c, far, 2, 3.3, 7), far, 5, SOLID.cliff, 0.4); const s = x.at(ang, e + 5.4); s.put('chain_pillar', 0, 0, Math.PI, { inSolid: true, scale: 0.9 });
}
