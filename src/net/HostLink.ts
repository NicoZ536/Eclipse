import { isOwnFlag, ownKey } from '../meta/own';
import type { Actor, PlayerInput, PlayerSetup, SimEvent } from '../contracts/sim';
import { morningBrief } from './morning';
import type { Seen, World } from '../sim/World';
import type { Transport } from './transport';
import { decodeInputs, type HostMsg } from './protocol';
import { OwnDiff, eventJson, stampAck } from './replicate';
import { sanitizeInput } from './validate';
import { emptyInput } from '../sim/World';
import { BTN } from '../contracts/sim';
import { sheltered } from '../sim/combat/guard';

/** Unbestätigte Schnappschüsse (in Schritten), ab denen keine neuen folgen, bis der Empfänger aufgeholt hat */ const LAG = 60;
/** Wartende Bytes, ab denen Schnappschüsse entfallen */ const FULL = 65_536;
/** So viele Schritte wird der Eingabepuffer gemessen; blieben immer mehr als SPARE liegen, entfällt einer. */ const SPAN = 90, SPARE = 1; /** So viele Eingaben dürfen höchstens liegen bleiben */ const DEEP = 6;

/** So viele Schritte wartet die Figur auf eine Eingabe, die noch unterwegs ist; danach läuft sie aus. */ const WAIT = 45;
/** Höchstens so viele versäumte Schritte holt sie nach … */ const DEBT = 45, /** … und höchstens so viele davon je Schritt der Welt */ HURRY = 2;
/** Rollt oder pariert die Figur, während sie wartet, bliebe sie so lange unverwundbar, wie jemand seine Eingaben zurückhält. Darum schützt beides beim Warten nur so lange wie ein kurzes Funkloch (Schritte) … */ const GRACE = 20, /** … und wächst in so vielen Schritten um einen nach */ REGAIN = 20;
/** So viele Schritte weit zurück gilt, was der Spieler sah */ export const SIGHT = 90;
/** Schritt eines Schnappschusses → Orte der Gegner darin */ export type Sightings = Map<number, ReadonlyMap<number, Seen>>;

