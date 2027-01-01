/** Macht aus gelesenen Modelldateien gewöhnliche Netze: dieselben Felder, Materialien, Hüllen und Netzstufen wie bei Figuren, Gegenständen und Requisiten aus dem Baukasten. */
import * as THREE from 'three';
import { HULL, INSIDE, STIPPLE } from '../figures/core/material';
import type { ThinOpts } from '../figures/core/lod';
import type { Rig } from '../figures/core/rig';
import { noise3, type Paint, type Sculpt, type Skin } from '../figures/core/sculpt';
import { hypot3, type Steps } from '../figures/core/tables';
import { Geo, SURF, washColor } from '../geo/Geo';
import type { Tone } from '../../data/items/looks/solids';
import { fitModel, shiftMesh } from './fit';
import { packMove, rise, swing, type Move } from '../core/move';
import { THICK_STEP, sharedPlaces, type Look, type MeshData, type Motion, type Panel, type Stuff, type StuffColours } from './format';
import { lidSteps } from './lids';

/** So viele Punkte bzw. Dreiecke je Bauschritt */ const PIECE = 1200;

export { fitModel, shiftMesh };
/** Netzstufe: 0 = nah, 1 = Spielansicht, 2 = fern */
export type Level = 0 | 1 | 2;
/** Licht auf der Innenseite einer offenen Schale: im eigenen Schatten, wie bei `Sculpt.cloth` */
const LINING = 0.45;
const byte = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255);

// ---------------------------------------------------------------- Figuren

/** Felder aller Punkte, aus denen die Netzstufen schöpfen */
interface Dressed {
  position: Float32Array; normal: Float32Array; color: Float32Array; hatch: Float32Array; mat: Uint8Array; skinIndex: Uint8Array;
}

/** Rückt das Netz an die Ruhelage des jetzigen Skeletts und färbt es ein. */
function* dress(d: MeshData, rig: Rig): Steps<Dressed> {
  const { n, looks } = d, names = d.bones ?? [], rest = d.rest ?? [];
  const ids = names.map((name) => rig.id(name));
  const shift = ids.flatMap((id, i) => [0, 1, 2].map((k) => rig.pos[id * 3 + k]! - rest[i * 3 + k]!));
  const position = new Float32Array(d.position), color = new Float32Array(n * 3), hatch = new Float32Array(n * 3), mat = new Uint8Array(n * 4), skinIndex = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    if (i % PIECE === PIECE - 1) yield; const look = looks[d.look[i]!]!, x = d.position[i * 3]!, y = d.position[i * 3 + 1]!, z = d.position[i * 3 + 2]!;
    // dieselbe leise Fleckigkeit wie in Sculpt.dress
    const tone = 1 + (look.noise ?? 0.1) * (noise3(x * 7 + 7, y * 7, z * 7) - 0.5) * 0.8;
    for (let k = 0; k < 3; k++) color[i * 3 + k] = look.c[k]! * tone;
    for (let k = 0; k < 4; k++) {
      const weight = d.skinWeight[i * 4 + k]!, bone = d.skinIndex[i * 4 + k]!;
      if (!weight) continue;
      skinIndex[i * 4 + k] = ids[bone]!;
      for (let a = 0; a < 3; a++) position[i * 3 + a]! += shift[bone * 3 + a]! * weight;
    }
    hatch[i * 3] = d.hatch[i * 2]!; hatch[i * 3 + 1] = d.hatch[i * 2 + 1]!; hatch[i * 3 + 2] = (look.angle ?? 1.36) + (look.stipple ? STIPPLE : 0) + (look.lining ? INSIDE : 0);
    mat[i * 4] = byte(look.metal ?? 0); mat[i * 4 + 1] = d.shade[i]! * (look.lining ? LINING : 1); mat[i * 4 + 2] = byte(look.glow ?? 0); mat[i * 4 + 3] = byte(look.tint ?? 0);
  }
  if (d.lidWay) rig.lidWay = d.lidWay;
  let normal = d.normal; const lid = yield* lidSteps(d, rig.body.head);
  if (lid) {
    normal = Float32Array.from(normal);
    lid.points.forEach((v, i) => { color.set(lid.color.subarray(i * 3, i * 3 + 3), v * 3); normal.set(lid.normal.subarray(i * 3, i * 3 + 3), v * 3); hatch.set(lid.hatch.subarray(i * 2, i * 2 + 2), v * 3); hatch[v * 3 + 2] = lid.angle + (lid.stipple ? STIPPLE : 0); mat[v * 4 + 1] = lid.shade[i]!; });
  }
  return { position, normal, color, hatch, mat, skinIndex };
}

