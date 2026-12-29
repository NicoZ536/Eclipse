import { syncLoose } from '../sim/colliders';
import { haulOf, integrate } from '../sim/movement';
import type { GameSession } from '../contracts/app';
import type { Actor, GameCommand, MapSpec, PlayerInput, PlayerSetup, SimEvent, WorldState, LevelMap, RunPlayerLoot } from '../contracts/sim';
import type { RegionId } from '../contracts/ids';
import { BTN, TICK, TIRED, WINDED } from '../contracts/sim';
import { World, emptyIntent } from '../sim/World';
import { dodgeOf, playAnim, setAction } from '../sim/combat/actions';
import { Abilities } from '../sim/registry';
import { clamp, lerp, lerpAngle, hypot } from '../core/math';
import { rideAlong } from '../sim/world/sea/boat';
import { CLOGGED, type Transport } from './transport';
import type { RoomClientMsg } from '../contracts/net';
import { Writer, asSent, encodeInputs, type HostMsg } from './protocol';
import { sanitizeInput } from './validate';
import { applyBars, applyFast, applyPatch, decodeSnapshot, emptyState, foretell, fullEvent, runSoon, tickDerived, type Snapshot } from './replicate';

type Tick = Extract<HostMsg, { t: 'tick' }>; type End = Extract<HostMsg, { t: 'end' }>;
/** Ereignisse, die nur gezeigt und gehört werden. Nach einer Lücke (Seite war verdeckt) spielten sie sich sonst alle auf einmal ab. */
const FLEETING = new Set<SimEvent['type']>(['hit', 'heal', 'miss', 'parry', 'cast', 'dodge', 'step', 'status', 'stagger', 'spawn', 'fx', 'synergy', 'bark', 'shake', 'ping', 'denied']), /** ältere (Schritte) entfallen */ STALE = 120;
/** So viele Ticks darf der Server einen Tastendruck puffern, bevor er ihn ausführt oder ablehnt (Eingabepuffer in combat/control, aufgerundet). */
const HOLD = 20;
/** Sekunden ohne Schnappschuss, ab denen die eigene Figur ausläuft: Der Server hält sie dann auch an, sonst spränge sie danach um Meter zurück. */
const FADE = 0.4;
/** Rundung von Energie und Ausdauer im Schnappschuss (Anteil am Höchstwert); Kleineres ist keine Abweichung */ const GRAIN = 1.5 / 255;
/** Ab hier gilt der Ort als abweichend (m): Auch Millimeter führen an einer Ecke irgendwann auf die andere Seite */ const EXACT = 5e-4;
/** Rundung der Abklingzeiten auf der Leitung (s) */ const COOL_GRAIN = 0.012;
/** Gegner bis hierher (m) kennt die Vorhersage */ const AROUND = 9;
/** Eigene Treffer zeigt der Browser, sobald sie eintreffen, statt sie wie das Bild der anderen zurückzuhalten. Kommen so viele Nachrichten ohne ein Bild dazwischen, stand die Seite: Dann gilt wieder die Reihe. */ const PROMPT = 10;
/** So weit eilen Warnflächen dem Bild höchstens voraus (s): Bei sehr schlechter Leitung soll Warnung und Schlag noch zusammengehören. */ const FORESIGHT = 0.35;
/** Eingaben, die jedes Paket wiederholt, falls eines unterwegs entfällt */ const AGAIN = 2;

/**
 * Welt eines Raums: Alles Fremde wird mit kleiner Verzögerung interpoliert, die eigene Figur sofort vorhergesagt.
 * Die Vorhersage nutzt denselben Steuerungs-, Aktions- und Bewegungscode wie der Server; Abweichungen werden weich ausgeglichen.
 */
