import type { GameSession } from '../contracts/app';
import type { GameCommand, MapSpec, PlayerInput, PlayerSetup, SimEvent } from '../contracts/sim';
import { TICK } from '../contracts/sim';
import type { CompanionId } from '../contracts/ids';
import { World } from '../sim/World';
import { newId } from '../meta/common';

/** Lokal simulierte Welt: Solo mit KI-Begleiter. Der Host nutzt dieselbe Klasse mit angeschlossenem Netz. */
export class LocalSession implements GameSession {
  readonly role: 'solo' | 'host'; readonly world: World; readonly localId: number;
  /** Kennung des Laufs für den Zwischenstand im Spielstand */ readonly runId = newId();
  alpha = 0; private acc = 0; private out: SimEvent[] = [];
  /** wird nach jedem Tick mit dessen Ereignissen aufgerufen (Netz-Host) */ onTick: ((events: SimEvent[]) => void) | null = null;
  /** wird vor jedem Tick aufgerufen (Netz-Host setzt entfernte Eingaben) */ beforeTick: (() => void) | null = null;
  constructor(spec: MapSpec, setup: PlayerSetup, companion: CompanionId | null, role: 'solo' | 'host' = 'solo') {
    this.role = role; this.world = new World(spec); this.localId = this.world.addPlayer(setup).id;
    if (companion) this.world.addCompanion(this.localId, companion, setup.level);
    this.out.push(...this.world.drain());
  }
  get state() { return this.world.state; }
  get map() { return this.world.map; }
  update(dt: number, input: PlayerInput) {
    this.world.inputs.set(this.localId, input);
    this.acc = Math.min(this.acc + dt, 0.12);
    while (this.acc >= TICK) { this.acc -= TICK; this.beforeTick?.(); this.world.step(TICK); const e = this.world.drain(); this.out.push(...e); this.onTick?.(e); }
    this.alpha = this.acc / TICK;
  }
  drain() { const e = this.out; this.out = []; return e; }
  command(c: GameCommand) { this.world.command(this.localId, c); }
  dispose() { this.onTick = null; this.beforeTick = null; }
}
