/** Laufzeitfigur: verbindet Modell, Posenlogik, Nachschwingen, Material und Zustandsdarstellung. */
import * as THREE from 'three';
import type { AnimClip } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { GameSession } from '../../contracts/app';
import type { QualitySettings } from '../quality';
import { angleDiff, clamp, clamp01, damp, smoothstep } from '../../core/math';
import { B, type Rig } from './core/rig';
import { FlatMesh, FlatSkeleton } from './core/bonePalette';
import { shadowGeometry } from './core/shadow';
import { pickStage, seeFrom, sizeAt, type Stage } from './core/stages';
import { createFigureMaterial, type FigureMaterial } from './core/material';
import { tintColor } from './core/sculpt';
import { BoneState, applyRoot, groundWeapon, solveBiped, type BipedOpts } from './anim/biped';
import { ChainSim, type Capsule } from './anim/chains';
import { getClip, getMove, stancePose } from './anim/clips';
import { GAIT, Locomotion, type Gait } from './anim/locomotion';
import { C, mixPose, newPose, sampleClip, type Clip } from './anim/pose';
import { Q4, QuadGait, quadClip, quadMove, quadStance, solveQuad } from './anim/quad';
import { StatusVisuals, hasStatus } from './status';
import type { ExtraCtx, FigureModel } from './model';
import type { Figure } from './index';
import { shadowOnly } from '../core/shadowOnly';