export class ClientSession implements GameSession {
  /** Alle, die gerade gemeinsam aufbrechen; fehlt, wer dazukommt oder zurückkehrt */ crew: Extract<HostMsg, { t: 'start' }>['crew'];
  /** Vorsprung des Servers vor dem Bild, geglättet, höchstens `FORESIGHT` */ ahead = 0;
  readonly role = 'client' as const; readonly state: WorldState; readonly map: LevelMap; reach?: RegionId[]; alpha = 1;
  private pred: World; private me: Actor; private acc = 0; private seq = 0; private hist: { seq: number; x: number; z: number; energy: number; stamina: number; /** Abklingzeiten davor */ cd: Record<string, number>; /** Tempo und Stoß dieses Schritts */ vx: number; vz: number; kx: number; kz: number }[] = []; private pendingInputs: PlayerInput[] = []; private ack = 0;
  private snaps: Snapshot[] = []; private msgs: (Tick | End)[] = []; private out: SimEvent[] = [];
  private clock = 0; private offset: number | null = null; private jitter = 0.01; private offX = 0; private offZ = 0; private lastStagger = 0; private final: End | null = null;
  /** vorhergesagte Einsätze und Ablehnungen, die der Server noch bestätigen muss */ private expect: { key: string; seq: number }[] = []; private refused: { reason: string; at: number }[] = [];
  /** eigene Abklingzeiten, wie der Server sie zuletzt nannte (Serverzeit ihres Endes) */ private ends: Record<string, number> | null = null;
  /** eigene Zustände, wie der Server sie zuletzt nannte: Für die Vorhersage gelten sie beim Eintreffen, nicht erst im verspäteten Bild */ private states: (Actor['statuses'][number] & { end: number })[] | null = null; /** … und solche, die die Vorhersage selbst ausgelöst hat, bis der Server sie nennt */ private hoped = new Map<string, Actor['statuses'][number] & { end: number; seq: number }>();
  private flags = new Set<string>(); private dialogs = new Set<string>(); private closed = new Set<string>();
  private w = new Writer(); private lastSnapAt = 0; private entered = false; /** Der Spieler will hinein; die Meldung geht hinaus, sobald eine Leitung steht */ private wanted = false; private boons = ''; /** Nachrichten seit dem letzten Bild */ private unseen = 0; /** letzte abgeschickte Eingabe */ private told = 0; /** Schnappschuss, nach dem die Eingaben des nächsten Pakets die Gegner kennen. Das Paket nennt ihn, damit der Server mit denselben Orten rechnet. */ private basis: Snapshot | null = null;
  constructor(readonly sessionNo: number, spec: MapSpec, readonly localId: number, setup: PlayerSetup, private transport: Transport | null, /** schon vorhandene Karte */ map?: LevelMap) {
    this.pred = new World(spec, map); this.map = this.pred.map; this.state = emptyState(spec);
    this.pred.state.interactables = []; this.me = this.pred.addPlayer(setup); this.pred.drain();
    // Getroffen wird nur auf dem Server: Die Abbilder der Gegner geben Ziel und Hindernis, mehr nicht
    const { status } = this.pred; this.pred.damage = () => 0; this.pred.status = (t, id, ...x) => { if (t !== this.me) return; status.call(this.pred, t, id, ...x); const s = this.me.statuses.find((q) => q.id === id); if (s) this.hoped.set(id, { ...s, end: this.hostNow() + s.t, seq: this.seq }); };
  }
  attach(t: Transport) { this.transport = t; this.snaps = []; this.basis = null; this.msgs = []; this.expect = []; this.refused = []; this.ends = null; this.states = null; this.hoped.clear(); this.offset = null; this.entered = false; if (this.wanted) this.enter(); }
  detach() { this.transport = null; }
  private send(m: RoomClientMsg) { this.transport?.sendReliable(JSON.stringify(m)); }
  /** Meldet dem Server, dass der Spieler die Welt wirklich sieht; vorher ist seine Figur geschützt. */
  enter() { this.wanted = true; if (this.transport && !this.entered) { this.entered = true; this.send({ t: 'entered', session: this.sessionNo }); } }
  /** Steht die Welt? Beim Umzug aus dem Alleinlauf bleibt bis dahin die alte Sitzung im Bild; Karte und Umgebung sind dieselben Objekte. */ get ready() { return this.snaps.length > 0 && !!this.self(); }
  /** Schritt des neuesten Schnappschusses */ get seen() { return this.snaps[this.snaps.length - 1]?.tick ?? 0; }
  /** Sekunden seit dem letzten Schnappschuss (Verbindungsanzeige) */ get silence() { return this.clock - this.lastSnapAt; }

