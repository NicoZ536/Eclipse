/**
 * Gefallene liegen auf dem Boden: Die Todesbewegungen schreiben nur Winkel vor. Ein Arm unter dem Leib hielt ihn deshalb bis zu 40 cm in der Luft, und die oberen Beine schwebten noch höher.
 * Hier senkt sich erst der Rumpf, bis Schulter und Hüfte aufliegen, dann sinken Kopf, Arme und Beine unter ihrem Gewicht nach: jedes Glied als Ganzes um sein erstes Gelenk und um die eigene Längsachse. Knie und Ellbogen behalten ihren Winkel, nichts knickt falsch herum.
 */
import * as THREE from 'three';
import type { FigureModel } from '../model';
import { B } from '../core/rig';
import { finishSteps, type Steps } from '../core/tables';
import type { Bulk } from './bulk';
import type { BoneState } from './biped';

/** äußere Haut je Knochen, vom Gelenk aus gemessen (x, y, z …) */
export type Skin = readonly Float64Array[];
const TRUNK = [B.hips, B.spine, B.chest], NECK = [B.neck, B.head], ARMS = [[B.armL, B.foreL, B.handL], [B.armR, B.foreR, B.handR]] as const, LEGS = [[B.legL, B.shinL, B.footL, B.toeL], [B.legR, B.shinR, B.footR, B.toeR]] as const;
const /** so viel jeder Haut zählt je Richtung als Zacke, Horn oder Zipfel und darf ins Gras */ SPIKES = 0.06, STEP = 0.06;
const WAYS = [-0.7, 0, 0.7].flatMap((y) => Array.from({ length: 8 }, (_, i) => { const c = Math.sqrt(1 - y * y), a = (i * Math.PI) / 4; return [Math.cos(a) * c, y, Math.sin(a) * c] as const; })).concat([[0, 1, 0], [0, -1, 0]]);
const skins = new WeakMap<object, Skin>(), trees = new WeakMap<object, number[][]>();

export const skinOf = (m: FigureModel): Skin => skins.get(m.geometry) ?? finishSteps(skinSteps(m));
/** Vermisst die Haut vorab, in Schritten: Am Stück fiel es mitten in den Kampf, wenn der Erste seiner Art stirbt (30 ms und mehr) */
export function* skinSteps(m: FigureModel): Steps<Skin> {
  const g = m.geometry, old = skins.get(g); if (old) return old; const P = g.getAttribute('position').array, J = g.getAttribute('skinIndex').array, w = g.getAttribute('skinIndex').itemSize, rest = m.rig.pos, by: number[][] = Array.from({ length: B.COUNT }, () => []);
  for (let i = 0, n = P.length / 3; i < n; i++) { const b = J[i * w]!; if (b < B.COUNT) by[b]!.push(i); } yield;
  const way = new Float64Array(by.reduce((n, l) => Math.max(n, l.length), 0)), order = new Float64Array(way.length), out: Float64Array[] = []; let work = 0;
  for (const [b, l] of by.entries()) {
    const n = l.length, x = rest[b * 3]!, y = rest[b * 3 + 1]!, z = rest[b * 3 + 2]!, far = new Set<number>(), at = Math.floor(n * SPIKES);
    if (n > 3) for (const v of WAYS) {
      if ((work += n) > 4000) { work = 0; yield; }
      for (let k = 0; k < n; k++) { const i = l[k]! * 3; order[k] = way[k] = (P[i]! - x) * v[0] + (P[i + 1]! - y) * v[1] + (P[i + 2]! - z) * v[2]; }
      // der `at`-weiteste Punkt; unter gleich weiten zählt die Reihenfolge im Netz
      const sorted = order.subarray(0, n).sort(), edge = sorted[n - 1 - at]!; let skip = at; for (let k = n - 1; k >= 0 && sorted[k]! > edge; k--) skip--; let k = 0; for (; way[k] !== edge || skip-- > 0; k++); far.add(l[k]!);
    }
    out.push(Float64Array.from([...far].flatMap((i) => [P[i * 3]! - x, P[i * 3 + 1]! - y, P[i * 3 + 2]! - z])));
  }
  skins.set(g, out); return out;
}
/** Alles, was an einem Knochen hängt, ihn eingeschlossen */
function treeOf(S: BoneState, b: number): number[] {
  let l = trees.get(S.rig); if (!l) trees.set(S.rig, (l = [])); if (l[b]) return l[b]!; const on = new Set([b]), out = [b]; S.rig.parent.forEach((p, i) => { if (on.has(p)) { on.add(i); out.push(i); } }); return (l[b] = out);
}
const v = new THREE.Vector3(), axis = new THREE.Vector3(), turn = new THREE.Quaternion(), q = new THREE.Quaternion(), a = new THREE.Vector3(), d = new THREE.Vector3(), near = new THREE.Vector3(), line = new THREE.Line3();
/** tiefster Punkt der Haut dieser Knochen */
function lowest(S: BoneState, skin: Skin, bones: readonly number[]) { let y = Infinity; for (const b of bones) { const E = skin[b]!, p = S.p[b]!, s = S.s[b]!; for (let i = 0; i < E.length; i += 3) y = Math.min(y, v.set(E[i]! * s, E[i + 1]! * s, E[i + 2]! * s).applyQuaternion(S.q[b]!).y + p.y); } return y; }
function rotate(S: BoneState, bones: readonly number[], at: THREE.Vector3, by: THREE.Quaternion) { a.copy(at); for (const i of bones) { S.p[i]!.sub(a).applyQuaternion(by).add(a); S.q[i]!.premultiply(by); } }

