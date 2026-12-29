/** Gemeinsames der acht Geretteten: Eisreste, Farben, Gesten und das Kind an der Hand (eigenes Skelett im selben Netz). */
import * as THREE from 'three';
import { ARM_OUT, B, bipedRig, type Body, type Rig, type V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { BoneState, solveBiped, turn, type BipedOpts } from '../anim/biped';
import { bakeMove, stancePose, type StanceOverride } from '../anim/clips';
import { C, newPose, sampleClip, type Key, type Pose } from '../anim/pose';
import type { Move } from '../anim/strikes';
import type { ExtraCtx } from '../model';
import { cloth, leather, stone } from '../parts/body';
import { live, type Temper } from '../parts/character';
import { blend, headShape, shapeOf, type FaceOpt } from '../parts/face';
import { faceBones } from '../parts/fineface';
import { PI, add } from './npcs_parts';
import { shard } from './enemies_c_bits';

export const SOLE = leather('#2a211d'), LINEN = cloth('#d9ccae', '#b5a687'), SOOT: Paint = { c: '#3a3238', noise: 0.35, ao: false }, INK: Paint = { c: '#2b2842', noise: 0, raw: true, ao: false };
/** Mehl liegt punktiert auf, nie reinweiß */ export const FLOUR = stone('#ece5d3', '#d8cfba', { raw: true, noise: 0.1 });
/** letzte Reste jenes Winters, matt: sie tauen */ export const THAW: Paint = { c: '#b9d4e2', c2: '#dfecf2', raw: true, noise: 0.12, stipple: true, ao: false };

/** Eiskruste an einem Saum: wenige kurze Zapfen unter einem flachen Rand */
export function thaw(s: Sculpt, at: V3[], len: number, r: number, skin: Skin) { at.forEach((p, i) => { const l = len * [1, 0.55, 0.8, 0.45, 0.7][i % 5]!; shard(s, THAW, [p[0], p[1] + r * 0.8, p[2]], [p[0] + r * 0.2, p[1] - l, p[2]], r * (0.8 + 0.3 * ((i * 7) % 3) * 0.5), skin, { at: 0.28, root: 0.55, seg: 4, noOcc: true }); }); }
/** Rußwischer auf dem Gesicht: weicher Fleck mit dunklerem Kern. `az`, `y` = Mitte wie bei onHead, `ra`, `ry` = halbe Breite (Winkel) und Höhe */
export function smut(s: Sculpt, face: FaceOpt, az: number, y: number, ra: number, ry: number) {
  const fn = headShape(s, shapeOf(face)), c = s.rig.at('head'), from: V3 = [c[0], c[1] + s.rig.body.head * 0.46, c[2]], at: [number, number] = [(az + PI) / (2 * PI), Math.asin(y) / PI + 0.5];
  for (const [k, mix, lift] of [[1, 0.42, 0.0025], [0.62, 0.7, 0.0035]] as const) blot(s, fn, [at[0] + (1 - k) * 0.012, at[1]], [(ra / (2 * PI)) * k, (ry / 2) * k], { c: blend(face.tone, SOOT.c as string, mix), noise: 0.2, raw: true, stipple: true, ao: false, glow: 0.12 }, 'head', from, lift);
}
/** Fleck auf einer Fläche (Tinte, Ruß, Mehl): flacher Klecks mit ungleichem Rand */
export function blot(s: Sculpt, fn: (u: number, v: number) => V3, c: [number, number], r: [number, number], p: Paint, skin: Skin, from: V3, lift = 0.006) {
  s.later(() => {
    const e = 0.01, q = (u: number, v: number) => new THREE.Vector3(...fn(u, v)), o = q(...c), n = q(c[0] + e, c[1]).sub(o).cross(q(c[0], c[1] + e).sub(o)).normalize(); if (n.dot(o.clone().sub(new THREE.Vector3(...from))) < 0) n.negate();
    const part = s.begin({ skin, noOcc: true, line: false }), N = 11, put = (v: THREE.Vector3): number => s.vert([v.x + n.x * lift, v.y + n.y * lift, v.z + n.z * lift], p, skin), mid = put(o), ring: number[] = [], side = q(c[0] + e, c[1]).sub(o).cross(q(c[0], c[1] + e).sub(o)).dot(n) > 0;
    for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, k = 0.86 + 0.14 * Math.sin(i * 1.75 + c[0] * 40); ring.push(put(q(c[0] + Math.cos(a) * r[0] * k, c[1] + Math.sin(a) * r[1] * k))); }
    for (let i = 0; i < N; i++) { const a = ring[i]!, b = ring[(i + 1) % N]!; if (side) s.tri(mid, a, b); else s.tri(mid, b, a); } s.end(part);
  });
}