  onServer(m: HostMsg) {
    // Beides läuft durch dieselbe Warteschlange: Der Abschluss gilt erst nach allen Ereignissen davor.
    if ((m.t !== 'tick' && m.t !== 'end') || m.session !== this.sessionNo) return; this.msgs.push(m); if (m.t === 'tick') { for (const e of m.ev) fullEvent(e); foretell(this.state, m.all); for (const o of m.all?.set?.actors ?? []) if (o.id === this.localId && o.st) this.states = o.st; for (const o of m.patch?.set?.actors ?? []) if (o.id === this.localId && o.cd) this.ends = o.cd; }
    if (m.t === 'tick' && ++this.unseen <= PROMPT && this.ready && m.ev.some((e) => this.mine(e))) { const now: SimEvent[] = [], later: SimEvent[] = []; for (const e of m.ev) (this.mine(e) ? now : later).push(e); m.ev = later; for (const e of now) this.emit(e); }
  }
  /** Treffer des eigenen Helden und an ihm */
  private mine(e: SimEvent) { return e.type === 'hit' && !e.dot && (e.srcId === this.localId || e.dstId === this.localId); }
  /** Wendet den Abschluss des Servers sofort und endgültig an; spätere Ticks ändern Phase und Beute nicht mehr, nur ein neuerer Abschluss. */
  finish(m: End) {
    if (m.session !== this.sessionNo || (this.final && (m.tick ?? 0) < (this.final.tick ?? 0))) return; this.final = m; this.settle();
    for (const flag of m.story ?? []) this.emit({ type: 'story', playerId: this.localId, flag });
  }
  private settle() { const m = this.final, r = this.state.run; if (m) { Object.assign(r, m.run, { phase: m.phase }); r.loot[this.localId] = m.loot; } }
  /** Gibt ein Ereignis des Servers weiter. Geschichts-Flags, offene und geschlossene Dialoge sendet er nach einer Trennung vorsorglich erneut. */
  private emit(e: SimEvent) {
    if (e.type === 'story' && e.playerId === this.localId) { if (this.flags.has(e.flag)) return; this.flags.add(e.flag); }
    else if (e.type === 'dialog' && e.playerId === this.localId) { if (this.dialogs.has(e.dialog.id)) return; this.dialogs.add(e.dialog.id); this.closed.delete(e.dialog.id); }
    else if (e.type === 'dialogClose' && e.playerId === this.localId) { if (this.closed.has(e.id)) return; this.closed.add(e.id); this.dialogs.delete(e.id); }
    this.out.push(e);
  }
  onFast(b: Uint8Array) {
    const s = decodeSnapshot(b); if (!s || s.session !== (this.sessionNo & 255)) return; this.lastSnapAt = this.clock;
    const d = s.time - this.clock; if (this.offset === null || Math.abs(d - this.offset) > 0.6) this.offset = d; else { this.jitter = lerp(this.jitter, Math.abs(d - this.offset), 0.05); this.offset = lerp(this.offset, d, d > this.offset ? 0.12 : 0.03); }
    const last = this.snaps[this.snaps.length - 1]; if (last && s.tick <= last.tick) { if (s.tick < last.tick) { this.snaps.push(s); this.snaps.sort((a, b2) => a.tick - b2.tick); } return; }
    this.snaps.push(s); if (this.snaps.length > 40) this.snaps.shift(); this.reconcile(s);
  }
  private reconcile(s: Snapshot) {
    const f = s.actors.get(this.localId); if (!f) return; const m = this.me; m.hp = f.hp; m.shield = f.shield; m.ult = f.ult; m.poise = f.poise * m.maxPoise;
    if (s.ack <= this.ack && this.ack) return; this.ack = s.ack;
    let done = 0; while (done < this.pendingInputs.length && this.pendingInputs[done]!.seq <= s.ack) done++; if (done) this.pendingInputs.splice(0, done); const i = this.hist.findIndex((h) => h.seq === s.ack), h = this.hist[i];
    if (!h) { if (!this.hist.length || hypot(s.x - m.x, s.z - m.z) > 3) this.snapTo(s.x, s.z, f.f); return; }
    this.hist.splice(0, i); this.coolDown(s.time); const ex = s.x - h.x, ez = s.z - h.z, e = hypot(ex, ez);
    if (e > EXACT) { const { x, z } = m; this.replay(s.x, s.z); if (e < 3) { this.offX += x - m.x; this.offZ += z - m.z; } else this.offX = this.offZ = 0; }
    // Energie und Ausdauer wie der Ort: Verglichen wird mit dem, was zu dieser Eingabe vorhergesagt war. Der heutige Wert ist dem Schnappschuss um den ganzen Weg der Leitung voraus.
    const de = f.energy * m.stats.maxEnergy - h.energy, ds = f.stamina * m.stats.maxStamina - h.stamina, el = Math.abs(de) > m.stats.maxEnergy * GRAIN, sl = Math.abs(ds) > m.stats.maxStamina * GRAIN;
    if (el || sl) { for (const q of this.hist) { if (el) q.energy += de; if (sl) q.stamina += ds; } if (el) m.energy = clamp(m.energy + de, 0, m.stats.maxEnergy); if (sl) m.stamina = clamp(m.stamina + ds, 0, m.stats.maxStamina); }
  }
  /**
   * Geht den schon vorhergesagten Weg vom berichtigten Ort aus noch einmal, mit denselben Schritten und an denselben Wänden. Ihn starr zu verschieben führte neben einer Wand hinein: Jeder Schritt danach
   * war wieder falsch, und nach einem Stoß oder Funkloch zitterte der Held dort eine Sekunde lang.
   */
  private replay(x: number, z: number) {
    const m = this.me, l = this.hist, { gates } = this.pred.state, a = { x, z, vx: 0, vz: 0, kx: 0, kz: 0, radius: m.radius }; let fromX = l[0]!.x, fromZ = l[0]!.z, px = x, pz = z; l[0]!.x = x; l[0]!.z = z;
    for (let i = 1; i < l.length; i++) {
      const q = l[i]!, dx = q.x - fromX, dz = q.z - fromZ, far = hypot(dx, dz) > (hypot(q.vx, q.vz) + hypot(q.kx, q.kz)) * TICK + 0.3; fromX = q.x; fromZ = q.z; px = a.x; pz = a.z;
      if (far) { a.x = q.x; a.z = q.z; } /* ein Sprung führt an einen Ort, nicht um eine Strecke weiter */ else { a.vx = q.vx; a.vz = q.vz; a.kx = q.kx; a.kz = q.kz; integrate(this.map, gates, a, TICK); } q.x = a.x; q.z = a.z;
    }
    m.x = a.x; m.z = a.z; m.px = px; m.pz = pz;
  }
  private snapTo(x: number, z: number, f: number) { const m = this.me; for (const q of this.hist) { q.x = x; q.z = z; } // sonst wendet der nächste Abgleich dieselbe Korrektur erneut an
    m.x = m.px = x; m.z = m.pz = z; m.facing = m.pf = f; m.vx = m.vz = m.kx = m.kz = 0; this.offX = this.offZ = 0; }

