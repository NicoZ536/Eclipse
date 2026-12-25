/**
 * Bewegung der beiden Kater. Aus der Haltung (cats_rows.ts), dem eigenen Weg und dem, was sie gerade tun (cats_acts.ts), entsteht je Bild ein Gerüst:
 * Die Wirbelsäule spannt sich als Bogen zwischen Becken und Brust, die Beine lösen sich auf ihre Pfoten, der Schwanz schwingt als gefederte Kette nach (cats_tail.ts).
 * Übergänge laufen wie bei echten Katzen in Etappen: Vorder- und Hinterhand kommen nacheinander, Pfoten am Boden bleiben stehen, bis sie einzeln umsetzen. Der Leib hat Masse und federt nach, Gizmos mehr als Kuschels.
 * Was die beiden gerade tun und fühlen, schreibt die Darstellung in `moodOf(actor)` (environment/objects/catKinds.ts).
 */
import * as THREE from 'three';
import { moodOf, type CatMood, type CatPose } from './cats_mood';
import type { ExtraCtx } from '../model';
import { C as POSE } from '../anim/pose';
import { batAt, lickAt, scratchAt, washAt, yawnAt, type Wash } from './cats_acts';
import { blip, clamp, clamp01, damp, ease, hash, hump, lerp, span, Spring, TAU, wave } from './cats_ease';
import { bow, frame, limb, palm, restOf, spin, Bend } from './cats_limb';
import { Paw } from './cats_paw';
import { HIND, N_ALL, O, pace, route, rowOf } from './cats_rows';
import type { CatFrame } from './cats_skin';
import { Tail, type TailAim } from './cats_tail';

/** `full`: wie viel breiter der Leib als bei einem schlanken Kater ist, m; `heavy`: 1 = Gizmo */
/** rad, um die er sich in einem Schrittkreis höchstens dreht: Beim Wenden trippelt er, statt die Beine zu überkreuzen; so weit seitlich darf eine stehende Pfote zurückbleiben, m */ const PIVOT = 0.62, SPLAY = 0.045;
/** so weit bleibt eine stehende Pfote höchstens hinter ihrer Ruhelage zurück, m */ const STRAIN = 0.125;
export interface CatShape { frame: CatFrame; full: number; heavy: number }
const V = THREE.Vector3, Q = THREE.Quaternion, X = new V(1, 0, 0);
const ACTS = ['wash', 'mate', 'bib', 'flank', 'scratch', 'yawn', 'knead', 'rub', 'sniff', 'shake', 'blink', 'meow', 'bat'] as const;
type Act = (typeof ACTS)[number];
/** wie rasch eine Handlung ein- und ausklingt, 1/s */ const SWIFT: Partial<Record<Act, number>> = { shake: 14, meow: 24, bat: 6 };
/** Schrittfolge: hinten links, vorn links, hinten rechts, vorn rechts; Reihenfolge der Pfoten VL, VR, HL, HR. Im Trab kommen die Vorderpfoten eine Viertelrunde später, dann treffen sich die Diagonalen */
const BEAT = [0.25, 0.75, 0, 0.5] as const;
/** so schnell schwenken Ellbogen und Knie höchstens, rad/s */ const KNEE = 9;
/** weiter setzt eine Pfote beim Umstellen nicht auf einmal, m: vorn, hinten */ const HOP = [0.078, 0.1] as const;
/** tiefer kommt das Knie nicht, m */ const KNEE_LOW = 0.03;
/** ab diesem Tempo geht er (m/s eigenes Maß) */ const MOVING = 0.035;

const v1 = new V(), v2 = new V(), v3 = new V(), q1 = new Q(), q2 = new Q(), lat = new V(), pole = new V(), end = new V(), mouth = new V(), tH = new V(), tC = new V(), upv = new V(), toe = new V(), sole = new V();

class CatBody {
  // Haltung: laufende Zeile, Ausgangszeile, Ziel, Fortschritt
  private readonly row: Float64Array; private readonly from: Float64Array; private pose: CatPose; private side: number; private k = 1; private dur = 1; private lead = 0; private busy = false; private kF = 1; private kH = 1; /** wie weit das Becken ist */ private kB = 1;
  // Weg seit dem letzten Bild
  private x = NaN; private z = 0; private ry = 0; private vx = 0; private vz = 0; private turnV = 0; private speed = 0; private go = 0; private phase = 0; private trot = 0; private stride = 0.3; private duty = 0.66; /** Dauer eines ganzen Schrittkreises, s */ private beat = 1; private mx = 0; private mz = 0; private turned = 0;
  // Handlungen
  private act: string = ''; private at = 0; private readonly w = Object.fromEntries(ACTS.map((a) => [a, 0])) as Record<Act, number>; private pet: number; private drowsy: number; private glad: number;
  // Kopf und Augen
  private yaw: number; private pitch: number; private y0: number; private p0: number; private y1: number; private p1: number; private tk = 1; private td = 1; private hold: number; private n: number; private ey = 0; private ep = 0;
  private readonly ears = [new Spring(), new Spring()]; private readonly earAim = [0, 0]; private readonly earT = [0, 0];
  // Masse
  private readonly bobH = new Spring(); private readonly bobC = new Spring(); private readonly nod = new Spring(); private readonly cock = new Spring(); private readonly bellyX = new Spring(); private readonly bellyY = new Spring();
  private readonly paws = [new Paw(), new Paw(), new Paw(), new Paw()]; private readonly swung = [false, false, false, false]; private readonly shift = [0, 0, 0, 0]; private readonly shiftT = [3, 5, 7, 9]; private readonly knees = [new Bend(), new Bend(), new Bend(), new Bend()];
  private readonly tail: Tail; private fresh = true; private readonly aimed: TailAim = { root: 0, curl: 0, bow: 0, side: 0, swing: 0, crook: 0, flick: 0, life: 1, go: 0, phase: 0 };