/** Was eine Hand hält: Knochen, äußerste Punkte und Länge vor dem Griff */
interface Held { bone: number; ends: Float64Array; long: number }
/** Hindernis: Kapsel zwischen zwei Gelenken */
interface Block { from: number; to: number; r: number }
/** Höhe eines Punkts bei Drehung um `axis` durch das Gelenk: A cos + B sin + C; davon gelten die ersten `many` Zahlen. Und Punkte, die nirgends anstoßen sollen. Beides bleibt liegen: Bei jedem Gefallenen neu angelegt, war es der größte Posten Müll im Kampf */
let T = new Float64Array(3 * 256), many = 0; const touch = Array.from({ length: 4 }, () => new THREE.Vector3()); let touches = 0;
/**
 * Dreht ein Glied um `axis` durch sein erstes Gelenk: aus dem Boden heraus, sonst in Richtung `way` hinab, bis es aufliegt oder an etwas anstößt. `reach` = weitester Winkel.
 */
function sink(S: BoneState, skin: Skin, limb: readonly number[], blocks: readonly Block[], way: number, reach: number, k: number, r: number, /** Gegenstand in der Hand statt eines Glieds */ held?: Held, /** liegt schon: nicht anheben, höchstens so viel tiefer als jetzt */ rests = -1) {
  const o = S.p[limb[0]!]!, joints = Math.min(2, limb.length - 1); touches = many = 0;
  const add = (E: Float64Array, b: number) => { const p = S.p[b]!, s = S.s[b]!; if (many + E.length > T.length) { const more = new Float64Array((many + E.length) * 2); more.set(T); T = more; } for (let i = 0; i < E.length; i += 3) { v.set(E[i]! * s, E[i + 1]! * s, E[i + 2]! * s).applyQuaternion(S.q[b]!).add(p).sub(o); const along = axis.dot(v) * axis.y; T[many] = v.y - along; T[many + 1] = axis.z * v.x - axis.x * v.z; T[many + 2] = along + o.y; many += 3; } };
  if (held) { add(held.ends, held.bone); for (let i = 0; i < 3; i++) touch[touches++]!.set(0, 0, held.long * (i === 0 ? 0.35 : i === 1 ? 0.7 : 1)).applyQuaternion(S.q[held.bone]!).add(S.p[held.bone]!).sub(o); }
  else { for (const b of limb) add(skin[b]!, b); for (let i = 0; i < joints; i++) for (let f = 1; f > 0; f -= 0.5) touch[touches++]!.copy(S.p[limb[i + 1]!]!).lerp(i ? S.p[limb[1]!]! : o, 1 - f).sub(o); }
  if (!many) return;
  const clear = (t: number) => { let c = Infinity; q.setFromAxisAngle(axis, t); for (const b of blocks) { line.set(S.p[b.from]!, S.p[b.to]!); for (let i = 0; i < touches; i++) { d.copy(touch[i]!).applyQuaternion(q).add(o); c = Math.min(c, line.closestPointToPoint(d, true, near).distanceTo(d) - b.r - r); } } return c; };
  const free = blocks.length ? Math.min(0, clear(0)) : 0, height = (t: number) => { const c = Math.cos(t), s = Math.sin(t); let y = Infinity; for (let i = 0; i < many; i += 3) y = Math.min(y, T[i]! * c + T[i + 1]! * s + T[i + 2]!); return y; }, floor = held ? 0.02 : rests < 0 ? 0 : Math.min(0, height(0)) - rests, fits = (t: number) => height(t) >= floor && (!blocks.length || clear(t) >= free - 1e-4);
  let t = 0; const halve = (good: number, bad: number) => { for (let i = 0; i < 8; i++) { const m = (good + bad) / 2; if (fits(m)) good = m; else bad = m; } return good; };
  if (held && height(0) < floor) return; // aus dem Boden hebt sie `layHands`
  if (height(0) < floor) { // steckt im Boden: der kleinste Winkel, der es heraushebt, sonst der beste
    let best = height(0); for (let x = STEP; x <= reach; x += STEP) { let done = false; for (const s of [-way * x, way * x]) { const y = height(s); if (y > best + 1e-4) { best = y; t = s; } if (y >= 0) { t = halve(s, s - Math.sign(s) * STEP); done = true; break; } } if (done) break; }
  } else for (let x = STEP; x <= reach; x += STEP) { if (!fits(way * x)) { t = halve(t, way * x); break; } t = way * x; }
  if (Math.abs(t) > 1e-4) rotate(S, treeOf(S, limb[0]!), o, q.setFromAxisAngle(axis, t * k));
}
/** Waagerechte Achse, um die das Glied nach unten sinkt (positiver Winkel) */
function drop(S: BoneState, limb: readonly number[], end: number): boolean { v.copy(S.p[end]!).sub(S.p[limb[0]!]!); const l = Math.hypot(v.x, v.z); if (l < 0.02) return false; axis.set(v.z / l, 0, -v.x / l); return true; }
/** Achse längs des Glieds; das Vorzeichen dreht das mittlere Gelenk nach unten */
function roll(S: BoneState, limb: readonly number[]): boolean {
  const o = S.p[limb[0]!]!; axis.copy(S.p[limb[2]!]!).sub(o); if (axis.lengthSq() < 1e-4) return false; axis.normalize(); d.copy(S.p[limb[1]!]!).sub(o); d.addScaledVector(axis, -d.dot(axis)); if (d.lengthSq() < 1e-4) return false; if (axis.z * d.x - axis.x * d.z > 0) axis.negate(); return true;
}
/** Achse des oberen Teils; das Vorzeichen senkt das Ende des Glieds */
function fall(S: BoneState, limb: readonly number[]): boolean {
  const o = S.p[limb[0]!]!, mid = S.p[limb[1]!]!; axis.copy(mid).sub(o); if (axis.lengthSq() < 1e-4) return false; axis.normalize(); d.copy(S.p[limb[2]!]!).sub(mid); d.addScaledVector(axis, -d.dot(axis)); if (d.length() < 0.04) return false; if (axis.z * d.x - axis.x * d.z > 0) axis.negate(); return true;
}
/** Achse des Scharniers; liefert, wie weit es sich noch strecken darf (rad), 0 = Strecken hebt das Ende */
function stretch(S: BoneState, limb: readonly number[]): number {
  const mid = S.p[limb[1]!]!; v.copy(mid).sub(S.p[limb[0]!]!).normalize(); d.copy(S.p[limb[2]!]!).sub(mid); const l = d.length(); if (l < 1e-3) return 0; axis.copy(d).cross(v); const s = axis.length() / l, bend = Math.atan2(s, d.dot(v) / l); if (s < 0.05) return 0; axis.normalize(); return axis.z * d.x - axis.x * d.z < 0 ? Math.max(0, bend - 0.12) : 0;
}
function settle(S: BoneState, skin: Skin, limb: readonly number[], blocks: readonly Block[], reach: number, k: number, r: number, size: number) {
  if (drop(S, limb, limb[2]!)) sink(S, skin, limb, blocks, 1, reach, k, r);
  if (roll(S, limb)) sink(S, skin, limb, blocks, 1, 0.9, k, r);
  if (drop(S, limb, limb[2]!)) sink(S, skin, limb, blocks, 1, reach, k, r);
  // Liegt Ellbogen oder Knie auf und ragt der Rest noch hoch, dreht sich der Arm in der Schulter um sich selbst; dann streckt sich das Gelenk
  const arm = limb[0] === B.armL || limb[0] === B.armR, mid = S.p[limb[1]!]!, end = S.p[limb[2]!]!, juts = () => end.y > 0.16 * size && (mid.y < 0.26 * size || (arm && end.y > mid.y + 0.04 * size)); if (!juts()) return;
  if (arm && fall(S, limb)) sink(S, skin, limb, blocks, 1, 1.4, k, r, undefined, 0.01);
  if (limb.length > 3 && juts()) { const toe = S.p[limb[3]!]!; if (toe.y < end.y) { v.copy(end).sub(mid).normalize(); d.copy(toe).sub(end).normalize(); axis.crossVectors(d, v); if (axis.lengthSq() > 1e-4) rotate(S, treeOf(S, limb[2]!), end, q.setFromAxisAngle(axis.normalize(), Math.min(0.9, d.angleTo(v)) * k)); } } // der Spann legt sich flach, sonst stützte die Fußspitze das Bein
  if (juts()) { const bend = stretch(S, limb); if (bend > 0) { sink(S, skin, limb.slice(1), blocks, 1, bend, k, r, undefined, 0.07 * size); if (drop(S, limb, limb[2]!)) sink(S, skin, limb, blocks, 1, reach, k, r); } }
}