  update(dt: number, input: PlayerInput) {
    this.clock += dt; this.unseen = 0; const s = this.state;
    if (this.offset !== null) { const target = this.clock + this.offset - clamp(0.075 + this.jitter * 3, 0.08, 0.25); s.time = Math.abs(target - s.time) > 0.5 ? target : Math.max(s.time, lerp(s.time + dt, target, 0.1)); s.tick = Math.round(s.time / TICK); }
    // Ohne Schnappschüsse läuft keine Uhr: Dann darf der Abschluss nicht warten.
    const flush = this.offset === null && this.msgs.some((m) => m.t === 'end');
    while (this.msgs.length) { const m = this.msgs[0]!; if (!flush && (m.tick ?? 0) > s.tick && !(m.t === 'tick' && m.all?.full)) break; this.msgs.shift(); if (m.t === 'end') this.finish(m); else this.apply(m); }
    this.interpolate(); tickDerived(s, dt, this.localId); this.foresee(dt); this.syncPrediction();
    this.acc = Math.min(this.acc + dt, 0.12);
    while (this.acc >= TICK) { this.acc -= TICK; this.predict(input); }
    this.alpha = this.acc / TICK; const k = Math.exp(-12 * dt); this.offX *= k; this.offZ *= k; this.publish(); this.ride();
  }
  /** Was am Boden angekündigt ist, zeigt der Browser für den Augenblick, in dem die jetzige Eingabe beim Server wirkt. Sonst füllte sich die Fläche um Leitung und Bildpuffer zu spät: Wer am Ende herausrollt, wäre schon getroffen. */
  private foresee(dt: number) {
    const s = this.state; this.ahead += (clamp(this.offset === null ? 0 : this.hostNow() - s.time, 0, FORESIGHT) - this.ahead) * (1 - Math.exp(-3 * dt)); const now = s.time + this.ahead; for (const a of s.actors) if (a.team === 'foes') runSoon(a, now);
  }
  private predict(input: PlayerInput) {
    const m = this.me, go = clamp(1 - (this.silence - FADE) / 0.2, 0, 1), sent = asSent({ ...input, mx: input.mx * go, mz: input.mz * go, seq: ++this.seq }), i = sanitizeInput(sent, m.x, m.z); this.pred.inputs.set(m.id, i); const cds = { ...m.cooldowns }, { kx, kz } = m; if (this.seq % 2 || !this.basis) this.basis = this.snaps[this.snaps.length - 1] ?? null;
    this.pred.state.time = this.clock + (this.offset ?? 0);
    try { this.pred.stepPredicted(this.bodies()); } catch (e) { console.warn('Vorhersage übersprungen', e); }
    this.hist.push({ seq: i.seq, x: m.x, z: m.z, energy: m.energy, stamina: m.stamina, cd: cds, vx: m.vx, vz: m.vz, kx, kz }); if (this.hist.length > 180) this.hist.shift();
    if (m.mem.winded && !m.action && sent.buttons & BTN.sprint) sent.buttons |= WINDED;
    for (const e of this.pred.drain()) {
      if (e.type === 'cast' || e.type === 'dodge') { this.expect.push({ key: keyOf(e), seq: i.seq }); if (this.expect.length > 40) this.expect.shift(); this.out.push({ ...e, actorId: this.localId }); }
      else if (e.type === 'denied') { if (e.reason === 'stamina') sent.buttons |= TIRED; this.refused.push({ reason: e.reason, at: this.clock }); if (this.refused.length > 20) this.refused.shift(); this.out.push({ ...e, playerId: this.localId }); }
    }
    this.pendingInputs.push(sent); if (this.pendingInputs.length > 120) this.pendingInputs.shift();
    // Die Leitung ist geordnet: Neues und eine kleine Wiederholung genügen. Staut sie sich, entfällt das Paket ganz; das nächste nimmt alles mit, was noch fehlt.
    const t = this.transport; if (this.seq % 2 === 0 && t && (t.backlog ?? 0) < CLOGGED) { t.sendFast(encodeInputs(this.w, this.sessionNo, this.basis?.tick ?? 0, this.pendingInputs.slice(-Math.min(32, Math.max(1, this.seq - this.told) + AGAIN)))); this.told = this.seq; }
  }
  private near: Actor[] = []; /** wiederverwendete Abbilder, damit je Schritt nichts Neues entsteht */ private ghosts: Actor[] = [];
  /** Gegner ringsum, an ihrem neuesten bekannten Ort. Das Bild zeigt sie etwas später; ihr Tempo weiterzurechnen macht es schlechter, weil sie vor dem Helden stehen bleiben (gemessen). */
  private bodies(): readonly Actor[] {
    const l = this.near, s = this.basis, m = this.me; let n = 0; if (!s || m.dead || m.downed) return [];
    for (const a of this.state.actors) {
      if ((a.team !== 'foes' && !a.defId.startsWith('ward_')) || a.dead || a.downed) continue; const f = s.actors.get(a.id); if (f && f.hp <= 0) continue; /* gefallen, im verspäteten Bild steht er noch */ const x = f ? f.x : a.x, z = f ? f.z : a.z; if (hypot(x - m.x, z - m.z) > AROUND) continue;
      const b = (this.ghosts[n] ??= { mem: {}, cooldowns: {}, anim: { clip: 'idle', t: 0, dur: 0, seq: 0 }, intent: emptyIntent(), action: null, setup: null, look: null, elite: [], guarding: false, ownerId: 0, energy: 0, stamina: 0, ult: 0, poise: 0, shield: 0, dead: false, downed: false, vx: 0, vz: 0, facing: 0, pf: 0 } as unknown as Actor);
      b.id = a.id; b.kind = a.kind; b.team = a.team; b.defId = a.defId; b.radius = a.radius; b.stats = a.stats; b.statuses = a.statuses; b.boss = a.boss; b.midboss = a.midboss; b.maxPoise = a.maxPoise; b.level = a.level; b.scale = a.scale; b.hp = Math.max(1, a.hp); b.x = b.px = x; b.z = b.pz = z; b.y = f ? f.y : a.y; b.facing = b.pf = f ? f.f : a.facing; /* der Schattenstoß landet im Rücken */ b.vx = b.vz = b.kx = b.kz = 0; b.dead = b.downed = false; l[n++] = b;
    }
    l.length = n; return l;
  }
  private apply(m: Tick) {
    if (this.final && m.patch) m.patch.loot = undefined; const all = m.all ?? null; let own = false;
    for (const p of [all, m.patch]) if (p) { applyPatch(this.state, p); own ||= !!p.full || !!p.set?.actors?.some((x) => x.id === this.localId); }
    if (all || m.patch) { this.settle(); const a = this.self(); if (a && own) this.fromServer(a); if (all?.run || m.patch?.run) this.syncBoons(); }
    const old = this.state.tick - m.tick > STALE;
    for (const e of m.ev) {
      if (old && FLEETING.has(e.type)) continue;
      if ((e.type === 'cast' || e.type === 'dodge') && e.actorId === this.localId) { if (this.foreseen(keyOf(e))) continue; this.adopt(e.type === 'dodge' ? 'dodge' : e.ability); }
      else if (e.type === 'denied' && e.playerId === this.localId && this.alreadyRefused(e.reason)) continue;
      this.emit(e);
    }
    // Was der Server längst verarbeitet hat, ohne es auszuführen, war eine falsche Vorhersage.
    const ack = m.ack ?? 0; this.expect = this.expect.filter((q) => q.seq + HOLD >= ack);
  }
  private self() { for (const a of this.state.actors) if (a.id === this.localId) return a; return undefined; }
  /** Hat die Vorhersage diesen Einsatz schon gezeigt? Bei Angriffsketten darf das Glied abweichen. */
  private foreseen(key: string) {
    let i = this.expect.findIndex((q) => q.key === key); const light = lightPhase(key); if (i < 0 && light) i = this.expect.findIndex((q) => lightPhase(q.key) === light);
    if (i < 0) return false; this.expect.splice(i, 1); return true;
  }
  private alreadyRefused(reason: string) {
    this.refused = this.refused.filter((q) => this.clock - q.at < 0.5 + this.lead); const i = this.refused.findIndex((q) => q.reason === reason); if (i < 0) return false; this.refused.splice(i, 1); return true;
  }
  /** Sekunden, die die Vorhersage dem letzten Snapshot voraus ist (noch unbestätigte Eingaben). */
  private get lead() { const l = this.snaps[this.snaps.length - 1]; return l?.ack ? clamp((this.seq - l.ack) * TICK, 0, 0.6) : 0; }
  /** Serverzeit, zu der die gerade vorhergesagte Eingabe dort wirkt. */
  private hostNow() { const l = this.snaps[this.snaps.length - 1], c = this.clock + (this.offset ?? 0); return l ? Math.max(c, l.time + this.lead) : c; }
  /** Übernimmt eine nicht vorhergesagte Aktion des Servers samt bereits verstrichener Zeit. */
  private adopt(id: string) {
    const m = this.me, ac = this.self()?.mem.ac; if (!ac || ac.id !== id || m.dead || m.downed || (m.action && m.action.phase !== 'recover')) return;
    const t = Math.max(0, this.hostNow() - ac.start), act = ac.windup + ac.active; if (t >= act + ac.recover) return;
    setAction(m, id, ac.windup, ac.active, ac.recover, Abilities.find(id)?.anim ?? 'dodge', ac.aim); m.anim.t = t; m.facing = ac.aim; m.guarding = false; if (m.mem.buf === id) m.mem.buf = null;
    Object.assign(m.action!, { t, phase: t < ac.windup ? 'windup' : t < act ? 'active' : 'recover', aimX: ac.aimX, aimZ: ac.aimZ, targetId: ac.targetId }); if (id === 'dodge') m.mem.dodge = dodgeOf(m);
  }
  /** Übernimmt vom Server bestimmte Eigenschaften der eigenen Figur in die Vorhersage. */
  private fromServer(a: Actor) {
    const m = this.me; m.stats = structuredClone(a.stats); m.maxPoise = a.maxPoise; m.level = a.level; m.potions = a.potions; m.radius = a.radius;
    if (a.dead !== m.dead || a.downed !== m.downed) {
      m.dead = a.dead; m.downed = a.downed; m.action = null; m.guarding = false; m.y = 0; m.mem.dash = undefined; if (a.dead) playAnim(m, 'death'); else if (a.downed) playAnim(m, 'downed'); else playAnim(m, 'revive', 0.8);
      const l = this.snaps[this.snaps.length - 1], f = l?.actors.get(this.localId); if (f) this.snapTo(l!.x, l!.z, f.f);
    }
    const ac = a.mem.ac; if (ac && (ac.id === 'stagger' || ac.id === 'hit') && ac.start > this.lastStagger) { this.lastStagger = ac.start; this.stagger(ac); }
  }
  /** Taumeln endet in der Vorhersage bei derselben Eingabe wie beim Server, also um die bereits verstrichene Zeit früher. */
  private stagger(ac: { id: string; start: number; recover: number }) {
    const m = this.me, t = Math.max(0, this.hostNow() - ac.start), own = m.action; if (m.dead || m.downed) return;
    if (own && own.t < t && (t >= ac.recover || (ac.id === 'hit' && own.id === 'dodge'))) return; // Aktion begann erst nach dem Treffer
    if (t >= ac.recover) { m.action = null; return; }
    setAction(m, ac.id, 0, 0, ac.recover, ac.id as 'stagger' | 'hit'); m.action!.t = t; m.anim.dur = ac.recover - t;
  }
  private syncBoons() { const bj = JSON.stringify(this.state.run.boons[this.localId] ?? []); if (bj !== this.boons) { this.boons = bj; this.pred.state.run.boons[this.me.id] = JSON.parse(bj); this.me.mem.fx = undefined; } }
  /**
   * Abklingzeiten wie Ort und Energie: Verglichen wird mit dem, was nach derselben Eingabe vorhergesagt war (`hist[0]`), nicht mit einer geschätzten Uhr. Sie laufen auf beiden Seiten mit den
   * Schritten der Figur; am Ende der Frist entscheidet ein Schritt, ob die Fähigkeit kommt. `time`: Zeit des Schnappschusses, zu dem `ends` gehört
   */
  private coolDown(time: number) {
    const { ends, me: { cooldowns: now } } = this; if (!ends) return; const then = this.hist[1]?.cd ?? now;
    for (const k of new Set([...Object.keys(ends), ...Object.keys(then)])) {
      let left = Math.max(0, (ends[k] ?? 0) - time), was = then[k] ?? 0; if (Math.abs(left - was) < COOL_GRAIN) continue;
      // Von dort an läuft die Frist neu, bis die Vorhersage die Fähigkeit wieder eingesetzt hat: Darüber urteilt erst eine spätere Antwort.
      for (let i = 1; i <= this.hist.length; i++) { const c = i < this.hist.length ? this.hist[i]!.cd : now, v = c[k] ?? 0; if (v > was + 0.001) break; was = v; if (left > 0) c[k] = left; else delete c[k]; left = Math.max(0, left - TICK); }
    }
  }
  /** Zustände, die gelten, wenn die jetzige Eingabe beim Server wirkt */
  private syncStates() {
    const l: Actor['statuses'] = [], m = this.me, now = this.hostNow(); for (const x of this.states ?? []) if (x.end > now) l.push({ ...x, t: x.end - now });
    for (const [id, x] of this.hoped) if (this.ack >= x.seq + HOLD || x.end <= now || this.states?.some((q) => q.id === id)) this.hoped.delete(id); else l.push({ ...x, t: x.end - now }); if (l.length || m.statuses.length) m.statuses = l;
  }
  private syncPrediction() { this.syncStates(); this.pred.state.gates = this.state.gates; syncLoose(this.map, this.state.interactables); this.pred.mem.haul = haulOf(this.state.interactables); this.pred.state.run.phase = this.state.run.phase; }
  private interpolate() {
    const s = this.state, l = this.snaps; if (!l.length) return; while (l.length > 2 && l[1]!.time <= s.time) l.shift();
    const p = l[0]!, n = l[1] ?? p, k = n === p ? 0 : clamp((s.time - p.time) / (n.time - p.time), 0, 1.25); s.run.time = lerp(p.runTime, n.runTime, k); s.run.endT = s.run.phase === 'victory' || s.run.phase === 'failed' ? n.endT : 0;
    for (const a of s.actors) { if (a.id === this.localId) { const q = l[l.length - 1]!.actors.get(a.id); if (q) applyBars(a, q); continue; } const x = p.actors.get(a.id), y = n.actors.get(a.id); if (x || y) applyFast(a, x ?? y!, y ?? x!, k, lerpAngle); }
    for (const o of s.projectiles) { const y = n.projectiles.get(o.id) ?? p.projectiles.get(o.id); if (!y) continue; const d = (s.time - (n.projectiles.has(o.id) ? n.time : p.time)) * y.speed; o.x = o.px = y.x + Math.sin(y.dir) * d; o.z = o.pz = y.z + Math.cos(y.dir) * d; o.dir = y.dir; o.speed = y.speed; o.y = y.y; o.mem.hidden = false; }
  }
  /** Im Boot gibt es nichts vorherzusagen: Alle sitzen darin, und es folgt den geglätteten Schnappschüssen. */
  private ride() {
    const s = this.state, b = s.run.sea && s.interactables.find((i) => i.kind === 'boat'), a = this.self(), l = this.snaps, x = l[0]?.actors.get(this.localId), y = l[1]?.actors.get(this.localId) ?? x; if (!b || !a || !x || !y) return;
    const k = l[1] ? clamp((s.time - l[0]!.time) / (l[1].time - l[0]!.time), 0, 1.25) : 0, m = hypot(y.x - x.x, y.z - x.z) > 4 ? (k < 0.5 ? 0 : 1) : k, at = { x: lerp(x.x, y.x, m), z: lerp(x.z, y.z, m), f: lerpAngle(x.f, y.f, m) }; if (rideAlong(s.actors, b, a, at)) this.snapTo(a.x, a.z, a.facing);
  }
  /** Schreibt die Vorhersage in den sichtbaren Zustand. */
  private publish() {
    const a = this.self(), m = this.me; if (!a) return;
    a.x = m.x + this.offX; a.z = m.z + this.offZ; a.px = m.px + this.offX; a.pz = m.pz + this.offZ; a.facing = m.facing; a.pf = m.pf; a.vx = m.vx; a.vz = m.vz; a.y = m.y; a.stamina = m.stamina; a.energy = m.energy; a.cooldowns = m.cooldowns; a.guarding = m.guarding;
    a.action = m.action; a.anim = m.anim; a.setup = m.setup; a.look = m.look; // Belegung und Aussehen für Anzeige und Figur; der Server überträgt sie nicht
  }
  drain() { const e = this.out; if (e.length) this.out = []; return e; }
  /** Die Werte des Charakters rechnet der Server aus dem gespeicherten Stand; hier folgt nur die Vorhersage. Abbrechen darf allein der Raum. */
  command(c: GameCommand) { if (c.cmd === 'dialog') this.dialogs.delete(c.dialogId); if (c.cmd === 'setup') this.pred.updateSetup(this.me.id, c.setup); else if (c.cmd !== 'abandon') this.send({ t: 'cmd', c }); }
  dispose() { this.transport = null; }
}
const keyOf = (e: Extract<SimEvent, { type: 'cast' | 'dodge' }>) => (e.type === 'dodge' ? 'dodge' : `${e.ability}:${e.phase}`);
/** Phase, falls der Schlüssel zu einem leichten Angriff gehört */
const lightPhase = (key: string) => { const [id, phase] = key.split(':'); return phase && Abilities.find(id!)?.slot === 'light' ? phase : null; };
export type { RunPlayerLoot };
