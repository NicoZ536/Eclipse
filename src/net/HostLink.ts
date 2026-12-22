import type { Actor, PlayerInput, PlayerSetup, SimEvent } from '../contracts/sim';
import type { LocalSession } from '../app/LocalSession';
import type { Transport } from './transport';
import { SNAP_EVERY, Writer, decodeInputs, type HostMsg } from './protocol';
import { Replicator, encodeSnapshot } from './replicate';
import { sanitizeInput } from './validate';
import { emptyInput } from '../sim/World';
import { BTN } from '../contracts/sim';

/** Bindet den entfernten Spieler an die Simulation des Hosts: Eingabepuffer hinein, Snapshots und Ereignisse hinaus. */
export class HostLink {
  readonly player: Actor; private rep: Replicator; private queue: PlayerInput[] = []; private last: PlayerInput = emptyInput(); private lastSeq = 0; private consumed = 0;
  private ev: SimEvent[] = []; private w = new Writer(); private transport: Transport | null = null; private ended = false; private starved = 0;
  /** Client hat die Welt betreten; bis dahin ist seine Figur geschützt */ entered = false;
  constructor(readonly host: LocalSession, readonly session: number, setup: PlayerSetup) {
    this.player = host.world.addPlayer(setup); this.rep = new Replicator(this.player.id);
    host.beforeTick = () => this.beforeTick(); host.onTick = (e) => this.afterTick(e);
  }
  attach(t: Transport) { this.transport = t; this.rep.reset(); this.ev = []; this.queue = []; this.entered = false; }
  detach() { this.transport = null; this.queue = []; this.entered = false; }
  get connected() { return !!this.transport?.open; }
  receive(b: Uint8Array) {
    const d = decodeInputs(b); if (!d || d.session !== (this.session & 255) || !this.entered) return;
    for (const i of d.list) if (i.seq > this.lastSeq && i.seq < this.lastSeq + 6000) { this.lastSeq = i.seq; this.queue.push(i); }
    if (this.queue.length > 30) this.queue.splice(0, this.queue.length - 30);
  }
  private beforeTick() {
    const w = this.host.world, a = this.player;
    if (!this.entered || !this.connected) { this.last = { ...emptyInput(), aimX: a.x, aimZ: a.z }; w.inputs.set(a.id, this.last); if (w.state.run.phase === 'active' && w.state.tick % 30 === 0 && w.isAlive(a)) w.status(a, 'invulnerable', 0.8); return; }
    let i = this.queue.shift();
    if (i) { this.starved = 0; while (this.queue.length > 5) { const n = this.queue.shift()!; i = { ...n, buttons: n.buttons | i.buttons }; } // Rückstau abbauen, Tastendrücke behalten
      this.consumed = i.seq; this.last = sanitizeInput(i, a.x, a.z);
    } else if (++this.starved > 15) this.last = { ...this.last, mx: 0, mz: 0, buttons: this.last.buttons & BTN.guard }; // Paketlücke: auslaufen lassen
    w.inputs.set(a.id, this.last);
  }
  private afterTick(e: SimEvent[]) {
    if (!this.connected) return; const s = this.host.world.state, t = this.transport!;
    for (const x of e) if (x.type !== 'step' && !('playerId' in x && x.playerId !== this.player.id && x.type !== 'boon' && x.type !== 'ping')) this.ev.push(x);
    if (!this.ended && (s.run.phase === 'victory' || s.run.phase === 'failed')) { this.ended = true; this.send({ t: 'end', session: this.session, loot: s.run.loot[this.player.id]! }); }
    if (s.tick % SNAP_EVERY) return;
    const patch = this.rep.patch(s); if (patch || this.ev.length) { this.send({ t: 'tick', session: this.session, tick: s.tick, patch, ev: this.ev }); this.ev = []; }
    t.sendFast(encodeSnapshot(this.w, s, this.session, this.consumed, this.player));
  }
  private send(m: HostMsg) { this.transport?.sendReliable(JSON.stringify(m)); }
  /** Mitspieler ist endgültig weg: Figur entfernen. */
  dispose() { this.detach(); this.host.beforeTick = null; this.host.onTick = null; this.host.world.removeActor(this.player.id); }
}
