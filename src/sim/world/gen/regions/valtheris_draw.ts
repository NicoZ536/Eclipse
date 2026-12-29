/**
 * Valtheris: Zeichenschicht der Auftragsabschnitte. Ein `Look` beschreibt Umland, Wege und jeden Raum eines Abschnitts von Hand.
 * Abschnitte sind nie gedreht oder gespiegelt (sections/valtheris), darum gelten alle Maße so, wie sie gezeichnet sind: links oben ist hinten im Bild.
 */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { COLLIDE, GROUND, ICED, SOLID, THAWED, sdBox, sdCircle, type MapCanvas, type PropOpts, type Pt, type Sdf } from '../canvas';
import { sample, type GenLink, type GenRoom, type Plan } from '../plan';
import { propSpot } from '../outline';
import { LANDMARKS, inWall } from '../room';
import { RoomCtx, Stage } from '../stage';
import { isFlipped, isFree } from './free_kit';
import type { RoomModule } from './types';
import { built, grown, plaza } from './valtheris_scenes2';
import { brush, pave } from './valtheris_plan';

// ------------------------------------------------------------ Formen der Räume
export interface Foot { sd(x: number, z: number): Sdf; /** größte halbe Ausdehnung */ reach: number; /** Unruhe des Rands: 0 gebaut, 1.5 gewachsen */ rough: number }
const join = (...l: Sdf[]): Sdf => (x, z) => l.reduce((m, f) => Math.min(m, f(x, z)), Infinity);
export const box = (hw: number, hd = hw, cut = 0, rough = 0): Foot => ({ sd: (x, z) => sdBox(x, z, hw, hd, 0, cut), reach: Math.max(hw, hd), rough });
export const round = (r: number, rough = 0): Foot => ({ sd: (x, z) => sdCircle(x, z, r), reach: r, rough });
/** Kreuz aus zwei Balken: `a` lang, `b` breit (halbe Maße) */
export const cross = (a: number, b: number): Foot => ({ sd: (x, z) => join(sdBox(x, z, a, b), sdBox(x, z, b, a)), reach: a, rough: 0 });
/** Saal mit runden Nischen links, hinten und rechts */
export const niches = (r: number, n = r * 0.5): Foot => ({ sd: (x, z) => join(sdBox(x, z, r * 0.78, r * 0.78, 0, 2), sdCircle(x, z - r * 0.72, n), sdCircle(x - r * 0.72, z, n), sdCircle(x + r * 0.72, z, n)), reach: r * 0.72 + n, rough: 0 });

// ------------------------------------------------------------ Umland
export class Land {
  constructor(readonly c: MapCanvas, readonly p: Plan) {}
  all(fill: number) { this.c.fill.fill(fill); return this; }
  /** Rechteck von Ecke zu Ecke; reicht bis an den Kartenrand */
  rect(x0: number, z0: number, x1: number, z1: number, fill: number, rough = 0) { return this.shape(sdBox((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2), fill, rough); }
  disc(x: number, z: number, r: number, fill: number, rough = 1.5) { return this.shape(sdCircle(x, z, r), fill, rough); }
  /** Band entlang eines Linienzugs: Kanal, Graben, Mauer */
  band(pts: [number, number][], half: number, fill: number, rough = 0) { for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1]!, [bx, bz] = pts[k]!, len = exact.hypot(bx - ax, bz - az); this.shape(sdBox((ax + bx) / 2, (az + bz) / 2, half, len / 2 + half * 0.8, exact.atan2(bx - ax, bz - az)), fill, rough); } return this; }
  /** Flecken aus Rauschen: verwilderte Gärten, Schutt */
  patches(fill: number, size: number, threshold: number, salt: number) { const { c } = this; for (let i = 0; i < c.fill.length; i++) if (c.noise(i % c.w, (i / c.w) | 0, size, salt) > threshold) c.fill[i] = fill; return this; }
  /** Stadtmauer rundum */
  ring(width: number, fill: number = SOLID.wall) { const { w, h } = this.c; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (Math.min(x, z, w - 1 - x, h - 1 - z) < width) this.c.fill[z * w + x] = fill; return this; }
  private shape(sd: Sdf, fill: number, rough: number) { const { c } = this; for (let z = 0; z < c.h; z++) for (let x = 0; x < c.w; x++) if (sd(x + 0.5, z + 0.5) + (rough ? c.rough(x, z) * rough : 0) < 0) c.fill[z * c.w + x] = fill; return this; }
}

