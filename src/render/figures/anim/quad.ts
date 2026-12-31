/** Vierbeiner: Skelett, Gang (Schritt → Trab → Galopp), Clips und Löser. Nutzt denselben Posenvektor mit eigener Bedeutung:
 *  hip/hipR = Rumpfversatz und -drehung, spine = Biegung des Rückens, chest = Hals, head = Kopf, fR/fL = Vorderfüße, dR/dL = Hinterfüße (x, y, z in Beinlängen). */
import * as THREE from 'three';
import type { AnimClip } from '../../../contracts/ids';
import { clamp01, lerp, smoothstep } from '../../../core/math';
import { HERO, Rig, type V3 } from '../core/rig';
import { I, LIMB, euler, turn, twoBone, type BoneState } from './biped';
import type { StanceOverride } from './clips';
import type { Feet } from './feet';
import { hump, reach } from './locomotion';
import { Spring, cos, sin } from './motion';
import type { Side } from './reactions';
import { join, type Move } from './strikes';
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
const SET: Partial<Record<AnimClip, Move>> = {
  attack1: { k: gore(1) }, attack2: { k: gore(-1) }, sweep: { k: gore(1) }, attack3: { k: leapKeys(0.4) }, thrust: { k: leapKeys(0.2, 0.6) }, leap: { k: leapKeys(1), o: { fullBody: true } }, heavy: { k: stomp }, slam: { k: stomp }, roar: { k: call }, shout: { k: call }, cast: { k: call }, castUp: { k: call }, summon: { k: call }, channel: { k: call }, castGround: { k: stomp }, throw: { k: gore(-1) }, bow: { k: call }, spin: { k: gore(1).map((k) => ({ ...k, ...(k.u > 1 ? { root: [Math.PI * 2, 0, 0, 0, 0] } : { root: [0, 0, 0, 0, 0] }) })).concat([{ u: 3, root: [Math.PI * 2, 0, 0, 0, 0] }]) },
  dash: { o: { blend: 0.08, run: true }, k: [{ u: 0.4, hip: [0, -0.12, -0.12], chest: [0.4, 0, 0], head: [0.35, 0, 0], fR: [0, 0.35, 0.1] }, { u: 0.6, fR: [0, 0, -0.25] }, { u: 0.8, hip: [0, -0.18, -0.16], chest: [0.5, 0, 0], head: [0.4, 0, 0], fR: [0, 0.35, 0.12] }, { u: 1, fR: [0, 0, 0.1], chest: [0.55, 0, 0], head: [0.4, 0, 0] }, { u: 1.95, hip: [0, -0.08, 0.05], chest: [0.55, 0, 0], head: [0.4, 0, 0] }] },
  dodge: { o: { phased: false, dur: 0.42, blend: 0.05 }, k: [{ u: 0.15, hip: [0, -0.2, 0], hipR: [0.05, 0, 0] }, { u: 0.45, hip: [0, 0.15, 0.05], hipR: [-0.12, 0, 0], fR: [0, 0.4, 0.3], fL: [0, 0.35, 0.35], dR: [0, 0.3, -0.35], dL: [0, 0.25, -0.3] }, { u: 0.8, hip: [0, -0.18, 0] }] },
  hit: { o: { phased: false, dur: 0.3, blend: 0.03 }, k: [{ u: 0.2, hip: [0.04, -0.1, -0.12], hipR: [-0.06, 0.08, 0.06], chest: [-0.25, 0.3, 0.1], head: [-0.2, 0.3, 0.1], jaw: 0.7 }] },
  stagger: { o: { phased: false, dur: 1.1, fullBody: true, blend: 0.05 }, k: [{ u: 0.12, hip: [0.08, -0.05, -0.2], hipR: [-0.12, 0.12, 0.14], chest: [-0.4, 0.4, 0.2], head: [-0.3, 0.3, 0.2], jaw: 1, fR: [-0.1, 0.15, -0.1], fL: [0.12, 0, 0.05] }, { u: 0.4, hip: [0, -0.32, -0.08], hipR: [0.22, 0, -0.06], chest: [0.4, -0.1, 0], head: [0.3, 0, 0.1], jaw: 0.3, fR: [-0.12, 0, 0.12], fL: [0.12, 0, 0.18], dR: [-0.06, 0, 0], dL: [0.06, 0, 0.06] }, { u: 0.75, hip: [0, -0.28, -0.04], hipR: [0.18, 0, 0.04], chest: [0.35, 0.1, 0], head: [0.25, 0, -0.1], fR: [-0.12, 0, 0.12], fL: [0.12, 0, 0.18] }] },
  stun: { o: { phased: false, dur: 1.6, loop: true, fullBody: true, add: (p, t) => { p[C.chest + 1]! += Math.sin(t * 2.2) * 0.2; p[C.head + 2]! += Math.sin(t * 2.2 + 1) * 0.25; p[C.hip]! += Math.sin(t * 2.2) * 0.03; } }, k: [0, 1].map((u) => ({ u, hip: [0, -0.2, 0] as V3, hipR: [0.08, 0, 0] as V3, chest: [0.4, 0, 0] as V3, head: [0.3, 0, 0] as V3, fR: [-0.1, 0, 0.08], fL: [0.1, 0, 0.12] })) },
  death: { o: { phased: false, dur: 1.2, hold: true, fullBody: true, blend: 0.06 }, k: [{ u: 0.12, hip: [0, 0.02, -0.1], hipR: [-0.12, 0, 0.1], chest: [-0.5, 0.2, 0], head: [-0.4, 0, 0], jaw: 1, root: [0, 0, 0, 0, 0] }, { u: 0.45, hip: [0, -0.4, 0], hipR: [0.15, 0, 0.1], chest: [0.3, 0, 0], head: [0.2, 0, 0], jaw: 0.4, fR: [-0.15, 0, 0.35], fL: [0.15, 0, 0.3], dR: [-0.1, 0, 0.25], dL: [0.1, 0, 0.3], root: [0, 0, 0.1, 0, 0.2] }, { u: 1, hip: [0, -0.4, 0], chest: [0.1, 0.5, 0.2], head: [0.1, 0.3, 0.3], jaw: 0.6, fR: [-0.05, 0.25, 0.45], fL: [0.1, 0.2, 0.5], dR: [-0.05, 0.25, -0.3], dL: [0.1, 0.2, -0.2], root: [0.1, 0, 1.35, 0.02, 0.32] }] },
  downed: { o: { phased: false, dur: 0.7, hold: true, fullBody: true }, k: [{ u: 1, hip: [0, -0.5, 0], chest: [0.4, 0, 0], head: [0.3, 0, 0] }] },
  spawn: { o: { phased: false, dur: 0.9, fullBody: true, blend: 0.01 }, k: [{ u: 0, hip: [0, -0.5, 0], chest: [0.6, 0, 0], head: [0.4, 0, 0], root: [0, 0, 0, -0.1, 0] }, { u: 0.5, hip: [0, -0.3, 0], root: [0, 0, 0, 0, 0] }, { u: 0.8, hip: [0, 0.03, 0], chest: [-0.35, 0, 0], head: [-0.25, 0, 0], jaw: 0.9 }] },
  victory: { k: call, o: { phased: false, dur: 3, loop: true } }, interact: { k: call, o: { phased: false, dur: 2 } }, guard: { o: { phased: false, dur: 1, loop: true }, k: [0, 1].map((u) => ({ u, hip: [0, -0.2, -0.05] as V3, chest: [0.45, 0, 0] as V3, head: [0.4, 0, 0] as V3 })) }, parry: { k: gore(1) }, revive: { o: { phased: false, dur: 0.8 }, k: [{ u: 0, hip: [0, -0.5, 0] }] },
};
/** Schlag nach `strikeU`: 0,86 Spannung, 1,06 Berührung, 1,36 Ende des Durchschwungs */
const hitOf = (k: Key[], heft: number, run = false): Move => ({ k, o: { strike: true, heft, run } });
const M3 = (x: number, y: number, z: number): V3 => [x, y, z];
/** Biss: Hals zurück wie eine Feder, dann schnappt der Kopf vor und reißt zur Seite */
const bite = (sg: number, low = 0): Move => hitOf([
  { u: 0.5, hip: [0, -0.1, -0.12], hipR: [0.03, -0.06 * sg, 0], spine: [0.08, -0.08 * sg, 0], chest: [-0.3, -0.3 * sg, 0.12 * sg], head: [0.25, -0.12 * sg, 0], jaw: 0.25, fR: M3(0, 0, 0.02), fL: M3(0, 0, 0.02) },
  { u: 0.86, hip: [0, -0.14, -0.2], hipR: [0.05, -0.08 * sg, 0], spine: [0.12, -0.1 * sg, 0], chest: [-0.42, -0.36 * sg, 0.16 * sg], head: [0.34, -0.14 * sg, 0], jaw: 0.9, ...(sg > 0 ? { fR: M3(0, 0.1, 0.06) } : { fL: M3(0, 0.1, 0.06) }) },
  { u: 1.03, hip: [0, -0.1, 0.12], hipR: [0.04, 0.02 * sg, 0], spine: [-0.08, 0, 0], chest: [0.34 + low, 0.05 * sg, 0], head: [-0.24, 0.04 * sg, 0], jaw: 1, ...(sg > 0 ? { fR: M3(0, 0, 0.3) } : { fL: M3(0, 0, 0.3) }) },
  { u: 1.1, chest: [0.4 + low, 0.12 * sg, 0.05 * sg], head: [-0.2, 0.1 * sg, 0.1 * sg], jaw: 0.05 }, { u: 1.36, hip: [0, -0.12, 0.17], hipR: [0.05, 0.1 * sg, 0.05 * sg], spine: [0, 0.14 * sg, 0], chest: [0.2 + low, 0.5 * sg, 0.24 * sg], head: [0, 0.4 * sg, 0.4 * sg], jaw: 0.04 },
  { u: 1.62, chest: [0.24 + low, 0.1 * sg, -0.1 * sg], head: [0.02, -0.1 * sg, -0.3 * sg], jaw: 0.04 }, { u: 1.9, hip: [0, -0.1, 0.1], spine: [0, 0.04 * sg, 0], chest: [0.16, 0.2 * sg, 0.08 * sg], head: [0.02, 0.12 * sg, 0.14 * sg], jaw: 0.2, ...(sg > 0 ? { fR: M3(0, 0, 0.3) } : { fL: M3(0, 0, 0.3) }) },
], 0.45);
/** Stoß mit Hörnern oder Dornen: Kopf tief, dann reißt er aus den Schultern hoch */
const horn = (sg: number): Move => hitOf([
  { u: 0.45, hip: [0, -0.12, -0.12], hipR: [0.08, -0.1 * sg, 0], chest: [0.35, -0.32 * sg, 0.16 * sg], head: [0.22, -0.24 * sg, 0.22 * sg] }, { u: 0.86, hip: [0, -0.2, -0.22], hipR: [0.13, -0.15 * sg, 0], spine: [0.1, -0.14 * sg, 0], chest: [0.52, -0.5 * sg, 0.24 * sg], head: [0.34, -0.34 * sg, 0.34 * sg], fR: M3(0, sg > 0 ? 0.08 : 0, 0.1), fL: M3(0, sg > 0 ? 0 : 0.08, 0.02) },
  { u: 1.06, hip: [0, -0.06, 0.16], hipR: [-0.06, 0.08 * sg, 0], spine: [-0.08, 0.08 * sg, 0], chest: [-0.04, 0.24 * sg, -0.08 * sg], head: [-0.2, 0.2 * sg, -0.28 * sg], jaw: 0.6, fR: M3(0, 0, 0.32), fL: M3(0, 0, 0.24) }, { u: 1.36, hip: [0, 0.02, 0.2], hipR: [-0.14, 0.16 * sg, 0], spine: [-0.1, 0.16 * sg, 0], chest: [-0.4, 0.46 * sg, -0.16 * sg], head: [-0.42, 0.3 * sg, -0.42 * sg], jaw: 0.8, fR: M3(0, 0, 0.32), fL: M3(0, 0, 0.24) },
  { u: 1.9, hip: [0, -0.1, 0.12], hipR: [0, 0.08 * sg, 0], chest: [0.1, 0.2 * sg, 0], head: [0.05, 0.1 * sg, -0.1 * sg], jaw: 0.3, fR: M3(0, 0, 0.3), fL: M3(0, 0, 0.22) },
], 0.7);
/** bäumt sich auf und schlägt beide Vorderläufe in den Boden; `one` = nur ein Lauf scharrt und stampft */
const rear = (h: number, sg = 0): Move => hitOf([
  { u: 0.3, hip: [0, -0.18, -0.1], hipR: [0.08, 0, 0], chest: [0.3, 0, 0], head: [0.2, 0, 0], fR: M3(0, 0, 0.02), fL: M3(0, 0, 0.02) }, { u: 0.86, hip: [0, 0.26 * h, -0.24 * h], hipR: [-0.66 * h, 0.08 * sg, 0], spine: [-0.12, 0, 0], chest: [-0.12, 0.1 * sg, 0], head: [0.25, 0, 0], jaw: 1, fR: M3(0, 0.95 * h, 0.3), fL: M3(0, (0.8 - 0.3 * Math.abs(sg)) * h, 0.45), dR: M3(-0.04, 0, -0.02), dL: M3(0.04, 0, 0.1) },
  { u: 1.06, hip: [0, -0.2, 0.1], hipR: [0.18, 0, 0], spine: [0.1, 0, 0], chest: [0.4, 0, 0], head: [0.05, 0, 0], jaw: 0.4, fR: M3(-0.06, 0, 0.14), fL: M3(0.06, 0, 0.18) }, { u: 1.2, hip: [0, -0.27, 0.08], hipR: [0.21, 0, 0], chest: [0.5, 0, 0], head: [0.2, 0, 0], jaw: 0.2 }, { u: 1.5, hip: [0, -0.15, 0.06], hipR: [0.12, 0, 0], chest: [0.26, 0, 0], head: [0, 0, 0], jaw: 0.5, fR: M3(-0.06, 0, 0.14), fL: M3(0.06, 0, 0.18) },
  { u: 2.1, hip: [0, -0.13, 0.03], chest: [0.24, 0.1 * sg, 0], fR: M3(-0.05, 0, 0.12), fL: M3(0.05, 0, 0.14) },
], 1);
const twitch = (z: number, x: number, k = 1): Move => ({ o: { phased: false, dur: 0.34, blend: 0.03 }, k: [{ u: 0.16, hip: [0.05 * x, -0.09 * k, -0.12 * z], hipR: [-0.08 * z, 0.1 * x, -0.1 * x], spine: [-0.08 * z, 0.12 * x, 0], chest: [-0.34 * z, 0.42 * x, 0.16 * x], head: [-0.26 * z, 0.32 * x, 0.2 * x], jaw: 0.8 }, { u: 0.5, hip: [0.03 * x, -0.12 * k, -0.06 * z], chest: [0.12 * z, 0.12 * x, 0], head: [0.1, 0.05 * x, -0.1 * x], jaw: 0.4 }] });
/** Schwere Erschütterung: Die Vorderläufe brechen ein oder die Hinterhand rutscht weg, dann rafft es sich auf und schüttelt sich */
const reel = (z: number, x: number): Move => ({ o: { phased: false, dur: 1.1, fullBody: true, blend: 0.05 }, k: [
  { u: 0.1, hip: [0.1 * x, -0.04, -0.2 * z], hipR: [-0.14 * z, 0.14 * x, 0.18 * x], spine: [0, 0.12 * x, 0], chest: [-0.42 * z, 0.4 * x, 0.2 * x], head: [-0.3 * z, 0.3 * x, 0.2 * x], jaw: 1, fR: M3(-0.08 + 0.1 * x, 0.14, -0.1 * z), fL: M3(0.1 + 0.1 * x, 0, 0.05), dR: M3(-0.05 + 0.12 * x, x ? 0.1 : 0, -0.1 * z), dL: M3(0.05 + 0.1 * x, 0, -0.05) },
  { u: 0.34, hip: [0.06 * x, -0.36, -0.06 * z], hipR: [0.24 * z, 0, -0.12 * x], chest: [0.48, -0.12 * x, 0], head: [0.34, 0, 0.14], jaw: 0.3, fR: M3(-0.14 + 0.1 * x, 0, 0.12), fL: M3(0.14 + 0.1 * x, 0, 0.2), dR: M3(-0.08 + 0.12 * x, 0, 0), dL: M3(0.08 + 0.1 * x, 0, 0.08) }, { u: 0.52, hip: [0.04 * x, -0.33, -0.05], hipR: [0.2 * z, 0, -0.06], chest: [0.42, 0.06, 0], head: [0.36, 0, -0.08], fR: M3(-0.14 + 0.1 * x, 0, 0.12), fL: M3(0.14 + 0.1 * x, 0, 0.2) },
  { u: 0.7, hip: [0.02, -0.12, 0], hipR: [0.02, 0, 0.03], chest: [0.06, 0.16, 0.16], head: [0, 0.14, 0.42], jaw: 0.4 }, { u: 0.77, chest: [0.04, -0.14, -0.16], head: [0, -0.14, -0.42] }, { u: 0.84, chest: [0.04, 0.1, 0.1], head: [0, 0.1, 0.3] }] });
