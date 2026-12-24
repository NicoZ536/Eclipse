/** Das Versunkene Heiligtum: Raumformen, Wasserflächen, Wege und Rand der überfluteten Tempelanlage. */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, clamp, dist, wrapAngle, hypot } from '../../../../core/math';
import { BACK, GROUND as G, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt, type Sdf } from '../canvas';
import type { GenLink, GenRoom } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { wall } from './shared';

// ---------------------------------------------------------------- Formen
/** Regelmäßiges Achteck, Radius bis zur Seitenmitte. */
export const sdOct = (x: number, z: number, r: number): Sdf => sdBox(x, z, r, r, 0, r * 0.586);
export type Form = 'round' | 'oct' | 'hall';
export const formOf = (r: GenRoom): Form => r.slot === 'boss' ? 'round' : r.slot === 'start' ? 'oct' : (['oct', 'round', 'hall', 'oct', 'round'] as const)[(r.id * 3 + r.links.length) % 5]!;
/** Umriss eines Raums, um `grow` Meter erweitert. */
export function outline(r: GenRoom, grow = 0): Sdf {
  const f = formOf(r), k = r.r + grow;
  return f === 'round' ? sdCircle(r.x, r.z, k) : f === 'oct' ? sdOct(r.x, r.z, k) : sdBox(r.x, r.z, k * 0.95, k * 0.95, 0, k * 0.34);
}
/** Kleine Rastplattform auf halber Strecke eines Stegs (auch über dem Knick), sofern dort Platz ist. */
export function plaza(l: GenLink): (Pt & { r: number; rot: number }) | null {
  const i = l.pts.length >> 1, m = l.pts[i], a = l.pts[i - 1], b = l.pts[i + 1], r = l.kind === 'main' ? 4.4 : 3.8; if (!m || !a || !b || l.kind === 'secret') return null;
  if (dist(m.x, m.z, l.a.x, l.a.z) < l.a.r + r + 5.5 || dist(m.x, m.z, l.b.x, l.b.z) < l.b.r + r + 5.5) return null;
  return { x: m.x, z: m.z, r, rot: exact.atan2(b.x - a.x, b.z - a.z) };
}
/** 1 = Richtung liegt hinten im Bild, -1 = ganz vorn. */
export const depthOf = (a: number) => exact.cos(a - BACK);
/** Welche Seite der Bühne (rechts 1, links -1) liegt weiter hinten im Bild? */
export const rear = (s: Stage): 1 | -1 => { const p = s.w(1, 0); return p.x + p.z < s.x + s.z ? 1 : -1; };

/** Zusätzliche Drehung zur Kamera hin: Bögen, Regale und Könige am Seitenrand zeigen sonst nur ihre Schmalseite. */
export const turn = (s: Stage, max = 0.8) => { const d = wrapAngle(BACK + Math.PI - s.rot); return Math.abs(d) > 2.3 ? 0 : clamp(d * 0.6, -max, max); };
/** Halbe Breite großer Modelle: Reihen am Rand halten Abstand, damit nichts ineinandersteckt. */
const BULK: Partial<Record<PropKind, number>> = { statue_giant: 3, giant_ribs: 5, arch: 2.7, arch_broken: 2.7, obelisk: 1.5, monolith: 1.5, statue: 1, bookshelf: 1.2, well: 1.5, altar: 1.5, table: 1.1, cart: 2, coffin: 1.3 };
export const crowded = (c: MapCanvas, x: number, z: number, r = 1) => c.props.some((p) => { const b = BULK[p.kind]; return !!b && hypot(p.x - x, p.z - z) < b * p.scale + r; });