  constructor(private readonly build: CatShape, public M: CatMood) {
    this.row = Float64Array.from(rowOf(build.frame, M.pose, -M.mate)); this.from = this.row.slice(); this.pose = M.pose; this.side = -M.mate; this.pet = M.pet; this.drowsy = M.drowsy; this.glad = M.glad;
    this.yaw = this.y0 = this.y1 = M.yaw; this.pitch = this.p0 = this.p1 = M.pitch; this.hold = 1 + hash(M.seed); this.n = Math.floor(M.seed * 97); this.tail = new Tail(build.frame);
  }

  update(c: ExtraCtx) {
    const { S, rig } = c, { full, heavy } = this.build, M = this.M, dt = Math.min(0.05, c.dt), t = c.t + M.seed * 7.31, R = this.row, w = this.w; c.P.fill(0, POSE.root, POSE.root + 5);
    this.travel(c.root!, c.dt, dt); this.settle(dt); this.feel(dt);
    const go = ease(this.go), idle = 1 - go, ph = this.phase * TAU, sd = this.side, md = M.mate, at = this.at, pet = this.pet, trot = this.trot;

    // ---------------------------------------------------------------- Was er tut, als Zahlen
    const wsh = washAt(at), wash = w.wash * wsh.up, lickK = wash * wsh.lick, wipe = wash * wsh.wipe, wd = wsh.paw * sd, tong = lickAt(at), mate = w.mate, bib = w.bib, flank = w.flank, scr = scratchAt(at), scratch = w.scratch, rub = w.rub, sniff = w.sniff, shake = w.shake, yw = yawnAt(at), yawn = w.yawn * yw.open, bt = batAt(at, sd), bat = w.bat, meow = w.meow * span(at, 0, M.cry, 0.16);
    const low = clamp01((0.13 - R[O.H + 1]!) / 0.05), lying = clamp01((0.1 - R[O.C + 1]!) / 0.03), rolled = clamp01(Math.abs(R[O.C + 5]!) / 1.2), sleep = clamp01((this.drowsy - 0.75) * 4), asleep = sleep * clamp01(lying * 1.2), knead = Math.max(w.knead, pet * 0.45 * ease(this.stroked / 2 - 0.6) * (1 - low * lying)) * R[O.hold]! * idle;
    // Schütteln läuft vom Kopf über den Leib bis in den Schwanz: `k` = wie weit hinten. Beim Schnuppern am Boden geht die Vorderhand mit herunter
    const shiver = (k: number) => shake * Math.sin(at * 44 - k * 1.1) * hump(clamp01((at - k * 0.13) / 0.95)), dip = sniff * clamp01((R[7]! - 0.15) / 0.05);
    // Der Zungenzug beim Putzen und wie weit der Kopf dabei mitgeht
    const groom = Math.max(mate, bib, flank), tongue = Math.max(lickK * Math.max(0, wsh.stroke), groom * Math.max(0, tong.stroke), w.yawn * yw.lip), treadT = wave(t, 3.5), tread = Math.max(0, treadT) - Math.max(0, -treadT);
    // Atem: ruhig und tief im Liegen, ab und zu ein Seufzer; beim Schnurren zittert die Flanke
    const rate = lerp(2.1, 1.35, lying), sigh = lying * blip(t, 23, 4, 2.6), breath = wave(t, rate) + sigh * 1.3, purr = pet * wave(t, 78) * 0.0005, air = lerp(0.0014, 0.0028, lying);
    // Übergänge brauchen Schwung: Der Leib sackt oder stemmt sich in einem leichten Bogen, vorher geht der Blick zum Boden
    const heaveF = this.busy ? hump(this.kF) : 0, heaveH = this.busy ? hump(this.kH) : 0;

    // ---------------------------------------------------------------- Rumpf
    // Im Gang wandert das Gewicht über das jeweils tragende Bein. `mid` ist der Augenblick, in dem das linke Hinterbein senkrecht steht; vorn kommt alles eine Viertelrunde später
    const H = S.p[0]!, CH = S.p[2]!, mid = this.duty * 0.5 * TAU, lead = lerp(0.25, 0.5, trot) * TAU, big = heavy ? 1.15 : 1, bob = lerp(1, -1.7, trot), sway = idle * (1 - lying), swayX = 0.0026 * sway * wave(t, 0.63, 1);
    const hipBob = go * 0.0036 * bob * Math.cos(2 * (ph - mid)), chestBob = go * 0.0042 * bob * Math.cos(2 * (ph - lead - mid)), spring = heavy ? 17 : 24, soft = heavy ? 0.5 : 0.62;
    const hy = R[1]! + (full * 0.55 * R[O.fat]!) / 0.012 + R[O.fat]! + heaveH * 0.008 * (1 - lying) + hipBob - go * 0.003, cy = R[7]! + (full * 0.4 * R[O.fat + 1]!) / 0.012 + R[O.fat + 1]! + heaveF * 0.008 * (1 - lying) + chestBob - go * 0.011 - dip * 0.036 - wash * 0.004 + yawn * 0.005 + bat * bt.up * 0.004;
    if (this.fresh) { this.bobH.x = hy; this.bobC.x = cy; }
    H.set(R[0]! + swayX * 0.5 + go * 0.0065 * big * Math.cos(ph - mid) - scratch * sd * 0.004, this.bobH.step(hy, spring, soft, dt) + air * breath * 0.4, R[2]! - bat * bt.still * 0.004);
    spin(R[3]!, R[4]! - go * 0.115 * Math.cos(ph) - clamp(this.turnV, -3, 3) * 0.05 * go + 0.03 * sway * wave(t, 0.63, 1.5), R[5]! + go * 0.085 * big * Math.cos(ph - mid) - scratch * sd * 0.1 + tread * knead * 0.02 + shiver(2) * 0.13, S.q[0]!);
    const lean = mate * md * 0.012 + rub * md * (0.016 + 0.008 * wave(at, 2.3)) + knead * tread * 0.006 + pet * 0.004 * wave(t, 1.45) - bat * bt.up * sd * 0.007 - wash * wd * 0.006;
    CH.set(R[6]! + swayX + lean + go * 0.005 * big * Math.cos(ph - lead - mid), this.bobC.step(cy, spring, soft, dt) + air * breath + purr, R[8]! + mate * 0.004 + sniff * 0.012 + bat * bt.up * 0.014 + heaveF * 0.006 - yw.back * w.yawn * 0.005);
    const breast = q1; spin(R[9]! - yawn * 0.09 - pet * 0.05 * (1 - lying) + sniff * 0.08 + dip * 0.2 + wash * 0.06 + bat * bt.up * 0.12, R[10]! - go * 0.095 * Math.cos(ph - lead) + clamp(this.turnV, -3, 3) * 0.055 * go + mate * md * 0.2 - flank * sd * 0.42 * (1 - lying * 0.4) + clamp(this.yaw, -0.9, 0.9) * 0.14 * (1 - lying) * idle + rub * md * 0.12, R[11]! + go * 0.06 * big * Math.cos(ph - lead - mid) - lean * 3 + shiver(1) * 0.15, breast); S.q[2]!.copy(breast);
    const qH = S.q[0]!, qC = S.q[2]!; const plump = R[O.full]! * (heavy ? 0.7 : 1.3); S.s[0] = 1 + plump * 0.35; S.s[2] = 1 + plump * 0.62 + 0.011 * breath * (0.6 + 0.6 * lying);
    // Wirbelsäule als Bogen; beim Streicheln drückt sich der Rücken in die Hand
    const len = H.distanceTo(CH), arch = R[O.up]! + pet * 0.006 * (1 - rolled) + go * 0.0022 * Math.cos(2 * (ph - mid) + 0.9) + yawn * 0.004, loin = rig.id('x_loin'); tH.set(0, 0, 1).applyQuaternion(qH).multiplyScalar(len); tC.set(0, 0, 1).applyQuaternion(qC).multiplyScalar(len);
    for (const [b, u] of [[loin, 0.34], [1, 0.66]] as const) { bow(H, tH, CH, tC, u, S.p[b]!); q2.copy(qH).slerp(qC, u); upv.set(0, 1, 0).applyQuaternion(q2); S.p[b]!.addScaledVector(upv, arch * 0.92 + 0.006); S.q[b]!.copy(q2); S.s[b] = 1 + plump * (b === 1 ? 1 : 0.7) + 0.016 * breath * (0.5 + 0.6 * lying); }
    this.sag(S, rig.id('x_belly'), lying, dt);

    // ---------------------------------------------------------------- Kopf und Hals. Der Kopf hält sich im Raum ruhig, der Hals gleicht aus
    this.look(dt, asleep, go);
    const away = Math.max(wash, groom, scratch * 0.7, asleep, bat), seen = (1 - away) * (1 - pet * 0.75) * (1 - rub * 0.8) * (1 - w.yawn * 0.8); this.ey = damp(this.ey, clamp((this.y1 - this.yaw) * 0.9, -0.32, 0.32) * seen, 26, dt); this.ep = damp(this.ep, clamp((this.p1 - this.pitch) * 0.8, -0.22, 0.22) * seen, 26, dt);
    const bliss = pet * wave(t, 1.45, 0.4), rb = wave(at, 2.3), sh = shiver(0), sn = sniff * wave(at, 13) * (wave(at, 1.7) > -0.3 ? 1 : 0.2), doze = this.drowsy * (1 - sleep) * Math.max(0, wave(t, 0.55)) ** 2 * lying;
    const yaw = R[O.D + 1]! + this.yaw * seen * (1 - rolled * 0.45) + lickK * wd * 0.24 + wipe * wd * lerp(0.32, 0.08, wsh.pull) + mate * md * (1.18 + 0.06 * wave(at, 1.1)) - flank * sd * (1.75 + 0.05 * tong.stroke) + bat * bt.yaw + rub * md * (0.55 + 0.25 * rb) - scratch * sd * 0.2 + go * (0.03 * Math.cos(ph - lead) + clamp(this.turnV, -3, 3) * 0.13);
    const nodTo = R[O.D]! - this.pitch * seen + lickK * (0.5 - 0.1 * wsh.stroke) + wipe * lerp(0.46, 0.64, wsh.pull) + mate * (0.06 - 0.17 * tong.stroke) + bib * ((heavy ? 0.94 : 1.12) - 0.15 * tong.stroke) + flank * (0.42 - 0.16 * tong.stroke) - bat * bt.pitch - pet * (0.2 + 0.09 * wave(t, 1.45, 1.6)) - w.yawn * yw.back * 0.5 - meow * 0.18 + sniff * 0.3 + dip * 0.12 + sn * 0.045 + rub * (0.1 - 0.12 * rb) + scratch * 0.2 + asleep * 0.32 * (1 - rolled) + this.drowsy * 0.08 + doze * 0.28 + knead * 0.06 + go * 0.045 * Math.cos(2 * (ph - lead) + 0.6) + (heaveF * 0.5 + heaveH * 0.3) * 0.32 * (1 - rolled);
    const cockTo = R[O.D + 2]! + bliss * 0.24 - wipe * wd * lerp(0.24, 0.1, wsh.pull) + lickK * wd * 0.16 + mate * md * -0.3 - flank * sd * 0.35 + rub * md * (-0.42 - 0.12 * rb) + scratch * sd * 0.42 + bat * bt.still * sd * 0.14;
    if (this.fresh) { this.nod.x = nodTo; this.cock.x = cockTo; } const pit = this.nod.step(nodTo, heavy ? 24 : 30, 0.72, dt), tilt = this.cock.step(cockTo, 20, 0.66, dt) + sh * 0.42 + scratch * sd * 0.035 * scr.kick;
    const bend = R[O.N]! + lickK * 0.42 + wipe * lerp(0.4, 0.46, wsh.pull) + bib * (heavy ? 0.64 : 0.7) + flank * 0.24 - w.yawn * yw.back * 0.2 - pet * 0.08 * (1 - rolled) + sniff * 0.42 + dip * 0.5 + mate * 0.1 + asleep * 0.75 * (1 - rolled) * lying + doze * 0.16 + go * lerp(0.36, 0.24, trot) + scratch * 0.1 + heaveF * 0.12 * (1 - rolled) + bat * 0.08, ny = R[O.N + 1]!, nr = R[O.N + 2]!;
    S.follow(3); S.s[3] = 1; /* der Leib atmet und wird im Liegen fülliger, Hals und Kopf behalten ihre Größe */ spin(bend * 0.75 + R[O.C + 3]! * 0.12, ny * 0.5 + yaw * 0.24, nr * 0.6 + tilt * 0.15, q2); S.q[3]!.copy(q2).slerp(qC, 0.12); S.follow(4); spin(bend, ny * 0.85 + yaw * 0.52, nr + tilt * 0.4, S.q[4]!); S.follow(5); const qD = spin(pit, yaw, tilt, S.q[5]!); S.follow(6);
    const open = Math.max(yawn * 0.86, meow * 0.46, tongue * 0.2 + Math.max(lickK, groom) * 0.05, w.yawn * yw.lip * 0.16); S.q[6]!.multiply(q2.setFromAxisAngle(X, open)); mouth.set(0, -0.012, 0.072).applyQuaternion(qD).add(S.p[5]!);
    { const g = rig.id('x_tongue'); S.follow(g); v1.set(0, 0.0015 * tongue, 0.0125 * tongue + 0.004 * yawn).applyQuaternion(S.q[6]!); S.p[g]!.add(v1); S.q[g]!.multiply(q2.setFromAxisAngle(X, w.yawn * yw.lip * -0.5 - yawn * 0.35 + tongue * (1 - w.yawn) * (0.25 - 0.5 * Math.max(tong.stroke, wsh.stroke)))); }

    // ---------------------------------------------------------------- Beine
    this.step(dt, go, rolled); this.fore(c, dt, { go, lying, rolled, wash, wd, wsh, bat, bt, knead, t, asleep }); this.hind(c, dt, go, rolled, scratch, scr.kick, t, asleep);

    // ---------------------------------------------------------------- Schwanz
    // Sieht er im Laufen jemanden, trägt er den Schwanz nach oben, Gizmo gerade und mit abgeknickter Spitze, Kuschel locker in einem weichen Bogen; sonst hängt er entspannt
    const hail = this.glad * (1 - low), high = Math.max(hail, pet * 0.85 * (1 - low)), A = this.aimed, M0 = 0.037;
    A.root = lerp(R[O.T]! + trot * go * -0.35, heavy ? -1.44 : -1.5, high); A.curl = lerp(R[O.T + 1]! / M0, heavy ? -0.25 : -0.6, high); A.bow = heavy ? 0 : 0.8 * high; A.swing = (R[O.T + 2]! / M0) * (1 - high) * (1 - go * 0.8); A.side = R[O.T + 3]! * (1 - high); A.crook = heavy * hail;
    A.flick = ((0.5 * blip(t, 6.7, 1.3, 0.55) + 0.4 * blip(t, 9.1, 4, 0.45) - 0.35 * blip(t, 9.1, 3.6, 0.4)) * (1 - asleep) + bat * bt.still * wave(t, 7) * 0.9) * sd + shiver(3) * 0.7; A.life = lerp(1, 0.35, Math.max(lying, high * heavy)); A.go = go * (1 - 0.6 * high * heavy); A.phase = ph; this.tail.update(c, t, dt, R[4]! - go * 0.05 * Math.cos(ph), R[3]!, A);

    this.face(c, t, dt, { sd: wd, away, asleep, sleep, wipe, pull: wsh.pull, sh, shut: Math.max(sleep, this.drowsy * 0.62, Math.max(lickK, mate, bib, flank) * 0.72, wipe * 0.95, w.yawn * Math.max(yw.back, yw.open) * 0.98, scratch * 0.8, rub * 0.85, w.blink * span(at % 3.4, 0.2, 2.2, 0.7), meow * 0.4, shake, pet * 0.94) });
    this.fresh = false;
  }

