/** Vierbeiner: Skelett, Gang (Schritt → Trab → Galopp), Clips und Löser. Nutzt denselben Posenvektor mit eigener Bedeutung:
 *  hip/hipR = Rumpfversatz und -drehung, spine = Biegung des Rückens, chest = Hals, head = Kopf, fR/fL = Vorderfüße, dR/dL = Hinterfüße (x, y, z in Beinlängen). */
import * as THREE from 'three';
import type { AnimClip } from '../../../contracts/ids';
import { clamp01, lerp, smoothstep } from '../../../core/math';
import { HERO, Rig, type V3 } from '../core/rig';
import { euler, turn, twoBone, type BoneState } from './biped';
import type { ClipSet, MoveSet, StanceOverride } from './clips';
import { C, bakeClip, poseOf, type Clip, type Key, type Pose } from './pose';

export interface QuadSpec {
  /** Höhe Rücken am Becken / Schulter */ hipH: number; shH: number; /** Rumpflänge */ len: number; hipW: number; shW: number;
  /** Beinglieder vorn und hinten (Ober-, Unterbein, Mittelfuß) */ front: V3; back: V3;
  neck: V3; /** Kopf relativ zum Halsende */ headOff: V3; neckAt?: V3; tail?: V3[]; tailOpt?: { stiff?: number; gravity?: number };
}
export interface QuadOpts { spec: QuadSpec; /** Kniebeuge vorn zeigt nach hinten */ gallop: number; heavy: number; /** kleinste Beugung der Vorderbeine als Anteil ihrer Länge: verhindert, dass der Ellbogen als Schlaufe hinausklappt */ fold?: number }
/** Knochenindizes der Vierbeiner */
export const Q4 = { hips: 0, spine: 1, chest: 2, neck: 3, neck2: 4, head: 5, jaw: 6, FL: 7, FR: 10, BL: 13, BR: 16, COUNT: 19 } as const;
export function quadRig(q: QuadSpec): Rig {
  const r = new Rig({ ...HERO, hipH: q.hipH, legU: q.back[0], legL: q.back[1] }, 'quad'), z0 = -q.len * 0.5, z1 = q.len * 0.5;
  r.bone('hips', null, [0, q.hipH, z0]); r.bone('spine', 'hips', [0, (q.hipH + q.shH) / 2, 0]); r.bone('chest', 'spine', [0, q.shH, z1 * 0.7]);
  const n0: V3 = q.neckAt ?? [0, q.shH + 0.06, z1 + 0.05], n1: V3 = [n0[0] + q.neck[0] * 0.5, n0[1] + q.neck[1] * 0.5, n0[2] + q.neck[2] * 0.5], h: V3 = [n0[0] + q.neck[0], n0[1] + q.neck[1], n0[2] + q.neck[2]];
  r.bone('neck', 'chest', n0); r.bone('neck2', 'neck', n1); r.bone('head', 'neck2', h); r.bone('jaw', 'head', [0, h[1] + q.headOff[1], h[2] + q.headOff[2]]);
  for (const [nm, front, m] of [['frontL', 1, 1], ['frontR', 1, -1], ['backL', 0, 1], ['backR', 0, -1]] as const) {
    const L = front ? q.front : q.back, x = m * (front ? q.shW : q.hipW), y = (front ? q.shH : q.hipH) - 0.04, z = front ? z1 * 0.86 : z0; // Ruhelage gestreckt nach unten
    r.bone(nm + 'U', front ? 'chest' : 'hips', [x, y, z]); r.bone(nm + 'M', nm + 'U', [x, y - L[0], z]); r.bone(nm + 'F', nm + 'M', [x, y - L[0] - L[1], z]);
  }
  if (q.tail) r.chain('tail', 'hips', q.tail, { stiff: q.tailOpt?.stiff ?? 0.12, gravity: q.tailOpt?.gravity ?? 5, collide: false }); return r;
}

