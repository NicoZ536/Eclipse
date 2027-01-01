import type { GameSession } from '../contracts/app';
import type { Actor, GameCommand, Interactable, LevelMap, MapSpec, PlayerInput, PlayerSetup, SimEvent } from '../contracts/sim';
import { TICK } from '../contracts/sim';
import type { CompanionId, RegionId } from '../contracts/ids';
import { World } from '../sim/World';
import { Regions } from '../sim/registry';
import { chart, settleChart, type Chart } from './chart';
import { charts } from './charts';
import { newId } from '../meta/common';

/** Schritte der Probe */ const REHEARSED = 4;
/** Lokal simulierte Welt: Solo mit KI-Begleiter. */
export class LocalSession implements GameSession {
  /** Nur für den Editor (src/editor): letzter Griff an die fertige Karte, bevor die Welt daraus entsteht. Im Spiel immer null. */ static prepare: ((map: LevelMap, spec: MapSpec) => LevelMap) | null = null;
  readonly role = 'solo' as const; readonly world: World; readonly localId: number;
  /** Kennung des Laufs für den Zwischenstand im Spielstand */ readonly runId = newId();
  alpha = 0; /** Gebiete, in die es von hier aus weitergehen kann */ reach?: RegionId[]; /** andere in der eigenen Zuflucht, setzt die App */ visitors?: readonly Actor[]; private acc = 0; private out: SimEvent[] = [];
  private chart: Chart;
  constructor(private spec: MapSpec, private setup: PlayerSetup, private companion: CompanionId | null) {
    const own = (this.chart = charts.take(spec) ?? chart(spec)), map = settleChart(own);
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
  /**
   * Probe hinter dem Ladebild: Eine zweite Welt auf derselben Karte, mit eigenen Räumen, Toren und Dingen, rechnet ein paar Schritte und wird weggeworfen. Beim allerersten Schritt übersetzt der Browser die ganze Simulation; das dauerte in Safari 16 bis 50 ms,
   * genau wenn sich das Ladebild hob. Die echte Welt merkt davon nichts, ihr erster Schritt bleibt ihr erster.
   */
  *rehearse(): Generator<void, void, void> {
    if (World.born || LocalSession.prepare || this.soon) return; const w = yield* this.trial(REHEARSED); if (!LocalSession.drilled) yield* this.drill(w);
  }
  /** Einmal je Sitzung: Der Boss des Gebiets tritt in der Probewelt auf und fällt. Auch hier übersetzt der Browser beim ersten Mal, sonst mitten im Kampf: Auftritt, Tod, Beute und Ausgang. */ static drilled = false;
  private *drill(w: World): Generator<void, void, void> {
    const id = Regions.find(this.spec.regionId)?.boss, room = w.map.rooms.find((r) => r.type === 'boss'), me = w.players[0]; if (!id || !room || !me) return; LocalSession.drilled = true;
    me.x = me.px = room.x; me.z = me.pz = room.z + room.r * 0.5; const boss = w.spawnEnemy(id, room.x, room.z, { roomId: room.id }); w.state.run.bossId = boss.id; w.mem.spawned = { ...w.mem.spawned, [room.id]: true }; yield;
    for (let n = 0; n < REHEARSED; n++) { w.step(TICK); w.drain(); yield; } w.damage(me, boss, { amount: 1e9, flat: true, element: 'arcane', unblockable: true }); yield; for (let n = 0; n < REHEARSED; n++) { w.step(TICK); w.drain(); yield; }
  }
  /** Zuflucht: Bewohner, die zugezogen sind, ihre Ecken, Jagdbrett und Hafen stellt erst der erste Schritt hin. Eine Probewelt sagt sie vorher, dann entstehen ihre Modelle hinter dem Ladebild statt alle im ersten Bild. */
  *foresee(): Generator<void, void, void> {
    if (World.born || LocalSession.prepare || this.soon || this.spec.regionId !== 'hub') return; const known = new Set(this.state.interactables.map((i) => i.id)), w = yield* this.trial(1); this.soon = w.state.interactables.filter((i) => !known.has(i.id));
  }
  /** was der erste Schritt hinstellen wird */ soon?: readonly Interactable[];
  private *trial(steps: number): Generator<void, World, void> {
    const { map, nav, land } = this.chart, setup = structuredClone(this.setup), { rooms, gates, interactables } = structuredClone({ rooms: map.rooms, gates: map.gates, interactables: map.interactables });
    const w = new World(this.spec, settleChart({ map: { ...map, rooms, gates, interactables }, nav, land })); yield; const id = w.addPlayer(setup).id, me = w.actor(id)!; if (this.companion) w.addCompanion(id, this.companion, setup.level); yield;
    for (let n = 0; n < steps; n++) { w.inputs.set(id, { seq: n, mx: 0, mz: 1, aimX: me.x, aimZ: me.z + 2, buttons: n % 2, targetId: 0 }); w.step(TICK); w.drain(); yield; } return w;
  }
}