/** Gelenke, die beim Ablegen nachgeben, von innen nach außen; dazu das Gelenk davor */
const GIVES: readonly (readonly [number, number])[] = [[B.neck, -1], [B.armL, -1], [B.foreL, B.armL], [B.handL, B.foreL], [B.wpnL, B.handL], [B.armR, -1], [B.foreR, B.armR], [B.handR, B.foreR], [B.wpnR, B.handR], [B.legL, -1], [B.shinL, B.legL], [B.footL, B.shinL], [B.legR, -1], [B.shinR, B.legR], [B.footR, B.shinR]];
/** Zeit (s), in der ein Glied nachgibt: Während des Falls springt die beste Lage von Bild zu Bild, das Glied folgt ihr mit Trägheit */ const YIELD = 0.1;
interface Soft { /** Lage vor dem Ablegen */ p: THREE.Vector3[]; q: THREE.Quaternion[]; pre: THREE.Quaternion[]; now: THREE.Quaternion[]; fresh: boolean }
const softs = new WeakMap<object, Soft>(), whole = Array.from({ length: B.COUNT }, () => new THREE.Quaternion()), frame = new THREE.Quaternion(), home = new THREE.Quaternion();
function softOf(S: BoneState): Soft { let o = softs.get(S); if (!o) { const quats = (n: number) => Array.from({ length: n }, () => new THREE.Quaternion()); softs.set(S, (o = { p: Array.from({ length: S.n }, () => new THREE.Vector3()), q: quats(S.n), pre: quats(GIVES.length), now: quats(GIVES.length), fresh: true })); } return o; }
/** Die Figur liegt nicht mehr: Der nächste Sturz beginnt ohne Nachgeben */
export function getUp(S: BoneState) { const o = softs.get(S); if (o) o.fresh = true; }
/** Nimmt die gerade gefundene Lage als Ziel und stellt die Glieder auf dem Weg dorthin */
function yieldTo(S: BoneState, o: Soft, k: number) {
  frame.copy(S.q[B.hips]!); home.copy(frame).invert(); for (const [b] of GIVES) whole[b]!.copy(S.q[b]!).multiply(q.copy(o.q[b]!).invert());
  GIVES.forEach(([b, before], i) => { q.copy(whole[b]!); if (before >= 0) q.premultiply(turn.copy(whole[before]!).invert()); q.premultiply(home).multiply(frame); o.pre[i]!.slerp(q, k); o.now[i]!.slerp(o.pre[i]!, k); });
  for (let i = 0; i < S.n; i++) { S.p[i]!.copy(o.p[i]!); S.q[i]!.copy(o.q[i]!); }
  // von außen nach innen: So dreht jedes Gelenk noch um seine alte Lage, und das innere nimmt das äußere mit
  for (let i = GIVES.length - 1; i >= 0; i--) { const b = GIVES[i]![0]; rotate(S, treeOf(S, b), S.p[b]!, q.copy(frame).multiply(o.now[i]!).multiply(home)); }
}

