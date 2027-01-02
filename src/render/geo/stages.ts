/**
 * Detailstufen ruhender Modelle nach der Größe im Bild (core/size.ts). Ein Modell hat eine Punktliste und drei Dreieckslisten: nah (alles), Spielansicht und fern.
 * Jeder Punkt kennt den Ort, an dem er in den gröberen Stufen sitzt. Der Vertexschritt zieht ihn mit wachsendem Abstand stufenlos dorthin (STAGE_GLSL); die kürzere
 * Liste kommt erst dran, wenn die Form schon genau die gröbere ist. So springt beim Wechsel nichts, gleich ob die Kamera zoomt, läuft oder zu den Katern hinabfährt.
 * Nach unten zeigende Flächen massiver Stoffe stehen in jeder Liste hinten und kommen nur dazu, wenn die Kamera sie sehen kann.
 */
import * as THREE from 'three';
import { MOVE } from '../core/move';
import { worldView, type ViewSize } from '../core/size';
import { hypot } from '../../core/math';
import { borrowTable, returnTable, type KeyTable } from '../figures/core/tables';

/** 0 = nah, 1 = Spielansicht, 2 = fern */
export type Stage = 0 | 1 | 2;
/** Rasterweiten (m) von Spielansicht und Ferne, dazu die Grenzen in Bildpunkten je Meter: Ab `near` abwärts gilt die Spielansicht, ab `away` abwärts die Ferne */
export interface StagePlan { mid: number; far: number; near: number; away: number }
/** So groß (Bildpunkte) darf eine Rasterzelle höchstens erscheinen; im Mittel rückt ein Punkt um gut ein Drittel davon, also unter einem Bildpunkt. Gemessen mit dev/stufen.mjs: Mit 9 cm wie früher fehlten am Handy Wurzeln, Blattspitzen und die Tupfen der Pilze. Niedrig zeichnet ohnehin unscharf und darf gröber sein. */
const plan = (mid: number, far: number, midPx: number, farPx: number): StagePlan => ({ mid, far, near: midPx / mid, away: farPx / far });
export const PLANS: Record<'low' | 'medium' | 'high', StagePlan> = { low: plan(0.08, 0.16, 3.8, 3.8), medium: plan(0.045, 0.12, 2, 2.6), high: plan(0.045, 0.12, 2, 2.6) };
export const stagePlan = (tier?: keyof typeof PLANS): StagePlan => PLANS[tier ?? 'medium'];
/** Über diesen Bereich gleitet die Form von der einen in die andere Stufe: voll ausgeformt ab dem 1,3-Fachen der Grenze */
export const BAND = 1.3;
/** Gewechselt wird ein Stück innerhalb der Grenze, zurück knapp vor ihr; dazwischen bleibt, was gilt */
export const SLACK = { in: 0.96, out: 0.995 };
/** Weiter als bis zu dieser Größe (Vielfaches ihrer Ausdehnung) wird bei kleinen Dingen nicht vergröbert */
const SMALL = 0.08;
/** Raster der gröberen Orte in Metern: ganze Zahlen, damit alle Punkte einer Zelle genau aufeinander landen und keine Ritzen entstehen */
const LATTICE = 0.002, REACH = 50;

/** Was die Auswahl von einem Modell wissen muss. Listen in der Reihenfolge nah, Spielansicht, fern. */
export interface StageInfo {
  /** Beginn der Liste */ from: number[]; /** Länge ohne Unterseiten */ count: number[]; /** Länge der Unterseiten dahinter */ under: number[];
  /** Punkt über dem Fuß, dessen Abstand zählt (m) */ lift: number; /** Faktor auf beide Grenzen: kleine Dinge sind feiner gerastert */ ease: number; /** höchste Unterseite (m) und ihr Abstand zur Mitte */ lid: number; wide: number; /** stärkste Neigung einer Unterseite aus der Waagerechten (Tangens, höchstens 0,75) */ tilt: number;
}
export const stageInfo = (g: THREE.BufferGeometry): StageInfo | undefined => g.userData.stages as StageInfo | undefined;

/** Länge der feinsten Dreiecksliste, die immer am Anfang steht */ export const fineCount = (g: THREE.BufferGeometry): number => { const i = stageInfo(g); return i ? i.count[0]! + i.under[0]! : g.index!.count; };

