import type { GameSession } from '../contracts/app';
import type { Actor, GameCommand, MapSpec, PlayerInput, PlayerSetup, SimEvent, WorldState, LevelMap, RunPlayerLoot } from '../contracts/sim';
import { TICK } from '../contracts/sim';
import { World } from '../sim/World';
import { setAction } from '../sim/combat/actions';
import { clamp, lerp, lerpAngle } from '../core/math';
import type { Transport } from './transport';
import { Writer, encodeInputs, type ClientMsg, type HostMsg } from './protocol';
import { applyBars, applyFast, applyPatch, decodeSnapshot, emptyState, tickDerived, type Snapshot } from './replicate';

/**
 * Welt des Mitspielers: Alles Fremde wird mit kleiner Verzögerung interpoliert, die eigene Figur sofort vorhergesagt.
 * Die Vorhersage nutzt denselben Steuerungs-, Aktions- und Bewegungscode wie der Host; Abweichungen werden weich ausgeglichen.
 */
export class ClientSession implements GameSession {
  readonly role = 'client' as const; readonly state: WorldState; readonly map: LevelMap; alpha = 1;
  private pred: World; private me: Actor; private acc = 0; private seq = 0; private hist: { seq: number; x: number; z: number; cast: boolean }[] = []; private pendingInputs: PlayerInput[] = []; private ack = 0;
  private snaps: Snapshot[] = []; private msgs: { tick: number; m: Extract<HostMsg, { t: 'tick' }> }[] = []; private out: SimEvent[] = [];
  private clock = 0; private offset: number | null = null; private jitter = 0.01; private offX = 0; private offZ = 0; private lastStagger = 0; private w = new Writer(); private lastSnapAt = 0; private entered = false; private boons = '';
  constructor(readonly sessionNo: number, spec: MapSpec, readonly localId: number, setup: PlayerSetup, private transport: Transport | null) {
    this.pred = new World(spec); this.map = this.pred.map; this.state = emptyState(spec);
    this.pred.state.interactables = []; this.me = this.pred.addPlayer(setup); this.pred.drain();
  }
  attach(t: Transport) { this.transport = t; this.snaps = []; this.msgs = []; this.offset = null; const was = this.entered; this.entered = false; if (was) this.enter(); }
  detach() { this.transport = null; }
  private send(m: ClientMsg) { this.transport?.sendReliable(JSON.stringify(m)); }
  /** Meldet dem Host, dass der Spieler die Welt wirklich sieht; vorher ist seine Figur geschützt. */
  enter() { if (this.transport && !this.entered) { this.entered = true; this.send({ t: 'entered', session: this.sessionNo }); } }
  /** Sekunden seit dem letzten Snapshot (Verbindungsanzeige) */ get silence() { return this.clock - this.lastSnapAt; }

  onHost(m: HostMsg) {
    if (m.t === 'tick' && m.session === this.sessionNo) this.msgs.push({ tick: m.tick, m });
    else if (m.t === 'end' && m.session === this.sessionNo) this.state.run.loot[this.localId] = m.loot;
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
    this.pendingInputs = this.pendingInputs.filter((i) => i.seq > s.ack); const i = this.hist.findIndex((h) => h.seq === s.ack), h = this.hist[i];
    if (!h) { if (!this.hist.length || Math.hypot(f.x - m.x, f.z - m.z) > 3) this.snapTo(f.x, f.z, f.f); return; }
    this.hist.splice(0, i); const ex = f.x - h.x, ez = f.z - h.z, e = Math.hypot(ex, ez);
    if (e > 0.03) { for (const q of this.hist) { q.x += ex; q.z += ez; } m.x += ex; m.z += ez; m.px += ex; m.pz += ez; if (e < 3) { this.offX -= ex; this.offZ -= ez; } else this.offX = this.offZ = 0; }
    if (!this.hist.some((q) => q.cast)) { m.energy = f.energy * m.stats.maxEnergy; m.stamina = f.stamina * m.stats.maxStamina; }
  }
  private snapTo(x: number, z: number, f: number) { const m = this.me; m.x = m.px = x; m.z = m.pz = z; m.facing = m.pf = f; m.vx = m.vz = m.kx = m.kz = 0; this.offX = this.offZ = 0; }