export const QUAD_STANCE: StanceOverride = { hip: [0, -0.06, 0], chest: [0.05, 0, 0], head: [0.1, 0, 0], fR: [0, 0, 0.04], fL: [0, 0, -0.02], dR: [0, 0, -0.06], dL: [0, 0, 0.02] };
const leapKeys = (h: number, pitch = 1): Key[] => [
  { u: 0.7, hip: [0, -0.26, -0.24], hipR: [-0.06, 0, 0], spine: [0.12, 0, 0], chest: [0.2, 0, 0], head: [-0.2, 0, 0], jaw: 0.2 }, { u: 0.92, hip: [0, -0.3, -0.28], hipR: [-0.1, 0, 0], chest: [0.24, 0, 0], jaw: 0.35 },
  { u: 1.25, hip: [0, 0.18 + h * 0.2, 0.25], hipR: [-0.34 * pitch, 0, 0], spine: [-0.1, 0, 0], chest: [-0.05, 0, 0], head: [-0.1, 0, 0], jaw: 1, fR: [0, 0.6, 0.6], fL: [0, 0.7, 0.55], dR: [0, 0.05, -0.55], dL: [0, 0.1, -0.5] },
  { u: 1.8, hip: [0, -0.16, 0.12], hipR: [0.2 * pitch, 0, 0], spine: [0.1, 0, 0], chest: [0.3, 0, 0], head: [0.1, 0, 0], jaw: 0.1, fR: [0, 0, 0.35], fL: [0, 0, 0.4], dR: [0, 0.1, -0.2], dL: [0, 0.05, -0.1] }, { u: 2.3, hip: [0, -0.2, 0.06], hipR: [0.1, 0, 0], chest: [0.2, 0, 0], jaw: 0.1, fR: [0, 0, 0.3], fL: [0, 0, 0.32], dR: [0, 0, -0.1], dL: [0, 0, -0.05] }];
const gore = (sg: number): Key[] => [
  { u: 0.7, hip: [0, -0.12, -0.14], hipR: [0.05, -0.12 * sg, 0], spine: [0, -0.12 * sg, 0], chest: [0.35, -0.4 * sg, 0.2 * sg], head: [0.25, -0.3 * sg, 0.3 * sg], fR: [0, 0, 0.1], fL: [0, 0.15, -0.05] }, { u: 0.92, hip: [0, -0.14, -0.18], chest: [0.42, -0.5 * sg, 0.22 * sg], head: [0.3, -0.35 * sg, 0.35 * sg] },
  { u: 1.2, hip: [0, -0.05, 0.16], hipR: [-0.02, 0.1 * sg, 0], spine: [0, 0.12 * sg, 0], chest: [-0.05, 0.3 * sg, -0.1 * sg], head: [-0.25, 0.25 * sg, -0.35 * sg], jaw: 0.7, fR: [0, 0, 0.3], fL: [0, 0, 0.22] }, { u: 1.7, hip: [0, -0.04, 0.14], hipR: [-0.06, 0.14 * sg, 0], spine: [0, 0.14 * sg, 0], chest: [-0.3, 0.45 * sg, -0.15 * sg], head: [-0.4, 0.3 * sg, -0.4 * sg], jaw: 0.3, fR: [0, 0, 0.3], fL: [0, 0, 0.22] }];