// ---------------------------------------------------------------- Boden
/** Malt nur auf raumeigene Zellen, damit die Stege davor ihren Belag behalten. */
const soil = (x: RoomCtx, f: Sdf, ground: number, rough = 0) => x.c.each(f, x.room, x.room.r * 1.2 + 2, rough, (i) => { if (x.c.owner[i] === x.room.id + 1 && !x.c.solid[i]) x.c.ground[i] = ground; });
/** Eine einzige ruhige Fläche über den ganzen Raum. */
export function flood(x: RoomCtx, ground: number) { soil(x, outline(x.room, 1), ground); }
/** Böschung: angeschwemmter Saum, zur Seite `ang` breit, gegenüber fast verschwunden. */
export function bank(x: RoomCtx, ang: number, width: number, ground: number, rest = 0.2) {
  const r = x.room, f = outline(r); soil(x, (px, pz) => -f(px, pz) - width * (rest + (1 - rest) * Math.max(0, exact.cos(exact.atan2(px - r.x, pz - r.z) - ang))), ground, 1.3);
}
/** Gepflasterte Wege von Ausgang zu Ausgang; Hauptwege aus Platten, Nebenwege aus Bruchstein. `hub` = Platz in der Mitte. */
export function ways(x: RoomCtx, hub = 0) {
  const r = x.room, own = x.plan.links.filter((l) => (l.a === r || l.b === r) && l.kind !== 'secret'), main = own.some((l) => l.kind === 'main');
  for (const kind of ['side', 'main'] as const) for (const l of own) if (l.kind === kind) x.c.paintPath(l.pts.filter((p) => dist(p.x, p.z, r.x, r.z) < r.r * 1.2 + 2), kind === 'main' ? 1.6 : 1.2, kind === 'main' ? G.tile : G.stone, 0.6);
  if (hub) x.c.paint(sdCircle(r.x, r.z, hub), r, hub + 3, main ? G.tile : G.stone, 1.1);
}
/** Große, ruhige Fläche seitlich der Mitte: Becken, Schlickbank oder Hof. */
export function pool(x: RoomCtx, ang: number, d: number, rx: number, rz: number, ground: number, rough = 1) {
  const p = { x: x.room.x + exact.sin(ang) * d, z: x.room.z + exact.cos(ang) * d }; x.c.paint(sdEllipse(p.x, p.z, rx, rz, ang), p, Math.max(rx, rz) + 3, ground, rough);
}
/** Eingelassenes Becken mit steinerner Kante, ausgerichtet an der Bühne. */
export function basin(s: Stage, hw: number, hd: number, lx = 0, lz = 0) {
  const p = s.w(lx, lz), reach = hw + hd + 3;
  s.c.paint(sdBox(p.x, p.z, hw + 0.9, hd + 0.9, s.rot), p, reach, G.stone, 0.5); s.c.paint(sdBox(p.x, p.z, hw, hd, s.rot), p, reach, G.shallow, 0.4);
}
/** Abgesackte Ecke: Das Meer greift in den Raum, Wege bleiben breit genug. */
export function bite(x: RoomCtx, ang: number, rad: number, fill: number = SOLID.water, d = x.room.r * 1.02) {
  const { c, room: r } = x, p = { x: r.x + exact.sin(ang) * d, z: r.z + exact.cos(ang) * d };
  for (const l of x.plan.links) if (l.a === r || l.b === r) for (const q of l.pts) rad = Math.min(rad, dist(q.x, q.z, p.x, p.z) - 4);
  if (rad > 1.4) { c.block(sdCircle(p.x, p.z, rad), p, rad + 2, fill, 0.8); c.paint(sdCircle(p.x, p.z, rad + 1.6), p, rad + 4, G.shallow, 0.8); }
}
/** Offener Abgrund in der Raummitte mit ausgebrochenem Rand; braucht `core` >= r. */
export const chasm = (x: RoomCtx, r: number, fill: number) => x.c.block(sdCircle(x.room.x, x.room.z, r), x.room, r + 2, fill, 0.8);
/** Strahlenkranz der schwarzen Sonne um einen runden Spiegel: ungleich lange, spitz zulaufende Steinstrahlen. */
export function corona(x: RoomCtx, disc: number, rays: number, len: number, ground: number) {
  const { x: cx, z: cz } = x.room, list = Array.from({ length: rays }, (_, i) => ({ a: ((i + x.rng.range(-0.14, 0.14)) / rays) * TAU, l: len * (i % 2 ? x.rng.range(0.42, 0.6) : x.rng.range(0.82, 1.05)) }));
  x.c.paint((px, pz) => {
    const q = hypot(px - cx, pz - cz), a = exact.atan2(px - cx, pz - cz), d = q - disc; if (d < 1.3) return d < 0 ? 1 : -1;
    for (const s of list) if (d < s.l && Math.abs(exact.sin(a - s.a)) * q < 1.7 * (1 - d / s.l) + 0.3 && exact.cos(a - s.a) > 0) return -1;
    return 1;
  }, x.room, disc + len + 2, ground);
}
/** Ein großer Reif im Boden, an zwei Stellen vom Wasser verschluckt. */
export function wheel(x: RoomCtx, r: number, half: number, ground: number) {
  const { x: cx, z: cz } = x.room, gone = x.rng.range(0, TAU); x.c.paint((px, pz) => { const a = exact.atan2(px - cx, pz - cz) - gone; return exact.cos(a) > 0.93 || exact.cos(a - 2.5) > 0.97 ? 1 : Math.abs(hypot(px - cx, pz - cz) - r) - half; }, x.room, r + half + 1, ground, 0.35);
}
/** Halbrunde Wandnische hinter dem Raum, nur wenn dort nichts anderes liegt. */
export function apse(x: RoomCtx, ang: number, rad = 3.4) {
  const { c, room: r } = x, p = { x: r.x + exact.sin(ang) * (r.r + 0.6), z: r.z + exact.cos(ang) * (r.r + 0.6) };
  let free = c.inside(p.x, p.z, rad + 4); c.each(sdCircle(p.x, p.z, rad + 3), p, rad + 4, 0, (i) => { if (!c.solid[i] && c.owner[i] !== r.id + 1) free = false; }); if (!free) return;
  c.tint(sdCircle(p.x, p.z, rad + 2), p, rad + 3, SOLID.wall); c.carve(sdCircle(p.x, p.z, rad), p, rad + 1, G.stone, 0, r.id + 1); c.paint(sdCircle(p.x, p.z, rad - 1), p, rad, G.shallow);
}

