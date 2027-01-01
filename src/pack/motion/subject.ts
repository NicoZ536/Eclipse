/** Führt eine Figur wie die Simulation durch eine Bewegung: abspielen, an jede Stelle springen, immer mit demselben Ergebnis. */
import * as THREE from 'three';
import type { AnimClip } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { Motion } from './clips';
import { STRIKES, takesOf } from './moves';
import { bakeMove, getClip } from '../../render/figures/anim/clips';
import type { Clip, Pose } from '../../render/figures/anim/pose';
import { bodyOf } from '../../render/figures/anim/gaits';
import { BoneState } from '../../render/figures/anim/biped';
import { BodyDynamics } from '../../render/figures/anim/body';
import { Locomotion, Pace } from '../../render/figures/anim/locomotion';
import { Course, Inertia, Spring } from '../../render/figures/anim/motion';
import { QuadGait } from '../../render/figures/anim/quad';
import type { Move } from '../../render/figures/anim/strikes';
import { IDLE_ACTOR, RiggedFigure } from '../../render/figures/figure';
import { Abilities } from '../../sim/registry';

/** Zeitverlauf einer Bewegung: Clipzeit zu jedem Sechzigstel und die Grenzen von Ausholen und Wirkung (s) */
export interface Timing { dur: number; /** Clipzeit je 1/60 s; leer = die Bewegung zählt in Sekunden */ u: number[]; /** Ende des Ausholens = Schlag der Spielregel, Ende der Wirkung */ marks: { strike: number; over: number } | null; loops: boolean; /** Ende der Clipzeit: 3 bei Angriffen, sonst 1 */ end: number; /** Stand: So lange (s) regt sich die Figur schon, wenn die Schleife beginnt. Gewählt wird die Stelle, die sich am besten wiederholt. */ from?: number }
/** Innenteile, über die der Editor die Figur führt; sie sind im Spiel privat. */
interface Inside { stance: Pose; P: Pose; A: Pose; B: Pose; clip: Clip | null; clipName: string; seq: number; u: number; animT: number; last: THREE.Vector3; time: number; gesture: Clip | null; gestT: number; kind: string; doing?: string; fought: number; inserted: boolean; loco: { phase: number }; gait4: { phase: number }; gestAt: number; stirAt: number; pick(key: string, l: readonly Move[]): Clip; start(m: Move, kind: string): void; resting: boolean; cut: number; hp: number; quad: boolean }
const STEP = 1 / 60, SPEED: Record<string, number> = { walk: 1.7, run: 4.6, sprint: 7 }, /** Dauer von Zuständen, wie sie das Spiel setzt (s) */ DUR: Record<string, number> = { dodge: 0.42, hit: 0.35, stagger: 1.1, death: 1.2, revive: 0.8, spawn: 0.9, guard: 1.5, stun: 1.6, downed: 1.5, interact: 2, victory: 3 }, /** Bosszustände, die keine Fähigkeit sind */ SCENE: Record<string, number> = { intro: 2.6, turn: 2.2, phase: 3.2, stagger: 3.6 };
/** Dauer einer Bewegung im Film (s); null = sie hält an, bis etwas Neues kommt */
export function lengthOf(f: RiggedFigure, key: string, take = 0): number | null { const m = f.model, name = key.slice(key.indexOf(':') + 1), v = takesOf(m, key)[take], stance = (f as unknown as Inside).stance, clip = v ? bakeMove(v, stance, m.rig.kind === 'quad') : null; if (clip?.loop || ['guard', 'stun', 'downed', 'death', 'channel', 'victory'].includes(name) || key === 'stir:talk' || key === 'stir:alert') return null; if (/^(stir|do):/.test(key)) return clip?.dur ?? 2; if (key.startsWith('act:')) { const d = Abilities.find(name); return d ? d.windup + d.active + d.recover : SCENE[name] ?? 2; } return STRIKES.includes(name as AnimClip) || name === 'parry' ? PLAIN.windup + PLAIN.active + PLAIN.recover : DUR[name] ?? 1; }
/** Zeiten eines Schlags ohne Fähigkeit dahinter */ const PLAIN = { windup: 0.3, active: 0.18, recover: 0.42 };