const stomp: Key[] = [
  { u: 0.55, hip: [0, 0.22, -0.2], hipR: [-0.55, 0, 0], spine: [-0.1, 0, 0], chest: [-0.05, 0, 0], head: [0.2, 0, 0], fR: [0, 0.75, 0.35], fL: [0, 0.6, 0.45], dR: [0.03, 0, -0.02], dL: [0.03, 0, 0.08], jaw: 0.6 }, { u: 0.9, hip: [0, 0.27, -0.24], hipR: [-0.66, 0, 0], chest: [-0.1, 0, 0], fR: [0, 0.95, 0.3], fL: [0, 0.8, 0.45], jaw: 1 },
  { u: 1.1, hip: [0, -0.2, 0.08], hipR: [0.16, 0, 0], spine: [0.08, 0, 0], chest: [0.35, 0, 0], head: [0.15, 0, 0], fR: [-0.05, 0, 0.12], fL: [0.05, 0, 0.16], jaw: 0.3 }, { u: 2, hip: [0, -0.18, 0.06], hipR: [0.13, 0, 0], chest: [0.3, 0, 0], head: [0.1, 0, 0], fR: [-0.05, 0, 0.12], fL: [0.05, 0, 0.16] }];
const call: Key[] = [{ u: 0.7, hip: [0, -0.12, -0.05], chest: [0.4, 0, 0], head: [0.3, 0, 0], jaw: 0.1 }, { u: 1.1, hip: [0, 0, 0.03], hipR: [-0.08, 0, 0], chest: [-0.45, 0, 0], head: [-0.35, 0, 0], jaw: 1, fR: [-0.08, 0, 0.08], fL: [0.08, 0, 0.02] }, { u: 1.95, hip: [0, 0, 0.03], hipR: [-0.08, 0, 0], chest: [-0.42, 0, 0], head: [-0.3, 0, 0], jaw: 1, fR: [-0.08, 0, 0.08], fL: [0.08, 0, 0.02] }];
const SET: ClipSet = {
  attack1: { k: gore(1) }, attack2: { k: gore(-1) }, sweep: { k: gore(1) }, attack3: { k: leapKeys(0.4) }, thrust: { k: leapKeys(0.2, 0.6) }, leap: { k: leapKeys(1), o: { fullBody: true } }, heavy: { k: stomp }, slam: { k: stomp }, roar: { k: call }, shout: { k: call }, cast: { k: call }, castUp: { k: call }, summon: { k: call }, channel: { k: call }, castGround: { k: stomp }, throw: { k: gore(-1) }, bow: { k: call }, spin: { k: gore(1).map((k) => ({ ...k, ...(k.u > 1 ? { root: [Math.PI * 2, 0, 0, 0, 0] } : { root: [0, 0, 0, 0, 0] }) })).concat([{ u: 3, root: [Math.PI * 2, 0, 0, 0, 0] }]) },
  dash: { o: { blend: 0.08 }, k: [{ u: 0.4, hip: [0, -0.12, -0.12], chest: [0.4, 0, 0], head: [0.35, 0, 0], fR: [0, 0.35, 0.1] }, { u: 0.6, fR: [0, 0, -0.25] }, { u: 0.8, hip: [0, -0.18, -0.16], chest: [0.5, 0, 0], head: [0.4, 0, 0], fR: [0, 0.35, 0.12] }, { u: 1, fR: [0, 0, 0.1], chest: [0.55, 0, 0], head: [0.4, 0, 0] }, { u: 1.95, hip: [0, -0.08, 0.05], chest: [0.55, 0, 0], head: [0.4, 0, 0] }] },
  dodge: { o: { phased: false, dur: 0.42, blend: 0.05 }, k: [{ u: 0.15, hip: [0, -0.2, 0], hipR: [0.05, 0, 0] }, { u: 0.45, hip: [0, 0.15, 0.05], hipR: [-0.12, 0, 0], fR: [0, 0.4, 0.3], fL: [0, 0.35, 0.35], dR: [0, 0.3, -0.35], dL: [0, 0.25, -0.3] }, { u: 0.8, hip: [0, -0.18, 0] }] },
  hit: { o: { phased: false, dur: 0.3, blend: 0.03 }, k: [{ u: 0.2, hip: [0.04, -0.1, -0.12], hipR: [-0.06, 0.08, 0.06], chest: [-0.25, 0.3, 0.1], head: [-0.2, 0.3, 0.1], jaw: 0.7 }] },
  stagger: { o: { phased: false, dur: 1.1, fullBody: true, blend: 0.05 }, k: [{ u: 0.12, hip: [0.08, -0.05, -0.2], hipR: [-0.12, 0.12, 0.14], chest: [-0.4, 0.4, 0.2], head: [-0.3, 0.3, 0.2], jaw: 1, fR: [-0.1, 0.15, -0.1], fL: [0.12, 0, 0.05] }, { u: 0.4, hip: [0, -0.32, -0.08], hipR: [0.22, 0, -0.06], chest: [0.4, -0.1, 0], head: [0.3, 0, 0.1], jaw: 0.3, fR: [-0.12, 0, 0.12], fL: [0.12, 0, 0.18], dR: [-0.06, 0, 0], dL: [0.06, 0, 0.06] }, { u: 0.75, hip: [0, -0.28, -0.04], hipR: [0.18, 0, 0.04], chest: [0.35, 0.1, 0], head: [0.25, 0, -0.1], fR: [-0.12, 0, 0.12], fL: [0.12, 0, 0.18] }] },
  stun: { o: { phased: false, dur: 1.6, loop: true, fullBody: true, add: (p, t) => { p[C.chest + 1]! += Math.sin(t * 2.2) * 0.2; p[C.head + 2]! += Math.sin(t * 2.2 + 1) * 0.25; p[C.hip]! += Math.sin(t * 2.2) * 0.03; } }, k: [0, 1].map((u) => ({ u, hip: [0, -0.2, 0] as V3, hipR: [0.08, 0, 0] as V3, chest: [0.4, 0, 0] as V3, head: [0.3, 0, 0] as V3, fR: [-0.1, 0, 0.08], fL: [0.1, 0, 0.12] })) },
  death: { o: { phased: false, dur: 1.2, hold: true, fullBody: true, blend: 0.06 }, k: [{ u: 0.12, hip: [0, 0.02, -0.1], hipR: [-0.12, 0, 0.1], chest: [-0.5, 0.2, 0], head: [-0.4, 0, 0], jaw: 1, root: [0, 0, 0, 0, 0] }, { u: 0.45, hip: [0, -0.4, 0], hipR: [0.15, 0, 0.1], chest: [0.3, 0, 0], head: [0.2, 0, 0], jaw: 0.4, fR: [-0.15, 0, 0.35], fL: [0.15, 0, 0.3], dR: [-0.1, 0, 0.25], dL: [0.1, 0, 0.3], root: [0, 0, 0.1, 0, 0.2] }, { u: 1, hip: [0, -0.4, 0], chest: [0.1, 0.5, 0.2], head: [0.1, 0.3, 0.3], jaw: 0.6, fR: [-0.05, 0.25, 0.45], fL: [0.1, 0.2, 0.5], dR: [-0.05, 0.25, -0.3], dL: [0.1, 0.2, -0.2], root: [0.1, 0, 1.35, 0.02, 0.32] }] },
  downed: { o: { phased: false, dur: 0.7, hold: true, fullBody: true }, k: [{ u: 1, hip: [0, -0.5, 0], chest: [0.4, 0, 0], head: [0.3, 0, 0] }] },
  spawn: { o: { phased: false, dur: 0.9, fullBody: true, blend: 0.01 }, k: [{ u: 0, hip: [0, -0.5, 0], chest: [0.6, 0, 0], head: [0.4, 0, 0], root: [0, 0, 0, -0.1, 0] }, { u: 0.5, hip: [0, -0.3, 0], root: [0, 0, 0, 0, 0] }, { u: 0.8, hip: [0, 0.03, 0], chest: [-0.35, 0, 0], head: [-0.25, 0, 0], jaw: 0.9 }] },
  victory: { k: call, o: { phased: false, dur: 3, loop: true } }, interact: { k: call, o: { phased: false, dur: 2 } }, guard: { o: { phased: false, dur: 1, loop: true }, k: [0, 1].map((u) => ({ u, hip: [0, -0.2, -0.05] as V3, chest: [0.45, 0, 0] as V3, head: [0.4, 0, 0] as V3 })) }, parry: { k: gore(1) }, revive: { o: { phased: false, dur: 0.8 }, k: [{ u: 0, hip: [0, -0.5, 0] }] },
};
const cache = new Map<string, Clip>(), stances = new Map<string, Pose>();
export function quadStance(key: string, over?: StanceOverride): Pose { let p = stances.get(key); if (!p) stances.set(key, (p = poseOf({ ...QUAD_STANCE, ...over }))); return p; }
export function quadClip(clip: AnimClip, key: string, over?: StanceOverride, own?: ClipSet): Clip | null { if (clip === 'idle' || clip === 'walk' || clip === 'run' || clip === 'sprint') return null; const k = `${key}|${clip}`; let c = cache.get(k); if (c) return c; const d = own?.[clip] ?? SET[clip]; if (!d) return null; c = bakeClip(quadStance(key, over), d.k, d.o); cache.set(k, c); return c; }
/** Eigene Bewegung einer Aktion, Gegenstück zu getMove der Zweibeiner */
export function quadMove(id: string, key: string, over: StanceOverride | undefined, own: MoveSet): Clip | null { const d = own[id]; if (!d) return null; const k = `${key}|#${id}`; let c = cache.get(k); if (!c) cache.set(k, (c = bakeClip(quadStance(key, over), d.k, d.o))); return c; }

