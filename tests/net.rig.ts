import { setupFor, spec } from './helpers';
import { RoomWorld } from '../server/rooms/RoomWorld';
import { ClientSession } from '../src/net/ClientSession';
import { LoopbackTransport } from '../src/net/transport';
import { emptyInput } from '../src/sim/World';
import type { PlayerInput, QuestSpec } from '../src/contracts/sim';
import type { ClassId, RegionId } from '../src/contracts/ids';
import { Rng } from '../src/core/rng';

/** Welt des Servers und ein Spieler über eine nachgebildete Leitung; ein zweiter Held (`host`) steht ohne Leitung in der Welt. Die Zeit läuft nur in `run`. */
export function rig(o: { latency: number; jitter: number; loss: number; ordered?: boolean; stall?: { share: number; sec: number } } = { latency: 0.06, jitter: 0.02, loss: 0.05 }, cls: ClassId = 'arcanist', quest?: QuestSpec, region: RegionId = 'woods') {
  const rng = new Rng(5), setup = setupFor(cls, { name: 'Zwei' }), sp = { ...spec(region, 42), ...(quest ? { quest } : {}) }, room = new RoomWorld(1, sp), world = room.world, hero = world.addPlayer(setupFor('guardian'));
  world.mem.spawned = Object.fromEntries(world.map.rooms.map((r) => [r.id, true]));
  const link = room.add(setup); let ht!: LoopbackTransport, ct!: LoopbackTransport, client!: ClientSession; const hostEvents: any[] = [], drain = world.drain.bind(world); world.drain = () => { const e = drain(); hostEvents.push(...e); return e; };
  const connect = () => {
    [ht, ct] = LoopbackTransport.pair({ ...o, random: () => rng.next() });
    ht.onReliable = (t) => { const m = JSON.parse(t); if (m.t === 'entered') link.entered = true; else if (m.t === 'cmd') world.command(link.player.id, m.c); };
    ht.onFast = (b) => link.receive(b); ct.onReliable = (t) => client.onServer(JSON.parse(t)); ct.onFast = (b) => client.onFast(b);
  };
  connect(); client = new ClientSession(1, sp, link.player.id, setup, ct); link.attach(ht); client.enter();
  const events: any[] = []; let hostInput = emptyInput();
  return {
    room, host: { world, state: world.state, localId: hero.id }, link, client, events, hostEvents,
    run(sec: number, input: (t: number) => Partial<PlayerInput> = () => ({}), each?: (frame: number) => void) {
      for (let i = 0; i < Math.round(sec * 60); i++) {
        world.inputs.set(hero.id, hostInput); room.step();
        client.update(1 / 60, { ...emptyInput(), ...input(i / 60) }); events.push(...client.drain()); ht.advance(1 / 60); ct.advance(1 / 60); each?.(i);
      }
    },
    transport: () => ht, setHost: (i: Partial<PlayerInput>) => { hostInput = { ...emptyInput(), ...i }; },
    /** Verbindung weg, Unterwegs befindliches verloren */ drop: () => { ht.close(); link.detach(); client.detach(); }, reconnect: () => { connect(); client.attach(ct); link.attach(ht); },
  };
}
export const me = (c: ClientSession) => c.state.actors.find((a) => a.id === c.localId)!;
