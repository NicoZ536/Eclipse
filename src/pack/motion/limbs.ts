/** Haltungen, Mimik und Blick eines Films auf dem Skelett. Rechnet nach der gelösten Haltung und vor Stoff und Haar, wie die Clips. */
import * as THREE from 'three';
import type { RiggedFigure } from '../../render/figures/figure';
import { type Mien, setMien } from '../../render/figures/parts/fineface';
import type { ExtraCtx } from '../../render/figures/model';
import type { Track } from '../shape/clips';
import { valuesAt } from '../shape/keys';
import { type FaceKey, FACE, type PoseDoc, faceAt, shareAt, wayOf } from '../shape/poses';
import { type Local, reach, turnOf } from './skeleton';

const ONE = new THREE.Quaternion(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), v = new THREE.Vector3(), w3 = new THREE.Vector3(), e = new THREE.Euler();
/** Knochen des Gesichts, die der Ausdruck verschiebt */ const FACE_BONES = ['x_lid', 'x_squint', 'x_gaze', 'x_mouthL', 'x_mouthR', 'x_jaw', 'x_teeth', 'x_browL', 'x_browR'];
/** Was ein Gesicht kann; null = die Figur hat keines */
export function faceOf(f: RiggedFigure): { gaze: boolean; lids: boolean; brows: boolean; mouth: boolean } | null { const r = f.model.rig, o = { gaze: r.has('x_gaze'), lids: r.has('x_lid'), brows: r.has('x_browL'), mouth: r.has('x_mouthL') }; return o.gaze || o.lids || o.brows || o.mouth ? o : null; }
/** Haltung, ehe die des Films darüberkommt: Der Editor rechnet seine Schlüssel dagegen */ export interface Before { q: THREE.Quaternion[]; p: THREE.Vector3[]; s: Float32Array }
export const newBefore = (n: number): Before => ({ q: Array.from({ length: n }, () => new THREE.Quaternion()), p: Array.from({ length: n }, () => new THREE.Vector3()), s: new Float32Array(n) });
/** Beobachtet eine Lage der Haltungen: davor und danach. 0 = Verlauf des Schauplatzes, 1 = eigene Haltung, 2 = Zusatz */ export interface Seen { rank: number; before: Before; after: Before }
export const rankOf = (d: PoseDoc) => (d.base ? 0 : d.mode === 'full' ? 1 : 2);
const snap = (L: Local, o: Before) => { L.q.forEach((x, i) => o.q[i]!.copy(x)); L.p.forEach((x, i) => o.p[i]!.copy(x)); o.s.set(L.s); };

/** Legt alle Haltungen zur Filmzeit `t` auf die Figur: erst der veränderte Verlauf des Schauplatzes, dann eigene Haltungen, zuletzt Zusätze */
export function layPoses(L: Local, docs: readonly PoseDoc[], t: number, seen: Seen | null = null): void {
  const on = docs.filter((d) => !d.mute && t >= d.at && t < d.to); if (!on.length && !seen) return; L.read(); const { S } = L;
  for (let rank = 0; rank < 3; rank++) {
    if (seen?.rank === rank) snap(L, seen.before);
    for (const d of on) {
      if (rankOf(d) !== rank) continue; const u = t - d.at, pins = (d.pin ?? []).flatMap((p) => { const i = S.rig.index.get(p); return i === undefined ? [] : [{ p, at: S.p[i]!.clone(), q: S.q[i]!.clone() }]; });
      for (const k of d.tracks) { const i = S.rig.index.get(k.bone); if (i === undefined || k.mute || !k.keys.length) continue; const w = shareAt(d, k.bone, t); if (w > 0) one(L, i, k, d.base?.find((b) => b.bone === k.bone && b.prop === k.prop), u, w, wayOf(d, k.bone).mode === 'full'); }
      L.write(); for (const p of pins) { reach(L, p.p, p.at, p.q); L.read(); } L.hot.fill(0);
    }
    if (seen?.rank === rank) snap(L, seen.after);
  }
}
function one(L: Local, i: number, k: Track, base: Track | undefined, u: number, w: number, full: boolean): void {
  const x = valuesAt(k.keys, u), b = base?.keys.length ? valuesAt(base.keys, u) : null; if (b && x.every((y, c) => Math.abs(y - b[c]!) < 1e-6)) return; L.hot[i] = 1;
  if (k.prop === 'rot') { turnOf(x[0]!, x[1]!, x[2]!, q); if (b) q.premultiply(turnOf(b[0]!, b[1]!, b[2]!, qa).invert()); if (full && !b) L.q[i]!.slerp(q, w); else L.q[i]!.multiply(w < 1 ? qa.copy(ONE).slerp(q, w) : q); }
  else if (k.prop === 'pos') { v.set(x[0]!, x[1]!, x[2]!); if (b) L.p[i]!.addScaledVector(v.sub(w3.set(b[0]!, b[1]!, b[2]!)), w); else if (full) L.p[i]!.lerp(v.add(L.rel[i]!), w); else L.p[i]!.addScaledVector(v, w); }
  else if (k.prop === 'scale') { const s = Math.max(0.001, x[0]!) / Math.max(0.001, b?.[0] ?? 1); L.s[i] = full && !b ? L.s[i]! + (s - L.s[i]!) * w : L.s[i]! * (1 + (s - 1) * w); }
}