// ---------------------------------------------------------------- Rand
const gapTo = (x: RoomCtx, a: number) => Math.min(9, ...x.exits.map((e) => Math.abs(wrapAngle(e - a))));
/** Freie Richtung, die `want` am nächsten kommt und `gap` Bogenmaß Abstand zu den Ausgängen hält. */
export function free(x: RoomCtx, want: number, gap = 0.5): number {
  for (let k = 0; k < 16; k++) for (const s of [1, -1]) { const a = want + s * k * 0.2; if (gapTo(x, a) > gap) return wrapAngle(a); }
  return want;
}
/** Ungleichmäßige Reihe am Raumrand mit Lücken; `b` sagt, wie weit hinten der Platz liegt (-1..1). */
export function fringe(x: RoomCtx, n: number, margin: number, fn: (s: Stage, i: number, b: number) => void, o: { from?: number; keep?: number; gap?: number } = {}) {
  const off = x.rng.range(0, TAU);
  for (let i = 0; i < n; i++) {
    const a = wrapAngle(off + ((i + x.rng.range(-0.26, 0.26)) / n) * TAU), b = depthOf(a); if (b < (o.from ?? -1) || gapTo(x, a) < (o.gap ?? 0.42) || !x.rng.chance(o.keep ?? 0.8)) continue;
    const s = x.at(a, wall(x, a) - margin - x.rng.range(0, 0.5)); if (!crowded(x.c, s.x, s.z)) fn(s, i, b);
  }
}
/** Achse einer Statuenallee: der Zugang, neben dem beide Reihen am wenigsten andere Wege kreuzen. */
export const axis = (x: RoomCtx) => { const cross = (e: number) => x.exits.filter((o) => Math.abs(exact.sin(wrapAngle(o - e))) > 0.3).length; return x.exits.reduce((a, b) => (cross(b) < cross(a) ? b : a)); };
/** Torbögen über den Stegen kurz vor dem Raum, hinter dem Kampftor; vorn im Bild bleiben sie weg. So weit gespannt, dass auch ein Koloss hindurchpasst. */
export const portals = (x: RoomCtx) => {
  const r = x.room; for (const l of x.plan.links) {
    if ((l.a !== r && l.b !== r) || l.kind === 'secret') continue; const pts = l.a === r ? l.pts : [...l.pts].reverse(), far = (p?: Pt) => (p ? dist(p.x, p.z, r.x, r.z) : 0), i = pts.findIndex((p) => far(p) > r.r + 4.2), p = pts[i], q = pts[i + 1], o = l.a === r ? l.b : l.a;
    if (!p || !q || dist(p.x, p.z, o.x, o.z) < o.r + 3 || p.x + p.z > r.x + r.z + r.r * 0.3) continue;
    x.c.prop(x.rng.chance(0.7) ? 'arch' : 'arch_broken', p.x, p.z, { rot: exact.atan2(p.x - q.x, p.z - q.z), scale: l.kind === 'main' ? 1.5 : 1.4, onLane: true, inSolid: true });
  }
};