/** Stufe zur Größe `size`; `cur` ist die bisherige und gewinnt innerhalb des Spielraums */
export function pickStage(cur: Stage, size: number, p: StagePlan, ease = 1): Stage {
  if (!(size > 0)) return 0; const near = p.near * ease, away = p.away * ease;
  if (size < away * (cur === 2 ? SLACK.out : SLACK.in)) return 2; return size < near * (cur >= 1 ? SLACK.out : SLACK.in) ? 1 : 0;
}
/** Kann die Kamera nach unten zeigende Flächen (Neigung `tilt`) bis zur Höhe `lid` sehen, die höchstens `wide` um x, z liegen? Aus der Spielansicht nie, beim Streicheln der Kater fast immer. */
export const seesUnder = (v: Pick<ViewSize, 'x' | 'y' | 'z'>, x: number, lid: number, z: number, wide: number, tilt: number): boolean => v.y - lid < tilt * (Math.sqrt((v.x - x) ** 2 + (v.z - z) ** 2) + wide);

/** stagePos(p, M): Ort eines Punkts in der Feinheit, die zum Abstand passt. M = Lage des Modells in der Welt. Netze ohne Stufen haben kein aFar, dort steht 1 in w. */
export const STAGE_GLSL = /* glsl */`
attribute vec4 aMid,aFar; uniform vec4 uStage; /* Bildpunkte je Meter in 1 m Abstand, beide Grenzen, Kehrwert des Übergangs */
vec3 stagePos(vec3 p,mat4 M){ if(aFar.w>.5||uStage.x<=0.) return p; float d=max(1.,-(viewMatrix*(M*vec4(0.,aMid.w*${LATTICE},0.,1.))).z); vec2 k=clamp((uStage.x*length(M[0].xyz)/(d*uStage.yz*(1.-aFar.w*.02))-1.)*uStage.w,0.,1.);
 vec3 q=k.x<=0.?aMid.xyz*${LATTICE}:mix(aMid.xyz*${LATTICE},p,k.x); return k.y>=1.?q:k.y<=0.?(aMid.xyz+aFar.xyz)*${LATTICE}:mix((aMid.xyz+aFar.xyz)*${LATTICE},q,k.y); }`;
/** Im Kampf darf die Umgebung etwas früher gröber werden: Dort zählen die Figuren, und dort ist das Bild am schwersten. Der Übergang gleitet wie der mit dem Abstand. */
const FIGHT = 0.31 /* eine ferne Zelle erscheint dann so groß wie bei Figuren: 3,4 statt 2,6 Bildpunkte */, STEPS = 32;
/** Vor jedem Bild der Spielwelt: Blick und Grenzen merken, `out` ist uStage; `danger` 0..1. In kleinen Stufen, damit die Auswahl zur Ruhe kommt */
export function aimStages(out: THREE.Vector4, cam: THREE.Camera, p: StagePlan, danger = 0) { worldView.strain = 1 + (FIGHT * Math.round(Math.min(1, danger) * STEPS)) / STEPS; worldView.see(cam); active = p; out.set(worldView.full ? 0 : worldView.zoom, p.near, p.away, 1 / (BAND - 1)); }