  update(dt: number, input: PlayerInput) {
    this.clock += dt; const s = this.state;
    if (this.offset !== null) { const target = this.clock + this.offset - clamp(0.075 + this.jitter * 3, 0.08, 0.25); s.time = Math.abs(target - s.time) > 0.5 ? target : Math.max(s.time, lerp(s.time + dt, target, 0.1)); s.tick = Math.round(s.time / TICK); }
    while (this.msgs.length && (this.msgs[0]!.tick <= s.tick || this.msgs[0]!.m.patch?.full)) this.apply(this.msgs.shift()!.m);
    this.interpolate(); tickDerived(s, dt, this.localId); this.syncPrediction();
    this.acc = Math.min(this.acc + dt, 0.12);
    while (this.acc >= TICK) { this.acc -= TICK; this.predict(input); }
    this.alpha = this.acc / TICK; const k = Math.exp(-12 * dt); this.offX *= k; this.offZ *= k; this.publish();
  }
  private predict(input: PlayerInput) {
    const m = this.me, i = { ...input, seq: ++this.seq }; this.pred.inputs.set(m.id, i); const before = m.action;
    this.pred.state.time = this.clock + (this.offset ?? 0);
    try { this.pred.stepPredicted(); } catch (e) { console.warn('Vorhersage übersprungen', e); }
    const cast = m.action !== before && !!m.action; this.hist.push({ seq: i.seq, x: m.x, z: m.z, cast }); if (this.hist.length > 180) this.hist.shift();
    for (const e of this.pred.drain()) if (e.type === 'cast' || e.type === 'dodge') this.out.push({ ...e, actorId: this.localId }); else if (e.type === 'denied') this.out.push({ ...e, playerId: this.localId });
    this.pendingInputs.push(i); if (this.pendingInputs.length > 120) this.pendingInputs.shift();
    if (this.seq % 2 === 0) this.transport?.sendFast(encodeInputs(this.w, this.sessionNo, this.pendingInputs.slice(-8)));
  }
  private apply(m: Extract<HostMsg, { t: 'tick' }>) {
    if (m.patch) { applyPatch(this.state, m.patch); const a = this.state.actors.find((x) => x.id === this.localId); if (a) this.fromServer(a); }
    for (const e of m.ev) {
      if ((e.type === 'cast' || e.type === 'dodge') && e.actorId === this.localId) continue;
      const l = (this.state.run.loot[this.localId] ??= { xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 });
      if (e.type === 'pickup' && e.playerId === this.localId) { if (e.item) l.items.push(e.item); else if (e.resource) l.resources[e.resource] = (l.resources[e.resource] ?? 0) + e.amount; } else if (e.type === 'reward' && e.playerId === this.localId) l.xp += e.xp;
      this.out.push(e);
    }
  }
  /** Übernimmt vom Host bestimmte Eigenschaften der eigenen Figur in die Vorhersage. */
  private fromServer(a: Actor) {
    const m = this.me; m.stats = structuredClone(a.stats); m.maxPoise = a.maxPoise; m.level = a.level; m.potions = a.potions; m.radius = a.radius;
    if (a.dead !== m.dead || a.downed !== m.downed) { m.dead = a.dead; m.downed = a.downed; m.action = null; const f = this.snaps[this.snaps.length - 1]?.actors.get(this.localId); if (f) this.snapTo(f.x, f.z, f.f); }
    const now = this.clock + (this.offset ?? 0), cd = a.mem.cd ?? {}; for (const k in cd) if (cd[k] > now) m.cooldowns[k] = cd[k] - now; for (const k in m.cooldowns) if (!(k in cd) && !this.hist.some((h) => h.cast)) delete m.cooldowns[k];
    const ac = a.mem.ac; if (ac && (ac.id === 'stagger' || ac.id === 'hit') && ac.start > this.lastStagger) { this.lastStagger = ac.start; setAction(m, ac.id, 0, 0, ac.recover, ac.id); }
    const bj = JSON.stringify(this.state.run.boons[this.localId] ?? []); if (bj !== this.boons) { this.boons = bj; this.pred.state.run.boons[m.id] = JSON.parse(bj); m.mem.fx = undefined; }
  }
  private syncPrediction() { const a = this.state.actors.find((x) => x.id === this.localId); if (a) this.me.statuses = a.statuses.map((x) => ({ ...x })); this.pred.state.gates = this.state.gates; this.pred.state.run.phase = this.state.run.phase; }
  private interpolate() {
    const s = this.state, l = this.snaps; if (!l.length) return; while (l.length > 2 && l[1]!.time <= s.time) l.shift();
    const p = l[0]!, n = l[1] ?? p, k = n === p ? 0 : clamp((s.time - p.time) / (n.time - p.time), 0, 1.25); s.run.time = lerp(p.runTime, n.runTime, k); s.run.endT = s.run.phase === 'victory' || s.run.phase === 'failed' ? n.endT : 0;
    for (const a of s.actors) { if (a.id === this.localId) { const q = l[l.length - 1]!.actors.get(a.id); if (q) applyBars(a, q); continue; } const x = p.actors.get(a.id), y = n.actors.get(a.id); if (x || y) applyFast(a, x ?? y!, y ?? x!, k, lerpAngle); }
    for (const o of s.projectiles) { const y = n.projectiles.get(o.id) ?? p.projectiles.get(o.id); if (!y) continue; const d = (s.time - (n.projectiles.has(o.id) ? n.time : p.time)) * y.speed; o.x = o.px = y.x + Math.sin(y.dir) * d; o.z = o.pz = y.z + Math.cos(y.dir) * d; o.dir = y.dir; o.speed = y.speed; o.y = y.y; o.mem.hidden = false; }
  }
  /** Schreibt die Vorhersage in den sichtbaren Zustand. */
  private publish() {
    const a = this.state.actors.find((x) => x.id === this.localId), m = this.me; if (!a) return;
    a.x = m.x + this.offX; a.z = m.z + this.offZ; a.px = m.px + this.offX; a.pz = m.pz + this.offZ; a.facing = m.facing; a.pf = m.pf; a.vx = m.vx; a.vz = m.vz; a.y = m.y; a.stamina = m.stamina; a.energy = m.energy; a.cooldowns = m.cooldowns; a.guarding = m.guarding;
    if (!a.dead && !a.downed) { a.action = m.action; a.anim = m.anim; }
  }
  drain() { const e = this.out; this.out = []; return e; }
  command(c: GameCommand) { if (c.cmd === 'setup') { this.pred.updateSetup(this.me.id, c.setup); this.send({ t: 'setup', setup: c.setup }); } else if (c.cmd !== 'abandon') this.send({ t: 'cmd', c }); }
  dispose() { this.transport = null; }
}
export type { RunPlayerLoot };
