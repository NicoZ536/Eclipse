import type { Actor } from '../../../../contracts/sim';
import type { World } from '../../../../sim/World';
import { Brains, Companions, Enemies, Summons } from '../../../../sim/registry';
import { tryExtra } from '../../../../sim/ai/extra';
import { walkTo } from '../../../../sim/ai/nav';
import { temper } from '../../../../sim/ai/temper';

/** an = entscheidet selbst · pause = hält inne, behält Ziel und Absicht · aus = tut nichts und vergisst sein Ziel */
export type Mode = 'on' | 'pause' | 'off';
export interface Reins { mode: Mode; /** noch auszuführende Einzelschritte */ steps: number; /** festgehaltenes Ziel */ target: number; /** Wegpunkte */ way: { x: number; z: number }[]; /** nach dem letzten Punkt stehen bleiben */ stay: boolean; /** kein Weg dorthin */ stuck: number }
const NAME = 'editor_zuegel', NEAR = 0.45;

/**
 * Zügel: ein Hirn, das vor das eigentliche tritt. Es hält Figuren an, führt Wegpunkte aus, hält ein Ziel fest und ruft sonst das Hirn der Figur auf, genau wie `runAI` es täte.
 * Eingesetzt wird es über `mem.brain` und nur bei Figuren, die gerade einen Befehl haben.
 */
export class Leash {
  /** gilt für alle, die keinen eigenen Eintrag haben */ all: Mode = 'on'; private allSteps = 0; private own = new Map<number, Reins>(); private was = new Map<number, string | undefined>();
  constructor() { if (!Brains.find(NAME)) Brains.add(NAME, (w, a, dt) => Leash.now?.drive(w, a, dt)); Leash.now = this; } private static now: Leash | null = null;
  reset() { this.all = 'on'; this.allSteps = 0; this.own.clear(); this.was.clear(); }
  get(id: number): Reins | null { return this.own.get(id) ?? null; }
  modeOf(id: number): Mode { return this.own.get(id)?.mode ?? this.all; }
  private take(id: number): Reins { let r = this.own.get(id); if (!r) this.own.set(id, (r = { mode: this.all, steps: 0, target: 0, way: [], stay: false, stuck: 0 })); return r; }
  setMode(id: number | null, m: Mode) { if (id === null) { this.all = m; this.allSteps = 0; for (const r of this.own.values()) { r.mode = m; r.steps = 0; } } else { const r = this.take(id); r.mode = m; r.steps = 0; } }
  /** Hält an und lässt genau `n` Entscheidungen zu. */
  step(id: number | null, n: number) { if (id === null) { if (this.all === 'on') this.setMode(null, 'pause'); this.allSteps += n; } else { const r = this.take(id); if (r.mode === 'on') r.mode = 'pause'; r.steps += n; } }
  target(id: number, to: number) { this.take(id).target = to; } walk(id: number, way: { x: number; z: number }[], stay: boolean) { const r = this.take(id); r.way = way.map((p) => ({ ...p })); r.stay = stay; r.stuck = 0; }
  release(id: number) { this.own.delete(id); }

  /** Vor jedem Schritt: Wer Zügel braucht, bekommt sie; wer keine mehr braucht, sein eigenes Hirn zurück. */
  before(w: World) {
    for (const a of w.state.actors) {
      if (a.kind === 'player') continue; const r = this.own.get(a.id), need = this.all !== 'on' || (r && (r.mode !== 'on' || r.target || r.way.length || r.stay)), on = a.mem.brain === NAME;
      if (need && !on) { this.was.set(a.id, a.mem.brain as string | undefined); a.mem.brain = NAME; } else if (!need && on) { const b = this.was.get(a.id); if (b) a.mem.brain = b; else delete a.mem.brain; this.was.delete(a.id); }
    }
  }
  after(w: World) { if (this.allSteps > 0) this.allSteps--; for (const id of this.own.keys()) if (!w.actor(id)) this.own.delete(id); }
  brainOf(a: Actor): string { return (a.mem.brain === NAME ? this.was.get(a.id) : (a.mem.brain as string | undefined)) ?? temper(a, 'brain') ?? (a.kind === 'enemy' ? Enemies.get(a.defId).brain : a.kind === 'companion' ? Companions.get(a.defId).brain : Summons.get(a.defId).brain); }
  private drive(w: World, a: Actor, dt: number): void {
    const r = this.own.get(a.id), mode = r?.mode ?? this.all, m = a.mem;
    if (r?.way.length) { // Wegpunkte gehen vor: auch wer sonst stillsteht, geht dorthin
      const p = r.way[0]!; if (Math.hypot(p.x - a.x, p.z - a.z) < NEAR + a.radius * 0.5) { r.way.shift(); r.stuck = 0; if (r.way.length) return this.drive(w, a, dt); m.homeX = a.x; m.homeZ = a.z; return; }
      if (a.action) return; if (!walkTo(w, a, p.x, p.z, 1) && ++r.stuck > 30) { r.way = []; r.stuck = -1; } return;
    }
    if (mode === 'off') { m.target = 0; m.alert = m.alarmed = false; m.alarmAt = 0; return; } if (mode === 'pause') { if (r && r.steps > 0) r.steps--; else if (this.allSteps <= 0) return; } else if (r?.stay) return;
    if (r?.target) { const t = w.actor(r.target); if (!w.isAlive(t)) r.target = 0; else if (t.team !== a.team) { m.target = t.id; m.alert = m.alarmed = true; m.alarmAt = 0; m.lostAt = 0; m.thinkAt = w.state.time + 0.5; if (m.skipId === t.id) m.skipId = 0; } }
    if (!tryExtra(w, a)) Brains.get(this.brainOf(a))(w, a, dt);
  }
}