/** Liste eines Modells für seine Lage `m` in der Welt wählen; liefert Stufe * 2 + 1 für mit Unterseiten */
export function gradeOf(i: StageInfo, m: THREE.Matrix4, v: ViewSize, p: StagePlan, cur: Stage = 0): number {
  const e = m.elements, y = i.lift, s = Math.sqrt(e[0]! ** 2 + e[1]! ** 2 + e[2]! ** 2);
  return pickStage(cur, v.at(e[4]! * y + e[12]!, e[5]! * y + e[13]!, e[6]! * y + e[14]!) * s, p, i.ease) * 2 + (i.lid > -1e3 && seesUnder(v, e[12]!, Math.max(e[13]!, e[5]! * i.lid + e[13]!), e[14]!, i.wide * s, i.tilt) ? 1 : 0);
}
/** Grenzen der Stufe, in der die Spielwelt gerade gezeichnet wird */ let active = PLANS.medium;
/** Stufe, in der ein Ding an der Lage `m` gerade gezeichnet wird; 0 ohne Stufen */ export const stageNow = (g: THREE.BufferGeometry, m: THREE.Matrix4): Stage => { const i = stageInfo(g); return i ? ((gradeOf(i, m, worldView, active) >> 1) as Stage) : 0; };
/** Beginn und Länge ihrer Dreiecksliste samt Unterseiten */ export const stageList = (g: THREE.BufferGeometry, s: Stage): [number, number] => { const i = stageInfo(g); return i ? [i.from[s]!, i.count[s]! + i.under[s]!] : [0, g.index!.count]; };
export function stageRange(mesh: THREE.Mesh, still: boolean) { const g = mesh.geometry, i = stageInfo(g); if (!i) return; const q = gradeOf(i, mesh.matrixWorld, worldView, active), s = q >> 1; g.setDrawRange(i.from[s]!, i.count[s]! + (still && !(q & 1) ? 0 : i.under[s]!)); }
/** Einzelnes Netz (benutzbares Ding, Tor, Ding mit offenem Sichtfenster): Unmittelbar vor dem Zeichnen gilt die Liste, die zum Abstand passt; Schatten nehmen immer die feinste. Netze ohne Stufen bleiben unberührt. */
export function stageOnDraw<T extends THREE.Mesh>(mesh: T, /** steht das Ding starr? Gedrehte Teile zeigen ihre Unterseite */ still = false): T {
  mesh.onBeforeRender = () => stageRange(mesh, still);
  mesh.onBeforeShadow = () => { const g = mesh.geometry, i = stageInfo(g); if (i) g.setDrawRange(0, i.count[0]! + i.under[0]!); }; return mesh;
}
/** dasselbe für ein Modell im Stapel: legt zu dem Modell `id` die übrigen Listen an, über denselben Punkten. Liefert die Nummern nach `gradeOf`. */
export function addGrades(mesh: THREE.BatchedMesh, id: number, i: StageInfo): Int32Array {
  const b = mesh as unknown as { _geometryInfo: { start: number; count: number; active: boolean }[]; _geometryCount: number }, base = b._geometryInfo[id]!, out = new Int32Array(6), first = base.start;
  for (let q = 0; q < 6; q++) { const s = q >> 1, start = first + i.from[s]!, count = i.count[s]! + (q & 1 ? i.under[s]! : 0); if (!q) { base.start = start; base.count = count; out[0] = id; } else { out[q] = b._geometryInfo.length; b._geometryInfo.push({ ...base, start, count }); b._geometryCount = b._geometryInfo.length; } } return out;
}

/** Weitere Dreieckslisten über den Punkten des Modells `id` ans Ende der Liste eines Stapels hängen, je Aufruf eine: `tris` sind Nummern von Dreiecken des Modells. Der Platz dafür muss beim Anlegen schon eingerechnet sein. */
export function addList(mesh: THREE.BatchedMesh, id: number, g: THREE.BufferGeometry, tris: Int32Array): number {
  const b = mesh as unknown as { _geometryInfo: { start: number; count: number; vertexStart: number }[]; _geometryCount: number; _nextIndexStart: number }, base = b._geometryInfo[id]!, to = mesh.geometry.index!.array, from = g.index!.array, start = b._nextIndexStart; let o = start;
  for (let i = 0; i < tris.length; i++) for (let t = tris[i]! * 3, k = 0; k < 3; k++) to[o++] = from[t + k]! + base.vertexStart; b._nextIndexStart = o; mesh.geometry.index!.needsUpdate = true;
  const made = b._geometryInfo.length; b._geometryInfo.push({ ...base, start, count: tris.length * 3 }); b._geometryCount = made + 1; return made;
}

const round = Math.round, loose = (k: number) => k >= MOVE.smoke && k < MOVE.shine, spins = (k: number) => k === MOVE.turn || k === MOVE.whirl, rigid = (k: number) => k > 0 && k <= MOVE.hover;
/** Nummer zu mehreren Zahlen (je unter 2^20): eine Tabelle je Stelle */
class Keys { private a: KeyTable; private b: KeyTable; constructor(n: number) { this.a = borrowTable(n); this.b = borrowTable(n); } get size() { return this.b.size; } id(x: number, y: number, z: number) { return this.b.id(this.a.id(x * 1048576 + y) * 1048576 + z); } free() { returnTable(this.a); returnTable(this.b); } }
const H = 524288;

