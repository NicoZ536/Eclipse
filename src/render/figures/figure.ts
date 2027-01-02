/** Laufzeitfigur: verbindet Modell, Posenlogik, Nachschwingen, Material und Zustandsdarstellung. */
import * as THREE from 'three';
import { CLASS_IDS, type AnimClip } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { GameSession } from '../../contracts/app';
import type { QualitySettings } from '../quality';
import { closeReady } from './nearby';
import { angleDiff, clamp, clamp01, damp, smoothstep } from '../../core/math';
import { B, type Rig } from './core/rig';
import { FlatMesh, FlatSkeleton } from './core/bonePalette';
import { shadowGeometry } from './core/shadow';
import { freeTwin, mixTwin, takeTwin, type Twin } from './core/blend';
import { figureView, GHOST, limitsFor, pickStage, seeFrom, sizeAt, type Stage } from './core/stages';
import { PLAIN, clothOf, type ClothRule } from '../../sim/rules';
import { createFigureMaterial, type FigureKit, type FigureMaterial } from './core/material';
import { wearTint } from './core/dye';
import { tintColor } from './core/sculpt';
import { getUp, layDown, skinOf, skinSteps } from './anim/lie';
import { BoneState, applyRoot, clearFloor, groundWeapon, layHands, layHanging, settleHips, solveBiped, tuckFeet, type BipedOpts } from './anim/biped';
import { BodyDynamics } from './anim/body';
import { ChainSim, bipedCaps } from './anim/chains';
import { asleep, rest, wake, wakeSteps } from '../core/rest';
import { wornChains } from './anim/worn';
import { bakeMove, fan, forgetMoves, getClip, stancePose, suited, variants } from './anim/clips';
import { CARRY, RELAXED } from './anim/gestures';
import { Folk , type Held } from './anim/folk';
import { signatureOf } from './anim/people';
import { bulkOf, bulkSteps, emptyHands, hanging, type Hanging } from './anim/bulk';
import { HURT, actsOf, listener, speech, stirsFor, type Act, type Stirs } from './anim/stir';
import type { Side } from './anim/reactions';
import type { Move } from './anim/strikes';
import { Feet } from './anim/feet';
import { bodyOf, gaitOf, nameOf } from './anim/gaits';
import { GAIT, Locomotion, Pace, type Gait } from './anim/locomotion';
import { Course, Inertia, Spring, cos, decay, sin, soft } from './anim/motion';
import { C, newPose, poseOf, sampleClip, type Clip, type Pose } from './anim/pose';
import { forgetQuad, Q4, QUAD_FEET, QuadGait, layLegs, quadClip, quadVariants, quadStance, solveQuad } from './anim/quad';
import { CONTACT, phaseU, strikeU, sustainU } from './anim/timing';
import { StatusVisuals, hasStatus } from './status';
import { releaseModel } from './core/release';
import type { ExtraCtx, FigureModel } from './model';
import type { Figure } from './index';
import type { Steps } from './core/tables';
import { shadowOnly } from '../core/shadowOnly';
import { clearOf } from '../closeup';

/** Abstand einer Drehung von der aufrechten Lage; ein ganzer Überschlag zählt nicht */ const off = (x: number) => { let a = Math.abs(x); if (a <= Math.PI) return a; a %= TAU; return Math.min(a, TAU - a); };
/** Kanäle, die feet.ts selbst stetig hält: Lage und Drehung beider Füße */ const FEET = [C.fR, C.fR + 2, C.fR + 4, C.fL, C.fL + 2, C.fL + 4], FEET4 = QUAD_FEET.flatMap((c) => [c, c + 2]);

/** gemeinsames Material der Schattennetze (beidseitig, da Rückseiten entfallen) */
const SHADOW_MAT = shadowOnly(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })), /** eigenes Tiefenmaterial: Teilten Figuren, Stapel und Netze eines, suchte Three.js bei jedem Wechsel das Programm neu */ SHADOW_DEPTH = new THREE.MeshDepthMaterial();
/** Richtung zur Kamera aus dem letzten Bild (Weltraum) */
const camDir = new THREE.Vector3(0, 0.82, 0.57), sling = new THREE.Vector3(), slope = new THREE.Vector3(), slingQ = new THREE.Quaternion(), slungP = new THREE.Vector3(), slungQ = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, 1), BACK = new THREE.Vector3(0, 0.12, -1).normalize();
const TAU = Math.PI * 2;
/** Ab dieser Länge hinter der Hand (m) hebt ein Stab den Umhang */ const LONG_TAIL = 0.3;
/** Panzer, Haken und Anker geben nicht nach wie Glieder: Diese vier behalten die Haltung ihrer Todesbewegung */
const RIGID = new Set(['shell_crab', 'sol_hook', 'anchor_hauler', 'ember_fiend']);
/** Netze, die schon einmal gewählt waren: Die liegen auf der Grafikkarte, gleich ob ihre Zahlen hier gepackt sind */
const sent = new WeakSet<THREE.BufferGeometry>(), unsent = (e: { target: unknown }) => { sent.delete(e.target as THREE.BufferGeometry); };

// Blickpunkt (lokaler Spieler) je Bild einmal bestimmen, für die Staffelung ferner Figuren
/** Das Netz wählt die Größe im Bild (core/stages.ts), vor dem ersten Bild diese Entfernung zum eigenen Helden (Meter); im Gedränge genügt ab der so vielten Figur ein gröberes. 1 m Spielraum gegen Hin und Her. */
const FAR = 12, CROWD = 8;
let lodTick = -1, lodX = 0, lodZ = 0, lodNear = FAR, lodKey: GameSession | null = null; const lodAll: number[] = [], up = (x: number, y: number) => x - y;
function lodDistance(a: Actor, s: GameSession | null): number {
  if (!s?.state) return 0;
  if (s !== lodKey || s.state.tick !== lodTick) {
    lodKey = s; lodTick = s.state.tick; const all = s.state.actors; for (const x of all) if (x.id === s.localId) { lodX = x.x; lodZ = x.z; break; }
    lodAll.length = 0; for (const x of all) if (x.kind !== 'player' && !x.boss) lodAll.push(flat(x.x - lodX, x.z - lodZ)); lodNear = lodAll.length > CROWD ? Math.min(FAR, lodAll.sort(up)[CROWD - 1]! + 0.5) : FAR;
  }
  return flat(a.x - lodX, a.z - lodZ);
}
const flat = (x: number, z: number) => Math.sqrt(x * x + z * z);
/**
 * Unsichtbares Netz mit der Auflösefassung des Figurenmaterials, je Art eines, hängt stets an der jüngsten Figur. Das Vorwärmen (warm.ts) zeichnet alles
 * Verborgene einmal, also auch dieses: So ist die Fassung da, bevor der erste Gegner zerfällt, und bleibt es, denn dieses Material wird nie freigegeben.
 */
