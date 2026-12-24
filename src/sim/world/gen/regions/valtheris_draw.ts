/**
 * Valtheris: Zeichenschicht der Auftragsabschnitte. Ein `Look` beschreibt Umland, Wege und jeden Raum eines Abschnitts von Hand.
 * Abschnitte sind nie gedreht oder gespiegelt (sections/valtheris), darum gelten alle Maße so, wie sie gezeichnet sind: links oben ist hinten im Bild.
 */
import type { PropKind } from '../../../../contracts/ids';
import type { PropPlacement } from '../../../../contracts/sim';
import { bodiesOf, bodyDist, type Body } from '../../../colliders';
import { GROUND, ICED, SOLID, THAWED, sdBox, sdCircle, type MapCanvas, type PropOpts, type Pt, type Sdf } from '../canvas';
import { sample, type GenLink, type GenRoom, type Plan } from '../plan';
import { RoomCtx, Stage } from '../stage';
import type { RoomModule } from './types';
import { built, grown, plaza } from './valtheris_scenes2';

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
  band(pts: [number, number][], half: number, fill: number, rough = 0) { for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1]!, [bx, bz] = pts[k]!, len = Math.hypot(bx - ax, bz - az); this.shape(sdBox((ax + bx) / 2, (az + bz) / 2, half, len / 2 + half * 0.8, Math.atan2(bx - ax, bz - az)), fill, rough); } return this; }
  /** Flecken aus Rauschen: verwilderte Gärten, Schutt */
  patches(fill: number, size: number, threshold: number, salt: number) { const { c } = this; for (let i = 0; i < c.fill.length; i++) if (c.noise(i % c.w, (i / c.w) | 0, size, salt) > threshold) c.fill[i] = fill; return this; }
  /** Stadtmauer rundum */
  ring(width: number, fill: number = SOLID.wall) { const { w, h } = this.c; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (Math.min(x, z, w - 1 - x, h - 1 - z) < width) this.c.fill[z * w + x] = fill; return this; }
  private shape(sd: Sdf, fill: number, rough: number) { const { c } = this; for (let z = 0; z < c.h; z++) for (let x = 0; x < c.w; x++) if (sd(x + 0.5, z + 0.5) + (rough ? c.rough(x, z) * rough : 0) < 0) c.fill[z * c.w + x] = fill; return this; }
}

// ------------------------------------------------------------ Räume und Wege
/** Bodenbild: Grund, Rand, Tiefe des Rands; `built` = Belag statt gewachsenem Boden; `plaza` = runder Platz in der Mitte */
export interface Floor { base: number; rim: number; depth?: number; built?: boolean; plaza?: [radius: number, ground: number] }
export interface Room { foot: Foot; /** vorhandener Baustein … */ mod?: string; /** … oder hier gezeichnet */ name?: string; floor?: Floor; /** Requisiten in Raumkoordinaten, siehe `draw` */ props?: string; shape?(x: RoomCtx): void; core?: number }
export interface Look {
  land(d: Land): void; rooms: Record<string, Room>;
  /** Verlauf: rechtwinklige Gasse, gerader Weg oder weicher Pfad */ way?: 'gasse' | 'gerade' | 'pfad'; /** halbe Breite des Hauptwegs, Standard 4 */ half?: number; /** Zwischenpunkte je Verbindung, z. B. 'A-B' */ via?: Record<string, [number, number][]>;
  /** Belag in der Mitte und am Rand der Wege */ road?: [mid: number, edge: number]; /** Mauerring um Räume und Wege, Breite in Metern (Standard 2, 0 = keiner) */ masonry?: number;
  /** Wegbegleiter; ohne Angabe die Häuserzeilen der Stadt */ side?(s: Stage, i: number, side: number, half: number): void;
  /** was hinten steht, wenn ein Raum sonst kein Wahrzeichen hat */ accent?: PropKind;
}
const RAD = Math.PI / 180;
/** Stellt eine Requisite so auf, wie sie in Valtheris aussieht */
export const cityVariant = (kind: PropKind, n: number): { variant: number } | null => (ICED.has(kind) ? { variant: THAWED + n } : null);
/** Körper für Arten, die in der Zuflucht nur Zierde sind, hier aber im Weg stehen */
const BODY: Partial<Record<PropKind, number>> = { blocks: 0.8, woodpile: 0.9, sacks: 0.6, boat: 1.1 };
/** Wie `Stage.put`, für Wegbegleiter: in der Spielart, die zur Stadt passt */
export const stand = (s: Stage, kind: PropKind, lx: number, lz: number, rot = 0, o: PropOpts = {}) => s.put(kind, lx, lz, rot, { ...cityVariant(kind, 0), ...o });
/**
 * Setzt Requisiten aus einer Zeichnung: `art u v [Grad] [Größe]`, getrennt durch `;`. 0° blickt nach vorn links (+z), 90° nach vorn rechts (+x).
 * `bath_tub:2` füllt den Bottich mit Farbe (0 Wasser, 1 Indigo, 2 Purpur, 3 Ocker).
 * `!art` darf in der Mauer stehen, `~art` hat keinen Körper, `row art u0 v0 u1 v1 n [Grad] [Größe]` stellt eine Reihe.
 */