// ------------------------------------------------------------ Räume und Wege
/** Bodenbild: Grund, Rand, Tiefe des Rands; `built` = Belag statt gewachsenem Boden; `plaza` = runder Platz in der Mitte */
export interface Floor { base: number; rim: number; depth?: number; built?: boolean; plaza?: [radius: number, ground: number] }
export interface Room { foot: Foot; /** vorhandener Baustein … */ mod?: string; /** … oder hier gezeichnet */ name?: string; floor?: Floor; /** schlichter Boden aus einem Stoff statt `floor`; ohne beides Pflaster */ on?: number; /** Requisiten in Raumkoordinaten, siehe `draw` */ props?: string; shape?(x: RoomCtx): void; /** Halbmesser eines Wahrzeichens in der Mitte, um das man herumgeht */ core?: number; /** Bodenbild, Innenmauern und Becken, siehe `pave` */ plan?: string; /** fester Platz des Auftragsziels, ab der Raummitte */ mark?: [number, number] }
export interface Look {
  land(d: Land): void; rooms: Record<string, Room>;
  /** Verlauf: rechtwinklige Gasse, gerader Weg oder weicher Pfad */ way?: 'gasse' | 'gerade' | 'pfad'; /** halbe Breite des Hauptwegs, Standard 4 */ half?: number; /** Zwischenpunkte je Verbindung, z. B. 'A-B' */ via?: Record<string, [number, number][]>;
  /** Belag in der Mitte und am Rand der Wege */ road?: [mid: number, edge: number]; /** Mauerring um Räume und Wege, Breite in Metern (Standard 2, 0 = keiner) */ masonry?: number;
  /** Wegbegleiter; ohne Angabe die Häuserzeilen der Stadt */ side?(s: Stage, i: number, side: number, half: number): void;
  /** was hinten steht, wenn ein Raum sonst kein Wahrzeichen hat */ accent?: PropKind;
  /** Orte unterwegs, in Kartenkoordinaten: Boden und Gelände wie `Room.plan`, Requisiten wie `Room.props` */ worldPlan?: string; worldProps?: string;
}
const RAD = Math.PI / 180;
/** Stellt eine Requisite so auf, wie sie in Valtheris aussieht */
export const cityVariant = (kind: PropKind, n: number): { variant: number } | null => (ICED.has(kind) ? { variant: THAWED + n } : null);
/** Ab dieser Größe ragt es hinten in der Mitte oben aus dem Bild. In freien Expeditionen steht es darum rechts oder links von der Mitte, und was dort stehen sollte, kommt nach hinten */
const LOFTY: Partial<Record<PropKind, number>> = { statue_giant: 0, tower_ruin: 0, bell_tower: 0, gatehouse: 0, house_ruin: 0, farmhouse: 0, roof_buried: 1, arch: 1, obelisk: 1, monolith: 1.2, statue: 1.3, statue_broken: 1.5, stairs: 1, crane: 0, prop_beam: 1.4, gearwork: 1.4, bell_frame: 1.2, greenhouse_wall: 1.3, drop_hammer: 1.2, bookshelf: 1.3, archive_shelf: 1.2, eclipse_shard: 1.6, glass_kiln: 0, loom: 1.2, plinth: 1.5, candle_wall: 1.3, tree_giant: 0, tree_dead: 1, tree_twisted: 1, apple_tree: 1, buried_colossus: 0, chimney: 0, mast: 0, smoke_hut: 0, stilt_hut: 0, rock_large: 1.7, cellar_door: 1.6, hearth: 1.6, cold_forge: 1.6 };
/** Ausweichplätze: [weiter weg von der Mitte, zur Seite] in Metern */ const NUDGE = [[0, 1.4], [0, -1.4], [-1.2, 0], [1.2, 0], [-1.2, 2], [-1.2, -2], [0, 2.8], [0, -2.8], [-2.4, 0], [0, 4.2], [0, -4.2]] as const;
/** Seite, auf die das Wahrzeichen gerückt ist: Drehung um die Raummitte und neue Stelle */
const swapped = new WeakMap<GenRoom, { turn: number; x: number; z: number }>();
/** Körper für Arten, die in der Zuflucht nur Zierde sind, hier aber im Weg stehen */
const BODY: Partial<Record<PropKind, number>> = { blocks: 0.8, woodpile: 0.9, sacks: 0.6, boat: 1.1 };
/** Wie `Stage.put`, für Wegbegleiter: in der Spielart, die zur Stadt passt */
export const stand = (s: Stage, kind: PropKind, lx: number, lz: number, rot = 0, o: PropOpts = {}) => s.put(kind, lx, lz, rot, { ...cityVariant(kind, 0), ...o });
/** Zierde am Weg: ohne Körper, und ohne eigenes Licht */
const SOFT = new Set(['candles', 'wheat', 'cloth_line']), DIM = new Set(['candles', 'lantern']);
/** Wegbegleiter reihum, durch Leerzeichen getrennt: `-` = nichts, `a/b` = links a, rechts b (`/b` nur rechts). `inset` = Abstand vom Wegrand nach innen, `wall` = darf in der Mauer stehen */
export const trail = (text: string, inset = 0.6, scale = 0.9, wall = false) => {
  const l = text.split(' ').map((w) => w.split('/'));
  const at = (s: Stage, i: number, side: number, half: number) => { const w = l[i % l.length]!, kind = w[side > 0 ? w.length - 1 : 0]!; if (kind && kind !== '-') stand(s, kind as PropKind, side * (half - inset), 0, -side * Math.PI / 2, { scale, ...(wall ? { inSolid: true } : {}), ...(SOFT.has(kind) ? { collide: 0 } : {}), ...(DIM.has(kind) ? { light: false } : {}) }); };
  return (s: Stage, ...a: [i: number, side: number, half: number] | [l: GenLink, i: number, side: number, half: number]) => { const [i, side, half] = a.slice(-3) as [number, number, number]; at(s, i, side, half); };
};
/**
 * Setzt Requisiten aus einer Zeichnung: `art u v [Grad] [Größe]`, getrennt durch `;`. 0° blickt nach vorn links (+z), 90° nach vorn rechts (+x).
 * `bath_tub:2` füllt den Bottich mit Farbe (0 Wasser, 1 Indigo, 2 Purpur, 3 Ocker).
 * `!art` darf in der Mauer stehen, `~art` hat keinen Körper, `^art` überspannt einen Laufweg (Bögen, Leinen), `*art` ist das Wahrzeichen: Es kommt vor Zielen und Truhen an seinen Platz und darf in der Mauer stehen, `row art u0 v0 u1 v1 n [Grad] [Größe]` stellt eine Reihe,
 * `paar art u v [Größe]` zwei Stücke zu beiden Seiten der Blickachse (u v und v u), der Kamera zugewandt.
 */