/* Klein und mit einerlei Feldern: Den großen Bau darunter übersetzte Safari sonst für jede Feldart neu */
/** Werte eines Feldes als gewöhnliche Zahlen, `size` je Punkt */
function unpack(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, size: 2 | 3): Float64Array { const n = a.count, out = new Float64Array(n * size); for (let i = 0; i < n; i++) { out[i * size] = a.getX(i); out[i * size + 1] = a.getY(i); if (size === 3) out[i * 3 + 2] = a.getZ(i); } return out; }
/** Schreibt die Zeilen `rows` von `from` hintereinander nach `to`, `size` Werte je Zeile */
function gather(to: THREE.TypedArray, from: ArrayLike<number>, rows: Int32Array, size: number) { for (let v = 0; v < rows.length; v++) for (let j = 0, s = rows[v]! * size; j < size; j++) to[v * size + j] = from[s + j]!; }
/** Baut die Stufen eines Modells. Die nahe Liste enthält jede Fläche; die Punkte der Vorlage, die sich nur doppeln, sind zusammengelegt. */
export function stagedGeometry(g: THREE.BufferGeometry, plan: StagePlan): THREE.BufferGeometry {
  if (!g.boundingBox) g.computeBoundingBox(); const box = g.boundingBox!, dim = box.getSize(new THREE.Vector3()), D = Math.max(dim.x, dim.y, dim.z), cMid = Math.max(2 * LATTICE, Math.min(plan.mid, D * SMALL)), cFar = Math.max(2 * LATTICE, Math.min(plan.far, D * SMALL * 2)), ease = Math.min(plan.mid / cMid, plan.far / cFar, 3.4);
  const P = g.attributes.position!, N = g.attributes.normal!, U = g.attributes.aUv, mv = g.attributes.aMove?.array, mat = g.attributes.aMat?.array, idx = g.index!.array, n = P.count, at3 = unpack(P, 3), dir3 = unpack(N, 3), uv2 = U ? unpack(U, 2) : null, kind = (i: number) => (mv ? mv[i * 4]! : 0);
  // 1. Nah: Punkte am selben Ort mit gleicher Richtung und gleichem Muster zusammenlegen
  const fits = Math.max(D, -box.min.x, -box.min.y, -box.min.z, box.max.x, box.max.y, box.max.z) < REACH, fine = fits ? 10000 : 1000, key = (t: Keys, i: number, f: number) => t.id(round(at3[i * 3]! * f) + H, round(at3[i * 3 + 1]! * f) + H, round(at3[i * 3 + 2]! * f) + H);
  const spots = new Keys(n), turning = [new Keys(n), new Keys(n)], looks = new Keys(n), tags = borrowTable(n), of = new Int32Array(n), src: number[] = [], weight: number[] = [], spot: number[] = [], look: number[] = []; let own = 0;
  const dirs = (i: number) => (round(dir3[i * 3]! * 2) + 2) * 25 + (round(dir3[i * 3 + 1]! * 2) + 2) * 5 + round(dir3[i * 3 + 2]! * 2) + 2;
  for (let i = 0; i < n; i++) {
    // Teilchen liegen alle auf einem Fleck und bleiben einzeln, Drehendes behält seinen genauen Abstand zur Achse
    const K = kind(i), axis = K === MOVE.turn ? 0 : 1, at = loose(K) ? n + own++ : spins(K) ? (2 + axis) * n + key(turning[axis]!, i, 1000) : key(spots, i, fine);
    const uv = uv2 && !spins(K) ? (round(uv2[i * 2]! * 100) + 512) * 1024 + round(uv2[i * 2 + 1]! * 100) + 512 : 0, t = tags.id((dirs(i) * 16 + K) * 1048576 + uv);
    const before = looks.size, v = looks.id(at, t, 0); if (v === before) { src.push(i); weight.push(0); spot.push(at); look.push(t); } of[i] = v; weight[v]!++;
  } for (const t of [spots, looks, ...turning]) t.free(); returnTable(tags);
  const m = src.length, info: StageInfo = { from: [], count: [], under: [], lift: Math.max(0, box.max.y) * 0.7, ease: 1, lid: -1e3, wide: 0, tilt: 0 }, out: number[] = [];
  const solid = (i: number) => { const s = mat ? mat[i * 4 + 2]! : 0; return dir3[i * 3 + 1]! < -0.8 && (s === 40 || s === 80 || s === 160); }; // Stein, Holz, Metall
  const top: number[] = [], low: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i]!, b = idx[i + 1]!, c = idx[i + 2]!, x = of[a]!, y = of[b]!, z = of[c]!; if (!loose(kind(a)) && (spot[x] === spot[y] || spot[y] === spot[z] || spot[x] === spot[z])) continue;
    if (!loose(kind(a)) && solid(a) && solid(b) && solid(c)) { low.push(x, y, z); for (const v of [a, b, c]) { info.lid = Math.max(info.lid, at3[v * 3 + 1]!); info.wide = Math.max(info.wide, hypot(at3[v * 3]!, at3[v * 3 + 2]!)); info.tilt = Math.min(0.75, Math.max(info.tilt, hypot(dir3[v * 3]!, dir3[v * 3 + 2]!) / -dir3[v * 3 + 1]! + 0.02)); } } else top.push(x, y, z);
  }
  const list = (A: number[], B: number[]) => { info.from.push(out.length); info.count.push(A.length); info.under.push(B.length); for (const v of A) out.push(v); for (const v of B) out.push(v); }; list(top, low);
  // 2. Gröbere Stufen: Zellen bilden, Orte mitteln, je Zelle, Richtung und Muster ein Vertreter. Alles auf dem ganzzahligen Raster.
  const extra: { from: number; move: number }[] = [];
  const mid = new Float64Array(m * 3), far = new Float64Array(m * 3); for (let v = 0; v < m; v++) for (let k = 0; k < 3; k++) mid[v * 3 + k] = far[v * 3 + k] = round(at3[src[v]! * 3 + k]! / LATTICE);
  /** Zelle je Punkt; was einzeln bleibt, hat eine negative Nummer. `Q` bekommt die Orte, `from` sind die der nächstfeineren Stufe (auf dem Raster) */
  const coarser = (Q: Float64Array, from: Float64Array | null, cell: number) => {
    const cells = new Keys(m), id = new Int32Array(m), sum = new Float64Array(m * 3), hits = new Float64Array(m), at = (v: number, k: number) => (from ? from[v * 3 + k]! * LATTICE : at3[src[v]! * 3 + k]!);
    for (let v = 0; v < m; v++) { const K = kind(src[v]!); if (loose(K) || spins(K)) { id[v] = -1 - spot[v]!; continue; } const q = (id[v] = cells.id(round(at(v, 0) / cell) + H, round(at(v, 1) / cell) + H, round(at(v, 2) / cell) + H)); hits[q]! += weight[v]!; for (let k = 0; k < 3; k++) sum[q * 3 + k]! += at(v, k) * weight[v]!; }
    cells.free(); for (let v = 0; v < m; v++) { const q = id[v]!; if (q >= 0) for (let k = 0; k < 3; k++) Q[v * 3 + k] = round(sum[q * 3 + k]! / hits[q]! / LATTICE); } return id;
  };
  const stage = (id: Int32Array) => {
    const reps = borrowTable(m), found: number[] = [], lead = new Map<number, number>(), rep = new Int32Array(m);
    for (let v = 0; v < m; v++) {
      const K = kind(src[v]!), known = reps.size, at = reps.id((id[v]! + 4 * n + 1) * 1048576 + look[v]!);
      if (at === known) { let r = v; // Was auf einen Punkt zusammenfällt, bewegt sich auch gleich, sonst rissen die Kanten auf: notfalls ein eigener Punkt mit der Bewegung des ersten
        if (rigid(K)) { const spot = id[v]! * 16 + K, l = lead.get(spot); if (l === undefined) lead.set(spot, v); else { const a = src[l]! * 4, b = src[v]! * 4; if (mv![a + 1] !== mv![b + 1] || mv![a + 2] !== mv![b + 2] || mv![a + 3] !== mv![b + 3]) { r = m + extra.length; extra.push({ from: v, move: l }); } } } found.push(r); }
      rep[v] = found[at]!;
    } returnTable(reps);
    const thin = (l: number[]) => { const o: number[] = []; for (let i = 0; i < l.length; i += 3) { const a = l[i]!, b = l[i + 1]!, c = l[i + 2]!; if (loose(kind(src[a]!)) || (id[a] !== id[b] && id[b] !== id[c] && id[a] !== id[c])) o.push(rep[a]!, rep[b]!, rep[c]!); } return o; }; list(thin(top), thin(low));
  };
  if (fits) { const a = coarser(mid, null, cMid); far.set(mid); const b = coarser(far, mid, cFar); stage(a); stage(b); info.ease = 1 + round((ease - 1) * 50) / 50; } else for (let k = 0; k < 2; k++) { info.from.push(0); info.count.push(top.length); info.under.push(low.length); }
  // 3. Felder schreiben
  const all = m + extra.length, o = new THREE.BufferGeometry(), who = (v: number) => (v < m ? v : extra[v - m]!.from);
  for (const [name, at] of Object.entries(g.attributes)) { const A = at as THREE.BufferAttribute, k = A.itemSize, arr = new (A.array.constructor as new (l: number) => THREE.TypedArray)(all * k), rows = new Int32Array(all); for (let v = 0; v < all; v++) { rows[v] = src[name === 'aMove' && v >= m ? extra[v - m]!.move : who(v)]!; } gather(arr, A.array, rows, k); o.setAttribute(name, new THREE.BufferAttribute(arr, k, A.normalized)); }
  const M = new Int16Array(all * 4), F = new Int8Array(all * 4), lift = round(info.lift / LATTICE); for (let v = 0; v < all; v++) { const w = who(v); for (let k = 0; k < 3; k++) { M[v * 4 + k] = mid[w * 3 + k]!; F[v * 4 + k] = far[w * 3 + k]! - mid[w * 3 + k]!; } M[v * 4 + 3] = lift; F[v * 4 + 3] = fits ? -round((info.ease - 1) * 50) : 1; }
  o.setAttribute('aMid', new THREE.BufferAttribute(M, 4)); o.setAttribute('aFar', new THREE.BufferAttribute(F, 4)); o.setIndex(new THREE.BufferAttribute(all > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1));
  o.boundingBox = box.clone(); o.boundingSphere = g.boundingSphere?.clone() ?? null; if (!o.boundingSphere) o.computeBoundingSphere(); o.userData.stages = info; o.setDrawRange(0, info.count[0]! + info.under[0]!); return o;
}