/** Gemeinsame Orte je Datei: Jede Stufe braucht sie, bis zu fünfmal */ const homes = new WeakMap<MeshData, Uint32Array>();
const homeOf = (d: MeshData): Uint32Array => { let h = homes.get(d); if (!h) homes.set(d, (h = sharedPlaces(d.position, d.place))); return h; };
/** Über alle Punkte eines Orts gemittelte Richtung nach außen, aus den Flächen der Liste */
function* outward(list: Uint32Array, d: MeshData, a: Dressed): Steps<Float32Array> {
  const out = new Float32Array(d.places * 3), P = a.position, cap = (v: number) => !!d.looks[d.look[v]!]!.cap, home = d.cuts ? homeOf(d) : d.place;
  // Am Rand einer Kappe zählt nur die Haut: Der Umriss läuft dann über den Schnitt hinweg
  let rim: Uint8Array | null = null; if (d.cuts) { const skin = new Uint8Array(d.places); for (let v = 0; v < d.n; v++) if (!cap(v)) skin[home[v]!] = 1; rim = new Uint8Array(d.n); for (let v = 0; v < d.n; v++) rim[v] = skin[home[v]!]!; }
  yield; for (let t = 0; t < list.length; t += 3) {
    if (t % (PIECE * 6) === PIECE * 6 - 3) yield; const own = cap(list[t]!) ? 1 : 0;
    const i = list[t]! * 3, j = list[t + 1]! * 3, k = list[t + 2]! * 3;
    const ux = P[j]! - P[i]!, uy = P[j + 1]! - P[i + 1]!, uz = P[j + 2]! - P[i + 2]!, vx = P[k]! - P[i]!, vy = P[k + 1]! - P[i + 1]!, vz = P[k + 2]! - P[i + 2]!;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (let e = 0; e < 3; e++) { const v = list[t + e]!; if (own && rim![v]) continue; const s = home[v]! * 3; out[s]! += x; out[s + 1]! += y; out[s + 2]! += z; }
  }
  yield; if (d.cuts) for (let v = 0; v < d.n; v++) if (home[v] !== d.place[v]) for (let k = 0; k < 3; k++) out[d.place[v]! * 3 + k] = out[home[v]! * 3 + k]!;
  for (let s = 0; s < out.length; s += 3) { const l = hypot3(out[s]!, out[s + 1]!, out[s + 2]!) || 1; out[s]! /= l; out[s + 1]! /= l; out[s + 2]! /= l; }
  return out;
}

/** Zerlegte Figuren: Punkte am Schnitt und auf den Kappen */
function atCut(d: MeshData): Uint8Array {
  const home = homeOf(d), both = new Uint8Array(d.places); for (let v = 0; v < d.n; v++) if (home[v] !== d.place[v]) both[home[v]!] = 1;
  const out = new Uint8Array(d.n); for (let v = 0; v < d.n; v++) if (both[home[v]!] || d.looks[d.look[v]!]!.cap) out[v] = 1; return out;
}

/** Wie stark dünne Stellen aufgetragen werden (ThinOpts.swell): dieselbe Kurve wie in core/lod.ts */
const swelling = (radius: number) => Math.min(1.5, Math.max(0.35, 1.7 - radius / 0.05));