/** Blick und Drehung des Kopfes zu einem Ziel: seitlich und hoch in Grad, vom Kopf der Figur aus */
export function aimAt(L: Local, root: THREE.Object3D, target: THREE.Vector3): [number, number] { const S = L.S, h = S.rig.id('head'), H = S.rig.body.head; v.copy(target); root.worldToLocal(v); v.sub(w3.set(0, 0.5 * H, 0).applyQuaternion(S.q[h]!).add(S.p[h]!)).applyQuaternion(q.copy(S.q[h]!).invert()); return [(Math.atan2(v.x, v.z) * 180) / Math.PI, (Math.atan2(v.y, Math.hypot(v.x, v.z)) * 180) / Math.PI]; }
const LIMIT = [62, 34] as const, clamp = (x: number, m: number) => Math.min(m, Math.max(-m, x));
/** So weit dreht das Auge selbst (Grad), bis der Blick am Rand steht */ const EYE = 26;
const lidsWere: { p: THREE.Vector3; q: THREE.Quaternion }[] = FACE_BONES.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }));
/** Gesicht und Blick zur Filmzeit `t`. `place` liefert den Ort eines Blickziels in der Welt. */
export function layFace(L: Local, f: RiggedFigure, keys: readonly FaceKey[], t: number, place: (id: string) => THREE.Vector3 | null, /** spricht gerade: so weit steht der Mund mindestens offen */ talk = 0): void {
  const now = faceAt(keys, t); if (!now) return; const S = L.S, rig = S.rig, head = rig.index.get('head'); if (head === undefined) return; const m = now.v.slice(); m[3] = Math.max(m[3]!, talk);
  /* Beim Wechsel des Ziels wandert der Blick von einem zum anderen. */ const at = (id: string | undefined): [number, number] | null => { const p = id ? place(id) : null; return p ? aimAt(L, f.root, p) : null; }, a = at(now.from), b = now.to === now.from ? a : at(now.to);
  if (a || b) {
    const plain = [m[4]! * EYE, m[5]! * EYE] as [number, number], x = a ?? plain, y = b ?? plain, want = [x[0] + (y[0] - x[0]) * now.k, x[1] + (y[1] - x[1]) * now.k] as const, turn = (a ? now.turnFrom : 0) + ((b ? now.turnTo : 0) - (a ? now.turnFrom : 0)) * now.k; let left: [number, number] = [want[0], want[1]];
    if (turn > 0) { const yaw = clamp(want[0], LIMIT[0]) * turn * now.w, pitch = clamp(want[1], LIMIT[1]) * turn * now.w; L.read(); for (const [bone, k] of rig.has('neck') ? [['neck', 0.4], ['head', 0.6]] as const : [['head', 1]] as const) { const i = rig.id(bone); L.q[i]!.multiply(q.setFromEuler(e.set((-pitch * k * Math.PI) / 180, (yaw * k * Math.PI) / 180, 0, 'YXZ'))); L.hot[i] = 1; } L.write(); left = [want[0] - yaw, want[1] - pitch]; }
    m[4] = clamp(left[0] / EYE, 1); m[5] = clamp(left[1] / EYE, 1);
  }
  if (!faceOf(f)) return; const mien: Mien = { lids: m[0]!, smile: m[1]!, smirk: m[2]!, talk: m[3]!, look: [m[4]!, m[5]!], brows: m[6]!, tilt: m[7]!, arch: m[8]! };
  /* Das eigene Gesicht steht schon: merken, zurück auf die Ruhelage, den Ausdruck auflegen, mit dem eigenen mischen */ FACE_BONES.forEach((n, c) => { const i = rig.index.get(n); if (i === undefined) return; lidsWere[c]!.p.copy(S.p[i]!); lidsWere[c]!.q.copy(S.q[i]!); S.follow(i); }); setMien({ S, rig } as unknown as ExtraCtx, mien);
  if (now.w < 1) FACE_BONES.forEach((n, c) => { const i = rig.index.get(n); if (i === undefined) return; S.p[i]!.lerpVectors(lidsWere[c]!.p, S.p[i]!, now.w); S.q[i]!.copy(q.copy(lidsWere[c]!.q).slerp(S.q[i]!, now.w)); });
}
/** Neutrales Gesicht */ export const plainFace = (): number[] => FACE.map(() => 0);