  /** Eigener Weg seit dem letzten Bild im Raum des Tiers; Pfoten am Boden bleiben stehen, während der Leib weiterzieht */
  private travel(root: THREE.Object3D, real: number, dt: number) {
    const sc = root.scale.x || 1, px = root.position.x, pz = root.position.z, ry = root.rotation.y; if (!(Math.abs(px - this.x) + Math.abs(pz - this.z) < 1.5)) { this.x = px; this.z = pz; this.ry = ry; }
    const cs = Math.cos(ry), sn = Math.sin(ry), wx = (px - this.x) / sc, wz = (pz - this.z) / sc, mx = (this.mx = wx * cs - wz * sn), mz = (this.mz = wx * sn + wz * cs); let turn = ry - this.ry; turn -= Math.round(turn / TAU) * TAU; this.x = px; this.z = pz; this.ry = ry; this.turned = turn;
    if (real > 0) { this.vx = damp(this.vx, mx / real, 10, dt); this.vz = damp(this.vz, mz / real, 10, dt); this.turnV = damp(this.turnV, turn / real, 8, dt); }
    const v = (this.speed = Math.hypot(this.vx, this.vz) + Math.abs(this.turnV) * 0.07), moving = v > MOVING; this.go = damp(this.go, moving ? 1 : 0, moving ? 8 : 5, dt);
    // Schrittlänge und Gangart nach dem Tempo: aus dem Schritt wird ab gut einem halben Meter je Sekunde Trab
    this.trot = damp(this.trot, ease((v - 0.46) / 0.22), 5, dt); this.stride = (0.19 + 0.4 * Math.min(v, 0.9)) * (this.build.heavy ? 0.9 : 1); this.duty = lerp(this.build.heavy ? 0.69 : 0.66, 0.47, this.trot); this.beat = Math.max(0.27, Math.min(this.stride / Math.max(v, 0.05), PIVOT / Math.max(Math.abs(this.turnV), 0.01))); if (moving) this.phase = (this.phase + dt / this.beat) % 1;
    const ct = Math.cos(turn), st = Math.sin(turn); for (const p of this.paws) p.drag(mx, mz, ct, st); this.tail.drag(mx, mz, ct, st);
  }
  /** Haltung: auf dem kürzesten Weg zur gewünschten, eine nach der anderen */
  private settle(dt: number) {
    const M = this.M, safe = -M.mate, walks = this.speed > MOVING, want: CatPose = walks ? 'stand' : M.pose, sided = this.pose === 'side' || this.pose === 'belly' || this.pose === 'curl';
    if (this.k >= 1 && (this.pose !== want || (this.side !== safe && !sided))) { const next = route(this.pose, want); [this.dur, this.lead] = pace(this.pose, next); this.dur *= this.build.heavy ? 1.14 : 1; if (walks) this.dur *= 0.5; else if (M.pose === 'stand') this.dur *= this.pose === 'sit' ? 0.9 : 0.64; /* er will los */ this.from.set(this.row); this.pose = next; this.side = safe; this.k = this.kB = 0; }
    else if (this.k < 0.4 && walks && this.pose !== 'stand') { this.from.set(this.row); this.pose = 'stand'; this.k = this.kB = 0; this.dur = 0.55; this.lead = 0.1; }
    this.k = Math.min(1, this.k + dt / this.dur); this.busy = this.k < 1; const aim = rowOf(this.build.frame, this.pose, this.side), gap = Math.abs(this.lead); this.kF = ease(this.lead >= 0 ? this.k / (1 - gap) : (this.k - gap) / (1 - gap)); this.kH = ease(this.lead <= 0 ? this.k / (1 - gap) : (this.k - gap) / (1 - gap));
    // Er setzt sich erst, wenn die Hinterpfoten unter ihm stehen, sonst drückt das Becken die Knie in den Boden
    const behind = this.pose === 'sit' && !this.fresh ? Math.max(aim[O.B + 2]! - this.paws[2]!.at.z, aim[O.E + 2]! - this.paws[3]!.at.z) : 0;
    this.kB = this.k >= 1 && behind < 0.02 ? damp(this.kB, 1, 12, dt) : damp(this.kB, Math.min(this.kH, 1 - 0.8 * clamp01((behind - 0.02) / 0.09)), 14, dt); if (this.fresh) this.kB = 1;
    for (let i = 0; i < N_ALL; i++) this.row[i] = lerp(this.from[i]!, aim[i]!, i < 6 ? this.kB : HIND(i) ? this.kH : this.kF);
  }
  /** s, seit die Hand auf ihm liegt */ private stroked = 0;
  /** Stimmung und Handlung klingen weich ein und aus. Erst endet, was er tat, dann beginnt das Nächste; nur ein Ruf wartet nicht: Maul und Laut gehören zusammen */
  private feel(dt: number) {
    const M = this.M, w = this.w; this.pet = damp(this.pet, M.pet, 4, dt); this.stroked = M.pet ? this.stroked + dt : 0; this.drowsy = damp(this.drowsy, M.drowsy, 0.9, dt); { const up = M.glad * clamp01(this.go * 3); this.glad = damp(this.glad, up, up > this.glad ? 2.4 : 1.3, dt); }
    if (M.act !== this.act && ((w[this.act as Act] ?? 0) < 0.03 || (M.act === 'meow' && this.act === 'blink'))) { this.act = M.act; this.at = 0; } else this.at += dt;
    for (const a of ACTS) w[a] = damp(w[a], a === this.act && a === M.act && (!this.busy || a === 'meow') ? 1 : 0, SWIFT[a] ?? 4.2, dt);
  }
  /** Der weiche Bauch hängt an der Wirbelsäule und schwingt ihr nach */
  private sag(S: ExtraCtx['S'], b: number, lying: number, dt: number) {
    S.follow(b); const p = S.p[b]!, heavy = this.build.heavy; if (this.fresh) { this.bellyX.x = p.x; this.bellyY.x = p.y; } const x = this.bellyX.step(p.x, heavy ? 15 : 26, 0.26, dt), y = this.bellyY.step(p.y, heavy ? 16 : 26, 0.24, dt), k = (heavy ? 1.7 : 0.7) * (1 - lying * 0.75), top = heavy ? 0.011 : 0.004;
    p.x += clamp((x - p.x) * k, -top, top); p.y += clamp((y - p.y) * k, -top, top);
  }
  /** Blick: in raschen Wendungen mit Ruhe dazwischen, die Augen gehen voraus */
  private look(dt: number, asleep: number, go: number) {
    const M = this.M, heavy = this.build.heavy; this.hold -= dt; if (this.tk >= 1) {
      const firm = M.gaze > 0.5, ty = firm ? M.yaw : this.y1, tp = firm ? M.pitch : this.p1, off = Math.abs(ty - this.yaw) + Math.abs(tp - this.pitch); let ny = this.y1, np = this.p1, turn = false;
      if (firm && !(this.hold < 0 && hash(this.n * 3.3 + M.seed) > 0.74)) { if (off > 0.16 || (this.hold < 0 && off > 0.04)) { ny = ty; np = tp; turn = true; } else if (this.hold < 0) { this.n++; this.hold = 2 + 3 * hash(this.n * 2.3 + M.seed); } }
      else if (this.hold < 0 && asleep < 0.5) { this.n++; const a = hash(this.n * 1.7 + M.seed), b = hash(this.n * 2.9 + M.seed + 5); ny = clamp(M.yaw + (a - 0.5) * lerp(1.7, 0.6, this.drowsy) * (1 - go * 0.6), -1.25, 1.25); np = clamp(M.pitch + (b - 0.55) * 0.45, -0.5, 0.45); turn = true; }
      if (turn) { this.y0 = this.yaw; this.p0 = this.pitch; this.y1 = ny; this.p1 = np; this.tk = 0; this.td = (0.2 + 0.3 * Math.min(1.2, Math.abs(ny - this.yaw) + Math.abs(np - this.pitch))) * lerp(1, 2.1, this.drowsy) * (heavy ? 1.12 : 1); this.hold = 1.1 + 3.4 * hash(this.n * 4.1 + M.seed) + 2 * this.drowsy; this.n++; } }
    if (this.tk < 1) { this.tk = Math.min(1, this.tk + dt / this.td); const e = ease(this.tk); this.yaw = lerp(this.y0, this.y1, e); this.pitch = lerp(this.p0, this.p1, e); }
  }