/** Ein Netz mit Körper und Tuschehülle. `swell` und `bare` wie in ThinOpts. */
function* stageMesh(d: MeshData, a: Dressed, level: Level, hullLevel: Level, o: Pick<ThinOpts, 'swell' | 'bare'>): Steps<THREE.BufferGeometry> {
  const body = d.lists[level], inner = d.lining?.[level] ?? [], hull = d.lists[hullLevel], radius = (v: number) => d.thick[v]! * THICK_STEP;
  // Körperpunkte in der Reihenfolge ihres Auftretens, danach je Ort ein Hüllpunkt. Innenseiten zählen zum Körper, aber weder für die Richtung nach außen noch für die Hülle.
  const place = new Int32Array(d.n).fill(-1), source = new Int32Array(d.n + d.places), index = new Uint32Array(body.length + inner.length + hull.length); let points = 0, corners = 0;
  for (const list of [body, inner]) for (let i = 0; i < list.length; i++) { if (i % (PIECE * 6) === PIECE * 6 - 1) yield; const v = list[i]!; if (place[v]! < 0) { place[v] = points; source[points++] = v; } index[corners++] = place[v]!; }
  yield;
  // Zerlegte Figuren: Hüllendreiecke einer gröberen Stufe, die an den Schnitt grenzen, ragten beim Beugen schwarz über die feine Haut hinaus
  const cut = d.cuts && hullLevel !== level ? atCut(d) : null;
  const bodyPoints = points, shell = new Int32Array(d.places).fill(-1);
  const glows = (v: number) => (d.looks[d.look[v]!]!.glow ?? 0) > 0;
  for (let t = 0; t < hull.length; t += 3) {
    if (t % (PIECE * 3) === PIECE * 3 - 3) yield; const x = hull[t]!, y = hull[t + 1]!, z = hull[t + 2]!;
    if ((glows(x) && glows(y) && glows(z)) || (o.bare && radius(x) < o.bare && radius(y) < o.bare && radius(z) < o.bare) || (cut && (cut[x] || cut[y] || cut[z]))) continue;
    for (let e = 0; e < 3; e++) { const v = e === 0 ? x : e === 1 ? z : y /* Hülle ist umgestülpt */, s = d.place[v]!; if (shell[s]! < 0) { shell[s] = points; source[points++] = v; } index[corners++] = shell[s]!; }
  }
  const n = points, position = new Float32Array(n * 3), normal = new Float32Array(n * 3), color = new Float32Array(n * 3), hatch = new Float32Array(n * 3), mat = new Uint8Array(n * 4), skinIndex = new Uint8Array(n * 4), skinWeight = new Float32Array(n * 4);
  yield; const out = yield* outward(body, d, a); yield; const hullOut = hullLevel === level ? out : yield* outward(hull, d, a); yield;
  for (let i = 0; i < n; i++) {
    if (i % PIECE === PIECE - 1) yield; const v = source[i]!, s = d.place[v]! * 3, isHull = i >= bodyPoints, dir = isHull ? hullOut : out, push = o.swell ? o.swell * swelling(radius(v)) : 0;
    for (let k = 0; k < 3; k++) {
      position[i * 3 + k] = a.position[v * 3 + k]! + dir[s + k]! * push;
      normal[i * 3 + k] = isHull ? dir[s + k]! : a.normal[v * 3 + k]!;
      color[i * 3 + k] = a.color[v * 3 + k]!; hatch[i * 3 + k] = a.hatch[v * 3 + k]!;
    }
    if (isHull) hatch[i * 3 + 2] = HULL;
    for (let k = 0; k < 4; k++) { mat[i * 4 + k] = a.mat[v * 4 + k]!; skinIndex[i * 4 + k] = a.skinIndex[v * 4 + k]!; skinWeight[i * 4 + k] = d.skinWeight[v * 4 + k]!; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('hatchDir', new THREE.BufferAttribute(hatch, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? index.slice(0, corners) : new Uint16Array(index.subarray(0, corners)), 1)); g.userData.body = body.length + inner.length;
  return g;
}

/** Nur das nahe Netz, Feld für Feld dasselbe wie aus `figureStages` */
export function* figureNear(d: MeshData, rig: Rig): Steps<THREE.BufferGeometry> { const a = yield* dress(d, rig); yield; return yield* stageMesh(d, a, 0, 1, {}); }
export interface FigureStages { near: THREE.BufferGeometry; mid: THREE.BufferGeometry; far: THREE.BufferGeometry }
/** Alle drei Netze einer Figur an ihrem Skelett. Wirft, wenn der Figur ein Knochen fehlt. */
export function* figureStages(d: MeshData, rig: Rig, mid: Pick<ThinOpts, 'swell' | 'bare'>, far: Pick<ThinOpts, 'swell' | 'bare'>): Steps<FigureStages> {
  if (d.kind !== 'figure') throw new Error('Modelldatei: keine Figur');
  const a = yield* dress(d, rig); yield;
  const nearMesh = yield* stageMesh(d, a, 0, 1, {}); yield;
  // Hülle der Spielansicht aus demselben Netz: Das ferne spannt sich quer über Beinbeugen und Geweihe und stünde dort schwarz hervor. Gezeichnet wird sie nur bei farbigem Umriss.
  const midMesh = yield* stageMesh(d, a, 1, 1, mid); yield;
  return { near: nearMesh, mid: midMesh, far: yield* stageMesh(d, a, 2, 2, far) };
}

/** Hängt an den Körper, was das Spiel selbst zeichnet (Waffe, Ausrüstung): Körper, Körper, Hülle, Hülle in einem Netz, also weiter ein Zeichenaufruf. */
export function joinMeshes(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!b.index?.count) return a;
  const na = a.getAttribute('position').count, n = na + b.getAttribute('position').count, out = new THREE.BufferGeometry();
  for (const [name, at] of Object.entries(a.attributes) as [string, THREE.BufferAttribute][]) {
    const other = b.getAttribute(name) as THREE.BufferAttribute, joined = new (at.array.constructor as new (n: number) => THREE.TypedArray)(n * at.itemSize);
    joined.set(at.array); joined.set(other.array, at.array.length);
    out.setAttribute(name, new THREE.BufferAttribute(joined, at.itemSize, at.normalized));
  }
  const ia = a.index!.array, ib = b.index!.array, ba = a.userData.body as number, bb = b.userData.body as number, index = n > 65535 ? new Uint32Array(ia.length + ib.length) : new Uint16Array(ia.length + ib.length);
  let at = 0;
  const take = (list: ArrayLike<number>, from: number, to: number, add: number) => { for (let i = from; i < to; i++) index[at++] = list[i]! + add; };
  take(ia, 0, ba, 0); take(ib, 0, bb, na); take(ia, ba, ia.length, 0); take(ib, bb, ib.length, na);
  out.setIndex(new THREE.BufferAttribute(index, 1)); out.userData.body = ba + bb;
  return out;
}

// ---------------------------------------------------------------- Gegenstände

const hex = (c: Look['c']) => `#${new THREE.Color(...c).getHexString()}`;
const paints = new WeakMap<MeshData, Paint[]>();
function paintsOf(d: MeshData): Paint[] {
  let list = paints.get(d);
  if (!list) paints.set(d, (list = d.looks.map((l) => ({ c: hex(l.c), raw: true, metal: l.metal ?? 0, glow: l.glow ?? 0, tint: l.tint ?? 0, noise: l.noise ?? 0.1, stipple: !!l.stipple }))));
  return list;
}
/**
 * Zeichnet einen Gegenstand im Rahmen des Baukastens (Waffe in der Hand, Rüstungsteil am Körper). Normalen, Hülle und Netzstufen entstehen dort wie bei jedem anderen Teil.
 * `tones` sind die Farben des Stücks je Stoff: So tragen viele Stücke dieselbe Form in ihren eigenen Farben, und Seltenes leuchtet weiter.
 */
export function drawItem(s: Sculpt, skin: Skin, d: MeshData, tones?: Record<Tone, Paint>, /** mit Umrisshülle */ line = true): void {
  s.later(() => {
    const own = paintsOf(d), paint = tones ? own.map((p, i) => { const t = d.looks[i]!.tone; return t ? tones[t] : p; }) : own, level = s.close ? 0 : 1, known = new Map<number, number>();
    const at = (v: number) => {
      let i = known.get(v);
      if (i === undefined) {
        const k = d.look[v]!, p = d.position;
        known.set(v, (i = s.vert([p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!], paint[k]!, skin, 0, 0, (d.shade[v]! / 255) * 1.4 * (d.looks[k]!.lining ? LINING : 1), [d.hatch[v * 2]!, d.hatch[v * 2 + 1]!, (d.looks[k]!.angle ?? 1.36) + (d.looks[k]!.lining ? INSIDE : 0)])));
      }
      return i;
    };
    const put = (list: ArrayLike<number>, hull: boolean) => {
      const part = s.begin({ skin, noOcc: true, crease: 40, line: hull });
      for (let t = 0; t < list.length; t += 3) s.tri(at(list[t]!), at(list[t + 1]!), at(list[t + 2]!));
      s.end(part);
    };
    put(d.lists[level], line); if (d.lining?.[level].length) put(d.lining[level], false);
  });
}

// ---------------------------------------------------------------- Requisiten

/** Farben eines Bodenstücks je Stoff, linear */
export type GroundTones = (tone: Tone) => { c: [number, number, number]; glow: number; surf: number };
/** Laub säuft im Schatten nicht ab: dieselbe Aufhellung und derselbe dunkelste Tonwert wie im Bauplan der Bäume (props/natureTrees.ts, `crown`) */
const LEAF_GLOW = 0.09, LEAF_FLOOR = 0.42;
/** So viel vom hellen Laubton liegt auf nach oben gerichteten Flächen des dunklen */ const LEAF_TOP = 0.3;
/** Punkte einer Datei in das Netz einer Requisite übernehmen; `place` setzt Lage und Größe (Bodenstücke) */
function pour(geo: Geo, d: MeshData, level: Level, place: (p: [number, number, number]) => [number, number, number] = (p) => p, tones?: GroundTones, dye?: (v: number, at: number) => void): void {
  const known = new Map<number, number>();
  for (const v of d.lists[level]) {
    let i = known.get(v);
    if (i === undefined) {
      const look = d.looks[d.look[v]!]!, own = look.tone && tones?.(look.tone), leafy = look.stuff === 'leafA' || look.stuff === 'leafB', glow = own ? own.glow : look.glow ?? (leafy ? LEAF_GLOW : 0), surf = own ? own.surf : leafy ? SURF.foliage : look.surf ?? SURF.plain, p = place([d.position[v * 3]!, d.position[v * 3 + 1]!, d.position[v * 3 + 2]!]);
      known.set(v, (i = geo.pos.length / 3));
      geo.pos.push(...p); geo.nor.push(d.normal[v * 3]!, d.normal[v * 3 + 1]!, d.normal[v * 3 + 2]!); geo.col.push(...(own ? own.c : look.c));
      const tone = (d.shade[v]! / 255) * 1.4; geo.tone.push(glow > 0.5 ? 1 : leafy ? LEAF_FLOOR + (1 - LEAF_FLOOR * 0.8) * tone : tone); geo.mat.push(glow, look.sway ? Math.min(1, look.sway * Math.max(0, p[1]) * 0.5) : 0, surf, surf === SURF.metal ? 0.6 : look.stuff === 'warm' ? 1 /* flackert mit dem Feuerschein */ : 0);
      geo.mov.push(0, 0, 0, 0); geo.uv.push(d.hatch[v * 2]!, d.hatch[v * 2 + 1]!); dye?.(v, i);
    }
    geo.idx.push(i);
  }
}
/** So dicht legt sich Moos, Asche oder Schnee des Gebiets auf nach oben gerichtete Flächen, als Anteil von `mossAmt` (wie Kit.stone, Kit.rock, Kit.bark) */
const COVER: Partial<Record<Stuff, number>> = { stone: 0.75, rock: 1, bark: 0.6 };
/** Färbt die Stoffe nach dem Gebiet: jeder Punkt in seiner Farbe, oben aufliegend, was dort liegen bleibt. */
function regional(geo: Geo, d: MeshData, looks: Look[], t: StuffColours) {
  const own = looks.map((l) => (l.stuff ? (l.stuff === 'glow' || l.stuff === 'warm' ? new THREE.Color(t[l.stuff]).toArray() : washColor(t[l.stuff], l.stuff === 'cloth' || l.stuff === 'clothB')).map((c) => c * (l.k ?? 1)) : null)), moss = washColor(t.moss), sun = washColor(t.leafB);
  return (v: number, at: number) => {
    const n = d.look[v]!, c = own[n]; if (!c) return;
    const x = geo.pos[at * 3]!, y = geo.pos[at * 3 + 1]!, z = geo.pos[at * 3 + 2]!, spot = noise3(x * 2.1 + geo.seed, y * 2.1, z * 2.1) - 0.5, light = 1 + (looks[n]!.noise ?? 0.1) * spot * 1.2;
    if (looks[n]!.stuff === 'leafA') { const up = LEAF_TOP * Math.max(0, geo.nor[at * 3 + 1]!); for (let i = 0; i < 3; i++) geo.col[at * 3 + i] = (c[i]! + (sun[i]! - c[i]!) * up) * light; return; }
    const amount = (COVER[looks[n]!.stuff!] ?? 0) * t.mossAmt, over = amount * Math.min(1, Math.max(0, (geo.nor[at * 3 + 1]! - 0.25 + spot * 0.9) * 2));
    for (let i = 0; i < 3; i++) geo.col[at * 3 + i] = c[i]! * light + (moss[i]! - c[i]! * light) * over;
  };
}
type Point = [number, number, number];
/** Helligkeit der Schautafel: ruhig und etwas heller als der raue Stein */
const TABLE_TONE = 0.98;
/** Behauener Block im Stein: Vorder- und Rückseite sind die Schautafeln, vier Seitenflächen verbinden sie, damit nirgends ein Spalt offen steht */
function table(geo: Geo, { x, y, z, slope }: Panel, c: [number, number, number]) {
  const depth = (h: number) => z - slope * h, long = Math.hypot(1, slope), low = depth(y[0]), high = depth(y[1]);
  const face = (normal: Point, corners: readonly (readonly [Point, number, number])[]) => {
    const from = geo.pos.length / 3;
    for (const [p, u, v] of corners) { geo.pos.push(...p); geo.nor.push(...normal); geo.col.push(...c); geo.tone.push(TABLE_TONE); geo.mat.push(0, 0, SURF.stone, 0); geo.mov.push(0, 0, 0, 0); geo.uv.push(u, v); }
    geo.idx.push(from, from + 1, from + 2, from, from + 2, from + 3);
  };
  for (const side of [1, -1]) {
    const [left, right] = side > 0 ? x : [x[1], x[0]]; // von vorn auf die jeweilige Seite gesehen
    face([0, slope / long, side / long], [[[left, y[0], side * low], x[0], y[0]], [[right, y[0], side * low], x[1], y[0]], [[right, y[1], side * high], x[1], y[1]], [[left, y[1], side * high], x[0], y[1]]]);
    const edge = side > 0 ? x[1] : x[0];
    face([side, 0, 0], [[[edge, y[0], side * low], -low, y[0]], [[edge, y[0], -side * low], low, y[0]], [[edge, y[1], -side * high], high, y[1]], [[edge, y[1], side * high], -high, y[1]]]);
  }
  face([0, 1, 0], [[[x[0], y[1], high], x[0], -high], [[x[1], y[1], high], x[1], -high], [[x[1], y[1], -high], x[1], high], [[x[0], y[1], -high], x[0], high]]);
}
/** Bewegt einen Teil des Netzes im Vertexschritt, siehe core/move.ts */
function animate(geo: Geo, m: Motion) {
  const move: Move = m.kind === 'hang' ? swing(m.y ?? 0, m.a, m.ph ?? 0, m.d) : m.kind === 'shine' ? rise(m.a, m.d, undefined, m.ph) : { kind: 'hover', a: m.a, ph: m.ph ?? 0, d: m.d ?? 0.8 };
  for (let i = 0; i < geo.pos.length; i += 3) {
    const p = [geo.pos[i]!, geo.pos[i + 1]!, geo.pos[i + 2]!] as const, at = i / 3;
    if (geo.mov[at * 4]) continue; // Teile des Bauplans haben ihre eigene Bewegung
    if (m.kind === 'shine' && geo.mat[at * 4]! <= 0.5) continue;
    if (m.box && p.some((v, k) => v < m.box![0][k]! || v > m.box![1][k]!)) continue;
    packMove(move, ...p, geo.nor[i]!, geo.nor[i + 1]!, geo.nor[i + 2]!).forEach((v, k) => { geo.mov[at * 4 + k] = v; });
  }
}
/** Netz einer Requisite; `flame` zeichnet die Flammen des Baukastens dazu, damit Feuer sich weiter bewegt. */
export function propMesh(d: MeshData, geo: Geo, flame: (x: number, y: number, z: number, size: number) => void, /** Farben des Gebiets, in dem sie steht */ region?: StuffColours, /** Teile, die der Bauplan beisteuert */ extra?: () => void, /** letzter Schliff an den Punkten der Datei */ finish?: () => void): THREE.BufferGeometry {
  if (d.kind === 'figure') throw new Error('Modelldatei: Figur statt Requisite');
  pour(geo, d, 0, undefined, undefined, region && regional(geo, d, d.looks, region));
  finish?.();
  for (const m of d.motions ?? []) animate(geo, m);
  if (d.panel && region) table(geo, d.panel, washColor(region.stone));
  for (const f of d.flames ?? []) flame(...f);
  extra?.();
  return geo.build(false); // die Verdeckung steht schon in der Datei
}
/** Dasselbe Stück als Beute am Boden, auf `size` Meter gebracht und um seine Mitte gelegt */
export function groundMesh(d: MeshData, seed: number, size: (width: number, height: number) => { k: number; slim: number }, tones?: GroundTones, /** staucht den Stiel, wie im Bauplan */ shrink: (y: number) => number = (y) => y): THREE.BufferGeometry {
  const box = new THREE.Box3().setFromArray(d.position); box.min.y = shrink(box.min.y); box.max.y = shrink(box.max.y); const mid = box.getCenter(new THREE.Vector3()), span = box.getSize(new THREE.Vector3()), { k, slim } = size(span.x, span.y), geo = new Geo(seed);
  pour(geo, d, 1, ([x, y, z]) => [(x - mid.x) * k * slim, (shrink(y) - mid.y) * k, (z - mid.z) * k * slim], tones);
  return geo.build(false);
}