/** Federn, Gang, Trägheit und Körper wie bei einer neuen Figur; der Zufall des Anfangs entfällt */
function renew(f: Record<string, unknown>, key: string, bones = true) { for (const [k, x] of Object.entries(f)) if (x instanceof Spring) x.set(['legW', 'upW', 'restW', 'stillW'].includes(k) ? 1 : 0); f.inertia = new Inertia(); f.loco = Object.assign(new Locomotion(), { phase: 0, drift: 0 }); f.gait4 = Object.assign(new QuadGait(), { phase: 0 }); f.pace = new Pace(); f.course = new Course(); f.body = Object.assign(new BodyDynamics(bodyOf(key)), { t: 3 }); f.pivot = 0; const F = f as unknown as { S: BoneState; model: { rig: ConstructorParameters<typeof BoneState>[0] }; stand(): void; _xc: unknown; chains: { t: number } }, stake = F.S.stake; if (bones) { F.S = new BoneState(F.model.rig); F.S.stake = stake; F._xc = undefined; F.stand(); } F.chains.t = 5; }
/** Figur eines Schauplatzes vor dem Nachrechnen: Sie atmet und wiegt sich dann jedes Mal gleich, und dieselbe Filmzeit zeigt dieselbe Haltung. Zufällige kleine Gesten ruhen, bis `loosen` sie wieder freigibt. */
export function settle(fig: RiggedFigure): void { const f = fig as unknown as Inside, never = f.gestAt === Infinity; f.time = 20; f.fought = -9; f.gesture = null; /* Unendlich heißt: Der Film will selbst keine */ f.gestAt = f.stirAt = never ? Infinity : 1e9; f.cut = 0; f.resting = false; f.hp = NaN; f.last.x = NaN; renew(f as unknown as Record<string, unknown>, fig.model.key, false); }
export function loosen(fig: RiggedFigure): void { const f = fig as unknown as Inside; if (f.gestAt === 1e9) { f.gestAt = f.time + 2 + Math.random() * 5; f.stirAt = f.time + 3 + Math.random() * 6; } }