  /** Pfoten setzen: im Gang nach der Schrittfolge, beim Umstellen eine nach der anderen in kurzen Schritten */
  private step(dt: number, go: number, rolled: number) {
    const { full, heavy } = this.build, aim = rowOf(this.build.frame, this.pose, this.side), paws = this.paws; let flying = 0; for (const p of paws) if (p.k < 1) flying++;
    for (let i = 0; i < 4; i++) {
      const p = paws[i]!, front = i < 2, m = i % 2 ? -1 : 1, b = (front ? O.F : O.B) + (i % 2) * (front ? 5 : 7), held = (front ? this.row[O.hold]! : this.row[O.hold + 1]!) > 0.5 && aim[O.hold + (front ? 0 : 1)]! > 0.5, tx = aim[b]! + (rolled > 0.3 ? 0 : (this.pose === 'sit' ? (front ? 0.1 : 0.35) : front ? 0.45 : 0.6) * full * m), ty = aim[b + 1]!, tz = aim[b + 2]!;
      if (this.fresh) { p.at.set(tx, ty, tz); p.to.copy(p.at); continue; }
      if (go > 0.3 && this.speed > MOVING) {
        // Schwungphase zum Landepunkt vor der Ruhelage, danach steht die Pfote fest. Katzen setzen fast auf eine Linie, Gizmo etwas breiter; hinten treten sie nahe an die Spur der Vorderpfote
        const T = this.beat, beat = BEAT[i]! + (front ? 0.25 * this.trot : 0), f = (this.phase - beat + 2) % 1, air = clamp((1 - this.duty) * T, 0.12, 0.46);
        const back = tz - p.at.z > STRAIN, wide = m * p.at.x < -0.002 || Math.abs(p.at.x - tx) > SPLAY || p.at.z - tz > STRAIN * 1.3, late = back || (wide && paws[i ^ 1]!.k >= 1); // Beschleunigt er oder ruckt das Bild, ließe er sie sonst zu weit hinter sich
        if (back) { const far = tz - p.at.z - STRAIN * 1.25; if (far > 0) { p.at.z += far; p.from.z += far; } }
        if ((f > this.duty && !this.swung[i] || late) && p.k >= 1) { const ahead = this.duty * T * 0.5, narrow = lerp(front ? 0.42 : 0.55, 1, heavy ? 0.45 : 0), a = clamp(this.turnV * (air + ahead) * 0.6, -0.5, 0.5), lx = tx * narrow + this.vx * ahead, lz = tz + this.vz * ahead + (front ? -0.004 : 0.012); p.aim(m * Math.max(m * (lx * Math.cos(a) + lz * Math.sin(a)), 0.008) + this.vx * air, ty, lz * Math.cos(a) - lx * Math.sin(a) + this.vz * air, air, (front ? 0.031 : 0.02) * lerp(1, 1.25, this.trot) * (heavy ? 0.85 : 1)); this.swung[i] = true; }
        if (f < this.duty) this.swung[i] = false;
      } else if (held) {
        // Alle paar Sekunden verlagert er ein wenig das Gewicht und stellt eine Pfote neu hin
        this.swung[i] = false; if ((this.shiftT[i]! -= dt) < 0) { this.shiftT[i] = 9 + 13 * hash(this.n * 1.3 + i * 5); this.shift[i] = (hash(this.n * 2.1 + i) - 0.5) * 0.017; } const sx = tx + this.shift[i]! * 0.35, sz = tz + this.shift[i]!, dx = sx - p.to.x, dz = sz - p.to.z, d = Math.hypot(dx, dz) + Math.abs(p.to.y - ty), ready = (front ? this.kF : this.kH) > (i % 2 ? 0.2 : 0.06), mate = paws[i ^ 1]!, halt = !this.busy && d > 0.03;
        // Er bleibt stehen: Was noch in der Luft ist, landet gleich unter ihm, dann rückt das andere Paar nach
        if (!this.busy && p.k < 1) { const r = 1 - Math.exp(-14 * dt); p.to.x += dx * r; p.to.z += dz * r; }
        if (d > 0.007 && p.k >= 1 && ready && mate.k >= 1 && flying < (this.busy || halt ? 2 : 1)) { const hop = HOP[front ? 0 : 1], s = d > hop * 1.3 && !halt ? hop / d : 1; p.aim(p.to.x + dx * s, lerp(p.to.y, ty, s), p.to.z + dz * s, clamp(0.17 + d * s * 1.5, 0.18, 0.32), clamp(0.007 + d * s * 0.22, 0.008, 0.024)); flying++; }
      } else {
        // Im Liegen zieht er die Pfoten nacheinander unter sich
        const k = front ? this.kF : this.kH, own = i % 2 ? clamp01(k * 1.45 - 0.45) : clamp01(k * 1.45), r = 1 - Math.exp(-18 * dt), tuck = this.busy ? hump(own) * 0.012 : 0; p.k = 1; p.at.x += (lerp(this.from[b]!, tx, own) - p.at.x) * r; p.at.y = Math.max(p.at.y + (lerp(this.from[b + 1]!, ty, own) + tuck - p.at.y) * r, front ? 0.006 : 0.0095); p.at.z += (lerp(this.from[b + 2]!, tz, own) - p.at.z) * r; p.to.copy(p.at);
      }
      p.step(dt); if (go > 0.3 && p.k < 1) { p.to.x -= this.mx; p.to.z -= this.mz; }
    }
  }
  /** Vorderbeine mit Schulterblatt: Das Blatt der tragenden Seite schiebt sich über den Rücken, das der schwingenden gleitet nach vorn */
  private fore(c: ExtraCtx, dt: number, a: { go: number; lying: number; rolled: number; wash: number; wd: number; wsh: Wash; bat: number; bt: ReturnType<typeof batAt>; knead: number; t: number; asleep: number }) {
    const { S, rig } = c, { go, lying, rolled } = a, CH = S.p[2]!, qC = S.q[2]!, qD = S.q[5]!, L = this.build.frame.front, R = this.row, aim = rowOf(this.build.frame, this.pose, this.side);
    for (let i = 0; i < 2; i++) {
      const m = i ? -1 : 1, u = 7 + i * 3, p = this.paws[i]!, b = O.F + i * 5, blade = rig.id(i ? 'x_bladeR' : 'x_bladeL'), hand = rig.id(i ? 'x_handR' : 'x_handL'), reach = clamp((p.at.z - (CH.z + L.root[2] - this.build.frame.chest[2])) / 0.08, -1, 1.2) * (1 - rolled) * (1 - lying * 0.6), load = p.load * (1 - lying) * (1 - rolled);
      const up = m === a.wd ? a.wash : 0, hit = m === this.side ? a.bat * a.bt.up : 0, kn = a.knead * Math.max(0, wave(a.t, 3.5, i * Math.PI)), busy = Math.max(up, hit), twitch = a.asleep * (blip(a.t, 11.7, i * 4.1, 0.16) + 0.7 * blip(a.t, 11.7, i * 4.1 + 0.3, 0.14));
      S.follow(blade); v1.set(0, 0.0165 * load * go - 0.006 * go + 0.0015 * load * (1 - go) - 0.006 * lying + 0.008 * busy, 0.008 * reach).applyQuaternion(qC); S.p[blade]!.add(v1); S.q[blade]!.multiply(q2.setFromAxisAngle(X, -0.38 * reach)); S.s[blade] = 1 + R[O.full]! * 0.5; S.follow(u); S.p[u]!.add(v1.multiplyScalar(0.85)); if (lying > 0 && rolled < 0.5) S.p[u]!.y += 0.012 * lying * (1 - rolled);
      let pitch = lerp(this.from[b + 3]!, aim[b + 3]!, this.kF) + p.bend * 1.05 - p.reach * 0.28 + kn * 0.35, turnY = R[b + 4]!; end.copy(p.at); end.y += kn * 0.013 + twitch * 0.004; end.z += kn * 0.004;
      if (hit > 0.001) { v2.set(m * 0.012 + Math.sin(a.bt.yaw) * 0.1, 0.03 - 0.085 * a.bt.hit, 0.15 + 0.045 * a.bt.hit).add(CH); v2.y = Math.max(v2.y, 0.02); end.lerp(v2, ease(hit)); pitch = lerp(pitch, -0.05 - 0.4 * a.bt.hit, hit); /* die Pfote zeigt, wohin der Arm schlägt */ turnY = lerp(turnY, Math.atan2(v2.x - S.p[u]!.x, v2.z - S.p[u]!.z), hit); }
      const flatten = 1.05 * Math.max(lying, clamp01((p.at.z - CH.z - 0.13) / 0.06) * (1 - go)) * (1 - rolled) * (1 - busy) * (1 - p.bend), qHand = spin(pitch, turnY, 0, S.q[hand]!), qWrist = spin(pitch - flatten, turnY, 0, S.q[u + 2]!);
      if (up > 0.001) { // Pfote zum Maul und übers Ohr: Punkt, Zehen und Ballen im Raum des Kopfes
        const W = a.wsh, k = ease(up); v2.set(W.at.x * m, W.at.y, W.at.z).multiplyScalar(this.build.frame.reach).applyQuaternion(qD).add(S.p[5]!); end.lerp(v2, k); toe.set(W.toe.x * m, W.toe.y, W.toe.z).applyQuaternion(qD); sole.set(W.sole.x * m, W.sole.y, W.sole.z).applyQuaternion(qD); palm(toe, sole, q2); qHand.slerp(q2, k); qWrist.slerp(q2, k * 0.8); turnY = 0; }
      S.p[hand]!.copy(end); v2.set(m * (L.ankle[0] - L.ball[0]), L.ankle[1] - L.ball[1], L.ankle[2] - L.ball[2]).applyQuaternion(qWrist).multiplyScalar(1 - rolled); end.add(v2); if (end.y < 0.013) end.y = 0.013;
      lat.copy(X).applyQuaternion(qC); lat.y *= lerp(0.35, 1, rolled); lat.normalize(); pole.set(m * (0.14 + 0.55 * busy + 0.25 * lying), lerp(0.05, -0.45, Math.max(lying * (1 - rolled), busy)), -1); /* beim Tatzen bleibt der Ellbogen unten am Leib */ if (hit > 0) pole.lerp(v3.set(m * 0.12, -1, -0.35), ease(hit)); if (rolled > 0.05) { v3.set(0, 0.2, -1).applyQuaternion(qC); pole.lerp(v3, rolled); } limb(S, u, L, i === 1, end, pole, lat, this.knees[i]!, KNEE * dt);
      if (rolled > 0) { q1.copy(S.q[u + 1]!).multiply(q2.setFromAxisAngle(X, 0.55 + twitch * 0.5)); qWrist.slerp(q1, rolled); qHand.slerp(q1, rolled); } S.p[hand]!.set(m * (L.ball[0] - L.ankle[0]), L.ball[1] - L.ankle[1], L.ball[2] - L.ankle[2]).applyQuaternion(qWrist).add(S.p[u + 2]!);
    }
  }
  /** Hinterbeine: Mittelfuß flach im Sitzen, steil im Stand; vor dem Abheben rollt der Fuß über die Zehen ab */
  private hind(c: ExtraCtx, dt: number, go: number, rolled: number, scratch: number, kick: number, t: number, asleep: number) {
    const { S, rig } = c, R = this.row, qH = S.q[0]!, qD = S.q[5]!, sd = this.side, L = this.build.frame.back;
    for (let i = 0; i < 2; i++) {
      const m = i ? -1 : 1, a = 13 + i * 3, p = this.paws[2 + i]!, b = O.B + i * 7, toeB = rig.id(i ? 'x_toeR' : 'x_toeL'), sc = m === -sd ? scratch : 0, twitch = asleep * blip(t, 17.3, 6 + i * 5, 0.18); S.follow(a); let ang = R[b + 3]!, ty = R[b + 4]!, tp = p.bend * 0.95 - p.reach * 0.2; end.copy(p.at); end.y += twitch * 0.004;
      if (go > 0) { const back = clamp((this.build.frame.back.ball[2] - p.at.z) / 0.1, -1, 1); ang += go * (0.42 * Math.max(0, back) - 0.14 * Math.max(0, -back)) * (1 - p.bend) + p.bend * go * 0.3; tp += go * 0.45 * Math.max(0, back) * (1 - p.bend); }
      if (sc > 0.001) { v2.set(m * 0.052, 0.012 + 0.01 * kick, 0.004 + 0.014 * kick).multiplyScalar(this.build.frame.reach).applyQuaternion(qD).add(S.p[5]!); end.lerp(v2, ease(sc)); v2.set(m * 0.05 * Math.sin(Math.PI * ease(sc)), 0, 0).applyQuaternion(qH); end.add(v2); /* außen am Becken vorbei, sonst klappt das Knie um */ ang = lerp(ang, 0.15 + 0.12 * kick, sc); ty = lerp(ty, -m * 0.35, sc); tp -= sc * 0.8; }
      const cx = Math.cos(ang), sx = Math.sin(ang); v3.set(-Math.sin(ty) * cx * L.f, sx * L.f, -Math.cos(ty) * cx * L.f); if (sc > 0) v3.lerp(v2.set(m * 0.012, -0.035, -0.052), sc); { /* sinkt das Becken, legt sich der Fuß flach: Käme die Ferse bis zur Hüfte herauf, klappte das Knie um */ const top = Math.max(0.012, S.p[a]!.y * 0.55 - end.y); if (sc < 0.001 && v3.y > top && top < L.f) { v3.y = top; const flat = Math.sqrt((L.f * L.f - top * top) / (v3.x * v3.x + v3.z * v3.z || 1)); v3.x *= flat; v3.z *= flat; } } S.p[toeB]!.copy(end); lat.set(Math.cos(ty), 0, -Math.sin(ty)); end.addScaledVector(v3, 1 - rolled); if (end.y < 0.0135) end.y = 0.0135;
      pole.set(m * (R[b + 5]! + sc * 0.8), R[b + 6]!, 1); if (Math.abs(R[5]!) > 0.05) { v2.set(m * 0.12, 0.1, 1).applyQuaternion(qH); pole.lerp(v2, clamp01(Math.abs(R[5]!))); } v2.copy(X).applyQuaternion(qH); v2.lerp(lat, 0.35).normalize(); limb(S, a, L, i === 1, end, pole, v2.clone(), this.knees[2 + i]!, KNEE * dt, KNEE_LOW - rolled * 0.4);
      // Fuß vom Sprunggelenk zum Ballen; reicht das Bein nicht, wandert der Ballen mit
      v1.copy(S.p[toeB]!).sub(S.p[a + 2]!); const fl = v1.length(); if (Math.abs(fl - L.f) > 1e-4) S.p[toeB]!.copy(S.p[a + 2]!).addScaledVector(v1, L.f / (fl || 1)); frame(v1, lat, S.q[a + 2]!).multiply(restOf(L, i === 1).f); spin(tp, ty, 0, S.q[toeB]!);
      if (rolled > 0) { q1.copy(S.q[a + 1]!).multiply(q2.setFromAxisAngle(X, -0.5 - twitch * 0.5)); S.q[a + 2]!.slerp(q1, rolled); S.q[toeB]!.slerp(q1, rolled); S.p[toeB]!.set(m * (L.ball[0] - L.ankle[0]), L.ball[1] - L.ankle[1], L.ball[2] - L.ankle[2]).applyQuaternion(S.q[a + 2]!).add(S.p[a + 2]!); } S.s[a] = S.s[a + 1] = S.s[a + 2] = S.s[toeB] = 1;
    }
  }
  /** Ohren, Lider, Augen */
  private face(c: ExtraCtx, t: number, dt: number, a: { sd: number; away: number; asleep: number; sleep: number; wipe: number; pull: number; sh: number; shut: number }) {
    const { S, rig } = c, w = this.w, pet = this.pet, heavy = this.build.heavy, shut = Math.max(Math.max(blip(t, 4.7, 2, 0.17), blip(t, 11.3, 2.3, 0.17)) * (1 - a.sleep), a.shut);
    for (let i = 0; i < 2; i++) {
      const m = i ? -1 : 1, s = i ? 'R' : 'L', e = rig.id('x_ear' + s), l = rig.id('x_lid' + s), b = rig.id('x_low' + s), y = rig.id('x_eye' + s); this.earT[i]! -= dt; if (this.earT[i]! < 0) { const r = hash(t * 3.3 + i * 17); this.earAim[i] = r > 0.45 ? (r - 0.7) * 1.7 : 0; this.earT[i] = 0.5 + 3.2 * hash(t * 1.9 + i * 5); }
      const turn = this.ears[i]!.step(this.earAim[i]! * (1 - a.away) * (1 - a.asleep), 24, 0.6, dt), tw = 0.5 * blip(t, 5.3, i * 2.1, 0.13) + 0.45 * blip(t, 13.7, 5 + i, 0.12), flat = Math.max(pet * 0.42, w.yawn * 0.75 * (1 - clamp01(this.at - 2.3)), w.scratch * 0.5, w.rub * 0.4, m === a.sd ? a.wipe * hump(a.pull * 0.8 + 0.1) : 0, w.shake * 0.6), hear = this.glad * 0.12 + w.bat * 0.16;
      S.follow(e); S.q[e]!.multiply(spin(-0.28 * flat - tw * 0.2 + hear, m * (-turn * 0.4 + flat * 0.4 + tw * 0.4), -m * (flat * 0.42 + 0.04 * wave(t, 0.7, i)) + a.sh * 0.5, q2));
      S.follow(y); S.q[y]!.multiply(spin(-this.ep, this.ey - m * this.build.frame.eye.verge, 0, q2)); const up = lerp(-1.2 + heavy * 0.1, 0.2, shut), dn = lerp(1.2 - heavy * 0.1 - pet * 0.2, 0.06, shut), hinge = v1.set(Math.cos(this.build.frame.eye.out), 0, -m * Math.sin(this.build.frame.eye.out)); S.follow(l); S.q[l]!.multiply(q2.setFromAxisAngle(hinge, up)); S.follow(b); S.q[b]!.multiply(q2.setFromAxisAngle(hinge, dn));
    }
  }
}

const bodies = new WeakMap<object, CatBody>();
export const catFrame = (shape: CatShape) => (c: ExtraCtx) => { let b = bodies.get(c.S); if (!b) bodies.set(c.S, (b = new CatBody(shape, moodOf(c.who!)))); b.M = moodOf(c.who!); b.update(c); };