/** Bindet einen Spieler an die Welt des Spielservers: Eingabepuffer hinein, Schnappschüsse und Ereignisse hinaus. Den für alle gleichen Teil kodiert die Welt einmal (server/rooms/RoomWorld). */
export class HostLink {
  readonly player: Actor; private own: OwnDiff; private queue: (PlayerInput & { /** Schnappschuss, den er dabei sah */ sight?: number })[] = []; /** versäumte Schritte, die er noch gut hat */ private owed = 0; /** Schritte, die eine Rolle oder Parade sie beim Warten noch schützt */ private grace = GRACE; /** neuester Schnappschuss, den eine Eingabe nannte */ private basis = 0; /** gesetzt von der Welt des Raums */ views: Sightings | null = null; private last: PlayerInput = emptyInput(); private lastSeq = 0; private consumed = 0; /** erste Eingabe nach (Wieder-)Verbindung setzt die Zählung: Nach einem Neuladen beginnt der Spieler bei null */ private first = true;
  private ev: SimEvent[] = []; private transport: Transport | null = null; private starved = 0; /** kleinster Pufferstand und Schritte der laufenden Messung */ private low = Infinity; private measured = 0;
  /** hat seit der Verbindung noch keinen vollständigen Stand erhalten */ fresh = true;
  /** neuester Schnappschuss, den der Spieler bestätigt hat, und der neueste gesendete */ private seen = 0; private sent = 0; /** ausgelassene Schnappschüsse */ skipped = 0;
  /** zuletzt gesendeter Abschluss, leer = noch keiner */ private lastEnd = ''; private lastFinds = '';
  /** Geschichts-Flags des Spielers aus dieser Welt: Die Simulation meldet jedes nur einmal, hier überstehen sie Trennungen. */ private told = 0; private stories: string[] = [];
  /** geschlossene Dialoge; ihre Meldung kann mit der Verbindung verloren gehen, die Oberfläche bliebe dann gesperrt */ private closed = new Set<string>();
  private inWorld = false; /** hat die Welt schon einmal betreten */ private arrived = false;
  /** Der Spieler hat die Welt betreten; bis dahin ist seine Figur geschützt */ get entered() { return this.inWorld; }
  set entered(v: boolean) { const now = v && !this.inWorld; this.inWorld = v; if (now) { this.arrived = true; this.welcome(); } }
  /** letzte Eingabe, die eine Absicht erkennen lässt (Schritt der Welt) */ activeAt = 0;
  /** `beside`: Er kommt mitten in der Mission dazu und erscheint neben dieser Figur, geschützt, bis er da ist. */
  constructor(readonly world: World, readonly session: number, setup: PlayerSetup, o: { tint?: 0 | 1 | 2 | 3; beside?: number } = {}) { this.player = o.beside === undefined ? world.addPlayer(setup, o.tint) : world.join(setup, o.beside, o.tint); if (o.beside !== undefined) { this.player.mem.absent = this.player.away = true; this.arrived = true; /* Wer mitten hinein kommt, hält niemanden auf */ } this.own = new OwnDiff(this.player.id); }
  attach(t: Transport) { this.transport = t; this.consumed = 0; this.first = this.fresh = true; this.own.reset(); this.ev = []; this.queue = []; this.owed = this.basis = 0; this.inWorld = false; this.lastEnd = ''; }
  detach() { this.transport = null; this.queue = []; this.inWorld = false; }
  get connected() { return !!this.transport?.open; }
  receive(b: Uint8Array) {
    const d = decodeInputs(b); if (!d || d.session !== (this.session & 255) || !this.entered) return; this.acknowledge(d.seen);
    if (d.seen > this.basis && d.seen <= this.world.state.tick) this.basis = d.seen; const sight = d.seen && this.basis; // Niemand sieht wieder Älteres: Sonst suchte er sich aus, wo der Gegner stand
    if (this.first && d.list.length) { this.first = false; this.lastSeq = d.list[0]!.seq - 1; }
    for (const i of d.list) if (i.seq > this.lastSeq && i.seq < this.lastSeq + 6000) { this.lastSeq = i.seq; this.queue.push({ ...i, sight }); if (i.buttons || i.mx || i.mz) this.activeAt = this.world.state.tick; }
    if (this.queue.length > DEBT) { const old = this.queue.splice(0, this.queue.length - DEBT); this.queue[0]!.buttons |= old.reduce((b, i) => b | i.buttons, 0); } // Tastendrücke überstehen auch ein langes Loch
  }
  acknowledge(tick: unknown) { if (typeof tick === 'number' && tick > this.seen && tick <= this.world.state.tick) this.seen = tick; }
  /** Der Dienst selbst hat Schritte versäumt */ credit(steps: number) { if (this.entered && this.connected) this.owed = Math.min(DEBT, this.owed + Math.max(0, steps)); }
  beforeTick() {
    const w = this.world, a = this.player; a.mem.absent = !this.entered || !this.connected; // solange zählen Siegel ihn nicht mit
    if (!!a.away !== a.mem.absent) a.away = a.mem.absent; // dasselbe für die Geräte der anderen
    a.mem.coming = !this.arrived && this.connected; // lädt zum Beginn noch: Auf ihn wartet der erste Kampf (sim/world/together)
    w.held.delete(a.id); w.bare.delete(a.id); w.sight.delete(a.id);
    if (a.mem.absent) { this.last = { ...emptyInput(), aimX: a.x, aimZ: a.z }; w.inputs.set(a.id, this.last); if (w.state.run.phase === 'active' && w.state.tick % 30 === 0 && w.isAlive(a)) w.status(a, 'invulnerable', 0.8); return; }
    // Die Figur macht genau einen Schritt je Eingabe, wie in der Vorhersage ihres Browsers. Fehlt eine, wartet sie und holt den Schritt nach: Schwankt die Leitung, stimmt der Ort danach trotzdem.
    const q = this.queue; if (w.state.tick % REGAIN === 0 && this.grace < GRACE) this.grace++;
    if (!q.length && ++this.starved <= WAIT) { this.low = 0; this.owed = Math.min(DEBT, this.owed + 1); w.held.add(a.id); if (sheltered(a) && --this.grace < 0) { this.grace = 0; w.bare.add(a.id); } return; }
    // Nach einem Aussetzer bliebe der Puffer sonst für immer voll und jede Aktion käme später an.
    this.low = Math.min(this.low, Math.max(0, q.length - 1)); const spare = ++this.measured >= SPAN && this.low > SPARE; if (this.measured >= SPAN) { this.measured = 0; this.low = Infinity; }
    if (q.length) { this.starved = 0; const most = Math.min(DEEP, spare ? q.length - 1 : DEEP);
      let hand = 0; for (let n = 0; n < HURRY && this.owed > 0 && q.length > most; n++) { this.owed--; const i = q.shift()!; hand |= i.buttons & BTN.interact; this.take(i); w.catchUp(a); }
      let i = q.shift()!; if (!this.owed) while (q.length >= most && q.length) { const n = q.shift()!; i = { ...n, buttons: n.buttons | i.buttons }; } // Rückstau ohne Guthaben abbauen, Tastendrücke behalten
      this.take(hand ? { ...i, buttons: i.buttons | hand } : i); // Benutzen zählt je Schritt der Welt: Ein kurzer Druck geht beim Nachholen nicht unter
    } else { this.owed = Math.min(DEBT, this.owed + 1); this.last = { ...this.last, mx: 0, mz: 0, buttons: this.last.buttons & BTN.guard }; } // Lücke: auslaufen lassen
    w.inputs.set(a.id, this.last);
  }
  /** Nimmt die nächste Eingabe samt dem, was der Spieler dabei sah */
  private take(i: PlayerInput & { sight?: number }) {
    const w = this.world, a = this.player, v = i.sight === undefined ? undefined : this.views?.get(i.sight); this.consumed = i.seq; this.last = sanitizeInput(i, a.x, a.z); w.inputs.set(a.id, this.last); if (v) w.sight.set(a.id, v); else w.sight.delete(a.id);
  }
  /** Nach Betreten der Welt: alles nachliefern, was Ereignis war und verloren gegangen sein kann. Der Browser verwirft Bekanntes. */
  private welcome() {
    if (!this.connected) return; const id = this.player.id;
    this.ev.push(...this.stories.map((flag): SimEvent => ({ type: 'story', playerId: id, flag })), ...[...this.closed].map((c): SimEvent => ({ type: 'dialogClose', playerId: id, id: c }))); this.world.reopenDialogs(id);
  }
  private get over() { const p = this.world.state.run.phase; return p === 'victory' || p === 'failed'; }
  /** Laufdaten des Spielers, jederzeit; die Phase ist nur nach Laufende endgültig. */
  result() {
    const r = this.world.state.run, run = { regionId: r.regionId, difficulty: r.difficulty, seed: r.seed, time: r.time, cleared: [...r.cleared], secrets: r.secrets, bossDown: r.bossDown, ...(r.fires ? { fires: r.fires } : {}), ...(r.doors ? { doors: [...r.doors], doorsClean: r.doorsClean, tricked: r.tricked } : {}), ...(r.frozen ? { frozen: true } : {}), ...(r.bells ? { bells: r.bells } : {}), ...(r.heard ? { heard: true } : {}), ...(r.through ? { through: true } : {}), ...(r.quest ? { quest: structuredClone(r.quest) } : {}), ...(r.tracks ? { tracks: r.tracks } : {}), ...(r.hunted ? { hunted: true } : {}), ...(r.cranks ? { cranks: r.cranks } : {}), ...(r.scorched ? { scorched: true } : {}), ...(r.climb ? { climb: structuredClone(r.climb) } : {}), ...(r.sea ? { sea: { ...r.sea, lit: [...r.sea.lit] } } : {}), ...morningBrief(r) };
    return { phase: r.phase === 'victory' ? 'victory' as const : 'failed' as const, run, loot: structuredClone(this.world.lootOf(this.player.id)), story: [...this.stories] };
  }
  /** Abschluss des Laufs für den Spieler; null, solange der Lauf nicht beendet ist. */
  summary(): Extract<HostMsg, { t: 'end' }> | null { return this.over ? { t: 'end', session: this.session, ...this.result(), tick: this.world.state.tick } : null; }
  /** Ereignisse eines Schritts: Eigenes merken und vormerken. Was alle angeht, sendet die Welt gemeinsam. */
  collect(e: SimEvent[]) {
    const id = this.player.id;
    for (const x of e) {
      if (!personal(x) || x.playerId !== id) continue;
      if (x.type === 'story') { /* Von einem gemerkten Wert zählt nur der letzte */ if (isOwnFlag(x.flag)) this.stories = this.stories.filter((f) => !isOwnFlag(f) || ownKey(f) !== ownKey(x.flag)); if (!this.stories.includes(x.flag)) { this.stories.push(x.flag); this.told++; } } else if (x.type === 'dialogClose') this.closed.add(x.id); else if (x.type === 'dialog') this.closed.delete(x.dialog.id);
      if (this.connected) this.ev.push(x);
    }
  }
  /** Sendet den Stand dieses Schritts. `all`: gemeinsamer Teil als fertiges JSON, `ev`: gemeinsame Ereignisse, ebenso, ohne Klammern. `end`: Abschluss vollständig vergleichen. */
  send(all: string, ev: string, snapshot: () => Uint8Array, end: boolean) {
    const t = this.transport; if (!t?.open) return; const s = this.world.state, patch = this.own.patch(s), mine = this.ev.map(eventJson).join(','); this.ev = []; if (this.fresh) { this.fresh = false; this.seen = this.sent = s.tick; }
    if (all !== 'null' || patch || ev || mine) t.sendReliable(`{"t":"tick","session":${this.session},"tick":${s.tick},"ack":${this.consumed},"all":${all},"patch":${patch ? JSON.stringify(patch) : 'null'},"ev":[${ev}${ev && mine ? ',' : ''}${mine}]}`);
    // 'end' immer hinter dem 'tick' mit den Ereignissen bis zu diesem Zeitpunkt; später Aufgesammeltes löst ein neues 'end' aus.
    if (this.over) this.sendEnd(end || !this.lastEnd);
    // Nach einem Funkloch soll der neueste Stand kommen, kein Film der Vergangenheit. Ein Webserver davor speichert zwischen, darum zählt auch die Bestätigung des Spielers.
    if ((t.backlog ?? 0) > FULL || (this.entered && this.sent - this.seen > LAG)) { this.skipped++; return; }
    this.sent = s.tick; t.sendFast(stampAck(snapshot(), this.consumed, this.player));
  }
  /** Sendet den Abschluss bei Änderung. `full` vergleicht alles, sonst zählen nur Funde (Schadenszahlen ändern sich laufend). */
  private sendEnd(full: boolean) {
    const l = this.world.lootOf(this.player.id), finds = JSON.stringify([l.xp, l.resources, l.items.length, this.told]); if (!full && finds === this.lastFinds) return;
    const m = this.summary()!, { tick, ...rest } = m, j = JSON.stringify(rest); this.lastFinds = finds; if (j !== this.lastEnd) { this.lastEnd = j; this.transport?.sendReliable(JSON.stringify(m)); }
  }
  /** Der Platz ist endgültig frei: Figur entfernen. */
  dispose() { this.detach(); this.world.held.delete(this.player.id); this.world.bare.delete(this.player.id); this.world.sight.delete(this.player.id); this.world.removeActor(this.player.id); }
}
/** Ereignis nur für einen Spieler; Segen und Pings sehen alle */
export const personal = (e: SimEvent): e is Extract<SimEvent, { playerId: number }> => 'playerId' in e && e.type !== 'boon' && e.type !== 'ping';