export function draw(x: RoomCtx, text: string) {
  const { c, rng, room: r } = x, put = (word: string, u: number, v: number, deg: number, scale: number) => { const solid = word[0] === '!', soft = word[0] === '~', [name, dye] = (solid || soft ? word.slice(1) : word).split(':'), kind = name as PropKind; new Stage(c, rng, r.x + u, r.z + v, deg * RAD, r.id).put(kind, 0, 0, 0, { scale, ...cityVariant(kind, dye ? Number(dye) * 2 : rng.int(0, 1)), ...(solid ? { inSolid: true } : {}), ...(soft ? { collide: 0 } : BODY[kind] ? { collide: BODY[kind]! * scale } : {}) }); };
  for (const part of text.split(';')) {
    const w = part.trim().split(/\s+/); if (!w[0]) continue; const n = w.slice(w[0] === 'row' ? 2 : 1).map(Number);
    if (w[0] !== 'row') { put(w[0], n[0]!, n[1]!, n[2] ?? 0, n[3] ?? 1); continue; }
    const [u0, v0, u1, v1, count, deg = 0, scale = 1] = n as [number, number, number, number, number, number?, number?]; for (let i = 0; i < count; i++) { const t = count > 1 ? i / (count - 1) : 0.5; put(w[1]!, u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, deg, scale); }
  }
}
/** Alle Arten, die eine Zeichnung nennt (für die Prüfung) */
export const drawn = (text: string): string[] => text.split(';').map((p) => p.trim().split(/\s+/)).filter((w) => w[0]).map((w) => (w[0] === 'row' ? w[1]! : w[0]!).replace(/^[!~]|:\d$/g, ''));

