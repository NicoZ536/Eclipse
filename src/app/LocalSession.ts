import type { GameSession } from '../contracts/app';
import type { Actor, GameCommand, LevelMap, MapSpec, PlayerInput, PlayerSetup, SimEvent } from '../contracts/sim';
import { TICK } from '../contracts/sim';
import type { CompanionId, RegionId } from '../contracts/ids';
import { World } from '../sim/World';
import { chart, settleChart } from './chart';
import { charts } from './charts';
import { newId } from '../meta/common';

/** Lokal simulierte Welt: Solo mit KI-Begleiter. */
export class LocalSession implements GameSession {
  /** Nur für den Editor (src/editor): letzter Griff an die fertige Karte, bevor die Welt daraus entsteht. Im Spiel immer null. */ static prepare: ((map: LevelMap, spec: MapSpec) => LevelMap) | null = null;
  readonly role = 'solo' as const; readonly world: World; readonly localId: number;
  /** Kennung des Laufs für den Zwischenstand im Spielstand */ readonly runId = newId();
  alpha = 0; /** Gebiete, in die es von hier aus weitergehen kann */ reach?: RegionId[]; /** andere in der eigenen Zuflucht, setzt die App */ visitors?: readonly Actor[]; private acc = 0; private out: SimEvent[] = [];
  constructor(spec: MapSpec, setup: PlayerSetup, companion: CompanionId | null) {
    const map = settleChart(charts.take(spec) ?? chart(spec));
    this.world = new World(spec, LocalSession.prepare ? LocalSession.prepare(map, spec) : map);
    this.localId = this.world.addPlayer(setup).id;
    if (companion) this.world.addCompanion(this.localId, companion, setup.level);
    this.collect();
  }
  /** Ereignisse des Schritts übernehmen; meist sind es keine oder die des einzigen Schritts seit dem letzten Bild. */
  private collect() { const e = this.world.events; if (!e.length) return; this.world.drain(); if (!this.out.length) this.out = e; else for (const x of e) this.out.push(x); }
  get state() { return this.world.state; }
  get map() { return this.world.map; }
  update(dt: number, input: PlayerInput) {
    this.world.inputs.set(this.localId, input);
    this.acc = Math.min(this.acc + dt, 0.12);
    while (this.acc >= TICK) { this.acc -= TICK; this.world.step(TICK); this.collect(); }
    this.alpha = this.acc / TICK;
  }
  drain() { const e = this.out; if (e.length) this.out = []; return e; }
  command(c: GameCommand) { this.world.command(this.localId, c); }
  dispose() {}
}