export function draw(x: RoomCtx, text: string) { drawAt(x.c, x.rng, x.room, text, { ways: x.plan.links.filter((l) => l.a === x.room || l.b === x.room).flatMap((l) => l.pts), free: x.room.slot === 'start' ? 7 : isFree(x.room) && x.room.type === 'puzzle' ? x.room.r * 0.72 : 4, turn: isFlipped(x.room), ...(isFree(x.room) ? { own: x.room, ...(x.room.slot === 'side' || x.room.slot === 'secret' ? { aim: x.at(x.spots[0]!, x.room.r - 3.4) } : {}) } : {}) }); }
export function drawAt(c: MapCanvas, rng: RoomCtx['rng'], r: Pt & { id: number }, text: string, /** Wege des Raums und der Kreis um die Mitte, den auch ein Wahrzeichen frei lässt */ hall?: { ways: Pt[]; free: number; /** spiegelverkehrt: links und rechts im Bild vertauscht */ turn?: boolean; /** Raum einer freien Expedition */ own?: GenRoom; /** Platz für Truhe, Schrein, Händler oder Ereignis */ aim?: Pt }) {
  const put = (word: string, u0: number, v0: number, deg0: number, scale: number) => {
    const [u, v, deg] = hall?.turn ? [v0, u0, 90 - deg0] : [u0, v0, deg0];
    const mark = word[0]!, solid = mark === '!' || mark === '*', [name, dye] = ('!*~^'.includes(mark) ? word.slice(1) : word).split(':'), kind = name as PropKind, variant = cityVariant(kind, dye ? Number(dye) * 2 : rng.int(0, 1));
    const set = (back: number, size: number, turn = 0, face = turn) => {
      const k = 1 + back / (exact.hypot(u, v) || 1), cs = exact.cos(turn), sn = exact.sin(turn), s = new Stage(c, rng, r.x + (u * cs + v * sn) * k, r.z + (v * cs - u * sn) * k, deg * RAD + face, r.id), o = { scale: scale * size, ...variant };
      if (mark === '*') { const spot = propSpot({ kind, x: s.x, z: s.z, rot: s.rot, scale: o.scale, variant: variant?.variant ?? 0 }); if (!c.solid[c.idx(s.x, s.z)] && spot && inWall(c, spot)) return null; /* ganz im Raum oder ganz in der Mauer, nie halb */
        const wide = (COLLIDE[kind] ?? 0) * o.scale; if (hall?.aim && exact.hypot(s.x - hall.aim.x, s.z - hall.aim.z) < Math.max(wide, 1.2) + 2) return null;
        if (hall && exact.hypot(s.x - r.x, s.z - r.z) - wide >= hall.free && hall.ways.every((q) => near(q, s) > wide + 1.8)) return s.put(kind, 0, 0, 0, { ...o, inSolid: true, onLane: true }); /* näher an der Kampfmitte als alles andere, damit es im Bild steht */ }
      return s.put(kind, 0, 0, 0, { ...o, ...(solid ? { inSolid: true } : {}), ...(mark === '^' ? { onLane: true } : {}), ...(mark === '~' ? { collide: 0 } : BODY[kind] ? { collide: BODY[kind]! * o.scale } : {}) });
    };
    if (mark !== '*') { const side = hall?.own && swapped.get(hall.own), turn = side && mark !== '^' && exact.hypot(r.x + u - side.x, r.z + v - side.z) < 5.4 ? -side.turn : 0;
      // In freien Expeditionen kommen die Wege von überall: Ist der Platz vergeben, rückt es ein Stück, statt zu fehlen
      if (!set(0, 1, turn) && hall?.own && mark !== '^' && (COLLIDE[kind] ?? 0) > 0.3) for (const [back, side2] of NUDGE) if (set(back, 1, turn + side2 / Math.max(5, exact.hypot(u, v)), turn)) break; return; }
    if (hall?.own && scale >= (LOFTY[kind] ?? Infinity) && u + v < -6) for (const size of [1, 0.85]) for (const turn of [1.45, -1.45, 1.25, -1.25, 1.7, -1.7]) for (let back = -0.8; back <= 2.4; back += 0.4) { const p = set(back, size, turn, turn * 0.25); if (p) { LANDMARKS.add(p); swapped.set(hall.own, { turn, x: p.x, z: p.z }); return; } }
    // Ein Wahrzeichen entfällt nie: Ragt es in die freie Mitte oder den Weg, rückt es nach hinten; führt dort ein Weg hinaus, weicht es zur Seite, notfalls etwas kleiner
    for (const size of [1, 0.8]) for (const turn of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2]) for (let back = -1.6; back <= 2.8; back += 0.4) { const p = set(back, size, turn); if (p) { LANDMARKS.add(p); return; } }
  };
  for (const part of text.split(';')) {
    const w = part.trim().split(/\s+/); if (!w[0]) continue; const n = w.slice(w[0] === 'row' || w[0] === 'paar' ? 2 : 1).map(Number); if (w[0] === 'paar') { put(w[1]!, n[0]!, n[1]!, 45, n[2] ?? 1); put(w[1]!, n[1]!, n[0]!, 45, n[2] ?? 1); continue; }
    if (w[0] !== 'row') { put(w[0], n[0]!, n[1]!, n[2] ?? 0, n[3] ?? 1); continue; }
    const [u0, v0, u1, v1, count, deg = 0, scale = 1] = n as [number, number, number, number, number, number?, number?]; for (let i = 0; i < count; i++) { const t = count > 1 ? i / (count - 1) : 0.5; put(w[1]!, u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, deg, scale); }
  }
}
/** Trennt die Wahrzeichen (`*art`) vom Rest der Zeichnung */
export const marks = (text = '', first: boolean) => text.split(';').filter((p) => (p.trim()[0] === '*') === first).join(';');
/** Alle Arten, die eine Zeichnung nennt (für die Prüfung) */
export const drawn = (text: string): string[] => text.split(';').map((p) => p.trim().split(/\s+/)).filter((w) => w[0]).map((w) => (w[0] === 'row' || w[0] === 'paar' ? w[1]! : w[0]!).replace(/^[!~^*]|:\d$/g, ''));