/** Hebt ein Glied, das auf dem Weg zu seiner Lage noch in den Boden taucht, im ersten Gelenk gerade so weit heraus */
function lift(S: BoneState, skin: Skin, limb: readonly number[], k: number) {
  const o = S.p[limb[0]!]!, end = limb[limb.length - 1]!;
  for (let n = 0; n < 8; n++) {
    let low = -0.002, far = 0; const see = (x: number, y: number, z: number) => { if (y < low) { low = y; far = Math.hypot(x - o.x, z - o.z); } };
    for (const b of limb.slice(1)) { const E = skin[b]!, p = S.p[b]!, s = S.s[b]!; see(p.x, p.y, p.z); for (let i = 0; i < E.length; i += 3) { v.set(E[i]! * s, E[i + 1]! * s, E[i + 2]! * s).applyQuaternion(S.q[b]!).add(p); see(v.x, v.y, v.z); } }
    if (!far || !drop(S, limb, end)) return; const long = Math.hypot(S.p[end]!.x - o.x, S.p[end]!.z - o.z); // steht das Glied fast senkrecht, hat es keine Richtung nach oben
    rotate(S, treeOf(S, limb[0]!), o, q.setFromAxisAngle(axis, -Math.min(0.4, -low / Math.max(0.15, far)) * k * Math.min(1, long / 0.35) ** 2));
  }
}