/** Kopftuch: liegt eng am Schädel, vorn als gerollter Rand über der Stirn, hinten tief in den Nacken */
export function kerchief(s: Sculpt, p: Paint, trim: Paint) {
  const H = s.rig.body.head, c = s.rig.at('head'), at = (u: number, v: number): V3 => { const a = u * 2 * PI, f = 0.5 + 0.5 * Math.cos(a), low = -0.62 + 1.16 * f ** 1.7, e = PI / 2 + (low - PI / 2) * v, r = 1.17 + 0.035 * Math.sin(a * 5 + v * 3) * v; return [c[0] + Math.sin(a) * Math.cos(e) * 0.38 * H * r, c[1] + H * 0.46 + Math.sin(e) * 0.55 * H * r, c[2] + (Math.cos(a) * Math.cos(e) * 0.46 - 0.01) * H * r]; };
  s.cloth(at, p, { skin: 'head', nu: 20, nv: 6, from: [c[0], c[1] + H * 0.46, c[2]], thick: 0.012, crease: 60, hatch: 0.2, shade: (u, v) => 1 + 0.12 * Math.sin(u * 2 * PI * 5 + v * 3) }); const rim: V3[] = []; for (let i = 0; i <= 16; i++) rim.push(at(i / 16, 0.985)); s.tube(rim, 0.0125, trim, { skin: 'head', seg: 5, steps: 20, caps: false });
}

// ---------------------------------------------------------------- Gesten
/** Ruhegeste von `dur` Sekunden; Schlüssel in Sekunden, Anfang und Ende sind die Haltung */
export const gest = (dur: number, ...k: Key[]): Move => ({ k: [...k.map((q) => ({ ...q, u: q.u / dur })), { u: 1 }], o: { phased: false, dur } });
/** hält eine Stelle bis `to` mit leichtem Weiterwandern */
export const stay = (k: Key, to: number, d: Partial<Key> = {}): Key[] => [k, { ...k, ...d, u: to }];
/** 0..1..0 zwischen zwei Zeitpunkten, weich */
export const pulse = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * PI) ** 2);

// ---------------------------------------------------------------- Kind
const K = 'k_';
export interface Kid { /** Zeichner im Raum des Kindes; seine Knochen heißen dort wie beim Erwachsenen */ s: Sculpt; rig: Rig; base: number; at: V3 }
/** Knochen des Kindes anlegen, vor dem Zeichnen. `at` = Standplatz neben dem Erwachsenen */
export function kidBones(rig: Rig, b: Body, at: V3): Omit<Kid, 's'> { const r = bipedRig(b), base = rig.names.length; faceBones(r); r.names.forEach((n, i) => rig.bone(K + n, i ? K + r.names[r.parent[i]!]! : 'hips', add(r.at(n), at))); return { rig: r, base, at }; }
/**
 * Zweiter Zeichner auf demselben Netz: Bauteile fragen ihn nach Maßen und Knochen und bekommen die des Kindes.
 * Er reicht alles an den ersten weiter und übersetzt nur Knochennamen, Standplatz und Spiegelebene.
 */
export function kidSculpt(s: Sculpt, k: Omit<Kid, 's'>, detail = s.detail): Kid {
  const real = s.rig, name = (n: string) => (real.has(K + n) ? K + n : n), known = new Map<string, string>(), lists = new WeakMap<object, Skin>();
  const skin = (o: Skin): Skin => {
    if (typeof o === 'string') { let r = known.get(o); if (!r) known.set(o, (r = name(o))); return r; } let r = lists.get(o); if (r) return r;
    r = Array.isArray(o) ? o.map(name) : (x, y, z, u, v) => o(x, y, z, u, v).map((e) => (typeof e === 'string' ? name(e) : e)); lists.set(o, r); return r;
  };
  type Inner = { m: THREE.Matrix4; stack: THREE.Matrix4[]; flip: boolean; swap: boolean }; const T = new THREE.Matrix4().makeTranslation(...k.at), back = new THREE.Matrix4().makeTranslation(-k.at[0], -k.at[1], -k.at[2]), M = T.clone().multiply(new THREE.Matrix4().makeScale(-1, 1, 1)).multiply(back), inner = s as unknown as Inner;
  const own: Record<string, unknown> = {
    rig: { body: k.rig.body, at: (n: string): V3 => (k.rig.has(n) ? k.rig.at(n) : add(real.at(n), [-k.at[0], -k.at[1], -k.at[2]])), has: (n: string) => real.has(name(n)), id: (n: string) => real.id(name(n)), names: real.names, chains: real.chains }, detail,
    vert: (p: V3, paint: Paint, sk: Skin, u?: number, v?: number, sh?: number, h?: V3) => s.vert(p, paint, skin(sk), u, v, sh, h),
    right(fn: () => void) { inner.stack.push(inner.m.clone()); inner.m.premultiply(M); inner.flip = !inner.flip; inner.swap = !inner.swap; fn(); inner.m = inner.stack.pop()!; inner.flip = !inner.flip; inner.swap = !inner.swap; },
  };
  const twin = new Proxy(s, { get: (t, p, self) => (typeof p === 'string' && p in own ? own[p] : Reflect.get(t, p, self)), set: (t, p, v) => Reflect.set(t, p, v) }); return { ...k, s: twin };
}
/** Alles, was `fn` zeichnet, steht am Platz des Kindes */
export const inKid = (k: Kid, fn: (s: Sculpt) => void) => k.s.at(k.at, [0, 0, 0], 1, () => fn(k.s));