/** Verenden: fällt auf die Seite `sg`; `z` > 0: die Vorderläufe knicken zuerst, der Schwung trägt es nach vorn, < 0: es bäumt sich auf und bricht hinten ein */
const fall = (sg: number, z: number): Move => ({ o: { phased: false, dur: 1.25, hold: true, fullBody: true, blend: 0.06 }, k: [
  { u: 0.12, hip: [0, z > 0 ? -0.08 : 0.1, 0.06 * z], hipR: [z > 0 ? 0.1 : -0.34, 0, 0.1 * sg], chest: [z > 0 ? 0.2 : -0.5, 0.2 * sg, 0], head: [-0.4, 0, 0], jaw: 1, root: [0, 0, 0, 0, 0], ...(z > 0 ? {} : { fR: M3(-0.05, 0.4, 0.2), fL: M3(0.05, 0.3, 0.3) }) },
  { u: 0.34, hip: [0, -0.34, 0.08 * z], hipR: [0.3 * z, 0, 0.12 * sg], chest: [0.35 - 0.5 * Math.max(0, -z), 0.1 * sg, 0], head: [0.1, 0, 0.1 * sg], jaw: 0.6, fR: M3(-0.12, 0, z > 0 ? -0.12 : 0.35), fL: M3(0.12, 0, z > 0 ? -0.2 : 0.3), dR: M3(-0.1, 0, z > 0 ? 0 : 0.3), dL: M3(0.1, 0, z > 0 ? 0.08 : 0.34), root: [0, 0, 0.12 * sg, 0, 0.2 * sg] },
  { u: 0.62, hip: [0, -0.42, 0.04 * z], hipR: [0.06 * z, 0, 0], spine: [0, 0.08 * sg, 0], chest: [0, 0.35 * sg, 0.1 * sg], head: [-0.1, 0.2 * sg, 0.1 * sg], jaw: 0.7, fR: M3(sg > 0 ? 0.14 : -0.08, 0.2, 0.3), fL: M3(sg > 0 ? 0.08 : -0.14, 0.2, 0.35), dR: M3(sg > 0 ? 0.14 : -0.08, 0.2, -0.2), dL: M3(sg > 0 ? 0.08 : -0.14, 0.16, -0.1), root: [0.08 * sg, 0, 1.28 * sg, 0.02, 0.32 * sg] },
  { u: 0.72, chest: [0.05, 0.48 * sg, 0.18 * sg], head: [0.05, 0.3 * sg, 0.25 * sg], root: [0.1 * sg, 0, 1.4 * sg, 0.02, 0.32 * sg] }, { u: 0.86, root: [0.1 * sg, 0, 1.33 * sg, 0.02, 0.32 * sg] }, { u: 1, hip: [0, -0.4, 0], chest: [0.12, 0.5 * sg, 0.2 * sg], head: [0.12, 0.3 * sg, 0.3 * sg], jaw: 0.5, fR: M3(sg > 0 ? 0.16 : -0.1, 0.25, 0.45), fL: M3(sg > 0 ? 0.1 : -0.16, 0.2, 0.5), dR: M3(sg > 0 ? 0.16 : -0.1, 0.25, -0.3), dL: M3(sg > 0 ? 0.1 : -0.16, 0.2, -0.2), root: [0.1 * sg, 0, 1.35 * sg, 0.02, 0.32 * sg] }] });
