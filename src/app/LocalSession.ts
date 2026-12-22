import type { GameSession } from '../contracts/app';
import type { GameCommand, MapSpec, PlayerInput, PlayerSetup, SimEvent } from '../contracts/sim';
import { TICK } from '../contracts/sim';
import type { CompanionId } from '../contracts/ids';
import { World } from '../sim/World';
import { adoptNav, prepareNav } from '../sim/ai/nav';
import { newId } from '../meta/common';

/** Lokal simulierte Welt: Solo mit KI-Begleiter. */
export class LocalSession implements GameSession {
  readonly role = 'solo' as const; readonly world: World; readonly localId: number;
  /** Kennung des Laufs für den Zwischenstand im Spielstand */ readonly runId = newId();
  alpha = 0; private acc = 0; private out: SimEvent[] = [];
  constructor(spec: MapSpec, setup: PlayerSetup, companion: CompanionId | null) {
    this.world = new World(spec); adoptNav(this.world.map, prepareNav(this.world.map)); // beim Betreten der Welt, sonst stünde das erste gezeigte Bild rund eine Zehntelsekunde
    this.localId = this.world.addPlayer(setup).id;
    if (companion) this.world.addCompanion(this.localId, companion, setup.level);
    this.out.push(...this.world.drain());
  }
  get state() { return this.world.state; }
  get map() { return this.world.map; }
  update(dt: number, input: PlayerInput) {
    this.world.inputs.set(this.localId, input);
    this.acc = Math.min(this.acc + dt, 0.12);
    while (this.acc >= TICK) { this.acc -= TICK; this.world.step(TICK); this.out.push(...this.world.drain()); }
    this.alpha = this.acc / TICK;
  }
  drain() { const e = this.out; this.out = []; return e; }
  command(c: GameCommand) { this.world.command(this.localId, c); }
  dispose() {}
}