export class Subject {
  readonly actor: Actor; private seq = 100; private inside: Inside; private move = 'idle'; private take = 0; timing: Timing = { dur: 4, u: [], marks: null, loops: true, end: 1 }; /** Lage in der Bewegung (s) */ t = 0; private speed = 0; /** Der Stand stammt nur aus Sprüngen, nicht aus dem Abspielen: Nur von ihm aus darf `seek` weiterrechnen. */ private exact = false;
  constructor(readonly fig: RiggedFigure, base: Partial<Actor>, private motion: Motion) {
    this.actor = { ...IDLE_ACTOR, stats: { maxHp: 100 }, hp: 100, intent: { targetId: 0, aimX: 0, aimZ: 0 }, mem: {}, ...base, statuses: [], action: null, dead: false, deadT: 0, downed: false, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor; this.inside = fig as unknown as Inside; motion.silent.add(fig);
    const pick = RiggedFigure.prototype as unknown as { pick: Inside['pick'] }; this.inside.pick = (key, l) => { const m = this.chosen; return m ? bakeMove(m, this.inside.stance, this.inside.quad) : pick.pick.call(fig, key, l); }; fig.rests = [];
  }
  private get chosen(): Move | undefined { return this.move === 'idle' || this.move === 'gait' ? undefined : takesOf(this.fig.model, this.move)[this.take]; }
  /** Wählt eine Bewegung und misst ihren Zeitverlauf. */
  show(move: string, take = 0): Timing { this.move = move; this.take = take; this.timing = this.measure(); this.seek(0, true); return this.timing; }

  private begin() {
    const { actor: a, inside: f, move } = this, name = move.slice(move.indexOf(':') + 1); a.action = null; a.dead = a.downed = a.guarding = false; a.deadT = 0; this.speed = SPEED[move] ?? 0; const anim = (clip: AnimClip, dur: number) => { a.anim = { clip, t: 0, dur, seq: ++this.seq }; };
    if (move in SPEED || move === 'idle') { if (a.anim.clip !== move) anim(move as AnimClip, 0); return; }
    if (move.startsWith('stir:') || move.startsWith('do:')) { if (a.anim.clip !== 'idle') anim('idle', 0); const m = this.chosen; if (m) { f.doing = name; f.start(m, move.startsWith('do:') ? 'act' : name); } return; }
    if (move.startsWith('act:')) { const [id, slipped] = name.split(':') as [string, string?], d = Abilities.find(id), w = d?.windup ?? 0, ac = d?.active ?? 0, re = d?.recover ?? SCENE[id] ?? 2, clip = (slipped ?? d?.anim ?? (id === 'stagger' ? 'stagger' : 'roar')) as AnimClip; a.action = { id, phase: 'windup', t: 0, windup: w, active: ac, recover: re, aim: a.facing, aimX: a.x + Math.sin(a.facing) * 3, aimZ: a.z + Math.cos(a.facing) * 3, targetId: 0, hit: 0 } as unknown as Actor['action']; anim(clip, slipped ? 1.5 : w + ac + re); return; }
    a.dead = name === 'death'; a.downed = name === 'downed'; a.guarding = name === 'guard'; const phased = STRIKES.includes(name as AnimClip) || name === 'parry'; if (phased) a.action = { id: 'schau', phase: 'windup', t: 0, ...PLAIN, aim: a.facing, aimX: a.x + Math.sin(a.facing) * 3, aimZ: a.z + Math.cos(a.facing) * 3, targetId: 0, hit: 0 } as unknown as Actor['action']; anim(name as AnimClip, phased ? PLAIN.windup + PLAIN.active + PLAIN.recover : DUR[name] ?? 1);
  }
  /** Länge der Bewegung (s); null = sie endet nicht von selbst */
  private get length(): number | null { const m = this.move, name = m.slice(m.indexOf(':') + 1), a = this.actor.action; if (m.startsWith('stir:') || m.startsWith('do:')) { const c = this.chosen; return c ? bakeMove(c, this.inside.stance, this.inside.quad).dur : 2; } if (a) return name.includes(':') ? this.actor.anim.dur : a.windup + a.active + a.recover; if (m in SPEED || m === 'idle') return null; return DUR[name] ?? 1; }
  private measure(): Timing {
    this.reset(); this.begin(); const { move, actor: a, inside: f } = this, len = this.length, u: number[] = [], loops = move in SPEED || move === 'idle' || this.looping(); if (move === 'idle') return { dur: 4, u: [], marks: null, loops: true, end: 1 };
    if (move in SPEED) { const phase = () => (f.quad ? f.gait4.phase : f.loco.phase) % 1; for (let i = 0; i < 90; i++) this.step(STEP); let was = phase(), n = 0; for (; n < 300; n++) { this.step(STEP); const p = phase(); if (p < was - 0.5) break; was = p; } u.push(phase()); for (n = 0; n < 300; n++) { this.step(STEP); const p = phase(); if (p < u[u.length - 1]! - 0.5) break; u.push(p); } return { dur: Math.max(0.2, u.length / 60), u, marks: null, loops: true, end: 1 }; }
    const gest = move.startsWith('stir:') || move.startsWith('do:'), marks = a.action && a.action.windup > 0 && move.split(':').length < 3 ? { strike: a.action.windup, over: a.action.windup + a.action.active } : null; let end = 1; for (let t = 0; t <= len! + 1e-6; t += STEP) { this.step(t ? STEP : 1e-4); if (f.clip) end = f.clip.end; u.push(gest ? (f.gesture ? Math.min(1, f.gestT / f.gesture.dur) : 1) : f.clip ? f.u : u.length ? u[u.length - 1]! : 0); } return { dur: len!, u, marks, loops, end };
  }
  private looping(): boolean { const m = this.chosen, name = this.move.slice(5) as AnimClip; if (m) return !!bakeMove(m, this.inside.stance, this.inside.quad).loop; const c = this.move.startsWith('clip:') && !this.inside.quad ? getClip(this.fig.model.style, name, this.fig.model.key, this.fig.model.stance) : null; return !!c?.loop; }

  /** Clipzeit zur Laufzeit und zurück; ohne Verlauf sind beide gleich */
  uOf(t: number): number { const { u } = this.timing; if (!u.length) return t; const f = Math.min(u.length - 1, Math.max(0, t * 60)), i = Math.min(u.length - 2, Math.floor(f)); return i < 0 ? u[0]! : u[i]! + (u[i + 1]! - u[i]!) * (f - i); }

  /** Zurück in den Stand, als stünde die Figur schon eine Weile da: Nichts Altes klingt nach. */
  private reset() {
    const { inside: f, actor: a, fig } = this; f.time = 20; f.fought = -9; f.gesture = null; f.gestAt = f.stirAt = 1e9; f.clip = null; f.cut = 0; f.P.set(f.stance); f.A.set(f.stance); f.B.set(f.stance); f.resting = false; f.hp = NaN; f.last.x = NaN; renew(f as unknown as Record<string, unknown>, fig.model.key);
    const alert = this.move === 'stir:alert'; a.action = null; a.dead = a.downed = a.guarding = false; a.deadT = 0; a.hp = 100; a.anim = { clip: (this.move in SPEED ? this.move : 'idle') as AnimClip, t: 0, dur: 0, seq: ++this.seq }; this.speed = SPEED[this.move] ?? 0; f.seq = this.seq; f.clipName = a.anim.clip; for (let i = 0; i < (alert ? 60 : 24); i++) { if (alert) f.fought = f.time; this.step(STEP); } this.motion.restart(fig);
  }
  private step(dt: number) {
    const { actor: a, fig, inside: f } = this, x = a.action; a.anim.t += dt; if (x) { x.t += dt; x.phase = x.t < x.windup ? 'windup' : x.t < x.windup + x.active ? 'active' : 'recover'; } if (a.dead) a.deadT += dt; if (this.move === 'stir:alert') f.fought = f.time;
    // Auf dem Laufband: Die Figur bleibt stehen, nur ihr letzter Ort liegt so weit zurück, wie sie gelaufen wäre.
    if (this.speed && !Number.isNaN(f.last.x)) { const yaw = fig.root.rotation.y, d = this.speed * dt * fig.root.scale.x; f.last.set(fig.root.position.x - Math.sin(yaw) * d, fig.root.position.y, fig.root.position.z - Math.cos(yaw) * d); } fig.awake(); RiggedFigure.prototype.update.call(fig, a, dt, null);
  }
  /** Weg des Bodens unter dem Laufband (m/s) */ get pace() { return this.speed; }

  /** Springt an eine Stelle. Kleine Schritte vorwärts laufen durch, alles andere beginnt neu und rechnet bis dorthin. Nach dem Abspielen auch: Dort klingt der vorige Durchlauf nach, und dieselbe Zeit zeigte sonst mal die eine, mal die andere Haltung. */
  seek(t: number, fresh = false) {
    t = Math.min(this.timing.dur, Math.max(0, t)); if (fresh || !this.exact || t < this.t - 1e-6 || t - this.t > 0.6) { this.reset(); this.begin(); if (this.move in SPEED) this.align(); this.step(1e-4); for (let n = Math.round((this.timing.from ?? 0) * 60); n > 0; n--) this.step(STEP); this.t = 0; this.exact = true; } /* Immer dieselben ganzen Schritte und zuletzt der Rest: Füße entscheiden sich je nach Schrittweite anders, und dann sähe dieselbe Stelle mal so, mal so aus */ let left = t - this.t; /* Die Uhr läuft mit: Ein Teil, das unterwegs losgelassen wird, bleibt dort, wo es in jenem Augenblick war */ for (; left > STEP + 1e-6; left -= STEP) { this.t += STEP; this.step(STEP); } this.t = t; if (left > 1e-9) this.step(left);
  }
  /** Laufen beginnt für die Zeitleiste immer am selben Punkt des Schritts */
  private align() { const { inside: f } = this, phase = () => (f.quad ? f.gait4.phase : f.loco.phase) % 1; for (let i = 0; i < 70; i++) this.step(STEP); let was = phase(); for (let n = 0; n < 300; n++) { this.step(STEP); const p = phase(); if (p < was - 0.5) break; was = p; } this.motion.restart(this.fig); }
  /** Läuft weiter; am Ende wieder von vorn, ohne dass die Figur dabei zuckt. Liefert, ob noch etwas läuft. */
  play(dt: number, loop: boolean): boolean {
    this.exact = false; let left = Math.min(dt, 0.1); while (left > 1e-6) { const h = Math.min(left, 1 / 40), room = this.timing.dur - this.t; if (h >= room) { this.step(room); left -= room; if (!loop) { this.t = this.timing.dur; return false; } this.t = 0; if (!(this.move in SPEED) && this.move !== 'idle' && !this.inside.clip?.loop) { this.begin(); this.motion.restart(this.fig); } else if (this.move === 'idle') this.motion.restart(this.fig); if (room <= 0) this.step(1e-4); } else { this.t += h; this.step(h); left -= h; } } return true;
  }
  // ---- Darsteller im Film: Er steht nicht auf einem Laufband, sein Ort kommt von außen, und Bewegungen gehen ineinander über.
  /** Stellt ihn mitten in eine Bewegung, `t` Sekunden nach ihrem Beginn. `fig.root` steht schon richtig. */
  place(move: string, take: number, t: number) { this.move = move; this.take = take; this.timing = { ...this.timing, dur: Infinity }; this.reset(); this.begin(); this.speed = 0; this.step(1e-4); this.t = 0; for (let left = Math.min(t, 12); left > 1e-6; left -= STEP) this.step(Math.min(left, STEP)); }
  /** Nächste Bewegung aus der jetzigen Haltung heraus */
  go(move: string, take: number) { if (this.move.startsWith('stir:') || this.move.startsWith('do:')) this.inside.gesture = null; this.move = move; this.take = take; this.begin(); this.speed = 0; }
  /** Dauer der laufenden Bewegung (s); null = sie endet nicht von selbst */ get lasts(): number | null { return this.length; }
  /** Ein Bild weiter */
  advance(dt: number) { for (let left = Math.min(dt, 0.2); left > 1e-6; left -= 1 / 40) this.step(Math.min(left, 1 / 40)); }
  /** Dieselbe Stelle noch einmal, nachdem sich ein Clip geändert hat */
  refresh() { this.motion.eager.add(this.fig); try { if (!this.motion.again(this.fig, this.actor)) this.step(1e-5); } finally { this.motion.eager.delete(this.fig); } }
  dispose() { this.motion.silent.delete(this.fig); this.motion.forced.delete(this.fig); this.fig.rests = null; delete (this.fig as unknown as Partial<Inside>).pick; }
}