/** Satz aus dem Stand: `x`, `z` = Richtung */
const spring = (x: number, z: number): Move => ({ o: { phased: false, dur: 0.42, blend: 0.05, fullBody: true }, k: [{ u: 0.14, hip: [-0.05 * x, -0.22, -0.08 * z], hipR: [0.05, 0, 0.1 * x] }, { u: 0.45, hip: [0.06 * x, 0.16, 0.08 * z], hipR: [-0.14 * z, 0.15 * x, -0.16 * x], spine: [-0.1 * z, 0.12 * x, 0], chest: [0.1 * z, -0.1 * x, 0], fR: M3(0.25 * x, 0.36, 0.32 * z), fL: M3(0.25 * x, 0.3, 0.36 * z), dR: M3(-0.1 * x, 0.26, -0.36 * z), dL: M3(-0.1 * x, 0.3, -0.3 * z) }, { u: 0.78, hip: [0, -0.2, 0], hipR: [0.08 * z, 0, 0.05 * x], chest: [0.2, 0, 0] }] });
const howl = (sg: number): Move => ({ k: join(call, [{ u: 1.3, chest: [-0.46, 0.12 * sg, 0.05 * sg] }, { u: 1.6, chest: [-0.46, -0.12 * sg, -0.05 * sg], hipR: [-0.1, 0, 0] }]) }), BITES = [bite(1), bite(-1), bite(1, 0.16)], HORNS = [horn(1), horn(-1)], REARS = [rear(1), rear(0.85, 1), rear(0.85, -1)];
const FANS: Partial<Record<AnimClip, Move[]>> = { attack1: [...BITES, ...HORNS], attack2: [...HORNS, ...BITES], sweep: HORNS, heavy: REARS, slam: REARS, castGround: REARS, roar: [howl(1), howl(-1)], shout: [howl(1), howl(-1)], cast: [howl(1), howl(-1)], summon: [howl(1), howl(-1)] };
const SIDES: Record<string, Record<Side, Move[]>> = {
  hit: { front: [twitch(1, 0.4), twitch(1, -0.5), twitch(1, 0, 1.4)], back: [twitch(-0.8, 0.4), twitch(-0.8, -0.4)], left: [twitch(0.2, -1), twitch(0.4, -0.8)], right: [twitch(0.2, 1), twitch(0.4, 0.8)] },
  stagger: { front: [reel(1, 0.3), reel(1, -0.4)], back: [reel(-0.8, 0.2), reel(-0.8, -0.3)], left: [reel(0.3, -1)], right: [reel(0.3, 1)] },
  death: { front: [fall(1, -1), fall(-1, -1), fall(1, 1)], back: [fall(1, 1), fall(-1, 1)], left: [fall(1, 0.3)], right: [fall(-1, 0.3)] },
  dodge: { front: [spring(0, 1)], back: [spring(0, -1)], left: [spring(1, 0)], right: [spring(-1, 0)] },
};
const NONE: Move[] = [];
/** Alle Fassungen eines Clips für Vierbeiner, gerichtete nach der Seite */ export const quadVariants = (clip: AnimClip, side: Side): readonly Move[] => SIDES[clip]?.[side] ?? FANS[clip] ?? NONE;
const q = (dur: number, ...k: Key[]): Move => ({ k: [...k.map((n) => ({ ...n, u: n.u / dur })), { u: 1 }], o: { phased: false, dur } });
/** Ruhegesten: wittern, umsehen, scharren, sich schütteln, grasen */
export const QUAD_GESTURES: Move[] = [
  q(3.4, { u: 0.6, chest: [0.55, 0.16, 0], head: [0.2, 0.1, 0], hip: [0, -0.1, 0.03], hipR: [0.05, 0, 0] }, { u: 1, chest: [0.62, 0.05, 0], head: [0.1, 0, 0], hip: [0, -0.1, 0.03] }, { u: 1.3, chest: [0.58, -0.1, 0], head: [0.18, -0.06, 0] }, { u: 1.6, chest: [0.64, -0.18, 0], head: [0.08, -0.1, 0], hip: [0, -0.1, 0.03], hipR: [0.05, 0, 0] }, { u: 2.3, chest: [-0.24, -0.1, 0], head: [-0.16, 0, 0] }, { u: 2.8, chest: [-0.22, 0.05, 0], head: [-0.2, 0.05, 0] }),
  q(3, { u: 0.5, chest: [-0.2, 0.55, 0.05], head: [-0.05, 0.4, 0], spine: [0, 0.08, 0] }, { u: 1.2, chest: [-0.22, 0.6, 0.05], head: [-0.08, 0.45, 0], spine: [0, 0.08, 0] }, { u: 1.8, chest: [-0.12, -0.5, -0.05], head: [0, -0.4, 0], spine: [0, -0.08, 0] }, { u: 2.4, chest: [-0.1, -0.55, -0.05], head: [0, -0.42, 0], spine: [0, -0.08, 0] }),
  q(2.2, { u: 0.3, hip: [0.03, -0.06, -0.06], chest: [0.3, 0, 0], fR: M3(0, 0.16, 0.24) }, { u: 0.55, fR: M3(0, 0.01, 0.26) }, { u: 0.8, fR: M3(0, 0.01, -0.12), chest: [0.38, 0, 0] }, { u: 1.05, fR: M3(0, 0.17, 0.22) }, { u: 1.25, fR: M3(0, 0.01, 0.26) }, { u: 1.5, hip: [0.03, -0.08, -0.06], fR: M3(0, 0.01, -0.14), chest: [0.4, 0, 0], jaw: 0.2 }),
  q(1.6, { u: 0.25, hip: [0, -0.12, 0], chest: [0.2, 0, 0] }, { u: 0.4, hipR: [0, 0, 0.08], spine: [0, 0.05, 0.1], chest: [0.1, 0.12, 0.25], head: [0, 0.1, 0.5] }, { u: 0.52, hipR: [0, 0, -0.08], spine: [0, -0.05, -0.1], chest: [0.1, -0.12, -0.25], head: [0, -0.1, -0.5] }, { u: 0.64, hipR: [0, 0, 0.08], spine: [0, 0.05, 0.1], chest: [0.1, 0.12, 0.24], head: [0, 0.1, 0.48] }, { u: 0.76, hipR: [0, 0, -0.06], chest: [0.08, -0.1, -0.2], head: [0, -0.08, -0.4] }, { u: 0.9, chest: [0.04, 0.05, 0.1], head: [0, 0.04, 0.2], jaw: 0.3 }),
];
const cache = new Map<string, Clip>(), stances = new Map<string, Pose>();
export function quadStance(key: string, over?: StanceOverride): Pose { let p = stances.get(key); if (!p) stances.set(key, (p = poseOf({ ...QUAD_STANCE, ...over }))); return p; }
export function quadClip(clip: AnimClip, key: string, over?: StanceOverride): Clip | null { if (clip === 'idle' || clip === 'walk' || clip === 'run' || clip === 'sprint') return null; const k = `${key}|${clip}`; let c = cache.get(k); if (c) return c; const d = SET[clip]; if (!d) return null; c = bakeClip(quadStance(key, over), d.k, d.o, true); cache.set(k, c); return c; }