export function moduleOf(look: Look, key: string, known: (name: string) => RoomModule | undefined): RoomModule {
  const o = look.rooms[key]!; if (o.mod) { const m = known(o.mod); if (!m) throw new Error(`Unbekannter Raumbaustein: ${o.mod}`); return m; }
  const f = o.floor ?? { base: o.on ?? GROUND.stone, rim: o.on ?? GROUND.stone }; return {
    name: o.name!, core: o.core, ...(o.mark ? { mark: o.mark } : {}),
    shape: (x) => { if (look.worldPlan && !x.room.id) pave(look.worldPlan, 0, 0, brush(x.c, 0)); /* einmal je Karte, sobald die Laufwege feststehen */ (f.built ? built : grown)(f.base, f.rim, f.depth ?? 3)(x); if (f.plaza) plaza(x, f.plaza[0], f.plaza[1]); if (o.plan) pave(o.plan, x.room.x, x.room.z, brush(x.c, x.room.id + 1, x.room)); o.shape?.(x); draw(x, marks(o.props, true)); },
    dress: (x) => draw(x, marks(o.props, false)),
  };
}
const HALF = { side: 3, secret: 2 } as const;
const near = (a: Pt, b: Pt) => exact.hypot(a.x - b.x, a.z - b.z);
/** Umland zeichnen und die Wege festlegen */
export function layLook(c: MapCanvas, p: Plan, look: Look) {
  look.land(new Land(c, p)); const key = (r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
  for (const l of p.links) {
    const { a, b } = l, via = look.via?.[`${key(a)}-${key(b)}`] ?? look.via?.[`${key(a)}~${key(b)}`], dx = b.x - a.x, dz = b.z - a.z; let line: Pt[];
    if (via) line = [a, ...via.map(([x, z]) => ({ x, z })), b];
    else if ((look.way ?? 'gasse') === 'gasse' && Math.abs(dx) > 3 && Math.abs(dz) > 3) { const wide = Math.abs(dx) > Math.abs(dz), m = wide ? Math.round((a.x + b.x) / 2) : Math.round((a.z + b.z) / 2); line = wide ? [a, { x: m, z: a.z }, { x: m, z: b.z }, b] : [a, { x: a.x, z: m }, { x: b.x, z: m }, b]; }
    else if (look.way === 'pfad') { const bow = (l.a.id % 2 ? 1 : -1) * 0.13; line = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ x: a.x + dx * t - dz * bow * exact.sin(Math.PI * t), z: a.z + dz * t + dx * bow * exact.sin(Math.PI * t) })); }
    else line = [a, b];
    l.width = (l.kind === 'main' ? look.half ?? 4 : HALF[l.kind]) * 2; l.pts = sample(line.map((q) => ({ x: q.x, z: q.z })), 2);
    l.trail = l.pts.filter((q) => near(q, a) > look.rooms[key(a)]!.foot.reach && near(q, b) > look.rooms[key(b)]!.foot.reach);
  }
}
/** Mauerring in massivem Gelände: nur Häuser werden zu Mauern, Wasser, Fels und Abgrund bleiben */
const wallUp = (c: MapCanvas, i: number) => { if (c.solid[i] && c.fill[i] === SOLID.ruin) c.fill[i] = SOLID.wall; };
export function carveRoom(c: MapCanvas, r: GenRoom, look: Look, key: string) {
  const { foot } = look.rooms[key]!, sd = foot.sd(r.x, r.z), ring = look.masonry ?? 2;
  if (ring) c.each((x, z) => sd(x, z) - ring, r, foot.reach + ring + 3, foot.rough, (i) => wallUp(c, i));
  c.carve(sd, r, foot.reach + 3, GROUND.stone, foot.rough, r.id + 1);
}
export function carveWay(c: MapCanvas, l: GenLink, look: Look) {
  const half = l.width / 2, [mid, edge] = look.road ?? [GROUND.tile, GROUND.stone], rough = look.way === 'pfad' ? 1 : 0, soft = look.way === 'pfad';
  c.carvePath(l.pts, half, edge, rough); if (l.kind === 'secret') return;
  // Belag nur außerhalb der Räume, am Rand ausgetreten
  const own = c.owner.slice(), was = c.ground.slice(); c.paintPath(l.pts, half - (soft ? 1.6 : 1), mid, soft ? 1 : 0.4); for (let i = 0; i < own.length; i++) if (own[i]) c.ground[i] = was[i]!;
}
/** Findet den Look einer Karte wieder, wo nur die Zeichenfläche bekannt ist */
export const LOOK_OF = new WeakMap<MapCanvas, Look>();