/** gemeinsames Material der Schattennetze (beidseitig, da Rückseiten entfallen) */
const SHADOW_MAT = shadowOnly(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })), /** eigenes Tiefenmaterial: Teilten Figuren, Stapel und Netze eines, suchte Three.js bei jedem Wechsel das Programm neu */ SHADOW_DEPTH = new THREE.MeshDepthMaterial();
/** Richtung zur Kamera aus dem letzten Bild (Weltraum) */
const camDir = new THREE.Vector3(0, 0.82, 0.57);
const v = new THREE.Vector3(), TAU = Math.PI * 2;
const BIPED_CAPS = (rig: Rig): Capsule[] => { const b = rig.body, k = b.shW / 0.205; return [{ a: B.hips, b: B.chest, r: 0.12 * k }, { a: B.chest, b: B.neck, r: 0.13 * k }, { a: B.legL, b: B.shinL, r: 0.1 }, { a: B.legR, b: B.shinR, r: 0.1 }, { a: B.shinL, b: B.footL, r: 0.065 }, { a: B.shinR, b: B.footR, r: 0.065 }]; };
/** Klippenzeit der Berührung: im Bild des Treffers steht die Waffe am Ziel */ const CONTACT = 1.06;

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
const probes = new Map<boolean, FlatMesh>();
function probe(ghost: boolean, g: THREE.BufferGeometry, skel: FlatSkeleton, root: THREE.Object3D, bound: THREE.Sphere) {
  let p = probes.get(ghost); if (p) p.geometry = g; else { const m = createFigureMaterial(ghost); m.cut(true); probes.set(ghost, (p = new FlatMesh(g, m.material))); p.visible = false; } p.bindTo(skel, root, bound);
}
const VARIED: ReadonlySet<string> = new Set(['hit', 'stagger', 'stun']), SIDEWAYS = [C.hip, C.hipR + 1, C.hipR + 2, C.spine + 1, C.spine + 2, C.chest + 1, C.chest + 2, C.head + 1, C.head + 2];
export class RiggedFigure implements Figure {
  readonly root = new THREE.Group(); readonly mesh: THREE.SkinnedMesh; readonly mat: FigureMaterial; readonly S: BoneState;
  private skel: FlatSkeleton; private chains: ChainSim; private P = newPose(); private T = newPose(); private from = newPose(); private K = newPose(); private stance: Float32Array;
  private loco = new Locomotion(); private gait4 = new QuadGait(); private gait: Gait; private opts: BipedOpts; private seq = -1; private clip: Clip | null = null; private clipName = ''; private blendT = 1; private blendD = 0.1;
  private animT = 0; private last = new THREE.Vector3(NaN, 0, 0); private lastYaw = 0; private vel = new THREE.Vector2(); private turn = 0; private legW = 0; private look = new THREE.Vector2(); private hp = NaN; private kick = new THREE.Vector2(); private kickV = new THREE.Vector2(); private flash = 0; private time = Math.random() * 50; private acc = 0; private frame = (Math.random() * 4) | 0; private phase = 0; private spawnT = 1; private status: StatusVisuals; private hidden = 1; private LL: number; private quad: boolean;
  constructor(readonly model: FigureModel, q: QualitySettings, tint?: string) {
    const m = model, rig = m.rig; this.quad = rig.kind === 'quad'; this.S = new BoneState(rig); this.skel = new FlatSkeleton(rig.names.length); this.mat = createFigureMaterial(!!m.ghost); const u = this.mat.u;
    u.uTint.value.copy(tintColor(tint ?? m.tint ?? '#5a3fa0')); u.uSpirit.value.set(m.spirit ?? '#5fd8c8'); u.uDissolveCol.value.set(m.dissolve ?? '#8a5cff');
    const bound = new THREE.Sphere(new THREE.Vector3(0, m.height * 0.5, 0), m.bound ?? m.height * 1.15); this.mesh = new FlatMesh(m.geometry, this.mat.material).bindTo(this.skel, this.root, bound); this.mesh.castShadow = false; this.casts = q.shadows && !m.ghost; this.shadowFar = q.tier === 'high' ? 32 : 17; this.mesh.receiveShadow = q.shadows && q.tier === 'high' && !m.ghost;
    if (this.casts) { // Schatten wirft ein grobes Netz am selben Skelett, im Hauptbild kommt es nicht vor
      const sg = shadowGeometry(m.solid ?? m.geometry, m.height, m.solid ? 20 : 34), sh = (this.shadow = new FlatMesh(sg, SHADOW_MAT).bindTo(this.skel, this.root, bound)); sh.customDepthMaterial = SHADOW_DEPTH; sh.castShadow = true; }
    if (m.ghost) { // zuerst nur Tiefe schreiben: es zählt die vorderste Fläche, kein Durchblick auf Innenteile. Eigenes Material je Figur: Three.js zeichnet Deckendes nach Materialnummer, ein gemeinsames frühes käme vor den Boden und verdeckte ihn
      const pre = (this.pre = new FlatMesh(m.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 })).bindTo(this.skel, this.root, bound)), G = m.geometry; pre.onBeforeRender = () => G.setDrawRange(0, (G.userData.body as number) ?? Infinity); pre.onAfterRender = () => G.setDrawRange(0, Infinity); this.mesh.renderOrder = 1; }
    probe(!!m.ghost, m.geometry, this.skel, this.root, bound);
    // Tuscherand: auf Niedrig als Hülle; zeichnet die Nachbearbeitung Konturen aus der Tiefe, erscheint die Hülle nur für farbige Umrisse (Elite, Zustände, Geister)
    const always = (q as { outline?: string }).outline !== 'depth' || !!m.ghost || !!m.rim, line = u.uLine.value; u.uCoronaK.value = (q as { outline?: string }).outline === 'depth' ? 0 : 1; // Kontur und Goldkante kommen dann aus dem Kantenpass
    this.mesh.onBeforeRender = (_r, _s, cam) => { const e = cam.matrixWorld.elements; camDir.set(e[8]!, e[9]!, e[10]!).normalize(); if (m.far) seeFrom(cam); this.shown = true; const g = this.mesh.geometry; g.setDrawRange(0, always || line.w > 0.03 ? Infinity : ((g.userData.body as number | undefined) ?? Infinity)); }; this.mesh.onAfterRender = () => this.mesh.geometry.setDrawRange(0, Infinity);
    this.gait = { ...GAIT, ...m.gait }; this.opts = { handR: 'grip', handL: 'grip', grip2: -0.2, toeOut: 0.16, wide: 0.02, digi: false, hover: 0, reach: m.tip && !this.quad ? Math.max(0, m.tip[2]) : 0, ...m.opts }; this.LL = this.quad ? m.quad!.spec.back[0] + m.quad!.spec.back[1] + m.quad!.spec.back[2] : rig.body.legU + rig.body.legL;
    this.stance = this.quad ? quadStance(m.key, m.stance) : stancePose(m.style, m.key, m.stance); this.P.set(this.stance); this.chains = new ChainSim(this.S, rig.chains, m.capsules ?? (this.quad ? [{ a: 0, b: 2, r: 0.2 }] : BIPED_CAPS(rig))); this.chains.wind = m.wind ?? 1; this.status = new StatusVisuals(this);
  }
  /** Aktualisierung ohne Simulation (Menü, NPC). */
  tick(dt: number, a?: Partial<Actor>) { this.update({ ...IDLE_ACTOR, ...a } as Actor, dt, null); }
  update(a: Actor, dt: number, s: GameSession | null) {
    dt = Math.min(dt, 0.1); this.root.scale.setScalar((a.scale || 1) * (this.model.size ?? 1)); this.time += dt; this.acc += dt; this.frame++;
    const far = lodDistance(a, s), skip = far > 30 ? 4 : far > 20 ? 2 : 1; if (this.shadow) this.shadow.castShadow = far < this.shadowFar && this.mat.u.uDissolve.value < 0.35; if (this.model.far) this.restage(far, a.kind === 'player' || !!a.boss); this.effects(a, dt); if (skip > 1 && this.frame % skip) return; dt = this.acc; this.acc = 0;
    if (this.phase !== this.wasPhase) { this.phaseT = this.wasPhase ? 0 : 99; this.wasPhase = this.phase; } else this.phaseT += dt;
    this.motion(a, dt); this.animate(a, dt, s); const S = this.S, m = this.model;
    if (this.quad) solveQuad(S, this.P, m.quad!); else solveBiped(S, this.P, m.rig.body, this.opts);
    for (let i = this.quad ? Q4.COUNT : B.COUNT; i < S.n; i++) S.follow(i); // Zusatzknochen starr, Ketten überschreiben sich danach
    if (m.extra) { const c = this.context(a, dt, s), ry = this.root.rotation.y, cs = Math.cos(ry), sn = Math.sin(ry); c.view.set(camDir.x * cs - camDir.z * sn, camDir.y, camDir.x * sn + camDir.z * cs); m.extra(c); }
    applyRoot(S, this.P, this.LL, S.n); if (this.opts.reach) groundWeapon(S, this.opts.reach); this.root.updateWorldMatrix(true, false); this.chains.step(this.root.matrixWorld, dt, this.root.scale.x); S.toMatrices(this.skel.boneMatrices as Float32Array); this.skel.touch();
  }
  /** 0..1: weiches Erscheinen und Verschwinden, gesetzt von der Bühne */ presence = 1; /** wurde seit dem letzten Zurücksetzen gezeichnet */ shown = true;
  /** Nach einer Pause außerhalb des Bildes: Der Weg seither war kein Schritt. */ rest() { this.last.x = NaN; this.acc = 0; }
  private stage: Stage = 1;
  /** Netz nach der Größe im Bild; ehe das erste Bild steht, nach dem Abstand */
  private restage(far: number, chief: boolean) {
    const m = this.model, crowded = !chief && lodNear < FAR && far > lodNear - (this.stage === 2 ? 1 : 0), size = sizeAt(this.root.position, this.root.scale.x);
    this.stage = size && m.limits ? pickStage(this.stage, size, m.limits, crowded) : crowded || far > FAR - (this.stage === 2 ? 1 : 0) ? 2 : 1; this.mesh.geometry = this.stage === 2 ? m.far! : this.stage === 0 ? m.solid! : m.geometry;
  }
  /** Lage für figureneigene Bewegung */
  private context(a: Actor, dt: number, s: GameSession | null): ExtraCtx { const c = this.xc; c.t = this.time; c.dt = dt; c.speed = clamp01(this.vel.length() / 5); c.phase = this.phase; c.clip = this.clip ? this.clipName : ''; c.u = this.u; c.act = a.action?.id ?? ''; c.at = a.action?.t ?? 0; c.pt = this.phaseT; c.clock = s?.state.time ?? this.time; this.ward = a.shield > 0 ? Math.max(this.ward, a.shield) : 0; c.shield = this.ward > 0 && !a.dead ? a.shield / this.ward : 0; c.sig = s && this.model.sense ? this.model.sense(a, s) : Infinity; return c; }
  private get xc(): ExtraCtx { return (this._xc ??= { S: this.S, P: this.P, t: 0, dt: 0, speed: 0, phase: 1, clip: '', u: 0, rig: this.model.rig, act: '', at: 0, pt: 99, clock: 0, sig: 0, view: new THREE.Vector3(0, 0.82, 0.57) }); }
  private pre: THREE.SkinnedMesh | null = null; private casts = false; private shadow: THREE.SkinnedMesh | null = null; private shadowFar = 30; private _xc?: ExtraCtx; private u = 0; private phaseT = 99; private wasPhase = 0;

  /** tatsächliche Geschwindigkeit und Drehrate aus der Bewegung der Wurzel */
  private motion(a: Actor, dt: number) {
    const p = this.root.position, yaw = this.root.rotation.y, sc = this.root.scale.x; if (Number.isNaN(this.last.x) || this.last.distanceToSquared(p) > 9) { this.last.copy(p); this.lastYaw = yaw; this.chains.reset(); }
    if (dt > 1e-4) { const dx = (p.x - this.last.x) / dt / sc, dz = (p.z - this.last.z) / dt / sc, c = Math.cos(yaw), si = Math.sin(yaw), lx = dx * c - dz * si, lz = dx * si + dz * c; this.vel.x = damp(this.vel.x, clamp(lx, -14, 14), 16, dt); this.vel.y = damp(this.vel.y, clamp(lz, -14, 14), 16, dt); this.turn = damp(this.turn, angleDiff(this.lastYaw, yaw) / dt, 10, dt); }
    this.last.copy(p); this.lastYaw = yaw; void a;
  }
  private inserted = false; private other = false; private resumed = false;
  private play(name: AnimClip, a: Actor, resume = false) {
    const m = this.model, mv = a.dead || a.downed ? undefined : m.moves, x = a.action, id = x?.id ?? '';
    // Eigene Bewegung der Aktion; ein eingeschobener Clip (Hammerschlag mitten im Schmieden) erkennt sich an seiner abweichenden Dauer
    let own: Clip | null = null; this.inserted = false; this.resumed = resume; const move = (n: string) => (this.quad ? quadMove(n, m.key, m.stance, mv!) : getMove(m.style, n, m.key, m.stance, mv!));
    if (mv && x) { const main = resume || Math.abs((a.anim.dur || 0) - x.windup - x.active - x.recover) < 0.06; if (!main) this.inserted = !!(own = move(`${id}:${name}`)); else { if (mv[id + '~']) this.other = !this.other; own = move(this.other && mv[id + '~'] ? id + '~' : id); } }
    const next = own ?? (this.quad ? quadClip(name, m.key, m.stance, m.clips) : getClip(m.style, name, m.key, m.stance, m.clips)); if (!next && !this.clip) { this.clipName = name; return; }
    this.from.set(this.P); for (let i = C.root; i < C.root + 3; i++) this.from[i] = angleDiff(0, this.from[i]!); this.blendT = 0; this.blendD = next ? next.blend : m.moves ? 0.34 : 0.17; this.clip = next; this.clipName = name; this.animT = resume && x ? x.t : a.anim.t;
  }
  private animate(a: Actor, dt: number, s: GameSession | null) {
    const name: AnimClip = a.dead ? 'death' : a.downed ? 'downed' : a.anim.clip, frozen = hasStatus(a, 'freeze'); if (frozen && !a.dead) return;
    if (a.anim.seq !== this.seq || name !== this.clipName) { this.seq = a.anim.seq; this.play(name, a); }
    // kurz vor dem Auslösen übernimmt wieder die Bewegung der Aktion selbst
    if (this.inserted && a.action && a.action.t > a.action.windup - 0.45) this.play(name, a, true);
    const goal = this.clip && !this.inserted && this.resumed ? a.action?.t ?? a.anim.t : a.anim.t; this.animT += dt; const err = goal - this.animT; if (Math.abs(err) > 0.12) this.animT = goal; else this.animT += err * (1 - 0.75 ** (dt * 60));
    const T = this.T; let c = this.clip; T.set(this.stance); this.time += 0; let active = 0;
    if (c) {
      let u: number; if (c.phased) { const x = a.action; if (x) { const w = x.windup, ac = x.active, t = a.anim.t >= w ? Math.max(this.animT, w) : this.animT; u = t < w ? t / w : t < w + ac ? 1 + (t - w) / ac : 2 + Math.min(1, (t - w - ac) / Math.max(0.01, x.recover)); active = t > w * 0.9 && t < w + ac ? 1 : 0; if (w > 0.05 && ac < 0.4 && u >= 1 && u < CONTACT) { u = CONTACT; this.blendT = this.blendD; } /* der Trefferstopp soll die getroffene Haltung einfrieren, nicht die ausgeholte */ } else { const d = a.anim.dur || 0.8; u = (this.animT / d) * 3; if (u > 3) c = null; } u = Math.min(3, u); }
      else { const d = c.fix ? c.dur : a.anim.dur || c.dur; u = this.animT / d; if (c.loop) u = u % 1; else if (u > 1 && !c.hold && a.anim.clip === this.clipName && !a.action) { c = null; } u = Math.min(1, u); }
      if (c) { const loose = VARIED.has(this.clipName), odd = (a.id * 7) % 5; if (loose && !c.loop) u = Math.pow(u, 0.86 + odd * 0.07); sampleClip(c, u, T); if (loose && odd % 2) for (const o of SIDEWAYS) T[o] = 2 * this.stance[o]! - T[o]!; /* Gruppen taumeln nicht im Gleichschritt */ c.add?.(T, this.animT, u); this.u = u; } else this.u = 0;
    }
    const speed = this.vel.length(), lx = speed > 0.05 ? this.vel.x / speed : 0, lz = speed > 0.05 ? this.vel.y / speed : 1, wantLegs = !c ? 1 : c.fullBody || (active && !c.run) ? 0 : clamp01((speed - 0.7) / 1.1); this.legW = damp(this.legW, wantLegs, wantLegs < this.legW ? 30 : 12, dt);
    const upper = c ? 0.2 : 1, sp = c && !c.fullBody && c.loop ? Math.max(speed, 0) : speed;
    if (this.quad) this.gait4.apply(T, this.model.quad!, sp, lx, lz, this.turn, dt, upper, this.legW); else if (!this.opts.hover) this.loco.apply(T, this.gait, this.LL, sp, lx, lz, this.turn, dt, upper, this.legW);
    else { const k = clamp01(speed / 4) * (c ? 0.4 : 1); T[C.hipR]! += 0.4 * k * lz; T[C.hipR + 2]! -= 0.3 * k * lx; T[C.head]! -= 0.3 * k * lz; T[C.hip + 1]! += Math.sin(this.time * 1.7) * 0.035; T[C.fR]! += 0; T[C.fR + 2]! -= 0.25 * k; T[C.fL + 2]! -= 0.32 * k; }
    // Atmen, Gewichtsverlagerung: Brust hebt sich sichtbar, das Gewicht wandert von Bein zu Bein, der Blick schweift; große Körper atmen langsamer
    if (!a.dead) {
      const t = this.time, i = 1 - clamp01(speed / 2), q = 1 / Math.sqrt(Math.max(1, this.root.scale.x)), br = Math.sin(t * 2.1 * q), ho = Math.sin(t * 2.1 * q - 0.7), sw = Math.sin(t * 0.62 * q) + 0.35 * Math.sin(t * 1.13 * q); T[C.chest]! += -0.02 - 0.034 * br * (0.4 + 0.6 * i); T[C.spine]! += 0.016 * br;
      if (!c && !this.quad) { T[C.R + 1]! += 0.03 * ho; T[C.L + 1]! += 0.034 * ho; T[C.R + 2]! += 0.022 * sw * i; T[C.L]! += 0.016 * ho; T[C.hip]! += sw * 0.036 * i; T[C.hipR + 2]! += sw * 0.036 * i; T[C.chest + 2]! -= sw * 0.03 * i; T[C.hipR + 1]! += sw * 0.03 * i; T[C.hip + 1]! += -0.013 * (1 + br) * i; T[C.head]! += 0.02 * ho; T[C.head + 1]! += (Math.sin(t * 0.37) + Math.sin(t * 0.83)) * 0.13 * i; }
      else if (!c) { T[C.head + 1]! += Math.sin(t * 0.6) * 0.2 * i; T[C.head]! += 0.05 * ho * i; T[C.chest]! += 0.045 * br; T[C.hip + 1]! += -0.012 * (1 + br) * i; T[C.hip]! += sw * 0.02 * i; }
    }
    this.aim(a, dt, T, !!c); this.recoil(a, dt, T);
    this.blendT += dt; const k = this.blendD > 0 ? smoothstep(this.blendT / this.blendD) : 1; if (k < 1) mixPose(this.from, T, k, this.P); else this.P.set(T); if (this.model.life) this.model.life(this.context(a, dt, s));
  }
  /** Kopf und Oberkörper wenden sich dem Ziel zu. */
  private aim(a: Actor, dt: number, T: Float32Array, busy: boolean) {
    let yaw = 0; if (!a.dead && !a.downed) { if (a.action && a.action.id !== 'dodge') yaw = angleDiff(this.root.rotation.y, a.action.aim); else if (a.intent && (a.intent.targetId || a.kind === 'player')) { const dx = a.intent.aimX - this.root.position.x, dz = a.intent.aimZ - this.root.position.z; if (dx * dx + dz * dz > 0.25 && (a.intent.aimX || a.intent.aimZ)) yaw = angleDiff(this.root.rotation.y, Math.atan2(dx, dz)); } }
    if (Math.abs(yaw) > 2.3) yaw = 0; yaw = clamp(yaw, -1.05, 1.05); this.look.x = damp(this.look.x, yaw, 9, dt); const y = this.look.x; if (this.quad) { T[C.chest + 1]! += y * 0.4; T[C.head + 1]! += y * 0.3; return; } T[C.head + 1]! += y * (busy ? 0.3 : 0.6); T[C.chest + 1]! += y * 0.22; T[C.spine + 1]! += y * 0.12;
  }
  /** Gerichteter Ruck eines schweren Treffers; Bosse spüren ihn höchstens alle 0,25 s, sonst zittern sie im Dauerfeuer */
  jolt(dir: number, power = 1) { if (this.time - this.joltAt < 0.25) return; this.joltAt = this.time; const d = angleDiff(this.root.rotation.y, dir), k = 12 * power; this.kickV.y += Math.cos(d) * k; this.kickV.x += Math.sin(d) * k; }
  private joltAt = -9; private ward = 0;
  /** Trefferrückstoß als gedämpfte Feder über jeder Animation */
  private recoil(a: Actor, dt: number, T: Float32Array) {
    const h = Math.min(dt, 0.033); this.kickV.addScaledVector(this.kick, -420 * h).multiplyScalar(Math.exp(-17 * h)); this.kick.addScaledVector(this.kickV, h); const k = a.boss ? 0.4 : 1; T[C.chest]! += this.kick.y * k; T[C.spine]! += this.kick.y * 0.6 * k; T[C.chest + 1]! += this.kick.x * k; T[C.chest + 2]! -= this.kick.x * 0.5 * k; T[C.head]! += this.kick.y * 0.7 * k; T[C.head + 2]! -= this.kick.x * 0.6 * k; T[C.hip + 2]! += this.kick.y * 0.22 * k; if (this.quad) T[C.hipR + 2]! -= this.kick.x * 0.4 * k;
  }
  /** Material: Trefferblitz, Zustände, Auflösen, Auftauchen */
  private effects(a: Actor, dt: number) {
    const u = this.mat.u, m = this.model; u.uTime.value = this.time; const total = a.hp + a.shield; if (Number.isNaN(this.hp)) { this.hp = total; if (a.anim.clip === 'spawn' || a.action?.id === 'spawn') this.spawnT = 0; }
    if (total < this.hp - 0.01 && !a.dead) { const loss = (this.hp - total) / Math.max(1, a.stats?.maxHp ?? 100), big = clamp01(loss * 6 + 0.25); if (loss > 0.004) { this.flash = Math.max(this.flash, 0.5 + 0.5 * big); if (!a.boss) { this.kickV.y -= 5.5 * big; this.kickV.x += (Math.random() - 0.5) * 9 * big; } } else if (a.boss && loss > 0) this.flash = Math.max(this.flash, 0.6); } this.hp = total;
    this.flash = Math.max(0, this.flash - dt * 17); u.uFlash.value.set(1, 0.93, 0.86, this.flash * (a.boss ? 0.075 : 0.75)); this.phase = a.boss?.phase ?? 1;
    this.spawnT = Math.min(1, this.spawnT + dt / 0.8); const dieT = m.key === 'training_dummy' ? 0 : clamp01((a.deadT - (m.decay?.[0] ?? (a.boss ? 3 : 0.95))) / (m.decay?.[1] ?? (a.boss ? 3.2 : 1.35))); u.uDissolve.value = a.dead && a.kind !== 'player' ? Math.max(dieT, 0.0001) : this.spawnT < 1 ? 1 - this.spawnT : 0;
    // Helden im Schleier bleiben schemenhaft sichtbar, Gegner verschwinden ganz samt Schatten, Umriss und Hüllen
    const inv = hasStatus(a, 'invisible'), foe = a.team === 'foes', gone = inv && foe; this.hidden = damp(this.hidden, gone ? 0 : inv ? 0.32 : 1, foe ? 16 : 9, dt); const veil = this.model.veil && a.action && !a.dead ? this.model.veil(a.action.id, this.u) : 1; const show = this.hidden * veil * this.presence; u.uFade.value = show > 0.985 ? 1 : show; const seen = show > 0.03; this.mesh.visible = seen; if (this.shadow) this.shadow.visible = (this.hidden > 0.5 || !foe) && this.presence > 0.4;
    if (this.pre) this.pre.visible = seen && u.uDissolve.value === 0 && u.uFade.value >= 1; this.mat.cut(u.uDissolve.value > 0 || u.uFade.value < 1); this.status.update(a, dt, this.time, gone);
  }
  boneWorld(i: number, out: THREE.Vector3, x = 0, y = 0, z = 0) { const S = this.S; if (x || y || z) out.set(x, y, z).multiplyScalar(S.s[i]!).applyQuaternion(S.q[i]!).add(S.p[i]!); else out.copy(S.p[i]!); return out.applyMatrix4(this.root.matrixWorld); }
  bone(name: string, out: THREE.Vector3): THREE.Vector3 | null { const i = this.model.rig.names.indexOf(name); if (i < 0) return null; this.root.updateWorldMatrix(true, false); return this.boneWorld(i, out); }
  socket(name: 'hand' | 'offhand' | 'weaponTip' | 'chest' | 'head', out: THREE.Vector3): THREE.Vector3 {
    this.root.updateWorldMatrix(true, false); const q = this.quad, m = this.model, r = m.rig, tip = m.tip;
    switch (name) { case 'hand': return this.boneWorld(q ? Q4.head : B.wpnR, out); case 'offhand': return this.boneWorld(q ? Q4.chest : B.wpnL, out); case 'weaponTip': return tip ? this.boneWorld(q ? Q4.head : B.wpnR, out, tip[0], tip[1], tip[2]) : this.boneWorld(q ? Q4.head : B.wpnR, out, 0, 0, 0.15); case 'chest': return this.boneWorld(2, out, 0, q ? 0 : 0.08, 0); default: return this.boneWorld(r.id('head'), out, 0, r.body.head * 0.5, 0); }
  }
  dispose() { this.mat.material.dispose(); (this.pre?.material as THREE.Material | undefined)?.dispose(); this.skel.dispose(); this.status.dispose(); void v; void TAU; }
}
export const IDLE_ACTOR = { id: 0, kind: 'player', team: 'heroes', scale: 1, x: 0, z: 0, y: 0, vx: 0, vz: 0, hp: 1, shield: 0, facing: 0, action: null, statuses: [], elite: [], boss: null, dead: false, deadT: 0, downed: false, guarding: false, look: null, setup: null, anim: { clip: 'idle', t: 0, dur: 0, seq: 0 } } as unknown as Actor;