/** Clips dieser Figur loslassen, siehe `forgetMoves` in clips.ts */ export function forgetQuad(key: string): void { for (const k of cache.keys()) if (k.startsWith(`${key}|`)) cache.delete(k); }

const fr = (x: number) => x - Math.floor(x), TAU = Math.PI * 2;
/** Beine in der Reihenfolge vorn links, vorn rechts, hinten links, hinten rechts; diagonale Partner ergänzen sich zu 3 */
export const QUAD_FEET = [C.fL, C.fR, C.dL, C.dR];
/**
 * Taktversatz je Bein, ein Fuß setzt bei Phase 1 − Versatz auf. Schritt: hinten links, vorn links, hinten rechts, vorn rechts, je ein Viertel auseinander. Trab: die Diagonalen gemeinsam.
 * Galopp: erst beide Hinterläufe kurz nacheinander, dann beide vorn, danach fliegt der Körper mit gesammelten Beinen.
 */
const WALK = [0.75, 0.25, 0, 0.5], TROT = [0.5, 0, 0, 0.5], GALLOP = [0.56, 0.44, 0, 0.12];
export class QuadGait {
  phase = Math.random(); /** Anteil der Gangart 0..1 */ w = 0; /** Galopp 0..1 */ run = 0; /** Trab 0..1 */ trot = 0; /** Gewicht der Beine */ legs = 0; private fade = new Spring(); private pace = new Spring(); private jog = new Spring(); private moving = false; private ux = 0; private uz = 0;
  apply(P: Pose, o: QuadOpts, feet: Feet, LL: number, v: number, lx: number, lz: number, hx: number, hz: number, dt: number, upper: number, legs: number) {
    const size = Math.sqrt(LL), goal = smoothstep((v - 0.12) / 0.5), w = (this.w = clamp01(this.fade.step(goal, goal > this.w ? 26 : 14, 1, dt))); this.legs = legs * w; if (w <= 0.001) { this.moving = false; return; }
    if (goal > 0.02 && !this.moving) { this.moving = true; if (w < 0.2) this.phase = fr([0.25, 0.75, 0, 0.5][feet.rear(hx, hz)]! + 0.64 - 0.02); } // das am weitesten hinten stehende Bein löst sich zuerst
    const run = (this.run = clamp01(this.pace.step(smoothstep((v - 2.6 * size) / (2.2 * size)) * o.gallop, 9, 1, dt))), trot = (this.trot = clamp01(this.jog.step(smoothstep((v - 1.15 * size) / (0.9 * size)), 11, 1, dt)) * (1 - run)), walk = Math.max(0, 1 - run - trot);
    // Erst wird der Schritt länger, dann schneller; schwere Tiere treten langsamer
    const most = LL * (1.35 * walk + 1.9 * trot + 4 * run); let T = (1.12 * walk + 0.68 * trot + 0.56 * run) * size * (1 + 0.14 * o.heavy); if (v * T > most) T = Math.max(0.3, most / v); this.phase = fr(this.phase + dt / T); if (this.ux * hx + this.uz * hz < 0) feet.flip = true; this.ux = hx; this.uz = hz;
    const duty = 0.64 * walk + 0.46 * trot + 0.3 * run, path = (v * T) / LL, L = path * duty, m = path * (1 - duty), k = this.legs, p = this.phase, high = 0.13 * walk + 0.2 * trot + 0.27 * run;
    for (let i = 0; i < 4; i++) {
      const ch = QUAD_FEET[i]!, q = fr(p + WALK[i]! * walk + TROT[i]! * trot + GALLOP[i]! * run), front = i < 2, sg = i % 2 ? -1 : 1; let a: number, y = 0;
      if (q < duty) { a = L * (0.5 - q / duty); feet.planted[i] = 1; feet.swing[i] = 0; } else { const s = (q - duty) / (1 - duty); a = reach(s, L, m); y = high * (front ? 1.12 : 0.92) * hump(s, 0.4); feet.planted[i] = 0; feet.swing[i] = s; }
      a += (front ? 0.06 : -0.02) * run; const x = a * hx - sg * 0.035 * run, z = a * hz; P[ch] = lerp(P[ch]!, x, k); P[ch + 1] = lerp(P[ch + 1]!, y, k); P[ch + 2] = lerp(P[ch + 2]!, z, k);
    }
    const up = upper * w, c1 = cos(TAU * p), s1 = sin(TAU * p), cc = 2 * c1 * c1 - 1, ss = 2 * s1 * c1, cd = cos(TAU * duty), sd = sin(TAU * duty), two = cc * cd + ss * sd, lag2 = ss * cd - cc * sd, nod = (cc * -0.809017 + ss * -0.587785); // alle Schwingungen aus einem Kreis
    // Schritt: Hüfte und Schultern wiegen gegeneinander, der Kopf nickt mit jedem Vorderfuß
    P[C.hip]! += k * walk * 0.035 * s1; P[C.hipR + 2]! += k * (walk * 0.055 * s1); P[C.hipR + 1]! += k * walk * 0.06 * c1; P[C.spine + 1]! -= k * walk * 0.1 * c1; P[C.spine + 2]! -= k * walk * 0.05 * s1; P[C.hip + 1]! -= k * walk * (0.02 + 0.012 * nod); P[C.chest]! += up * walk * 0.07 * nod; P[C.head]! -= up * walk * 0.05 * (cc * -0.187381 + ss * -0.982287);
    // Trab: zwei federnde Stöße je Takt, der Kopf steht ruhig
    P[C.hip + 1]! += k * trot * (-0.035 - 0.045 * two); P[C.hipR]! += k * trot * 0.02 * lz; P[C.spine + 1]! -= k * trot * 0.045 * c1; P[C.chest]! += up * trot * (-0.05 + 0.05 * (two * 0.535827 + lag2 * 0.844328)); P[C.head]! += up * trot * 0.03 * two;
    // Galopp: Der Rücken krümmt sich, wenn die Beine sich sammeln, und streckt sich im Abdruck; Bug und Becken schaukeln, der Hals gleicht aus
    if (run > 0.001) {
      const flex = (c1 * 0.929776 + s1 * -0.368125), rock = (c1 * -0.728969 + s1 * -0.684547), fly = (c1 * 0.637424 + s1 * -0.770513); P[C.hip + 1]! += k * run * (-0.05 + 0.085 * fly); P[C.hip + 2]! += k * run * 0.05 * (c1 * -0.309017 + s1 * 0.951057) * lz; P[C.hipR]! += k * run * (0.13 * rock - 0.09 * flex + 0.02); P[C.spine]! += k * run * 0.21 * flex; P[C.hipR + 2]! += k * run * 0.04 * s1;
      P[C.chest]! += up * run * (0.16 - 0.16 * (c1 * -0.425779 + s1 * -0.904827) - 0.12 * (c1 * 0.998027 + s1 * -0.062791)); P[C.head]! -= up * run * (0.1 + 0.07 * (c1 * -0.187381 + s1 * -0.982287));
    }
  }
}