export interface KidLife { stance: StanceOverride; /** Blickrichtung gegenüber dem Erwachsenen */ yaw: number; opts?: Partial<BipedOpts>; moves: Move[]; /** Pause dazwischen in s */ rest?: number; /** Hand, die einen Knochen des Erwachsenen festhält */ hold?: { hand: 'L' | 'R'; bone: number; off: V3 }; /** Miene: eigener Lidschlag und Blick, auch wenn der Erwachsene spricht */ mood: Temper; /** laufende Überlagerung */ add?: (p: Pose, t: number, c: ExtraCtx) => void }
interface KidState { S: BoneState; /** eigener Kopf für die Miene */ face: ExtraCtx; P: Pose; G: Pose; t: number; n: number }
const Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), qi = new THREE.Quaternion();
/** Bewegung des Kindes: eigene Haltung, Atem und Gesten, über denselben Gliederlöser wie bei jeder Figur. Es steht auf dem Boden, nicht am Becken des Erwachsenen. */
export function kidLife(key: string, k: Omit<Kid, 's'>, o: KidLife): (c: ExtraCtx) => void {
  const stance = stancePose('focus', K + key, o.stance), each = new WeakMap<BoneState, KidState>(), opts: BipedOpts = { handR: 'up', handL: 'up', grip2: 0, toeOut: 0.2, wide: 0.02, digi: false, hover: 0, reach: 0, ...o.opts }, b = k.rig.body, arm = b.armU + b.armL, yaw = turn(0, o.yaw, 0, new THREE.Quaternion());
  return (c) => {
    let e = each.get(c.S); if (!e) each.set(c.S, (e = { S: new BoneState(k.rig), face: { rig: k.rig, clip: '', act: '', u: 0, t: 0 } as unknown as ExtraCtx, P: newPose(), G: newPose(), t: -2.5, n: 0 })); const { S, P, G } = e; e.t += c.dt; P.set(stance);
    if (e.t >= 0) { const m = o.moves[e.n % o.moves.length]!, clip = bakeMove(m, stance); if (e.t >= clip.dur) { e.t = -(o.rest ?? 4) - 1.5 * ((e.n * 0.37) % 1); e.n++; } else { sampleClip(clip, e.t / clip.dur, G); P.set(G); } }
    const breath = Math.sin(c.t * 2.1); P[C.chest]! += 0.02 * breath; P[C.head]! -= 0.012 * breath; P[C.hip]! += 0.012 * Math.sin(c.t * 0.8 + 1); o.add?.(P, c.t, c); S.dt = c.dt; solveBiped(S, P, b, opts);
    if (o.hold) { // Ziel ist die Hand des Erwachsenen, in das Brustsystem des Kindes gerechnet
      const R = o.hold.hand === 'R', sh = R ? B.armR : B.armL, ch = R ? C.R : C.L; v.set(...o.hold.off).applyQuaternion(c.S.q[o.hold.bone]!).add(c.S.p[o.hold.bone]!); v.x -= k.at[0]; v.y -= k.at[1]; v.z -= k.at[2]; v.applyQuaternion(qi.copy(yaw).invert()).sub(S.p[sh]!).applyQuaternion(qi.copy(S.q[B.chest]!).invert()).divideScalar(arm); P[ch] = v.x; P[ch + 1] = v.y; P[ch + 2] = v.z;
      // Die gehaltene Hand folgt ohne Dämpfung: Zwei Lösungen je Bild zögen sie sonst hin und her.
      (R ? S.reachR : S.reachL).reset(); (R ? S.edgeR : S.edgeL).reset(); (R ? S.gripR : S.gripL).reset(); solveBiped(S, P, b, opts);
    }
    for (let i = B.COUNT; i < S.n; i++) S.follow(i); e.face.S = S; e.face.t = c.t; e.face.clip = c.clip === 'death' || c.clip === 'downed' ? c.clip : ''; live(e.face, o.mood);
    for (let i = 0; i < S.n; i++) { const j = k.base + i, s = c.S; s.p[j]!.copy(S.p[i]!).applyQuaternion(yaw); s.p[j]!.x += k.at[0]; s.p[j]!.y += k.at[1]; s.p[j]!.z += k.at[2]; s.q[j]!.copy(q.copy(yaw).multiply(S.q[i]!)); s.s[j] = 1; }
  };
}
export { ARM_OUT, B, Y };