export function moduleOf(look: Look, key: string, known: (name: string) => RoomModule | undefined): RoomModule {
  const o = look.rooms[key]!; if (o.mod) { const m = known(o.mod); if (!m) throw new Error(`Unbekannter Raumbaustein: ${o.mod}`); return m; }
  const f = o.floor; return {
    name: o.name!, core: o.core,
    shape: (x) => { if (f) (f.built ? built : grown)(f.base, f.rim, f.depth ?? 3)(x); if (f?.plaza) plaza(x, f.plaza[0], f.plaza[1]); o.shape?.(x); },
    dress: (x) => draw(x, o.props ?? ''),
  };
}
const HALF = { side: 3, secret: 2 } as const;
const near = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
/** Umland zeichnen und die Wege festlegen */
export function layLook(c: MapCanvas, p: Plan, look: Look) {
  look.land(new Land(c, p)); const key = (r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
  for (const l of p.links) {
    const { a, b } = l, via = look.via?.[`${key(a)}-${key(b)}`] ?? look.via?.[`${key(a)}~${key(b)}`], dx = b.x - a.x, dz = b.z - a.z; let line: Pt[];
    if (via) line = [a, ...via.map(([x, z]) => ({ x, z })), b];
    else if ((look.way ?? 'gasse') === 'gasse' && Math.abs(dx) > 3 && Math.abs(dz) > 3) { const wide = Math.abs(dx) > Math.abs(dz), m = wide ? Math.round((a.x + b.x) / 2) : Math.round((a.z + b.z) / 2); line = wide ? [a, { x: m, z: a.z }, { x: m, z: b.z }, b] : [a, { x: a.x, z: m }, { x: b.x, z: m }, b]; }
    else if (look.way === 'pfad') { const bow = (l.a.id % 2 ? 1 : -1) * 0.13; line = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ x: a.x + dx * t - dz * bow * Math.sin(Math.PI * t), z: a.z + dz * t + dx * bow * Math.sin(Math.PI * t) })); }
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
/** Wand an Wand gebaut: Diese dürfen einander berühren */
const ROW = new Set<string>(['house_ruin', 'bookshelf', 'archive_shelf']);
/** So tief dürfen sich Körper berühren, ohne dass man es sieht, m */ const SKIN = 0.12, TOUCH = 0.6;
const depth = (a: Body, b: Body): number => { let d = Infinity; for (let i = 0; i <= 4; i++) { const t = a.q ? i / 4 : 0; d = Math.min(d, bodyDist(b, a.x + a.dx * t, a.z + a.dz * t)); if (!a.q) break; } for (let i = 0; i <= 4; i++) { const t = b.q ? i / 4 : 0; d = Math.min(d, bodyDist(a, b.x + b.dx * t, b.z + b.dz * t) + a.r - b.r); if (!b.q) break; } return a.r - d; };
/** Nichts steckt ineinander: Geprüft werden die wirklichen Körper. Das kleinere Stück rückt zur Seite; findet es keinen Platz, entfällt es. Ziele bleiben, wo sie sind. */
export function untangle(c: MapCanvas) {
  const near = new Map<number, Body[]>(), key = (x: number, z: number) => Math.floor(x / 10) * 4096 + Math.floor(z / 10), add = (l: Body[]) => { for (const b of l) { const k = key(b.x, b.z), o = near.get(k); if (o) o.push(b); else near.set(k, [b]); } };
  const hits = (l: Body[]) => l.some((b) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const o of near.get(key(b.x + i * 10, b.z + j * 10)) ?? []) if (depth(b, o) > (ROW.has(b.prop.kind) && b.prop.kind === o.prop.kind ? TOUCH : SKIN)) return true; return false; });
  // offen für Truhen, Fundstücke und Dinge der Abläufe: Vor ihnen steht nichts
  const things = c.interactables.filter((i) => i.kind !== 'breakable'), blocks = (l: Body[]) => l.some((b) => things.some((i) => bodyDist(b, i.x, i.z) < 0.55));
  const size = (p: PropPlacement) => (p.hidden ? 1e3 : 0) + p.collide, gone = new Set<PropPlacement>();
  for (const p of c.props.filter((q) => q.collide > 0).sort((a, b) => size(b) - size(a))) {
    let l = bodiesOf(p); if (p.hidden) { add(l); continue; } if (!hits(l) && !blocks(l)) { add(l); continue; } const x = p.x, z = p.z, walled = !!c.solid[c.idx(x, z)]; let ok = false;
    for (const d of [0.5, 1, 1.5, 2]) { for (let i = 0; i < 8 && !ok; i++) { p.x = x + Math.sin(i * 0.785) * d; p.z = z + Math.cos(i * 0.785) * d; const at = c.idx(p.x, p.z); if (!!c.solid[at] !== walled || c.lane[at]) continue; l = bodiesOf(p); ok = !hits(l) && !blocks(l) && (walled || l.every((b) => c.open(b.x, b.z) && c.open(b.x + b.dx, b.z + b.dz))); } if (ok) break; }
    const lamp = c.lights.findIndex((o) => o.x === x && o.z === z); // sein Licht geht mit
    if (ok) { add(l); if (lamp >= 0) Object.assign(c.lights[lamp]!, { x: p.x, z: p.z }); } else { p.x = x; p.z = z; gone.add(p); if (lamp >= 0) c.lights.splice(lamp, 1); }
  }
  c.removeProps((p) => gone.has(p));
}
/** Findet den Look einer Karte wieder, wo nur die Zeichenfläche bekannt ist */
export const LOOK_OF = new WeakMap<MapCanvas, Look>();