const tgt = new THREE.Vector3(), pole = new THREE.Vector3(), q1 = new THREE.Quaternion();
/** Je Bein: erster Knochen und Kanal; die ersten beiden stehen vorn */
const LEGS = [Q4.FL, C.fL, Q4.FR, C.fR, Q4.BL, C.dL, Q4.BR, C.dR];
export function solveQuad(S: BoneState, P: Pose, o: QuadOpts) {
  const q = o.spec, LL = q.back[0] + q.back[1] + q.back[2]; S.p[0]!.copy(S.rest[0]!); // Drehung um die Rumpfmitte
  euler(P, C.hipR, S.q[0]!); tgt.copy(S.rest[1]!).add(pole.set(P[C.hip]! * LL, P[C.hip + 1]! * LL, P[C.hip + 2]! * LL)); S.p[0]!.copy(S.rest[0]!).sub(S.rest[1]!).applyQuaternion(S.q[0]!).add(tgt);
  S.follow(1); S.q[1]!.multiply(euler(P, C.spine, q1)); S.follow(2); S.q[2]!.multiply(euler(P, C.spine, q1, 0.6)); S.follow(3); S.q[3]!.multiply(euler(P, C.chest, q1, 0.5)); S.follow(4); S.q[4]!.multiply(euler(P, C.chest, q1, 0.5)); S.follow(5); S.q[5]!.multiply(euler(P, C.head, q1)); S.follow(6); S.q[6]!.multiply(turn(P[C.jaw]! * 0.6, 0, 0, q1));
  for (let l = 0; l < 8; l += 2) {
    const i = LEGS[l]!, ch = LEGS[l + 1]!, front = l < 4, L = front ? q.front : q.back; S.follow(i); const y = P[ch + 1]!, bent = clamp01(y * 4.5), lifted = bent * bent * (3 - 2 * bent), hoof = L[2]; // Mittelfuß steht schräg, klappt beim Heben ein
    const pitch = front ? 0.1 - lifted * 1.1 - P[ch + 3]! : 0.42 - lifted * 1.0; tgt.copy(S.rest[i]!); tgt.x += P[ch]! * LL; tgt.z += P[ch + 2]! * LL + (front ? 0.02 : 0.02 * LL); tgt.y = y * LL; // Hufspitze
    tgt.y += cos(pitch) * hoof; tgt.z -= sin(pitch) * hoof; if (front && o.fold) { const p = S.p[i]!, d = p.distanceTo(tgt), min = (L[0] + L[1]) * o.fold; if (d < min) tgt.sub(p).multiplyScalar(min / Math.max(d, 1e-3)).add(p); }
    const h = S.p[i]!, min = (L[0] + L[1]) * 0.4, rest = min * min - (tgt.x - h.x) ** 2 - (tgt.z - h.z) ** 2; if (rest > 0) { const top = h.y - Math.sqrt(rest); if (tgt.y > top) tgt.y = top; } // nie durch die eigene Hüfte hindurch
    if (y > -0.01) { const floor = cos(pitch) * hoof; if (tgt.y < floor - 1e-4) { // geduckt: Der Huf weicht zur Seite aus, statt im Boden zu verschwinden
      const least = (L[0] + L[1]) * (front && o.fold ? Math.max(0.4, o.fold) : 0.4), dz0 = tgt.z - h.z, need = least * least - (tgt.x - h.x) ** 2 - (floor - h.y) ** 2; tgt.y = floor; if (need > dz0 * dz0) { const far = Math.sqrt(need); tgt.z = h.z + far * Math.max(-1, Math.min(1, dz0 / (0.45 * far))); } /* unter der Schulter hindurch wechselt die Seite stetig */ } }
    const dy = tgt.y - h.y, dz = tgt.z - h.z; if (front) pole.set(0, -dz, dy); else pole.set(0, dz, -dy); // stets quer zum Bein: Auch liegend klappt kein Knie um
    LIMB[0] = L[0]; LIMB[1] = L[1]; LIMB[2] = 0; twoBone(S, i, i + 1, i + 2, tgt, pole, front ? 1 : -1, I); turn(-pitch, 0, 0, S.q[i + 2]!); // -Y des Fußes zeigt zur Hufspitze
  }
}
const paw = new THREE.Vector3(), lift = new THREE.Vector3(), low = new THREE.Vector3(), axis = new THREE.Vector3();
/** Nach der Gesamtdrehung (Sturz auf die Seite): Kein Lauf steckt im Boden. Reicht einer hinein, schwenkt er als Ganzes um Schulter oder Hüfte nach oben, bis er aufliegt. */
export function layLegs(S: BoneState, P: Pose, o: QuadOpts) {
  if (Math.abs(P[C.root + 1]!) + Math.abs(P[C.root + 2]!) < 0.02) return; const thick = 0.035 * (o.spec.back[0] + o.spec.back[1] + o.spec.back[2]);
  for (let l = 0; l < 8; l += 2) {
    const i = LEGS[l]!, hoof = (l < 4 ? o.spec.front : o.spec.back)[2], h = S.p[i]!;
    for (let pass = 0; pass < 3; pass++) {
      paw.set(0, -hoof, 0).applyQuaternion(S.q[i + 2]!).add(S.p[i + 2]!); let y = thick; for (const at of [S.p[i + 1]!, S.p[i + 2]!, paw]) if (at.y < y) { y = at.y; low.copy(at); }
      if (y > thick - 1e-4) break; lift.copy(low).sub(h); const len = lift.length(), by = Math.asin(Math.min(0.96, Math.max(-0.96, (thick - h.y) / len))) - Math.asin(Math.max(-1, Math.min(1, lift.y / len))); if (by <= 0) break; axis.set(-lift.z, 0, lift.x); if (axis.lengthSq() < 1e-8) axis.set(1, 0, 0);
      q1.setFromAxisAngle(axis.normalize(), by); for (let b = i; b < i + 3; b++) { S.q[b]!.premultiply(q1); if (b > i) S.p[b]!.sub(h).applyQuaternion(q1).add(h); }
    }
  }
}
