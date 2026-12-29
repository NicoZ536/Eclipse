/** Darsteller: eine Laufzeitfigur, deren ganze Pose der Film vorgibt. Tuch, Haar, Schatten und Material laufen wie im Spiel weiter. */
import * as THREE from 'three';
import type { Actor } from '../../contracts/sim';
import type { QualitySettings } from '../quality';
import { B, type Body } from '../figures/core/rig';
import { solveBiped, type BipedOpts, type BoneState } from '../figures/anim/biped';
import { Feet } from '../figures/anim/feet';
import { GAIT, Locomotion, type Gait } from '../figures/anim/locomotion';
import { C, type Pose } from '../figures/anim/pose';
import { RiggedFigure } from '../figures/figure';
import { laden, type Held } from '../figures/anim/folk';
import { stirsFor } from '../figures/anim/stir';
import type { Move } from '../figures/anim/strikes';
import type { ExtraCtx, FigureModel } from '../figures/model';
import type { Mien } from '../figures/parts/fineface';
import { Follow, sample, type Act } from './act';

const v = new THREE.Vector3(), q = new THREE.Quaternion();
export interface Hands { /** Ziel der Handwurzel im Raum der Figur (m) */ R?: THREE.Vector3 | null; L?: THREE.Vector3 | null; /** Anteil 0..1 */ kR?: number; kL?: number }
export interface Role {
  /** Pose zur Szenenzeit; ohne Angabe bleibt die Haltung des Spiels */ play?: (P: Pose, t: number, dt: number, me: Puppet) => void;
  /** Hände greifen nach festen Punkten, nachdem der Rumpf steht */ hands?: (t: number, out: Hands) => void;
  /** Knochen nachträglich (Lider, Zusatzteile) */ after?: (c: ExtraCtx, t: number) => void;
  /** Mienenspiel feiner Gesichter zur Szenenzeit */ mien?: (t: number) => Mien;
  /** Stärke des Nachschwingens 0..1 */ soft?: number; gait?: Partial<Gait>; scale?: number; tint?: string; /** Waffe gesenkt wie in der Zuflucht statt kampfbereit */ ease?: boolean; actor?: Partial<Actor>;
  /** Geschwindigkeit nach vorn (m/s) zur Szenenzeit: treibt den Gang, damit Füße haften */ pace?: (t: number) => number;
}
/** Ruhegesten des Spiels, die im Film entfallen (Nummern aus people.ts): Dort stehen alle dicht beieinander, und Tallas Hieb und Brannocs Hammerschläge gingen durch den Nachbarn. */
const NOT_IN_FILM: Readonly<Record<string, readonly number[]>> = { npc_talla: [0], npc_brannoc: [0, 2] };
/** Was von den Ruhegesten im Film bleibt: Volle Hände behalten ihre Haltung. Sonst höbe Maera die Feuerschale vor ihr Gesicht, und Helden hielten dem Nachbarn die Klinge hin. */
export const filmRests = (m: FigureModel, held: Held): (Move | null)[] => stirsFor(m).calm.map((g, i) => (NOT_IN_FILM[m.key]?.includes(i) ? null : laden(g, held)));
export class Puppet {
  readonly fig: RiggedFigure; readonly root: THREE.Object3D; readonly loco = new Locomotion(); /** Schrittstand für den Gang; festhalten muss sie niemand, die Figur geht genau so schnell, wie die Füße tragen */ private feet = new Feet([C.fR, C.fL], [0, 0], [0, 0], true); t = 0; private role: Role; private follow = new Follow(); private step = 0; private h: Hands = {}; private body: Body; private opts: BipedOpts; private held: { o: THREE.Object3D; bone: number; off: THREE.Vector3; turn: THREE.Quaternion }[] = [];
  constructor(model: FigureModel, quality: QualitySettings, role: Role) {
    this.role = role; this.body = model.rig.body; this.opts = { handR: 'grip', handL: 'grip', grip2: -0.2, toeOut: 0.16, wide: 0.02, digi: false, hover: 0, reach: 0, ...model.opts };
    const own = model.life, after = model.extra, biped = model.rig.kind === 'biped';
    const m: FigureModel = { ...model, life: (c) => { own?.(c); if (biped) this.pose(c); else this.role.play?.(c.P, this.t, c.dt, this); }, extra: (c) => { if (this.role.mien) c.mien = this.role.mien(this.t); after?.(c); this.role.after?.(c, this.t); } };
    this.fig = new RiggedFigure(m, quality, role.tint ?? model.tint); this.root = this.fig.root; this.loco.phase = 0; if (biped) this.fig.rests = filmRests(this.fig.model, this.fig.held()); this.fig.atEase = !!role.ease;
  }
  /** Neue Rolle, z. B. in der nächsten Einstellung */
  cast(role: Partial<Role>) { this.role = { ...this.role, ...role }; }
  private pose({ S, P, dt }: ExtraCtx) {
    const { role, t } = this; role.play?.(P, t, dt, this); const v0 = role.pace?.(t) ?? 0;
    if (v0 > 0.05) this.loco.apply(P, { ...GAIT, ...role.gait }, this.feet, this.body.legU + this.body.legL, v0 / this.fig.root.scale.x, 0, 1, 0, 1, 0, 1, dt, 1, 1);
    if (role.soft !== 0) this.follow.apply(P, dt, role.soft ?? 1);
    if (role.hands) { this.h.R = this.h.L = null; this.h.kR = this.h.kL = 1; role.hands(t, this.h); if (this.h.R || this.h.L) this.grab(S, P); }
  }
  /** Rechnet Punkte im Raum der Figur in Handkanäle um; zweimal, weil das Schlüsselbein der Hand folgt */
  private grab(S: BoneState, P: Pose) {
    const arm = this.body.armU + this.body.armL; for (let n = 0; n < 2; n++) { solveBiped(S, P, this.body, this.opts); q.copy(S.q[B.chest]!).invert();
      for (const [to, ch, sh, k] of [[this.h.R, C.R, B.armR, this.h.kR!], [this.h.L, C.L, B.armL, this.h.kL!]] as const) { if (!to || k <= 0) continue; v.copy(to).sub(S.p[sh]!).applyQuaternion(q).divideScalar(arm); if (v.length() > 0.99) v.setLength(0.99); P[ch] = P[ch]! + (v.x - P[ch]!) * k; P[ch + 1] = P[ch + 1]! + (v.y - P[ch + 1]!) * k; P[ch + 2] = P[ch + 2]! + (v.z - P[ch + 2]!) * k; } }
  }
  /** Ding an einen Knochen hängen (Weltlage folgt nach jedem Schritt) */
  hold(o: THREE.Object3D, bone: string, off: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0]) { o.matrixAutoUpdate = true; this.held.push({ o, bone: this.fig.model.rig.id(bone), off: new THREE.Vector3(...off), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)) }); return this; }
  at(x: number, y: number, z: number, yaw = 0) { this.root.position.set(x, y, z); this.root.rotation.y = yaw; return this; }
  /** Ein Schritt zur Szenenzeit `t`; Figuren mit Gang bewegen sich selbst */
  tick(t: number, dt: number, a?: Partial<Actor>) {
    this.t = t; const s = this.role.pace?.(t) ?? 0; if (s && dt) { this.step += s * dt; this.root.position.x += Math.sin(this.root.rotation.y) * s * dt; this.root.position.z += Math.cos(this.root.rotation.y) * s * dt; }
    this.fig.tick(Math.max(dt, 1e-4), { scale: this.role.scale ?? 1, ...this.role.actor, ...a });
    if (this.held.length) { const S = this.fig.S, k = this.root.scale.x; for (const h of this.held) { this.fig.boneWorld(h.bone, h.o.position, h.off.x, h.off.y, h.off.z); this.root.getWorldQuaternion(q); h.o.quaternion.copy(q).multiply(S.q[h.bone]!).multiply(h.turn); void k; } }
  }
  /** Szene beginnt neu: Stoff und Haar fallen frisch von der Haltung aus */
  reset() { this.follow.reset(); this.step = 0; this.cloth?.reset(); this.fig.awake(); }
  private get cloth() { return (this.fig as unknown as { chains?: { reset(): void } }).chains; }
  dispose() { this.fig.dispose(); }
}
/** Rolle aus einer Bewegungsspur und Überlagerungen */
export const acting = (a: Act, over?: (P: Pose, t: number, dt: number, me: Puppet) => void): Role['play'] => (P, t, dt, me) => { sample(a, t, P); over?.(P, t, dt, me); };