const fr = (x: number) => x - Math.floor(x), TAU = Math.PI * 2;
/** Je Bein: Kanal und Taktversatz in Schritt, Trab und Galopp */
const PACE = [C.fL, 0.25, 0.5, 0.55, C.fR, 0.75, 0, 0.42, C.dL, 0, 0, 0, C.dR, 0.5, 0.5, 0.12];
export class QuadGait {
  phase = Math.random(); w = 0; run = 0;
  apply(P: Pose, o: QuadOpts, v: number, lx: number, lz: number, turn: number, dt: number, upper: number, legs: number) {
    const LL = o.spec.back[0] + o.spec.back[1] + o.spec.back[2], turning = v < 0.35 ? clamp01((Math.abs(turn) - 0.8) / 2.5) : 0, w = Math.max(smoothstep((v - 0.1) / 0.5), turning); this.w = w; if (w < 0.001) return;
    const run = smoothstep((v - 2.4 * Math.sqrt(LL)) / (2.6 * Math.sqrt(LL))) * o.gallop, trot = smoothstep((v - 0.9 * Math.sqrt(LL)) / 1.4) * (1 - run); this.run = run;
    const maxS = LL * lerp(1.5, 3.4, run); let T = lerp(1.05, 0.52, Math.max(run, trot * 0.6)) * Math.sqrt(LL); if (v * T > maxS) T = Math.max(0.28, maxS / v); if (turning) T = 0.7; this.phase = fr(this.phase + dt / T);
    const duty = lerp(0.64, 0.38, Math.max(run, trot * 0.6)), stride = Math.min(v * T, maxS) / LL, lift = lerp(0.14, 0.26, run), k = legs * w, walk = 1 - run - trot;
    for (let i = 0; i < 4; i++) {
      const o = i * 4, ch = PACE[o]!, p = fr(this.phase + (PACE[o + 1]! * walk + PACE[o + 2]! * trot + PACE[o + 3]! * run)); let a: number, y = 0; if (p < duty) a = stride * duty * (0.5 - p / duty); else { const s = (p - duty) / (1 - duty); a = stride * duty * (-0.5 + s * s * (3 - 2 * s)); y = lift * Math.sin(Math.PI * s); }
      P[ch] = lerp(P[ch]!, a * lx, k); P[ch + 1] = lerp(P[ch + 1]!, y, k); P[ch + 2] = lerp(P[ch + 2]!, a * lz, k); }
    const g = Math.sin(TAU * this.phase), c = Math.cos(TAU * this.phase); P[C.hip + 1]! += k * (run * 0.07 * Math.sin(TAU * (this.phase - 0.12)) - 0.02 - (1 - run) * 0.02 * Math.cos(2 * TAU * this.phase)); P[C.hipR]! += k * run * 0.13 * c; P[C.spine]! += k * run * 0.2 * g; P[C.hipR + 2]! += k * walk * 0.05 * g; P[C.spine + 1]! += k * walk * 0.07 * c;
    P[C.chest]! += upper * w * (run * (0.1 - 0.16 * c) + walk * 0.05 * Math.cos(2 * TAU * this.phase)); P[C.head]! += upper * w * run * 0.1 * c; P[C.chest + 1]! += upper * clamp01(Math.abs(turn) / 3) * Math.sign(turn) * 0.35;
  }
}