const probes = new Map<string, FlatMesh>();
function probe(ghost: boolean, kit: FigureKit, g: THREE.BufferGeometry, skel: FlatSkeleton, root: THREE.Object3D, bound: THREE.Sphere) {
  const id = `${ghost}|${!!kit.rim}|${!!kit.shade}`; let p = probes.get(id); if (p) p.geometry = g; else { const m = createFigureMaterial(ghost, kit); m.cut(true); probes.set(id, (p = new FlatMesh(g, m.material))); p.visible = false; } p.bindTo(skel, root, bound);
}
const AT = new THREE.Vector3(), VEIL = limitsFor(GHOST.near, GHOST.far);
/** Benommen mit etwas in der Linken: Sie hält es wie im Stand. Hinge sie herab, ginge ein Schild durchs Bein. */
const ladenOf = new WeakMap<Move, Move>(), laden = (m: Move): Move => { let o = ladenOf.get(m); if (!o) ladenOf.set(m, (o = { ...m, k: m.k.map(({ L: _L, dL: _dL, ...k }) => k) })); return o; };
/** Benommen im weiten Rock: Ein hängender Arm verschwände darin, er bleibt vor dem Leib */
const wideOf = new WeakMap<Move, Move>(), wide = (m: Move): Move => { let o = wideOf.get(m); if (!o) wideOf.set(m, (o = { ...m, k: m.k.map(({ R: _R, dR: _dR, ...k }) => k) })); return o; };
const VARIED: ReadonlySet<string> = new Set(['hit', 'stagger', 'stun']), SIDEWAYS = [C.hip, C.hipR + 1, C.hipR + 2, C.spine + 1, C.spine + 2, C.chest + 1, C.chest + 2, C.head + 1, C.head + 2];
export class RiggedFigure implements Figure {
  readonly root = new THREE.Group(); readonly mesh: THREE.SkinnedMesh; readonly mat: FigureMaterial; S: BoneState;
  private skel: FlatSkeleton; private chains!: ChainSim; /** fertige Pose, die letzten beiden Clipposen (Abstand `gap` Sekunden), Rechenpuffer */ private P = newPose(); private A = newPose(); private B = newPose(); private gap = 0; private V = newPose(); private K = newPose(); private N = newPose(); private stance: Float32Array;
  private loco = new Locomotion(); private pace = new Pace(); private gait4 = new QuadGait(); private gait: Gait; private opts: BipedOpts; private feet: Feet | null = null; readonly body: BodyDynamics; private inertia = new Inertia(); private seq = -1; /** Drehung des ganzen Leibs im Bild davor */ private pivot = 0; private clip: Clip | null = null; private clipName = ''; /** Überblendzeit des gerade begonnenen Clips, 0 = keiner */ private cut = 0;
  private animT = 0; private last = new THREE.Vector3(NaN, 0, 0); private lastYaw = 0; /** Weg und Drehung seit dem letzten Bild im Figurenraum (m, rad) */ private mx = 0; private mz = 0; private turn = 0; /** Geschwindigkeit in der Welt (Modellmaßstab) */ private vx = 0; private vz = 0; private course = new Course(); private legW = new Spring(); private upW = new Spring(); private restW = new Spring(); /** Stand 0..1, träge: Bei einer Umkehr steht die Figur nur ein Bild lang */ private stillW = new Spring(); private look = new Spring(); private sag = new Spring(); private hp = NaN; private flash = 0; private time = Math.random() * 50; private acc = 0; private frame = (Math.random() * 4) | 0; private phase = 0; private spawnT = 1; private status: StatusVisuals; private hidden = 1; private LL!: number; private quad: boolean;
  /** Nimmt das Netz mit der Auflösefassung zu sich, siehe `probe`: Die jüngste Figur kann auch eine aus einem Film sein, den es nicht mehr gibt */ readonly hangProbe: () => void;
  /** Umhangfarbe des Farbsatzes 0 und der gerade getragene Satz */ private cloak: string; private tinted = 0;
  tall() { return this.model.height * this.root.scale.x; }
  constructor(readonly model: FigureModel, q: QualitySettings, tint?: string) { model.worn = (model.worn ?? 0) + 1; this.shape = model.geometry;
    const m = model, rig = m.rig; this.quad = rig.kind === 'quad'; this.S = new BoneState(rig); { const need = new Set<number>(), from: number = this.quad ? Q4.COUNT : B.COUNT, hung = (i: number) => rig.chains.some((c) => i >= c.first && i < c.first + c.count); for (let i: number = from; i < rig.names.length; i++) if (!hung(i)) for (let j = i; j >= from; j = rig.parent[j]!) need.add(j); this.stiff = [...need].sort((a, b) => a - b); this.onChain = this.stiff.filter((i) => !hung(i) && hung(rig.parent[i]!)); } this.skel = new FlatSkeleton(rig.names.length); this.mat = createFigureMaterial(!!m.ghost, { rim: q.outline !== 'depth' /* sonst kommen Kontur und Goldkante aus dem Kantenpass */, shade: q.shadows && q.tier === 'high' && !m.ghost }); const u = this.mat.u; this.mat.material.userData.figure = m.key; // für Inhaltspakete (src/pack). Nicht als `name`: Der stünde im Shadertext, und der Browser übersetzte ihn je Figur neu.
    u.uTint.value.copy(tintColor((this.cloak = tint ?? m.tint ?? '#5a3fa0'))); u.uSpirit.value.set(m.spirit ?? '#5fd8c8'); u.uDissolveCol.value.set(m.dissolve ?? '#8a5cff');
    const bound = new THREE.Sphere(new THREE.Vector3(0, m.height * 0.5, 0), m.bound ?? m.height * 1.15); this.mesh = new FlatMesh(m.geometry, this.mat.material).bindTo(this.skel, this.root, bound); this.mesh.castShadow = false; this.casts = q.shadows && !m.ghost && !m.shadeless; this.shadowFar = q.tier === 'high' ? 32 : 17; this.mesh.receiveShadow = !!this.mat.kit.shade;
    if (this.casts) { // Schatten wirft ein grobes Netz am selben Skelett, im Hauptbild kommt es nicht vor
      const sg = shadowGeometry(m.solid ?? m.geometry, m.height), sh = (this.shadow = new FlatMesh(sg, SHADOW_MAT).bindTo(this.skel, this.root, bound)); sh.customDepthMaterial = SHADOW_DEPTH; sh.castShadow = true; }
    if (m.ghost) { // zuerst nur Tiefe schreiben: es zählt die vorderste Fläche, kein Durchblick auf Innenteile. Eigenes Material je Figur: Three.js zeichnet Deckendes nach Materialnummer, ein gemeinsames frühes käme vor den Boden und verdeckte ihn
      const pre = (this.pre = new FlatMesh(m.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 })).bindTo(this.skel, this.root, bound)); pre.onBeforeRender = () => pre.geometry.setDrawRange(0, (pre.geometry.userData.body as number) ?? Infinity); pre.onAfterRender = () => pre.geometry.setDrawRange(0, Infinity); this.mesh.renderOrder = 1;
      /* und zuletzt die Entfernung für die Kontur: nur der Rand, solange der Körper sie schon aus dem Durchgang davor hat */
      const trace = (this.trace = new FlatMesh(m.geometry, this.mat.trace!).bindTo(this.skel, this.root, bound)); trace.renderOrder = 2; trace.onBeforeRender = () => trace.geometry.setDrawRange(pre.visible ? ((trace.geometry.userData.body as number) ?? 0) : 0, Infinity); trace.onAfterRender = () => trace.geometry.setDrawRange(0, Infinity); }
    this.hangProbe = () => probe(!!m.ghost, this.mat.kit, m.geometry, this.skel, this.root, bound); this.hangProbe();
    // Tuscherand: auf Niedrig als Hülle; zeichnet die Nachbearbeitung Konturen aus der Tiefe, erscheint die Hülle nur für farbige Umrisse (Elite, Zustände, Geister)
    const always = q.outline !== 'depth' || !!m.ghost || !!m.rim, line = u.uLine.value; if (m.pelt) u.uPelt.value.set(m.pelt);
    this.mesh.onBeforeRender = (_r, _s, cam, _g) => { this.drawn = this.frame; this.shown = true; const e = cam.matrixWorld.elements; camDir.set(e[8]!, e[9]!, e[10]!).normalize(); if (m.far || m.mist) seeFrom(cam); const g = _g; g.setDrawRange(0, always || line.w > 0.03 ? Infinity : ((g.userData.body as number | undefined) ?? Infinity)); }; this.mesh.onAfterRender = (_r, _s, _c, g) => g.setDrawRange(0, Infinity);
    this.gait = { ...GAIT, ...m.gait, ...gaitOf(m.key) }; this.body = new BodyDynamics(bodyOf(m.key)); this.legW.set(1); this.upW.set(1); this.restW.set(1); this.stillW.set(1); this.opts = { handR: 'grip', handL: 'grip', grip2: -0.2, toeOut: 0.16, wide: 0.02, digi: false, hover: 0, reach: m.tip && !this.quad ? Math.max(0, m.tip[2]) : 0, ...(m.key.startsWith('film_') ? { tuck: true } : { bulk: bulkOf(m) }), empty: emptyHands(m), ...m.opts }; this.S.stake = this.opts.stake ?? 0; this.hung = hanging(m); this.lengthen();
    this.stance = this.quad ? quadStance(m.key, m.stance) : stancePose(m.style, m.key, m.stance); this.P.set(this.stance); this.A.set(this.stance); this.B.set(this.stance); const over = (k: Parameters<typeof poseOf>[0] | undefined) => { if (!k || this.quad || m.moves || m.stance?.R) return null; const p = poseOf(k, this.stance); for (let i = 0; i < C.N; i++) p[i]! -= this.stance[i]!; return p; }; this.carry = over(m.carry ?? CARRY[m.style]); this.wound = over(HURT[m.style]); this.stirs = stirsFor(m); this.folk = m.key.startsWith('npc_'); this.ease = over(RELAXED[m.style]); this.stand(); this.status = new StatusVisuals(this);
  }
  /** Leute halten ihre Waffen vom eigenen Körper frei; Gegner und Bosse haben eigens geschriebene Bewegungen, deren Treffer sitzen müssen */
  /** Eigene Waffen sind länger, als die Grundform nennt: Die Spitze zählt aus dem Netz */
  private lengthen() { const t = this.model.tip, E = this.opts.bulk?.ends.R; if (!E || !this.opts.bulk!.folk || !t || t[2] <= 0.2) return; let far = t[2]; for (let i = 2; i < E.length; i += 3) far = Math.max(far, E[i]!); this.opts.reach = far; }
  /** Alles, was an den Maßen des Skeletts hängt: Beinlänge, Füße, Ketten */
  private stand() {
    const m = this.model, rig = m.rig; this.LL = this.quad ? m.quad!.spec.back[0] + m.quad!.spec.back[1] + m.quad!.spec.back[2] : rig.body.legU + rig.body.legL;
    if (this.quad) { const L = this.LL, r = rig.pos, at = [Q4.FL, Q4.FR, Q4.BL, Q4.BR]; this.feet = new Feet(QUAD_FEET, at.map((b) => r[b * 3]! / L), at.map((b, i) => (r[b * 3 + 2]! + (i < 2 ? 0.02 : 0.02 * L)) / L), false); } else if (!this.opts.hover) { const o = this.opts, L = this.LL, r = rig.pos; this.feet = new Feet([C.fR, C.fL], [r[B.footR * 3]! / L - o.wide, r[B.footL * 3]! / L + o.wide], [r[B.footR * 3 + 2]! / L, r[B.footL * 3 + 2]! / L], true); this.feet.ball = (r[B.toeR * 3 + 2]! - r[B.footR * 3 + 2]!) / L; this.feet.hub = clamp(0.75 / L, 1, 1.9); if (o.skirt) this.feet.twist = 0.15; } this.chains = new ChainSim(this.S, wornChains(rig, m.solid ?? m.geometry), [...(m.capsules ?? (this.quad ? [{ a: 0, b: 2, r: 0.2 }] : bipedCaps(rig))), ...(this.opts.bulk?.folk && this.opts.bulk.tail > LONG_TAIL ? [{ a: B.wpnR, b: B.wpnR, r: 0, tail: this.opts.bulk.tail }] : [])], !!this.opts.bulk?.folk); this.chains.wind = m.wind ?? 1; if (this.feet) this.feet.steps = !!this.opts.bulk?.folk;
  }
  /** Stoff nur dieser Figur, gesetzt vom Debugging-Modus */ cloth: ClothRule | null = null;
  /** Hängendes, das am Boden liegen bleibt */ private hung: readonly Hanging[] = [];
  /** Netz, mit dem die Figur zuletzt gebaut oder nachgezogen wurde */ private shape: THREE.BufferGeometry;
  /** Das Modell hat seine Netze getauscht, weil seine Datei erst jetzt kam (figures/index.ts, `refresh`) */
  private reshape() {
    const m = this.model; this.unmix(); this.shape = this.mesh.geometry = m.geometry; this.stage = 1; this.S = new BoneState(m.rig); this.S.stake = this.opts.stake ?? 0; this._xc = undefined; this.feet = null; if (this.opts.bulk) this.opts.bulk = bulkOf(m); this.opts.empty = emptyHands(m); this.hung = hanging(m); this.lengthen(); this.stand(); // das neue Modell kann andere Körpermaße haben
    if (this.pre) this.pre.geometry = this.trace!.geometry = m.geometry;
    if (this.shadow) this.shadow.geometry = shadowGeometry(m.solid ?? m.geometry, m.height);
  }
  /** Aktualisierung ohne Simulation (Menü, NPC). */
  tick(dt: number, a?: Partial<Actor>) { this.update({ ...IDLE_ACTOR, ...a } as Actor, dt, null); }
  update(a: Actor, dt: number, s: GameSession | null) {
    if (this.shape !== this.model.geometry) this.reshape();
    if ((a.tint ?? 0) !== this.tinted) wearTint(this.mat.u, a.defId, (this.tinted = a.tint ?? 0), this.cloak);
    dt = Math.min(dt, 0.1); this.root.scale.setScalar((a.scale || 1) * (this.model.size ?? 1)); this.time += dt; this.acc += dt; this.frame++;
    const far = lodDistance(a, s), skip = far > 30 || (this.drawn >= 0 && this.frame - this.drawn > 12) ? 4 : far > 20 || (far > lodNear && !a.boss && !a.midboss && a.kind !== 'player' && dt < 0.0115) ? 2 : 1; /* bei 120 Bildern genügen der hinteren Reihe 60 */ if (this.shadow) this.shadow.castShadow = far < this.shadowFar && this.mat.u.uDissolve.value < 0.35; if (this.model.mist) this.fade(this.model.mist); if (this.model.far) this.restage(far, a.kind === 'player' || !!a.boss || !!a.midboss || !!this.model.shadeless); this.near = far; this.effects(a, dt, s); if (this.twin) this.mix(dt); if (skip > 1 && this.frame % skip) return; dt = this.acc; this.acc = 0;
    if (this.phase !== this.wasPhase) { this.phaseT = this.wasPhase ? 0 : 99; this.wasPhase = this.phase; } else this.phaseT += dt;
    this.motion(a, dt); this.animate(a, dt, s); const S = this.S, m = this.model;
    if (this.quad) solveQuad(S, this.P, m.quad!); else { S.dt = dt; { const P = this.P, r = C.root; S.floor = Math.abs(P[r + 1]!) + Math.abs(P[r + 2]!) < 0.2 && Math.abs(P[r + 3]!) < 0.05; } S.exact = this.clip?.phased ? smoothstep((this.u - 0.7) / 0.2) * (1 - smoothstep((this.u - 1.36) / 0.3)) : 0; if (this.clipName === 'dodge') tuckFeet(S, this.P, this.LL); if (this.feet) settleHips(S, this.P, m.rig.body, this.opts, this.sag, dt); solveBiped(S, this.P, m.rig.body, this.opts); }
    for (const i of this.stiff) S.follow(i); // Zusatzknochen starr; Ketten setzen ihre Knochen danach selbst
    if (this.feet && !this.quad) this.shoulder(S, dt);
    if (m.extra) { const c = this.context(a, dt, s), ry = this.root.rotation.y, cs = cos(ry), sn = sin(ry); c.view.set(camDir.x * cs - camDir.z * sn, camDir.y, camDir.x * sn + camDir.z * cs); m.extra(c); }
    applyRoot(S, this.P, this.LL, S.n); if (this.quad) layLegs(S, this.P, m.quad!); else { clearFloor(S, this.P, this.LL / 0.89); this.lie(a, dt); } if (this.opts.reach) groundWeapon(S, this.opts.reach, this.opts.bulk?.tail, this.flat(a) || a.downed || this.opts.bulk?.folk ? this.opts.bulk?.wide : 0, !this.quad && !!this.opts.bulk, !!this.opts.bulk?.folk); if (!this.quad && this.opts.bulk) layHands(S, m.rig.body, this.opts.bulk, this.LL / 0.89, this.flat(a) || a.downed || !this.clip?.phased, this.flat(a)); if (this.hung.length) layHanging(S, this.hung); this.root.updateWorldMatrix(true, false); this.chains.tune = this.cloth ?? clothOf(m.key) ?? PLAIN; this.chains.view(sizeAt(AT.setFromMatrixPosition(this.root.matrixWorld), this.root.scale.x)); this.chains.step(this.root.matrixWorld, dt, this.root.scale.x); for (const i of this.onChain) { const k = S.s[i]!; S.follow(i); S.s[i] = k; } S.toMatrices(this.skel.boneMatrices as Float32Array); this.skel.touch();
  }
  /** Schläft (Ablauf `sleepers`): liegt von Anfang an in der Endhaltung des Sturzes und atmet. Die Simulation meldet dafür `downed`, ohne dass der Gegner gestürzt ist */ private asleep = false; private flat(a: Actor) { return a.dead || this.asleep; }
  /** Wer tot am Boden liegt, liegt auf. Steht er wieder auf, lässt es nach. */ private lying = 0;
  private lie(a: Actor, dt: number) { const flat = this.flat(a); if (flat && !this.lying) getUp(this.S); this.lying = flat ? 1 : Math.max(0, this.lying - dt / 0.3); if (!this.lying || RIGID.has(this.model.key)) return; const tilt = Math.max(Math.abs(this.P[C.root + 1]!), Math.abs(this.P[C.root + 2]!)); layDown(this.S, skinOf(this.model), this.opts.bulk, this.lying * smoothstep((tilt - 0.8) / 0.6), this.LL / 0.89); }
  /** 0..1: weiches Erscheinen und Verschwinden, gesetzt von der Bühne */ presence = 1; /** wurde seit dem letzten Zurücksetzen gezeichnet */ shown = true;
  /** Nach einer Pause außerhalb des Bildes: Der Weg seither war kein Schritt. */ rest() { this.last.x = NaN; this.acc = 0; }
  /** Zusatzknochen ohne eigene Kette, dazu jene, an denen ein solcher hängt */ private stiff: number[]; /** Zusatzknochen an einer Kette: Sie folgen erst, wenn die Kette liegt */ private onChain: number[];
  /** Bilder in Folge auf der Nahstufe. In den ersten einer Karte steht die Kamera noch nicht, dafür lohnt kein Hochladen */ private nearFor = 0;
  /** Der Held ist nah: Gleich kann die Kamera heranfahren. `now`: Sie fährt schon; dann trägt die Figur ihr feinstes Netz, solange das gemeldet wird, auch wenn sie noch klein im Bild steht. So liegt der Wechsel vor der Fahrt und nicht mitten darin. Liefert, ob das Netz steht. */
  /** Kommt gleich ins Bild (Filmschnitt): rechnet sofort wieder jedes Bild, sonst stünde die Figur nach dem Schnitt bis zu drei Bilder in der alten Haltung */ awake() { if (this.drawn >= 0) this.drawn = this.frame; }
  prepare(now = false): boolean { this.model.finer?.(now); if (now) this.closeBy = this.frame; return closeReady(this.model); }
  private closeBy = -9;
  private stage: Stage = 1;
  /** Netz nach der Größe im Bild; ehe das erste Bild steht, nach dem Abstand */
  private restage(far: number, chief: boolean) {
    const m = this.model, crowded = !chief && lodNear < FAR && far > lodNear - (this.stage === 2 ? 1 : 0), size = sizeAt(AT.setFromMatrixPosition(this.root.matrixWorld), this.root.scale.x); /* Ort in der Welt: Bewohner und Kater hängen an einem eigenen Rahmen, ihre Lage darin ist immer null */
    const want = this.frame - this.closeBy < 3 && closeReady(m) ? 0 : size && m.limits ? pickStage(this.stage, size, m.limits, crowded, figureView.dense) : crowded || far > FAR - (this.stage === 2 ? 1 : 0) ? 2 : 1, g = this.lent ?? (want === 2 ? m.far! : want === 0 ? m.close ?? m.solid ?? m.geometry : m.geometry), u = this.mat.u; if (want === 0) m.finer?.(++this.nearFor > 15); else this.nearFor = 0;
    if (g !== this.mesh.geometry && this.drawn >= 0 && !rest.off && !sent.has(g)) { /* erst nebenher auspacken lassen: Der erste Zug auf ein gepacktes Netz hielt das Bild 10 bis 20 ms an. Bis dahin bleibt das bisherige */ if (asleep(g)) { wake([g]); return; } sent.add(g); g.addEventListener('dispose', unsent); }
    if (g !== this.mesh.geometry && !m.ghost && this.mesh.visible && this.drawn >= 0 && this.frame - this.drawn <= 2 && u.uDissolve.value === 0 && (this.twin || u.uFade.value >= 1)) { // im Bild: weich hinüber, einer nach dem anderen
      if (this.twin || !(this.twin = takeTwin(this, this.mesh.geometry, this.mesh, this.mat.kit, this.skel, this.root))) return;
    } this.stage = want; this.mesh.geometry = g;
  }
  /** Geister: in der Spielansicht das gröbere Netz, in allen drei Durchgängen dasselbe. Steht ein fremdes Netz darin (Inhaltspaket), bleibt es */
  private fade(mist: THREE.BufferGeometry) {
    const m = this.model, size = sizeAt(AT.setFromMatrixPosition(this.root.matrixWorld), this.root.scale.x); if (!size) return; this.stage = pickStage(this.stage, size, VEIL, false, 1); const g = this.stage === 2 ? mist : m.geometry; if (g === this.mesh.geometry || (this.mesh.geometry !== mist && this.mesh.geometry !== m.geometry)) return;
    if (this.drawn >= 0 && asleep(g)) { wake([g]); return; } this.mesh.geometry = g; if (this.pre) this.pre.geometry = this.trace!.geometry = g;
  }
  /** Netz, das die Bühne dieser Figur vorgibt (hintere Reihe zu dritt und zu viert, Besucher der Zuflucht); null = nach der Größe im Bild. Gewechselt wird in `restage`: Setzte die Bühne es selbst, wollte die Figur in jedem Bild zurück und zeichnete dauernd zwei Netze ineinander. */
  lend(g: THREE.BufferGeometry | null) { this.lent = g; if (g && this.drawn < 0) this.mesh.geometry = g; }
  private lent: THREE.BufferGeometry | null = null;
  /** trägt beim Netzwechsel noch das alte Netz, siehe core/blend.ts */ private twin: Twin | null = null;
  private mix(dt: number) { const w = this.twin!, u = this.mat.u; if (w.by === this && this.mesh.visible && u.uDissolve.value === 0 && u.uFade.value >= 1 && mixTwin(w, this.mat, dt)) { this.mat.cut(true); return; } this.unmix(); }
  private unmix() { if (this.twin) freeTwin(this.twin, this); this.twin = null; }
  /** Lage für figureneigene Bewegung */
  private context(a: Actor, dt: number, s: GameSession | null): ExtraCtx { const c = this.xc; c.who = a; c.root = this.root; c.t = this.time; c.dt = dt; c.lag = this.body.lag; c.speed = clamp01(this.pacing.x); c.phase = this.phase; c.clip = this.clip ? this.clipName : ''; c.u = this.clip?.back ? this.clip.back(this.u) : this.u; c.act = a.action?.id ?? ''; c.at = a.action?.t ?? 0; c.pt = this.phaseT; c.clock = s?.state.time ?? this.time; this.ward = a.shield > 0 ? Math.max(this.ward, a.shield) : 0; c.shield = this.ward > 0 && !a.dead ? a.shield / this.ward : 0; c.lit = hasStatus(a, 'sunstruck'); c.sig = s && this.model.sense ? this.model.sense(a, s) : Infinity; c.idle = this.gesture && this.model.rest ? this.model.rest.indexOf(this.lastGesture!) : -1; c.it = c.idle < 0 ? 0 : this.gestT; return c; }
  /** Tempo für Lebenszeichen und Zusatzteile (0..1), träge: Bei einer Umkehr steht die Figur nur ein Bild lang, da darf kein Ruhespiel aufblitzen */ private pacing = new Spring();
  private get xc(): ExtraCtx { return (this._xc ??= { S: this.S, P: this.P, t: 0, dt: 0, lag: 0, speed: 0, phase: 1, clip: '', u: 0, rig: this.model.rig, act: '', at: 0, pt: 99, clock: 0, sig: 0, idle: -1, it: 0, view: new THREE.Vector3(0, 0.82, 0.57) }); }
  private pre: THREE.SkinnedMesh | null = null; private trace: THREE.SkinnedMesh | null = null; private casts = false; /** Schattennetz; gleiche fasst core/herd.ts zusammen */ shadow: THREE.SkinnedMesh | null = null; private shadowFar = 30; private _xc?: ExtraCtx; private u = 0; private phaseT = 99; private wasPhase = 0;

  /** tatsächliche Geschwindigkeit und Drehrate aus der Bewegung der Wurzel */
  private motion(a: Actor, dt: number) {
    const p = this.root.position, yaw = this.root.rotation.y, sc = this.root.scale.x; if (Number.isNaN(this.last.x) || this.last.distanceToSquared(p) > 9) { this.last.copy(p); this.lastYaw = yaw; this.chains.reset(); this.feet?.reset(); this.body.reset(); this.course.reset(); this.S.edgeR.reset(); this.S.edgeL.reset(); this.S.gripR.reset(); this.S.gripL.reset(); this.S.gripW.reset(); this.S.reachR.reset(); this.S.reachL.reset(); this.S.elbowR.reset(); this.S.palmR.reset(); this.S.palmL.reset(); this.S.elbowL.reset(); this.vx = this.vz = 0; this.pacing.set(0); }
    // Im Eis steht die Haltung still und mit ihr das gemerkte Tempo: Fiele es weiter, rissen Arme und Beine beim Auftauen in einem Bild in den Stand
    if (!a.dead && hasStatus(a, 'freeze')) { this.last.copy(p); this.lastYaw = yaw; this.mx = this.mz = this.turn = 0; return; }
    const dx = (p.x - this.last.x) / sc, dz = (p.z - this.last.z) / sc, c = cos(yaw), si = sin(yaw); this.mx = dx * c - dz * si; this.mz = dx * si + dz * c; this.turn = angleDiff(this.lastYaw, yaw);
    if (dt > 1e-4) { const wx = dx / dt, wz = dz / dt; if (wx * wx + wz * wz < 400) { const k = 1 - decay(34 * dt); this.vx += (wx - this.vx) * k; this.vz += (wz - this.vz) * k; } /* im Trefferstopp läuft die Zeit langsamer als der Weg: altes Tempo behalten */ }
    this.pacing.step(clamp01(Math.sqrt(this.vx * this.vx + this.vz * this.vz) / 5), 20, 1, dt);
    this.last.copy(p); this.lastYaw = yaw; if (p.y < 0.02 && this.high > 0.25) this.body.land(Math.min(1.4, this.high)); this.high = p.y < 0.02 ? 0 : Math.max(this.high, p.y);
    this.faced = yaw - this.turn + this.body.lag; if (a.anim.clip === 'dodge' && !a.dead) this.evade(a, yaw); else if (this.body.hold) this.body.free();
    const x = a.action, w = x && x.windup > 0 && x.t < x.windup ? x.windup - x.t : 0; this.body.move(this.vx, this.vz, yaw, this.turn, dt, w ? Math.max(0.03, w) : x && x.id !== 'dodge' && x.phase === 'active' ? 0.05 : 0);
  }
  /** Ausweichen: Richtung gegen den Leib, bestimmt am Ziel der Drehung und nicht daran, wie weit sie in diesem Bild schon ist; bis dahin wächst auch die Gegendrehung des Leibs nur mit */
  private flee: Side = 'front'; private keep = 0;
  private evade(a: Actor, yaw: number) {
    const to = a.action?.id === 'dodge' ? a.action.aim : a.facing;
    if (a.anim.seq !== this.seq) { const h = angleDiff(to, this.faced), b = Math.abs(h); this.flee = b < 0.8 ? 'front' : b > 2.25 ? 'back' : h > 0 ? 'right' : 'left'; this.keep = b < 0.8 ? 0 : b > 2.25 ? (h < 0 ? -Math.PI : Math.PI) : Math.sign(h) * Math.PI * 0.5; }
    let hold = this.keep; if (hold) { hold += angleDiff(yaw, to); if (Math.abs(hold - this.body.lag) > Math.PI) hold -= Math.sign(hold - this.body.lag) * TAU; } this.body.hold = hold;
  }
  /** Becken über den tragenden Füßen */ private over = new Spring(); private past = new Spring();
  /** Ganzkörperclip: Trägheit des Leibs nur gedämpft, weich ein- und ausgeblendet */ private wholeW = new Spring();
  private away = false; private high = 0; /** Ausdauer im letzten Bild */ private wind = 0; /** letztes Bild, in dem die Figur im Blick war; außerhalb rechnet sie nur jedes vierte */ private drawn = -1;
  private inserted = false; private other = false; private resumed = false;
  private play(name: AnimClip, a: Actor, resume = false) {
    const m = this.model, mv = a.dead || a.downed ? undefined : m.moves ?? signatureOf(m.key), x = a.action, id = x?.id ?? '';
    // Eigene Bewegung der Aktion; ein eingeschobener Clip (Hammerschlag mitten im Schmieden) erkennt sich an seiner abweichenden Dauer
    let own: Clip | null = null; this.inserted = false; this.resumed = resume; const move = (n: string) => { /* `kennung@2`: eigene Fassung ab der zweiten Kampfphase */ for (let p = this.phase; p > 1; p--) { const l = `${n}@${p}`; if (mv![l]) return this.pick('#' + l, fan(suited(mv![l]!, m.style))); } return mv![n] ? this.pick('#' + n, fan(suited(mv![n]!, m.style))) : null; };
    if (mv && x) { const main = resume || Math.abs((a.anim.dur || 0) - x.windup - x.active - x.recover) < 0.06; if (!main) this.inserted = !!(own = move(`${id}:${name}`)); else { if (mv[id + '~']) this.other = !this.other; own = move(this.other && mv[id + '~'] ? id + '~' : id); } }
    const next = own ?? (this.varied(name, a) ?? (this.quad ? quadClip(name, m.key, m.stance) : getClip(m.style, name, m.key, m.stance))); if (!next && !this.clip) { this.clipName = name; return; }
    if (!next && this.clip?.settle) this.body.land(this.clip.settle);
    this.clip = next; this.clipName = name; this.animT = resume && x ? x.t : a.anim.t; this.cut = next ? next.blend * (next.strike || next.phased ? 1.15 : 1.3) : m.moves ? 0.42 : 0.36; const w = x && next?.phased ? x.windup : 0; if (w > 0 && !resume) this.cut = Math.min(Math.max(this.cut, 0.16), w * 0.8);
  }
  /** Wählt unter den Fassungen eines Clips: nie dieselbe zweimal, bei Schlägen möglichst die, deren Ausholen der jetzigen Hand am nächsten liegt */
  private varied(name: AnimClip, a: Actor): Clip | null {
    const m = this.model, own = m.clips?.[name]; if (own) return this.pick(name, fan(own, this.struck)); let side: Side = this.struck;
    if (name === 'dodge') side = this.flee;
    const all = this.quad ? quadVariants(name, side) : variants(m.style, name, side, nameOf(m.key)), list = name === 'stun' && this.opts.empty && !this.opts.empty.L ? all.slice(0, 1).map(laden) : all, fit = name === 'stun' && this.opts.skirt ? list.map(wide) : list; /* nur eine freie Hand greift sich an den Kopf */ return fit.length ? this.pick(name, fit) : null;
  }
  private pick(key: string, list: readonly Move[]): Clip {
    const last = this.lastOf.get(key); let best = list[0]!, low = Infinity; const A = this.A;
    if (list.length > 1) for (const v of list) { let c = Math.random() * 0.9 + (v === last ? 9 : 0); if (v.o?.strike) { const k = v.k.find((q) => q.u > 0.6 && q.R)?.R; if (k) c += Math.hypot(k[0] - A[C.R]!, k[1] - A[C.R + 1]!, k[2] - A[C.R + 2]!) * 0.7; } if (c < low) { low = c; best = v; } }
    this.lastOf.set(key, best); return bakeMove(best, this.stance, this.quad);
  }
  private lastOf = new Map<string, Move>(); /** Seite des letzten Treffers */ private struck: Side = 'front'; /** Blick des Leibs im letzten Bild */ private faced = 0;
  /** Clipzeit zur Laufzeit t der Bewegung; < 0, wenn sie vorbei ist */
  private clock(c: Clip, a: Actor, t: number): number {
    const x = a.action;
    if (c.phased) {
      let w: number, ac: number, re: number; const d = a.anim.dur || 0.8; if (x && (this.inserted || !c.strike || x.t - a.anim.t < 0.06 || Math.abs(d - x.windup - x.active - x.recover) < 0.06)) { w = x.windup; ac = x.active; re = x.recover; if (a.anim.t >= w && t < w) t = w; } else { if (!x && t > d) return -1; w = d * 0.34; ac = d * 0.2; re = d * 0.46; } // ein Schlag mitten in einer Aktion läuft nach eigener Dauer
      return Math.min(3, c.sustain ? sustainU(t, w, ac, re, c.swing, c.follow) : c.strike ? strikeU(t, w, ac, re, c.swing, c.follow) : phaseU(t, w, ac, re));
    }
    const u = t / (c.fix ? c.dur : a.anim.dur || c.dur); return c.loop ? u % 1 : u > 1 && !c.hold && a.anim.clip === this.clipName && !x ? -1 : Math.min(1, u);
  }
  /** Pose des Clips zur Clipzeit u */
  private pose(c: Clip, u: number, a: Actor, out: Float32Array) {
    const loose = VARIED.has(this.clipName), odd = (a.id * 7) % 5; if (loose && !c.loop) u = Math.pow(u, 0.86 + odd * 0.07); sampleClip(c, u, out); if (loose && odd % 2) for (const o of SIDEWAYS) out[o] = 2 * this.stance[o]! - out[o]!; /* Gruppen taumeln nicht im Gleichschritt */ c.add?.(out, this.animT, c.back ? c.back(u) : u); return u;
  }
  private animate(a: Actor, dt: number, s: GameSession | null) {
    const sleep = !a.dead && !a.downed && a.anim.clip === 'downed', name: AnimClip = a.dead || sleep ? 'death' : a.downed ? 'downed' : a.anim.clip, frozen = hasStatus(a, 'freeze'); if (frozen && !a.dead) return;
    if (a.anim.seq !== this.seq || name !== this.clipName) { this.seq = a.anim.seq; if (this.asleep && a.dead) { /* stirbt im Liegen: bleibt liegen */ } else { this.play(name, a); this.asleep = sleep; if (sleep) { this.animT = LAIN; if (this.drawn < 0) this.cut = 0; } } }
    // kurz vor dem Auslösen übernimmt wieder die Bewegung der Aktion selbst
    if (this.inserted && a.action && a.action.t > a.action.windup - 0.45) this.play(name, a, true);
    const goal = this.asleep ? LAIN : this.clip && !this.inserted && this.resumed ? a.action?.t ?? a.anim.t : a.anim.t; this.animT += dt; const err = goal - this.animT; if (Math.abs(err) > 0.6) this.animT = goal; else this.animT += clamp(err * (1 - decay(17.26 * dt)), -dt, 0.8 * dt); // nach einem Trefferstopp holt sie zügig auf, ohne zu springen
    // Clip: neue Bewegung sofort, der Versatz der alten klingt darüber aus
    const T = this.K, B0 = this.body; let c = this.clip, u = -1, was = this.u; if (c && (u = this.clock(c, a, this.animT)) < 0) { this.clip = c = null; this.cut = 0.36; } // ausgelaufen: zurück in die Haltung
    const quiet = !c && this.resting && this.cut <= 0; if (c) this.u = this.pose(c, u, a, T); else { if (!quiet) T.set(this.stance); this.u = 0; }
    let since = dt; if (this.cut > 0) { since = 0; // im ersten Bild gilt genau die fortgeschriebene alte Pose
      const N = this.N, h = 1 / 960, v2 = c ? this.clock(c, a, this.animT + h) : -1; if (c && v2 >= 0) { this.pose(c, v2, a, N); for (let i = 0; i < C.N; i++) N[i] = (N[i]! - T[i]!) / h; } else N.fill(0);
      const A = this.A, B = this.B, V = this.V, r = this.gap > 1e-5 ? 1 / this.gap : 0; for (let i = 0; i < C.N; i++) V[i] = (A[i]! - B[i]!) * r; this.inertia.start(A, V, T, N, this.cut, dt); if (this.feet) { this.inertia.release(this.quad ? FEET4 : FEET); this.feet.cut = true; } this.cut = 0; was = 0;
    }
    if (c?.strike && was < CONTACT && this.u >= CONTACT) B0.blow(c.spin, c.heft);
    if (c || this.inertia.active) { this.inertia.apply(T, since); this.resting = false; } if (!this.resting) { const B = this.B; this.B = this.A; this.A = B; B.set(T); this.gap = dt; this.resting = !c && !this.inertia.active; if (this.resting) this.B.set(T); }
    // Beine und Oberkörper: Anteil des Gangs über dem Clip
    const P = this.P; P.set(quiet ? this.stance : T); const yaw = this.root.rotation.y + B0.lag, cs = cos(yaw), sn = sin(yaw), speed = Math.sqrt(this.vx * this.vx + this.vz * this.vz), W = this.course; W.step(this.vx, this.vz, dt); const lx = W.sx * cs - W.sz * sn, lz = W.sx * sn + W.sz * cs, hx = W.x * cs - W.z * sn, hz = W.x * sn + W.z * cs;
    const blow = !!c && c.phased && this.u > 0.9 && this.u < 2, away = name === 'dodge' && !!c && this.u > 0.7 && speed > 2.2 && off(P[C.root + 1]!) + off(P[C.root + 2]!) < 0.5, legs = clamp01(this.legW.step(!c || away ? 1 : c.fullBody || (blow && !c.run) ? 0 : clamp01((speed - 0.7) / 1.1), away ? 40 : 26, 1, dt)), up = clamp01(this.upW.step(!c ? 1 : c.fullBody ? 0 : c.loop ? 0.45 : 0.25, 16, 1, dt)), whole = !!c?.fullBody;
    if (away && !this.away && this.feet && !this.quad) this.loco.enter(this.feet, hx, hz); this.away = away; // wer noch in Fahrt ist, kommt aus der Rolle ins Laufen, statt auf stehenden Füßen auszugleiten
    if (this.quad) this.gait4.apply(P, this.model.quad!, this.feet!, this.LL, speed, lx, lz, hx, hz, dt, up, legs);
    else if (this.feet) { this.loco.hurt = this.body.tired * 0.5; const I = this.pace; I.LL = this.LL; I.v = speed; I.lx = lx; I.lz = lz; I.hx = hx; I.hz = hz; I.wx = W.x; I.wz = W.z; I.dt = dt; I.upper = up; I.legs = legs; this.loco.walk(P, this.role ? this.role.stride(this.gait) : this.gait, this.feet, I); }
    else { const k = clamp01(this.pacing.x * 1.25) * (0.25 + 0.75 * up); /* gefedert: Das rohe Tempo fällt bei einer Umkehr in einem Bild */ P[C.hipR]! += 0.34 * k * lz; P[C.hipR + 2]! -= 0.3 * k * lx; P[C.head]! -= 0.28 * k * lz; P[C.hip + 1]! += sin(this.time * 1.7) * 0.035 + sin(this.time * 0.9 + 1) * 0.02; P[C.fR + 2]! -= 0.25 * k; P[C.fL + 2]! -= 0.32 * k; }
    const still = clamp01(this.stillW.step(1 - clamp01(speed / 2), 15, 1, dt)), rest = clamp01(this.restW.step(c ? 0 : 1, 13, 1, dt)); this.mood(a, dt, s); if (rest > 0) this.settle(P, rest, still); this.act(P, dt, rest, still, speed, a, s); this.stir(P, dt, rest, still, !!c, a); B0.breathe(P, dt, rest, still, this.root.scale.x, a.dead);
    this.aim(a, dt, P, !!c, s); const free = 1 - 0.72 * clamp01(this.wholeW.step(whole ? 1 : 0, 22, 1, dt)); B0.apply(P, dt, free, free); if (this.quad) { const b = soft(B0.lead, -1.2, 1.2); P[C.spine + 1]! -= b * 0.24; P[C.chest + 1]! -= b * 0.2; } // Vierbeiner biegen sich in die Wendung
    { const r = this.S.rest[this.quad ? 1 : 0]!, rx = this.quad ? 0 : r.x / this.LL, rz = r.z / this.LL, x = P[C.hip]! + rx, z = P[C.hip + 2]! + rz, sl = sin(B0.lag), cl = cos(B0.lag); P[C.hip] = x * cl + z * sl - rx; P[C.hip + 2] = z * cl - x * sl - rz; } // der Leib hängt der Drehung um die Achse der Figur nach, nicht um seine eigene Mitte
    if (this.feet) {
      const L = this.LL, F = this.feet, loose = this.flat(a) || this.high > 0 || off(P[C.root]!) * 0.4 + off(P[C.root + 1]!) + off(P[C.root + 2]!) > 0.35, gy = P[C.root]!, dy = gy - this.pivot, cy = gy ? Math.cos(gy) : 1, sy = gy ? Math.sin(gy) : 0; F.spin = dt > 0 ? (dy / dt) * 0.25 : 0; this.pivot = gy; F.mx = (this.mx * cy - this.mz * sy) / L; F.mz = (this.mx * sy + this.mz * cy) / L; F.turn = this.turn + (Math.abs(dy) < 1 ? dy : 0); F.lag = B0.lag; F.gait = this.quad ? this.gait4.legs : this.loco.legs; F.slack = c && !c.loop ? 0.2 : still > 0.98 ? 0.09 : 0.14; F.bx = clamp(-B0.fx * 0.03, -0.2, 0.2); F.bz = clamp(-B0.fz * 0.03, -0.2, 0.26); F.step(P, dt, loose, this.clipName === 'dodge');
      P[C.hip]! += this.over.step(F.cx * 0.15 - F.shift * 0.03, 26, 1, dt); P[C.hip + 2]! += this.past.step(F.cz * 0.15, 26, 1, dt); // gefedert: Welcher Fuß trägt, wechselt von Bild zu Bild
    }
    if (this.model.life) this.enliven(a, dt, s, P, since === 0 || !!c !== this.busy); this.busy = !!c;
  }
  /** Lebenszeichen über der Pose. Viele ruhen, solange ein Clip läuft: Was sie eben noch beitrugen, klingt dann aus, statt in einem Bild zu verschwinden */
  private busy = false; private lifeWas = newPose(); private lifeRest = newPose(); private lifeOn = 0;
  private enliven(a: Actor, dt: number, s: GameSession | null, P: Pose, turn: boolean) {
    const before = this.V, was = this.lifeWas, rest = this.lifeRest; before.set(P); this.model.life!(this.context(a, dt, s)); const e = decay(11 * dt);
    if (turn) { for (let i = 0; i < C.N; i++) rest[i] = was[i]! - (P[i]! - before[i]!); this.lifeOn = 0.5; }
    if (this.lifeOn > 0) { this.lifeOn -= dt; const k = this.lifeOn > 0 ? e : 0; for (let i = 0; i < C.N; i++) P[i]! += rest[i]! *= k; } for (let i = 0; i < C.N; i++) was[i] = P[i]! - before[i]!;
  }
  /** Kampfbereitschaft und Erschöpfung */
  private mood(a: Actor, dt: number, s: GameSession | null) {
    if (a.action && a.action.id !== 'interact') this.fought = this.time; const foe = a.team === 'foes', heat = this.time - this.fought < 3.5 || (foe ? !!a.intent?.targetId : (s?.state.mood.danger ?? 0) > 0.05), max = a.stats?.maxHp ?? 0; this.calm = this.atEase || (!!s && !foe);
    this.body.mood(heat ? 1 : 0, max > 0 && !a.boss && !a.dead ? clamp01((0.32 - a.hp / max) * 6) : 0, dt);
  }
  /** Schützling, Befreiter oder Träger: Haltung nach der Lage (folk.ts) */ private role: Folk | null = null;
  private act(P: Pose, dt: number, rest: number, still: number, speed: number, a: Actor, s: GameSession | null) {
    if (this.quad || !this.feet) return; if (!this.role) { if (!Folk.wants(a, s, nameOf(this.model.key))) return; this.role = new Folk(this.stance, this.model.style, nameOf(this.model.key), (k, d) => this.emote(k, d), this.held()); }
    this.role.apply(P, dt, rest, still, speed, a, s); if (!this.role.busy && !Folk.wants(a, s, nameOf(this.model.key))) this.role = null;
  }
  private fought = -9; /** Clipebene steht in der Haltung, nichts zu tun */ private resting = false; private calm = false; private gesture: Clip | null = null; private gestT = 0; private gestW = new Spring(); private gestAt = this.time + 5 + Math.random() * 6; private lastGesture: Move | null = null; private carry: Pose | null; private ease: Pose | null; private G = newPose();
  /** Ohne laufenden Clip: Waffe im Lauf tragen, in Ruhe senken, ab und zu eine Geste */
  private settle(P: Pose, rest: number, still: number) {
    const st = this.stance, B0 = this.body, run = rest * this.loco.w * (0.25 + 0.75 * this.loco.run); if (this.carry && run > 0.001) for (let i = C.R; i < C.fR; i++) P[i]! += this.carry[i]! * run;
    const ease = this.ease && this.calm ? rest * still * (1 - B0.alert) : 0; if (ease > 0.001) for (let i = 0; i < C.two; i++) P[i]! += this.ease![i]! * ease;
    const hurt = B0.tired * rest * (1 - 0.6 * run), H = this.wound; if (H && hurt > 0.01) for (let i = C.L; i < C.fR; i++) P[i]! += H[i]! * hurt; // hält sich die Seite
    this.eased = ease;
  }
  /** Ruhegesten für den Film anstelle der eigenen (gleiche Nummern, null = entfällt); ohne Angabe alle */ rests: readonly (Move | null)[] | null = null; /** Steht im Film unter Freunden: Die Waffe ist gesenkt wie in der Zuflucht */ atEase = false; private eased = 0; /** Haltung eines Verletzten */ private wound: Pose | null = null; private stirs: Stirs;
  /** laufende Geste: Ruhe, Gefecht, Handlung (trinken, anlegen …) oder Gespräch */ private kind: 'calm' | 'alert' | 'act' | 'talk' = 'calm'; private stirAt = 0; private wish: { m: Move; at: number; act: Act } | null = null;
  /** Handlung außerhalb des Kampfs, in `delay` Sekunden; verfällt, wenn die Figur bis dahin nicht dazu kommt */
  /** Blickrichtung im Gespräch (Welt), null = frei */ face(dir: number | null) { this.gaze = dir; } private gaze: number | null = null;
  soften(lamp: number, hatch: number) { this.mat.u.uLamp.value = lamp; const e = this.mat.material.userData.engrave as { uEngHatch?: THREE.IUniform<number> } | undefined; if (e?.uEngHatch) e.uEngHatch.value = hatch; }
  /** volle Hände */ held(): Held { const e = emptyHands(this.model), both = this.stance[C.two]! > 0.5; return { R: both || !e.R, L: both || !e.L }; }
  emote(act: Act, delay = 0) { if (this.quad || !this.feet) return; const l = actsOf(nameOf(this.model.key), this.model.style, act, this.held()); this.wish = { m: l[Math.floor(Math.random() * l.length)]!, at: this.time + delay, act }; }
  /** letzte Handlung */ private doing: Act | undefined;
  /** Zum Streicheln wandern Waffe und Schild auf den Rücken: Beide Hände sind frei */ private slung = new Spring();
  /** Was an einem Waffenknochen hängt (schwebender Kern, Splitter, Buch) */ private carried = new Map<number, number[]>(); private carriedOf: unknown;
  private riders(i: number): number[] { const r = this.model.rig; if (this.carriedOf !== r) { this.carriedOf = r; this.carried.clear(); } let l = this.carried.get(i); if (!l) { const on = new Set([i]); l = []; for (let b = 0; b < r.parent.length; b++) if (on.has(r.parent[b]!)) { on.add(b); l.push(b); } this.carried.set(i, l); } return l; }
  private shoulder(S: BoneState, dt: number) {
    const pets = !!this.gesture && this.kind === 'act' && this.doing === 'pet' && this.gestT < this.gesture.dur - 0.35, w = clamp01(this.slung.step(pets ? 1 : 0, 9, 1, dt)); if (w < 0.004) return;
    const p = S.p[B.chest]!, q = S.q[B.chest]!, k = w * w * (3 - 2 * w), style = this.model.style; for (const [i, side] of [[B.wpnR, -1], [B.wpnL, 1]] as const) {
      const board = i === B.wpnL && style === 'shield', floats = i === B.wpnL && style === 'focus', at = S.p[i]!, turn = S.q[i]!; slungP.copy(at); slungQ.copy(turn).invert();
      at.lerp((floats ? sling.set(0.34, 0.02, -0.34) : sling.set(board ? 0 : side * 0.16, board ? 0 : 0.2, board ? -0.36 : -0.27)).applyQuaternion(q).add(p), k); // Fokus, Kristall und Buch schweben derweil hinter der Schulter
      if (!floats) turn.slerp(slingQ.setFromUnitVectors(FWD, board ? BACK : slope.set(-side * 0.5, -0.86, -0.06).normalize()).premultiply(q), k);
      slungQ.premultiply(turn); for (const c of this.riders(i)) { S.p[c]!.sub(slungP).applyQuaternion(slungQ).add(at); S.q[c]!.premultiply(slungQ); }
    }
  }
  /** Meldet die begonnene Geste, damit man sie an der Figur hört */
  private announce(m: Move, kind: RiggedFigure['kind']) {
    const at = this.root.matrixWorld.elements, i = kind === 'act' ? 0 : ((kind === 'calm' && this.rests) || this.stirs[kind]).indexOf(m), shared = kind === 'act' ? 0 : this.stirs.shared[kind], own = i >= shared;
    listener.tell!({ who: nameOf(this.model.key), style: this.quad ? 'quad' : this.model.style, kind, nr: own ? i - shared : i, own, act: kind === 'act' ? this.doing : undefined, x: at[12]!, z: at[14]!, dur: this.gesture!.dur });
  }
  private start(m: Move | undefined, kind: RiggedFigure['kind']) { if (!m) return; this.lastGesture = m; this.kind = kind; this.gesture = bakeMove(m, this.stance, this.quad); this.gestT = 0; if (listener.tell) this.announce(m, kind); }
  /** Eine Geste der Liste, nie dieselbe zweimal nacheinander */
  private from(l: readonly Move[]) { const n = l.length; let m = l[Math.floor(Math.random() * n)]; if (m && m === this.lastGesture) m = l[(l.indexOf(m) + 1) % n]; return m; }
  /** Gesten zwischen den Handlungen: auftragen, was läuft, und auswählen, was als Nächstes kommt */
  private stir(P: Pose, dt: number, rest: number, still: number, busy: boolean, a: Actor) {
    const B0 = this.body, gone = this.flat(a) || a.downed, posed = !!this.role && this.role.w > 0.05, quiet = !posed && !busy && !gone && still > 0.97 && B0.alert < 0.15 && B0.tired < 0.2, fight = !posed && !busy && !gone && B0.alert > 0.6, W = this.wish, talks = this.folk && !gone && this.near < 3.8 && performance.now() < speech.until;
    if (!quiet) this.gestAt = Math.max(this.gestAt, this.time + 3.5); if (!fight) this.stirAt = Math.max(this.stirAt, this.time + (a.boss ? 0.25 : 0.7));
    if (W && this.time >= W.at) { if (this.time > W.at + 3 || gone) this.wish = null; else if (!busy && (!this.gesture || this.kind !== 'act')) { if (this.gesture) this.gestW.set(0); this.doing = W.act; this.start(W.m, 'act'); this.wish = null; } }
    else if (talks && this.kind !== 'talk' && this.gesture) this.kind = 'talk'; // was gerade läuft, geht im Gespräch auf
    else if (!this.gesture) { if (talks) { if (this.time > this.talkAt) this.start(this.from(this.stirs.talk), 'talk'); } else if (quiet && this.time > this.gestAt) this.start(this.from(this.rests ? this.rests.filter((m) => m !== null) : this.stirs.calm), 'calm'); else if (fight && this.time > this.stirAt) this.start(this.from(this.stirs.alert), 'alert'); }
    const G = this.gesture; if (!G) return; const kind = this.kind, on = !busy && !gone && (kind === 'calm' ? quiet : kind === 'alert' ? fight : kind === 'talk' ? still > 0.9 : /* wer beim Streicheln losläuft, steht auf */ this.doing !== 'pet' || this.gestT < 1.4 || still > 0.4); this.gestT += dt; const w = this.gestW.step(on ? 1 : 0, on ? 9 : 14, 1, dt), over = this.gestT >= G.dur;
    if (over || (!on && w < 0.01)) { this.gesture = null; this.gestW.set(0); this.gestAt = this.time + (this.folk ? 2.5 : 6) + Math.random() * (this.folk ? 5 : 8); this.stirAt = this.time + (a.boss ? 0.7 : a.kind === 'player' ? 3 : 1.4) + Math.random() * (a.boss ? 1.6 : 3.2); this.talkAt = this.time + 0.15 + Math.random() * 0.7; return; }
    sampleClip(G, this.gestT / G.dur, this.G); const st = this.stance, k = w * rest * (kind === 'calm' ? 1 - this.eased * 0.5 : 1), legs = k * still; for (let i = 0; i < C.N; i++) P[i]! += (this.G[i]! - st[i]!) * (i < C.spine || (i >= C.fR && i < C.two) || (i >= C.root && i < C.jaw) ? legs : k); // im Gehen nur der Oberkörper
  }
  /** Bewohner; Abstand zum eigenen Helden (m); frühester nächster Satz Gestik */ private folk = false; private near = 99; private talkAt = 0;
  /** Kopf und Oberkörper wenden sich dem Ziel zu. */
  private aim(a: Actor, dt: number, T: Float32Array, busy: boolean, s: GameSession | null) {
    let yaw = 0; if (!this.flat(a) && !a.downed) { if (a.action && a.action.id !== 'dodge') yaw = angleDiff(this.root.rotation.y, a.action.aim); else if (a.intent && (a.intent.targetId || a.kind === 'player')) { const dx = a.intent.aimX - this.root.position.x, dz = a.intent.aimZ - this.root.position.z; if (dx * dx + dz * dz > 0.25 && (a.intent.aimX || a.intent.aimZ)) yaw = angleDiff(this.root.rotation.y, Math.atan2(dx, dz)); } }
    if (!yaw && !busy && this.calm && s && !this.flat(a) && !a.downed) yaw = this.attend(a, s);
    if (this.gaze !== null) yaw = angleDiff(a.facing, this.gaze); if (Math.abs(yaw) > 2.3) yaw = 0; yaw = clamp(yaw, -1.05, 1.05); const y = this.look.step(yaw, 11, 0.85, dt); if (this.quad) { T[C.chest + 1]! += y * 0.4; T[C.head + 1]! += y * 0.3; return; } T[C.head + 1]! += y * (busy ? 0.3 : 0.6); T[C.chest + 1]! += y * 0.22; T[C.spine + 1]! += y * 0.12;
  }
  /** Ohne Gefahr: Bewohner sehen den eigenen Helden an, wenn er herantritt, Begleiter und Mitspieler werfen ihm ab und zu einen Blick zu */
  private attend(a: Actor, s: GameSession): number {
    if (a.id === s.localId || this.near > (this.folk ? 5 : 7) || this.near < 0.3) return 0; const h = sin(this.time * (this.folk ? 0.37 : 0.53) + a.x * 1.7 + a.id); if (h < (this.folk ? -0.75 : 0.35) && performance.now() > speech.until) return 0;
    const d = angleDiff(a.facing, Math.atan2(lodX - a.x, lodZ - a.z)); return Math.abs(d) > 1.9 ? 0 : d;
  }
  /** Gerichteter Ruck eines schweren Treffers; Bosse spüren ihn höchstens alle 0,25 s, sonst zittern sie im Dauerfeuer */
  jolt(dir: number, power = 1) { if (this.time - this.joltAt < 0.25) return; this.joltAt = this.time; this.blow(dir, power * 0.55); }
  /** Stoß in Weltrichtung `dir`: merkt sich die Seite für Zucken, Taumeln und Sturz */
  private blow(dir: number, power: number) { const yaw = this.root.rotation.y, d = angleDiff(yaw + this.body.lag, dir), c = cos(d); this.struck = c > 0.6 ? 'back' : c < -0.5 ? 'front' : d > 0 ? 'right' : 'left'; this.body.hit(yaw, dir, power); }
  private joltAt = -9; private ward = 0;
  /** Wohin ein leichter Treffer stößt: Rückstoß der Simulation, sonst weg vom nächsten Gegner, der gerade handelt */
  private shoved(a: Actor, s: GameSession | null): number {
    if (a.kx || a.kz) return Math.atan2(a.kx, a.kz); let best = 64, dir = this.root.rotation.y + Math.PI + (Math.random() - 0.5);
    if (s?.state) for (const o of s.state.actors) { if (o.team === a.team || o.dead || !o.action) continue; const x = a.x - o.x, z = a.z - o.z, d = x * x + z * z; if (d < best) { best = d; dir = Math.atan2(x, z); } } return dir;
  }
  /** Material: Trefferblitz, Zustände, Auflösen, Auftauchen */
  private effects(a: Actor, dt: number, s: GameSession | null) {
    const u = this.mat.u, m = this.model; u.uTime.value = this.time; const total = a.hp + a.shield; if (Number.isNaN(this.hp)) { this.hp = total; if (a.anim.clip === 'spawn' || a.action?.id === 'spawn') this.spawnT = 0; }
    if (total < this.hp - 0.01 && !a.dead) { const loss = (this.hp - total) / Math.max(1, a.stats?.maxHp ?? 100), big = clamp01(loss * 6 + 0.25); if (loss > 0.004) { this.flash = Math.max(this.flash, 0.5 + 0.5 * big); if (!a.boss && this.time - this.joltAt > 0.05) this.blow(this.shoved(a, s), 0.3 + 0.5 * big); } else if (a.boss && loss > 0) this.flash = Math.max(this.flash, 0.6); } this.hp = total;
    if (a.guarding && this.wind - a.stamina > 4) this.body.brace(clamp((this.wind - a.stamina) / 24, 0.45, 1.3)); this.wind = a.stamina; // Deckung kostet beim Abfangen Ausdauer
    this.flash = Math.max(0, this.flash - dt * 17); u.uFlash.value.set(1, 0.93, 0.86, this.flash * (a.boss ? 0.075 : 0.75)); this.phase = (a.boss ?? a.midboss)?.phase ?? 1;
    this.spawnT = Math.min(1, this.spawnT + dt / 0.8); const dieT = m.key === 'training_dummy' ? 0 : clamp01((a.deadT - (m.decay?.[0] ?? (a.boss ? 3 : 0.95))) / (m.decay?.[1] ?? (a.boss ? 3.2 : 1.35))); u.uDissolve.value = a.dead && a.kind !== 'player' ? Math.max(dieT, 0.0001) : this.spawnT < 1 ? 1 - this.spawnT : 0;
    // Helden im Schleier bleiben schemenhaft sichtbar, Gegner verschwinden ganz samt Schatten, Umriss und Hüllen
    const inv = hasStatus(a, 'invisible'), foe = a.team === 'foes', gone = inv && foe; const show = gone ? 0 : inv ? 0.32 : 1; if (this.hidden !== show) { this.hidden = damp(this.hidden, show, foe ? 16 : 9, dt); if (Math.abs(this.hidden - show) < 1e-3) this.hidden = show; } const veil = this.model.veil && a.action && !a.dead ? this.model.veil(a.action.id, this.u) : 1; const there = this.presence * clearOf(a), fade = this.hidden * veil * there; u.uFade.value = fade > 0.985 ? 1 : fade; u.uAside.value = there < 1 ? 1 : 0; const seen = fade > 0.03; this.mesh.visible = seen; if (this.shadow) this.shadow.visible = (this.hidden > 0.5 || !foe) && there > 0.4;
    if (this.trace) this.trace.visible = seen; if (this.pre) this.pre.visible = seen && u.uDissolve.value === 0 && u.uFade.value >= 1; this.mat.cut(u.uDissolve.value > 0 || u.uFade.value < 1 || !!this.twin); this.status.update(a, dt, this.time, gone);
  }
  boneWorld(i: number, out: THREE.Vector3, x = 0, y = 0, z = 0) { const S = this.S; if (x || y || z) out.set(x, y, z).multiplyScalar(S.s[i]!).applyQuaternion(S.q[i]!).add(S.p[i]!); else out.copy(S.p[i]!); return out.applyMatrix4(this.root.matrixWorld); }
  bone(name: string, out: THREE.Vector3): THREE.Vector3 | null { const i = this.model.rig.names.indexOf(name); if (i < 0) return null; this.root.updateWorldMatrix(true, false); return this.boneWorld(i, out); }
  socket(name: 'hand' | 'offhand' | 'weaponTip' | 'chest' | 'head', out: THREE.Vector3): THREE.Vector3 {
    this.root.updateWorldMatrix(true, false); const q = this.quad, m = this.model, r = m.rig, tip = m.tip; if (m.core !== undefined && (name === 'hand' || name === 'weaponTip')) return this.boneWorld(m.core, out);
    switch (name) { case 'hand': return this.boneWorld(q ? Q4.head : B.wpnR, out); case 'offhand': return this.boneWorld(q ? Q4.chest : B.wpnL, out); case 'weaponTip': return tip ? this.boneWorld(q ? Q4.head : B.wpnR, out, tip[0], tip[1], tip[2]) : this.boneWorld(q ? Q4.head : B.wpnR, out, 0, 0, 0.15); case 'chest': return this.boneWorld(2, out, 0, q ? 0 : 0.08, 0); default: return this.boneWorld(r.id('head'), out, 0, r.body.head * 0.5, 0); }
  }
  private left = false;
  dispose() { this.unmix(); if (!this.left) { this.left = true; const m = this.model; m.worn!--; if (m.loose && !m.worn) releaseModel(m); } this.mat.material.dispose(); (this.pre?.material as THREE.Material | undefined)?.dispose(); this.mat.trace?.dispose(); this.skel.dispose(); this.status.dispose(); }
}
/** Bewegungen, die im ersten Gefecht gebraucht werden, bäckt die Bühne vorher: Eine kostet 0,3 bis 1 ms, und eine ganze Gruppe holt oft im selben Bild aus. Ein Schritt je Bewegung. */
export function* rehearse(m: FigureModel): Steps {
  const quad = m.rig.kind === 'quad', st = quad ? quadStance(m.key, m.stance) : stancePose(m.style, m.key, m.stance), all = new Set<Move>();
  for (const o of [...Object.values(m.moves ?? signatureOf(m.key) ?? {}), ...Object.values(m.clips ?? {})]) if (o) for (const s of SIDES) for (const v of fan(o, s)) all.add(v);
  for (const c of FIRST) if (!m.clips?.[c]) for (const s of SIDES) for (const v of quad ? quadVariants(c, s) : variants(m.style, c, s, nameOf(m.key))) all.add(v);
  for (const v of stirsFor(m).alert) all.add(v);
  for (const v of all) { bakeMove(v, st, quad); yield; }
}
/**
 * Alles, was eine neue Figur aus den Netzen ihres Modells misst, einmal vorab. Gemessen wird je Netz nur einmal; ohne dies las die erste Figur einer Art das volle Netz, sobald sie auftrat. Das ruht dann schon gepackt
 * (core/rest.ts), und eine Gruppe Gegner hielt das Bild beim ersten Mal rund 50 ms an.
 */