/** Ein Halm aus drei Dreiecken: Fuß (A, B), Knick (C, D), Spitze (E); seine Punkte liegen im Netz ab `first` */
export interface Blade { first: number; count: number }
/** Halme bekommen eine ferne Stufe aus einem Dreieck: Der Knick gleitet auf die Gerade vom Fuß zur Spitze. Alles andere im Netz bleibt. `ease`: Faktor auf die Grenzen */
export function bladeStages(g: THREE.BufferGeometry, blades: readonly Blade[], ease: number) {
  const p = g.attributes.position!, n = p.count, M = new Int16Array(n * 4), F = new Int8Array(n * 4), idx = Array.from(g.index!.array), inside = new Uint8Array(n), far: number[] = [], w = round((1 - ease) * 50);
  for (let v = 0; v < n; v++) { for (let k = 0; k < 3; k++) M[v * 4 + k] = round(p.getComponent(v, k) / LATTICE); F[v * 4 + 3] = w; }
  for (const { first, count } of blades) {
    const at: number[] = []; for (let v = first; v < first + count; v++) { inside[v] = 1; at.push(v); } const ys = at.map((v) => p.getY(v)), lo = Math.min(...ys), hi = Math.max(...ys), foot = at.filter((v) => p.getY(v) === lo), tip = at.find((v) => p.getY(v) === hi)!;
    const same = (a: number, b: number) => p.getX(a) === p.getX(b) && p.getZ(a) === p.getZ(b), A = foot[0]!, B = foot.find((v) => !same(v, A))!; far.push(A, B, tip);
    for (const v of at) { const y = p.getY(v); if (y === lo || y === hi) continue; const d = (q: number) => (p.getX(q) - p.getX(v)) ** 2 + (p.getZ(q) - p.getZ(v)) ** 2, side = d(A) < d(B) ? A : B, t = (y - lo) / (hi - lo); for (let k = 0; k < 3; k += 2) F[v * 4 + k] = round((p.getComponent(side, k) + (p.getComponent(tip, k) - p.getComponent(side, k)) * t) / LATTICE) - M[v * 4 + k]!; }
  }
  for (let i = 0; i < idx.length; i += 3) if (!inside[idx[i]!]) far.push(idx[i]!, idx[i + 1]!, idx[i + 2]!);
  g.setAttribute('aMid', new THREE.BufferAttribute(M, 4)); g.setAttribute('aFar', new THREE.BufferAttribute(F, 4)); g.userData.blades = [idx.length, far.length]; g.setIndex([...idx, ...far]); g.setDrawRange(0, idx.length);
}
