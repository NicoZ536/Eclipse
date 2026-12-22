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
  readonly player: Actor; private rep: Replicator; private queue: PlayerInput[] = []; private last: PlayerInput = emptyInput(); private lastSeq = 0; private consumed = 0; /** erste Eingabe nach (Wieder-)Verbindung setzt die Zählung: Nach einem Neuladen beginnt der Gast bei null */ private fresh = true;
  private ev: SimEvent[] = []; private w = new Writer(); private transport: Transport | null = null; private starved = 0;
  /** zuletzt gesendeter Abschluss, leer = noch keiner */ private lastEnd = ''; private lastFinds = '';
  /** Geschichts-Flags des Mitspielers aus dieser Welt: Die Simulation meldet jedes nur einmal, hier überstehen sie Trennungen. */ private stories: string[] = [];
  /** geschlossene Dialoge des Mitspielers; ihre Meldung kann mit der Verbindung verloren gehen, seine Oberfläche bliebe dann gesperrt */ private closed = new Set<string>();
  private inWorld = false;
  /** Client hat die Welt betreten; bis dahin ist seine Figur geschützt */ get entered() { return this.inWorld; }
  set entered(v: boolean) { const fresh = v && !this.inWorld; this.inWorld = v; if (fresh) this.welcome(); }
  constructor(readonly host: LocalSession, readonly session: number, setup: PlayerSetup) {
    this.player = host.world.addPlayer(setup); this.rep = new Replicator(this.player.id);
    host.beforeTick = () => this.beforeTick(); host.onTick = (e) => this.afterTick(e);
  }
  attach(t: Transport) { this.transport = t; this.consumed = 0; this.fresh = true; this.rep.reset(); this.ev = []; this.queue = []; this.inWorld = false; this.lastEnd = ''; }
  detach() { this.transport = null; this.queue = []; this.inWorld = false; }
  get connected() { return !!this.transport?.open; }
  receive(b: Uint8Array) {
    const d = decodeInputs(b); if (!d || d.session !== (this.session & 255) || !this.entered) return;
    if (this.fresh && d.list.length) { this.fresh = false; this.lastSeq = d.list[0]!.seq - 1; }
    for (const i of d.list) if (i.seq > this.lastSeq && i.seq < this.lastSeq + 6000) { this.lastSeq = i.seq; this.queue.push(i); }
    if (this.queue.length > 30) this.queue.splice(0, this.queue.length - 30);
  }
  private beforeTick() {
    const w = this.host.world, a = this.player; a.mem.absent = !this.entered || !this.connected; // solange zählen Siegel ihn nicht mit
    if (a.mem.absent) { this.last = { ...emptyInput(), aimX: a.x, aimZ: a.z }; w.inputs.set(a.id, this.last); if (w.state.run.phase === 'active' && w.state.tick % 30 === 0 && w.isAlive(a)) w.status(a, 'invulnerable', 0.8); return; }
    let i = this.queue.shift();
    if (i) { this.starved = 0; while (this.queue.length > 5) { const n = this.queue.shift()!; i = { ...n, buttons: n.buttons | i.buttons }; } // Rückstau abbauen, Tastendrücke behalten
      this.consumed = i.seq; this.last = sanitizeInput(i, a.x, a.z);
    } else if (++this.starved > 15) this.last = { ...this.last, mx: 0, mz: 0, buttons: this.last.buttons & BTN.guard }; // Paketlücke: auslaufen lassen
    w.inputs.set(a.id, this.last);
  }
  /** Nach Betreten der Welt: alles nachliefern, was Ereignis war und verloren gegangen sein kann. Der Client verwirft Bekanntes. */
  private welcome() {
    if (!this.connected) return; const w = this.host.world, id = this.player.id;
    this.ev.push(...this.stories.map((flag): SimEvent => ({ type: 'story', playerId: id, flag })), ...[...this.closed].map((c): SimEvent => ({ type: 'dialogClose', playerId: id, id: c }))); w.reopenDialogs(id);
    // Auf dem Ergebnisbildschirm tickt der Host nicht mehr; der Abschluss darf nicht auf afterTick warten.
    if (this.over) { this.rep.reset(); this.sendTick(); this.sendEnd(true); this.sendSnapshot(); }
  }
  private get over() { const p = this.host.world.state.run.phase; return p === 'victory' || p === 'failed'; }
  /** Abschluss des Laufs für den Mitspieler; null, solange der Lauf nicht beendet ist. Auch nach Trennung und Weltwechsel gültig. */
  summary(): Extract<HostMsg, { t: 'end' }> | null {
    const s = this.host.world.state, r = s.run; if (r.phase !== 'victory' && r.phase !== 'failed') return null;
    const run = { regionId: r.regionId, difficulty: r.difficulty, seed: r.seed, time: r.time, cleared: [...r.cleared], secrets: r.secrets, bossDown: r.bossDown };
    return { t: 'end', session: this.session, phase: r.phase, run, loot: structuredClone(this.host.world.lootOf(this.player.id)), tick: s.tick, story: [...this.stories] };
  }
  private afterTick(e: SimEvent[]) {
    const s = this.host.world.state, id = this.player.id;
    for (const x of e) {
      if (x.type === 'story' && x.playerId === id) { if (!this.stories.includes(x.flag)) this.stories.push(x.flag); }
      else if (x.type === 'dialogClose' && x.playerId === id) this.closed.add(x.id); else if (x.type === 'dialog' && x.playerId === id) this.closed.delete(x.dialog.id);
    }
    if (!this.connected) return;
    for (const x of e) if (x.type !== 'step' && !('playerId' in x && x.playerId !== id && x.type !== 'boon' && x.type !== 'ping')) this.ev.push(x);
    const first = this.over && !this.lastEnd; if (s.tick % SNAP_EVERY && !first) return;
    // 'end' immer hinter dem 'tick' mit den Ereignissen bis zu diesem Zeitpunkt; später Aufgesammeltes löst ein neues 'end' aus.
    this.sendTick(); if (this.over) this.sendEnd(first || s.tick % 30 < SNAP_EVERY);
    this.sendSnapshot();
  }
  private sendTick() {
    const s = this.host.world.state, patch = this.rep.patch(s);
    if (patch || this.ev.length) { this.send({ t: 'tick', session: this.session, tick: s.tick, patch, ev: this.ev, ack: this.consumed }); this.ev = []; }
  }
  /** Sendet den Abschluss bei Änderung. `full` vergleicht alles, sonst zählen nur Funde (Schadenszahlen ändern sich laufend). */
  private sendEnd(full: boolean) {
    const l = this.host.world.lootOf(this.player.id), finds = JSON.stringify([l.xp, l.resources, l.items.length, this.stories.length]); if (!full && finds === this.lastFinds) return;
    const m = this.summary()!, { tick, ...rest } = m, j = JSON.stringify(rest); this.lastFinds = finds; if (j !== this.lastEnd) { this.lastEnd = j; this.send(m); }
  }
  private sendSnapshot() { this.transport?.sendFast(encodeSnapshot(this.w, this.host.world.state, this.session, this.consumed, this.player)); }
  private send(m: HostMsg) { this.transport?.sendReliable(JSON.stringify(m)); }
  /** Mitspieler ist endgültig weg: Figur entfernen. */
  dispose() { this.detach(); this.host.beforeTick = null; this.host.onTick = null; this.host.world.removeActor(this.player.id); }
}