/** Legt eine liegende Figur auf den Boden. `k` = wie weit sie schon liegt (0..1), `bulk` = Leib und Waffen (bulk.ts) */
export function layDown(S: BoneState, skin: Skin, bulk: Bulk | undefined, k: number, size: number) {
  const body = bulk?.body;
  if (k <= 0) return; const hips = S.p[B.hips]!, chest = S.p[B.chest]!, all = treeOf(S, B.hips), radius = (from: number, or: number) => { if (body) for (let i = 0; i < body.length; i += 3) if (body[i] === from) return body[i + 2]!; return or * size; };
  const shoulders = () => Math.min(S.p[B.armL]!.y, S.p[B.armR]!.y) - 0.09 * size, /** Köcher und Rucksack drücken sich ein, sie richten den Oberkörper nicht auf */ front = () => Math.min(Math.max(lowest(S, skin, [B.chest]), chest.y - 0.22 * size), shoulders()), back = () => Math.min(lowest(S, skin, [B.hips]), Math.min(S.p[B.legL]!.y, S.p[B.legR]!.y) - 0.08 * size);
  const soft = softOf(S), ease = 1 - Math.exp(-S.dt / YIELD); if (soft.fresh) { soft.fresh = false; for (const l of [soft.pre, soft.now]) for (const x of l) x.identity(); }
  // Rumpf: Schulter und Hüfte gleich tief, dann auf den Boden
  for (let n = 0; n < 2; n++) { v.copy(chest).sub(hips); const l = Math.hypot(v.x, v.z); if (l < 0.05) break; axis.set(v.z / l, 0, -v.x / l); const t = Math.max(-0.5, Math.min(0.5, Math.atan2(front() - back(), l))); rotate(S, all, hips, q.setFromAxisAngle(axis, t * k)); }
  const y = Math.min(front(), back(), lowest(S, skin, [B.spine])) * k; for (let i = 0; i < S.n; i++) S.p[i]!.y -= y;
  for (let i = 0; i < S.n; i++) { soft.p[i]!.copy(S.p[i]!); soft.q[i]!.copy(S.q[i]!); }
  const trunk: Block = { from: B.hips, to: B.neck, r: radius(B.hips, 0.14) * 0.95 }, thigh = Math.min(0.12 * size, radius(B.legL, 0.07)), legs = S.p[B.shinL]!.y <= S.p[B.shinR]!.y ? [0, 1] : [1, 0], arms = S.p[B.armL]!.y <= S.p[B.armR]!.y ? [0, 1] : [1, 0], done: Block[] = [];
  for (const i of legs) { const l = LEGS[i]!; settle(S, skin, l, done, 0.8, k, thigh * 0.8, size); done.push({ from: l[0], to: l[1], r: thigh * 0.8 }, { from: l[1], to: l[2], r: thigh * 0.7 }); }
  for (const i of arms) settle(S, skin, ARMS[i]!, [trunk, ...done], 1.1, k, 0.05 * size, size);
  if (drop(S, NECK, B.head)) sink(S, skin, NECK, [], 1, 0.5, k, 0);
  // Eine schlaffe Hand hält keine Klinge aufrecht: Handgelenk und Griff geben nach
  if (bulk?.folk) for (const right of [true, false]) {
    const span = right ? bulk.spanR : bulk.spanL; if (!span || span[0]! < -0.35 || span[1]! < 0.25 || span[1]! < 1.5 * span[2]!) continue; const hand = right ? B.handR : B.handL, bone = right ? B.wpnR : B.wpnL, held: Held = { bone, ends: bulk.hull?.(right) ?? (right ? bulk.ends.R : bulk.ends.L), long: span[1]! };
    for (const [from, reach] of [[hand, 0.7], [bone, 1]] as const) { v.set(0, 0, 1).applyQuaternion(S.q[bone]!); const l = Math.hypot(v.x, v.z); if (l < 0.02 || v.y < 0.02) break; axis.set(v.z / l, 0, -v.x / l); sink(S, skin, [from], [trunk, ...done], 1, reach, k, 0.02 * size, held); }
  }
  yieldTo(S, soft, ease); for (const l of LEGS) lift(S, skin, l, k);
}