export function* gauge(m: FigureModel): Steps { yield* survey(m); if (m.rig.kind !== 'quad' && !RIGID.has(m.key)) { yield; yield* skinSteps(m); } }
/** Dasselbe ohne die Haut der Gefallenen, die allein rund 30 ms je Figur kostet: genügt für Bewohner, sie fallen nie */
export function* survey(m: FigureModel): Steps { yield* wakeSteps([m.geometry, m.solid]); wornChains(m.rig, m.solid ?? m.geometry); yield; yield* bulkSteps(m); yield; emptyHands(m); yield; hanging(m); }
/** Gegenstück dazu, sobald niemand die Figur mehr trägt: Die Bewegungen aller Gebiete zusammen belegten über 30 MB */
export function unlearn(m: FigureModel): void { if (m.rig.kind === 'quad') { forgetMoves(quadStance(m.key, m.stance), m.style, m.key); forgetQuad(m.key); } else forgetMoves(stancePose(m.style, m.key, m.stance), m.style, m.key); }
/** weit hinter dem Ende jedes Sturzes, s */ const LAIN = 20;
const SIDES: readonly Side[] = ['front', 'back', 'left', 'right'], FIRST: readonly AnimClip[] = ['spawn', 'attack1', 'attack2', 'heavy', 'cast', 'hit', 'stagger', 'death'];
export const IDLE_ACTOR = { id: 0, kind: 'player', team: 'heroes', scale: 1, x: 0, z: 0, y: 0, vx: 0, vz: 0, hp: 1, shield: 0, facing: 0, action: null, statuses: [], elite: [], boss: null, dead: false, deadT: 0, downed: false, guarding: false, look: null, setup: null, anim: { clip: 'idle', t: 0, dur: 0, seq: 0 } } as unknown as Actor;