const tgt = new THREE.Vector3(), pole = new THREE.Vector3(), q1 = new THREE.Quaternion(), I = new THREE.Quaternion();
/** Je Bein: erster Knochen und Kanal; die ersten beiden stehen vorn */
const LEGS = [Q4.FL, C.fL, Q4.FR, C.fR, Q4.BL, C.dL, Q4.BR, C.dR];
export function solveQuad(S: BoneState, P: Pose, o: QuadOpts) {
  const q = o.spec, LL = q.back[0] + q.back[1] + q.back[2]; S.p[0]!.copy(S.rest[0]!); // Drehung um die Rumpfmitte
  euler(P, C.hipR, S.q[0]!); tgt.copy(S.rest[1]!).add(pole.set(P[C.hip]! * LL, P[C.hip + 1]! * LL, P[C.hip + 2]! * LL)); S.p[0]!.copy(S.rest[0]!).sub(S.rest[1]!).applyQuaternion(S.q[0]!).add(tgt);
  S.follow(1); S.q[1]!.multiply(euler(P, C.spine, q1)); S.follow(2); S.q[2]!.multiply(euler(P, C.spine, q1, 0.6)); S.follow(3); S.q[3]!.multiply(euler(P, C.chest, q1, 0.5)); S.follow(4); S.q[4]!.multiply(euler(P, C.chest, q1, 0.5)); S.follow(5); S.q[5]!.multiply(euler(P, C.head, q1)); S.follow(6); S.q[6]!.multiply(turn(P[C.jaw]! * 0.6, 0, 0, q1));
  for (let l = 0; l < 8; l += 2) {
    const i = LEGS[l]!, ch = LEGS[l + 1]!, front = l < 4, L = front ? q.front : q.back; S.follow(i); const y = P[ch + 1]!, lifted = clamp01(y * 4), hoof = L[2]; // Mittelfuß steht schräg, klappt beim Heben ein
    const pitch = front ? 0.1 - lifted * 1.1 - P[ch + 3]! : 0.42 - lifted * 1.0; tgt.copy(S.rest[i]!); tgt.x += P[ch]! * LL; tgt.z += P[ch + 2]! * LL + (front ? 0.02 : 0.02 * LL); tgt.y = y * LL; // Hufspitze
    tgt.y += Math.cos(pitch) * hoof; tgt.z -= Math.sin(pitch) * hoof; if (front && o.fold) { const p = S.p[i]!, d = p.distanceTo(tgt), min = (L[0] + L[1]) * o.fold; if (d < min) tgt.sub(p).multiplyScalar(min / Math.max(d, 1e-3)).add(p); }
    if (front) pole.set(0, 0.15, -1); else pole.set(0, 0.1, 1);
    twoBone(S, i, i + 1, i + 2, L[0], L[1], tgt, pole, front ? 1 : -1, I); turn(-pitch, 0, 0, S.q[i + 2]!); // -Y des Fußes zeigt zur Hufspitze
  }
}
