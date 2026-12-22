import { setupFor, spec } from './helpers';
import { LocalSession } from '../src/app/LocalSession';
import { HostLink } from '../src/net/HostLink';
import { ClientSession } from '../src/net/ClientSession';
import { LoopbackTransport } from '../src/net/transport';
import { sanitizeSetup } from '../src/net/validate';
import { emptyInput } from '../src/sim/World';
import type { PlayerInput } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { Rng } from '../src/core/rng';

/** Host und Mitspieler über eine nachgebildete Leitung; die Zeit läuft nur in `run`. */
export function rig(o = { latency: 0.06, jitter: 0.02, loss: 0.05 }, cls: ClassId = 'arcanist') {
  const rng = new Rng(5), setup = setupFor(cls, { name: 'Zwei' }), sp = spec('woods', 42), host = new LocalSession(sp, setupFor('guardian'), null, 'host');
  host.world.mem.spawned = Object.fromEntries(host.map.rooms.map((r) => [r.id, true]));
  const link = new HostLink(host, 1, setup); let ht!: LoopbackTransport, ct!: LoopbackTransport, client!: ClientSession;
  const connect = () => {
    [ht, ct] = LoopbackTransport.pair({ ...o, random: () => rng.next() });
    ht.onReliable = (t) => { const m = JSON.parse(t); if (m.t === 'entered') link.entered = true; else if (m.t === 'cmd') host.world.command(link.player.id, m.c); else if (m.t === 'setup') host.world.updateSetup(link.player.id, sanitizeSetup(m.setup)); };
    ht.onFast = (b) => link.receive(b); ct.onReliable = (t) => client.onHost(JSON.parse(t)); ct.onFast = (b) => client.onFast(b);
  };
  connect(); client = new ClientSession(1, sp, link.player.id, setup, ct); link.attach(ht); client.enter();
  const events: any[] = [], hostEvents: any[] = []; let hostInput = emptyInput();
  const r = {
    host, link, client, events, hostEvents, /** false = Host steht auf dem Ergebnisbildschirm, seine Welt ruht */ hostRuns: true,
    run(sec: number, input: (t: number) => Partial<PlayerInput> = () => ({}), each?: (frame: number) => void) {
      for (let i = 0; i < Math.round(sec * 60); i++) {
        if (r.hostRuns) { host.update(1 / 60, hostInput); hostEvents.push(...host.drain()); }
        client.update(1 / 60, { ...emptyInput(), ...input(i / 60) }); events.push(...client.drain()); ht.advance(1 / 60); ct.advance(1 / 60); each?.(i);
      }
    },
    transport: () => ht, setHost: (i: Partial<PlayerInput>) => { hostInput = { ...emptyInput(), ...i }; },
    /** Verbindung weg, Unterwegs befindliches verloren */ drop: () => { ht.close(); link.detach(); client.detach(); }, reconnect: () => { connect(); client.attach(ct); link.attach(ht); },
  };
  return r;
}
export const me = (c: ClientSession) => c.state.actors.find((a) => a.id === c.localId)!;