/** Liegt rundum nur Wasser oder Fels, fern von Räumen und Stegen? */
const wild = (c: MapCanvas, x: number, z: number, r: number) => { if (!c.inside(x, z, r + 2)) return false; for (let a = 0; a < 8; a++) for (const d of [0, r]) if (!c.solid[c.idx(x + exact.sin(a * 0.785) * d, z + exact.cos(a * 0.785) * d)]) return false; return true; };
/** Requisite im offenen Wasser, nur wo sie nichts versperrt. */
export function adrift(s: Stage, kind: PropKind, lx: number, lz: number, r: number, rot = 0, scale = 1) { const p = s.w(lx, lz); return wild(s.c, p.x, p.z, r) ? s.put(kind, lx, lz, rot, { inSolid: true, scale }) : null; }
/** Säulen, die draußen im Wasser weiterlaufen, bis der Dunst sie nimmt */
export function drownedGrove(x: RoomCtx, n: number, far: number) {
  const { c, room: r } = x; c.each((px, pz) => { const a = exact.atan2(px - r.x, pz - r.z); return depthOf(a) < -0.3 ? 1 : hypot(px - r.x, pz - r.z) - r.r - far; }, r, r.r + far + 1, 0, (i) => { if (c.solid[i]) c.fill[i] = SOLID.water; });
  for (let i = 0; i < n; i++) { const a = BACK + x.rng.range(-1.7, 1.7); adrift(x.at(a, r.r + x.rng.range(2, far)), x.rng.chance(0.7) ? 'pillar' : 'pillar_broken', 0, 0, 1.5, x.rng.range(0, TAU), x.rng.range(0.95, 1.35)); }
}
/** Überflutetes Kirchenschiff hinter dem Raum: Bögen stehen im Wasser und führen den Blick aus dem Bild. */
export function drownedNave(x: RoomCtx, ang: number, n = 4) {
  const s = x.at(ang, x.room.r), lost = x.rng.int(1, n - 1), lean = x.rng.range(-0.5, 0.5);
  for (let i = 0; i < n; i++) {
    const lz = -5 - i * 4.6, lx = lean * i, p = s.w(lx, lz); if (!wild(x.c, p.x, p.z, 3.4)) break;
    x.c.tint(sdCircle(p.x, p.z, 4), p, 6, SOLID.water, 0.8); adrift(s, i === lost ? 'pillar_broken' : i % 3 === 2 ? 'arch_broken' : 'arch', lx + (i === lost ? -2.4 : 0), lz, 2, lean * 0.12, 1.25);
  }
}

/** Mauerkranz: hinten hoch, seitlich brüchig, vorn offen zum Meer. */
export function enclose(x: RoomCtx) {
  const { c, room: r } = x, near = x.plan.links.flatMap((l) => l.pts.filter((q) => dist(q.x, q.z, r.x, r.z) < r.r + 16));
  const boss = r.slot === 'boss', walled = boss || r.slot === 'key' || r.slot === 'secret' || r.slot === 'start', reef = !walled && r.id % 3 === 1, f = outline(r), reach = r.r * 1.2 + 10, lee = r.id * 0.7 % 1 - 0.5;
  c.each((px, pz) => f(px, pz) - 10, r, reach, 0, (i, px, pz) => {
    if (!c.solid[i]) return; const b = exact.cos(exact.atan2(px - r.x, pz - r.z) - BACK - lee * 0.8), n = c.noise(px, pz, 6, 17), d = f(px, pz) - (boss ? 5.2 : 0);
    if (reef) { if (d < 1.4 + 9 * b * (0.45 + n) && near.every((q) => dist(q.x, q.z, px, pz) > 6.5)) c.fill[i] = SOLID.cliff; return; }
    const w = (boss ? 3 : 2.7) + (c.noise(px, pz, 9, 18) - 0.5) * 1.4; if (d < 0 || d > w || b < -0.42 + n * 0.55 || (!walled && r.id % 3 === 2 && n > 0.5)) return;
    c.fill[i] = n > 0.66 ? SOLID.ruin : c.noise(px, pz, 5, 19) > 0.8 ? SOLID.water : SOLID.wall;
  });
}
