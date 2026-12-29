/**
 * Replikation des WorldState vom Spielserver zu den Spielern in zwei Strömen:
 *  - schnell (binär, darf ausfallen, 20 Hz): Transformationen, Balken, Animation
 *  - langsam (JSON, garantiert): alles Übrige, nur bei Änderung und feldweise generisch – neue Vertragsfelder werden automatisch übertragen.
 * Beides wird je Welt einmal kodiert und an alle geschickt; nur Eigenes (volle Werte, Abklingzeiten, Beute, eigene Fundstücke) geht getrennt hinaus.
 * Zeitwerte, die jeden Tick laufen (Status, Aktion, Abklingzeit), gehen als absolute Zeitpunkte über das Netz.
 */
import type { Actor, SimEvent, BeamState, WorldState, Zone, Projectile, Pickup, Interactable, Gate, RunState, RunPlayerLoot, Mood, MapSpec } from '../contracts/sim';
import type { ItemInstance } from '../contracts/meta';
import { Reader, Writer, clipIndex, clipName } from './protocol';
import { emptyIntent } from '../sim/World';
import { keepKneeling } from '../sim/world/kneel';
import { hypot, wrapAngle } from '../core/math';

type Key = 'actors' | 'projectiles' | 'zones' | 'pickups' | 'interactables' | 'gates';
const KEYS: Key[] = ['actors', 'projectiles', 'zones', 'pickups', 'interactables', 'gates'];
/** Beute des Spielers: geänderte Felder; von den Gegenständen nur der Teil ab Index `at`. */
export interface LootPatch { id: number; set?: Partial<Omit<RunPlayerLoot, 'items'>>; items?: { at: number; add: ItemInstance[] } }
export interface SlowPatch { set?: Partial<Record<Key, any[]>>; del?: Partial<Record<Key, number[]>>; run?: any; beam?: BeamWire; loot?: LootPatch; mood?: Mood; full?: boolean }

/** Strahl des Leuchtturms: Winkel zur Zeit null und Ende des Stillstands. Bei gleicher Drehung ändert sich davon nichts, auch wenn er sich ständig bewegt. */
export interface BeamWire { x: number; z: number; w: number; from: number; until: number; /** Zeit der Änderung: Bis dahin gilt beim Mitspieler, der etwas zurückliegt, noch die alte Drehung */ at: number }
const wire = (b: BeamState, time: number): BeamWire => ({ x: b.x, z: b.z, w: b.w, from: wrapAngle(b.a - b.w * time), until: b.held > 0 ? time + b.held : 0, at: time });
/** Rundungsfehler der Zeitrechnung zählen nicht als Änderung */ const sameBeam = (a: BeamWire, b: BeamWire) => a.x === b.x && a.z === b.z && a.w === b.w && Math.abs(wrapAngle(a.from - b.from)) < 1e-3 && Math.abs(a.until - b.until) < 0.02;
type FarBeam = BeamState & { /** noch nicht verarbeitete Änderungen, älteste zuerst; die erste gilt */ net?: BeamWire[] };
function runBeam(s: WorldState) { const b = s.run.beam as FarBeam | undefined, l = b?.net; if (!b || !l?.length) return; while (l.length > 1 && l[1]!.at <= s.time) l.shift(); const n = l[0]!; b.x = n.x; b.z = n.z; b.w = n.w; b.a = wrapAngle(n.from + n.w * s.time); b.held = Math.max(0, n.until - s.time); }

/** Felder, die im schnellen Strom liegen, privat oder lokal ableitbar sind. */
const ACTOR_SKIP = new Set(['mem', 'intent', 'setup', 'x', 'z', 'px', 'pz', 'pf', 'facing', 'vx', 'vz', 'kx', 'kz', 'y', 'hp', 'shield', 'energy', 'stamina', 'ult', 'poise', 'revive', 'anim', 'deadT', 'guarding', 'bleedout', 'statuses', 'action', 'cooldowns']);
const round = (v: number, d = 100) => Math.round(v * d) / d;

/** Ereignis für die Leitung: Kommazahlen auf Tausendstel. Sechzehn Stellen sieht niemand, sie wären aber ein Drittel aller Textdaten im Kampf. */
export function shortEvent<T extends object>(e: T): T { let o: any = null; for (const k in e) { const v = e[k]; if (typeof v === 'number' && !Number.isInteger(v)) (o ??= { ...e })[k] = round(v, 1000); } return o ?? e; }
/** Nein ist bei Treffern der Regelfall und wird nicht eigens gesagt; der Browser ergänzt es wieder (`fullEvent`). */
const FLAGS = ['crit', 'heavy', 'blocked', 'shielded', 'dot'] as const;
export const eventJson = (e: SimEvent): string => { if (e.type !== 'hit') return JSON.stringify(shortEvent(e)); const o: any = { ...shortEvent(e) }; for (const k of FLAGS) if (!o[k]) delete o[k]; return JSON.stringify(o); };
export function fullEvent(e: SimEvent): SimEvent { if (e.type === 'hit') for (const k of FLAGS) e[k] ??= false; return e; }

function slowActor(a: Actor, time: number): any {
  const o: any = {}; for (const k in a) if (!ACTOR_SKIP.has(k)) o[k] = (a as any)[k];
  o.stats = { maxHp: a.stats.maxHp, maxEnergy: a.stats.maxEnergy, maxStamina: a.stats.maxStamina, moveSpeed: a.stats.moveSpeed };
  o.st = a.statuses.map((s) => { const { t, ...r } = s; return { ...r, end: round(time + t, 10) }; });
  o.ac = a.action ? (({ t, phase, hit, ...r }) => ({ ...r, windup: round(r.windup, 1000), active: round(r.active, 1000), recover: round(r.recover, 1000), aimX: round(r.aimX), aimZ: round(r.aimZ), aim: round(r.aim), start: round(round(time - t, 30), 1000) }))(a.action) : null;
  if (a.downed) o.bo = Math.ceil(a.bleedout);
  return o;
}
const strip = <T extends { mem?: any }>(o: T): any => { const { mem, ...r } = o as any; return r; };

/** Vergleicht mit dem zuletzt Gesendeten; in den Patch kommen nur geänderte Felder. */
class Differ {
  private sent = new Map<string, Map<string, unknown>>(); private alive = new Set<string>(); p: SlowPatch = {}; any = false;
  begin() { this.p = {}; this.any = false; this.alive = new Set(); }
  /** `first` ergänzt einmalige Startwerte beim ersten Senden. */
  put(key: Key, id: number, o: any, first?: () => any) {
    const k = key + id; this.alive.add(k); let old = this.sent.get(k), diff: any = null; const fresh = !old; if (!old) this.sent.set(k, (old = new Map()));
    // Einfache Werte vergleichen sich selbst, nur Listen und Objekte brauchen ihren Text; er steht hinter einem Zeichen, das kein Wert trägt
    for (const f in o) { const v = o[f], j = typeof v === 'object' && v !== null ? `\u0000${JSON.stringify(v)}` : v === undefined || (typeof v === 'number' && !Number.isFinite(v)) ? null : v === 0 ? 0 : v; if (old.get(f) !== j) { old.set(f, j); (diff ??= { id })[f] = v; } }
    if (!diff) return; if (fresh && first) Object.assign(diff, first()); (((this.p.set ??= {})[key] ??= []) as any[]).push(diff); this.any = true;
  }
  /** Was nicht mehr vorkam, wird gelöscht. */
  sweep() { for (const k of this.sent.keys()) if (!this.alive.has(k)) { this.sent.delete(k); const key = KEYS.find((x) => k.startsWith(x))!; (((this.p.del ??= {})[key] ??= []) as number[]).push(+k.slice(key.length)); this.any = true; } }
}

/** Gemeinsamer Teil der Welt, für alle Empfänger gleich. */
export class WorldDiff {
  private d = new Differ(); private lastRun = ''; private lastMood = ''; private lastBeam: BeamWire | null = null;
  patch(s: WorldState): SlowPatch | null {
    const { d } = this; d.begin();
    for (const a of s.actors) d.put('actors', a.id, slowActor(a, s.time), () => ({ at: [round(a.x), round(a.z), round(a.facing)], hp: a.hp, ...(a.dead ? { deadT: round(a.deadT) } : null) }));
    for (const q of s.projectiles) { const { mem, x, z, px, pz, dir, speed, life, targetId, homing, pierce, ...r } = q; d.put('projectiles', q.id, r, () => ({ x: round(x), z: round(z), px: round(x), pz: round(z), dir: round(dir, 1000), speed: round(speed) })); }
    for (const z of s.zones) { const { t, ...r } = strip(z); if (z.followId) { delete r.x; delete r.z; } else { r.x = round(r.x); r.z = round(r.z); } d.put('zones', z.id, { ...r, start: round(s.time - z.t, 20) }, () => ({ x: z.x, z: z.z })); }
    for (const q of s.pickups) if (!q.ownerId) putPickup(d, q);
    for (const i of s.interactables) d.put('interactables', i.id, i.progress ? { ...i, progress: round(i.progress, 20) } : i);
    for (const g of s.gates) d.put('gates', g.id, g);
    d.sweep();
    if (s.run.beam) { const b = wire(s.run.beam, s.time); if (!this.lastBeam || !sameBeam(this.lastBeam, b)) { this.lastBeam = b; d.p.beam = b; d.any = true; } }
    const { time, endT, loot, beam: _beam, ...run } = s.run, rj = JSON.stringify(run); if (rj !== this.lastRun) { this.lastRun = rj; d.p.run = run; d.any = true; }
    const mood = { ...s.mood, eclipse: round(s.mood.eclipse, 50), danger: round(s.mood.danger, 20) }, mj = JSON.stringify(mood); if (mj !== this.lastMood) { this.lastMood = mj; d.p.mood = mood; d.any = true; }
    return d.any ? d.p : null;
  }
}
const putPickup = (d: Differ, q: Pickup) => { const { t, ...r } = q; d.put('pickups', q.id, { ...r, x: round(q.x, 5), z: round(q.z, 5) }, () => ({ t })); };
/** Vollständiger Stand für Beitritt und Wiederkehr. Muss aus demselben Schritt stammen wie die letzte gemeinsame Änderung, damit die nächste daran anschließt. */
export const fullPatch = (s: WorldState): SlowPatch => ({ ...new WorldDiff().patch(s), full: true });

/** Was nur einen Spieler angeht: volle Werte, Abklingzeiten, eigene Fundstücke, Beute. */
export class OwnDiff {
  private d = new Differ(); private loot = new Map<string, string>(); private items: ItemInstance[] | null = null;
  constructor(private playerId: number) {}
  /** Vergisst alles Gesendete; der nächste Patch ist vollständig (Beitritt, Wiederverbindung). */
  reset() { this.d = new Differ(); this.loot.clear(); this.items = null; }
  patch(s: WorldState): SlowPatch | null {
    const { d } = this, a = s.actors.find((x) => x.id === this.playerId); d.begin();
    if (a) { const cd: Record<string, number> = {}; for (const k in a.cooldowns) cd[k] = round(s.time + a.cooldowns[k]!, 100); d.put('actors', a.id, { stats: a.stats, cd }); }
    for (const q of s.pickups) if (q.ownerId === this.playerId) putPickup(d, q);
    d.sweep(); if (!a && d.p.del) delete d.p.del.actors; // die Figur selbst löscht der gemeinsame Teil
    const l = this.lootPatch(s); if (l) { d.p.loot = l; d.any = true; }
    return d.any ? d.p : null;
  }
  /** Beute geht als Zustand hinaus, nicht als Summe von Ereignissen: So stimmen auch Ausgaben und Funde während einer Trennung. */
  private lootPatch(s: WorldState): LootPatch | null {
    const l = s.run.loot[this.playerId]; if (!l) return null; const { items, ...rest } = l, o: LootPatch = { id: this.playerId }; let any = false;
    // Schaden und Heilung ändern sich im Kampf ständig und sind nur Statistik: höchstens einmal je Sekunde.
    const all = !this.items || s.tick - this.statAt >= 60 || s.run.phase === 'victory' || s.run.phase === 'failed'; if (all) this.statAt = s.tick;
    for (const k in rest) { if (!all && (k === 'damage' || k === 'healing')) continue; const v = (rest as any)[k], j = JSON.stringify(v); if (this.loot.get(k) !== j) { this.loot.set(k, j); ((o.set ??= {}) as any)[k] = v; any = true; } }
    const old = this.items ?? []; let at = 0; while (at < old.length && at < items.length && old[at] === items[at]) at++;
    if (!this.items || at < old.length || at < items.length) { o.items = { at, add: items.slice(at) }; this.items = [...items]; any = true; }
    return any ? o : null;
  }
  private statAt = 0;
}

// ---------------------------------------------------------------- schneller Strom
export interface FastActor { id: number; x: number; z: number; f: number; y: number; vx: number; vz: number; hp: number; shield: number; energy: number; stamina: number; ult: number; poise: number; revive: number; guarding: boolean; clip: number; seq: number; at: number; dur: number }
export interface FastProjectile { id: number; x: number; z: number; dir: number; speed: number; y: number }
export interface Snapshot { session: number; tick: number; time: number; runTime: number; endT: number; ack: number; /** eigener Ort, nicht auf Zentimeter gerundet */ x: number; z: number; actors: Map<number, FastActor>; projectiles: Map<number, FastProjectile> }

/** Stelle der bestätigten Eingabenummer und des eigenen Orts: das Einzige, was sich je Empfänger unterscheidet */ const ACK_AT = 18;
/** Ein Schnappschuss für alle Empfänger. `far`: auch, was keiner von ihnen aus der Nähe sieht. */
export function encodeSnapshot(w: Writer, s: WorldState, session: number, viewers: readonly Actor[], far: boolean): Uint8Array {
  w.reset(); w.u8(2); w.u8(session & 255); w.u32(s.tick); w.f32(s.time); w.f32(s.run.time); w.f32(s.run.endT); w.u32(0); w.f32(0); w.f32(0);
  // Ultimate abrunden: 100 darf nur ankommen, wenn der Server sie wirklich zulässt.
  // Interessensgebiet: Weit entfernte Akteure ändern sich für niemanden sichtbar.
  const near = far ? s.actors : s.actors.filter((a) => a.team === 'heroes' || a.boss || viewers.some((v) => hypot(a.x - v.x, a.z - v.z) < 45));
  w.u16(near.length);
  for (const a of near) {
    w.u32(a.id); w.pos(a.x); w.pos(a.z); w.angle(a.facing); w.u8(a.y * 25); w.i16(a.vx * 100); w.i16(a.vz * 100); w.f32(a.hp); w.u16(a.shield); w.frac(a.energy / (a.stats.maxEnergy || 1)); w.frac(a.stamina / (a.stats.maxStamina || 1)); w.u8(Math.floor(a.ult * 2)); w.frac(a.poise / (a.maxPoise || 1)); w.frac(a.revive);
    w.u8(a.guarding ? 1 : 0); w.u8(clipIndex(a.anim.clip) ?? 0); w.u8(a.anim.seq & 255); w.u16(a.anim.t * 100); w.u16(a.anim.dur * 100);
  }
  w.u16(s.projectiles.length); for (const p of s.projectiles) { w.u32(p.id); w.pos(p.x); w.pos(p.z); w.angle(p.dir); w.u8(p.speed * 4); w.u8(p.y * 50); }
  return w.done();
}
/** Eigene Abschrift für einen Empfänger. Sein Ort steht genau darin: Auf Zentimeter gerundet bliebe ein Rest, und an der nächsten Ecke gingen Gerät und Server verschiedene Wege, bis zu Metern. */
export function stampAck(b: Uint8Array, ack: number, at: { x: number; z: number }): Uint8Array { const c = b.slice(), v = new DataView(c.buffer, c.byteOffset); v.setUint32(ACK_AT, ack >>> 0); v.setFloat32(ACK_AT + 4, at.x); v.setFloat32(ACK_AT + 8, at.z); return c; }
export function decodeSnapshot(b: Uint8Array): Snapshot | null {
  const r = new Reader(b); if (r.left < 32 || r.u8() !== 2) return null;
  const s: Snapshot = { session: r.u8(), tick: r.u32(), time: r.f32(), runTime: r.f32(), endT: r.f32(), ack: r.u32(), x: r.f32(), z: r.f32(), actors: new Map(), projectiles: new Map() };
  for (let n = r.u16(); n > 0; n--) { const a: FastActor = { id: r.u32(), x: r.pos(), z: r.pos(), f: r.angle(), y: r.u8() / 25, vx: r.i16() / 100, vz: r.i16() / 100, hp: r.f32(), shield: r.u16(), energy: r.frac(), stamina: r.frac(), ult: r.u8() / 2, poise: r.frac(), revive: r.frac(), guarding: r.u8() === 1, clip: r.u8(), seq: r.u8(), at: r.u16() / 100, dur: r.u16() / 100 }; s.actors.set(a.id, a); }
  for (let n = r.u16(); n > 0; n--) { const p: FastProjectile = { id: r.u32(), x: r.pos(), z: r.pos(), dir: r.angle(), speed: r.u8() / 4, y: r.u8() / 50 }; s.projectiles.set(p.id, p); }
  return s;
}

// ---------------------------------------------------------------- Spieler
export function emptyState(spec: MapSpec): WorldState {
  return { tick: 0, time: 0, spec, actors: [], projectiles: [], zones: [], pickups: [], interactables: [], gates: [], mood: { eclipse: 0, danger: 0, arena: 0 },
    run: { phase: spec.regionId === 'hub' ? 'hub' : 'active', regionId: spec.regionId, difficulty: spec.difficulty, seed: spec.seed, time: 0, endT: 0, objective: '', goal: null, discovered: [], cleared: [], enemiesLeft: 0, loot: {}, boons: {}, bossId: 0, secrets: 0 } };
}
const blankStats = () => ({ maxHp: 1, maxEnergy: 100, maxStamina: 100, hpRegen: 0, energyRegen: 0, staminaRegen: 0, power: 0, armor: 0, critChance: 0, critDamage: 1, attackSpeed: 1, moveSpeed: 5, cdr: 0, healPower: 1, lifesteal: 0, elem: { physical: 0, fire: 0, ice: 0, lightning: 0, shadow: 0, arcane: 0, poison: 0, spirit: 0 }, resist: 0 });

export function applyPatch(s: WorldState, p: SlowPatch) {
  if (p.full) for (const k of KEYS) (s[k] as any[]).length = 0;
  for (const k of KEYS) {
    for (const o of p.set?.[k] ?? []) { const cur = (s[k] as any[]).find((e) => e.id === o.id); if (k === 'actors') setActor(s, cur, o); else if (k === 'zones') { const { start, ...r } = o; const z: Zone = cur ? Object.assign(cur, r) : { x: 0, z: 0, mem: {}, ...r }; if (start !== undefined) z.mem.start = start; z.t = Math.max(0, s.time - z.mem.start); if (!cur) s.zones.push(z); } else if (cur) Object.assign(cur, o); else if (k === 'projectiles') s.projectiles.push({ x: 0, z: 0, px: 0, pz: 0, y: 1, dir: 0, speed: 0, life: 1, pierce: 0, homing: 0, targetId: 0, mem: { hidden: true }, ...o } as Projectile); else (s[k] as any[]).push({ t: 0, ...o } as Pickup | Interactable | Gate); }
    const del = p.del?.[k]; if (del) (s as any)[k] = (s[k] as any[]).filter((e) => !del.includes(e.id));
  }
  if (p.loot) {
    const l = (s.run.loot[p.loot.id] ??= { xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }); Object.assign(l, p.loot.set);
    if (p.loot.items) l.items = [...l.items.slice(0, p.loot.items.at), ...p.loot.items.add];
  }
  if (p.run) Object.assign(s.run, p.run as RunState); if (p.beam) { const b = (s.run.beam ??= { x: 0, z: 0, a: 0, w: 0, held: 0 }) as FarBeam; b.net = p.full || !b.net ? [p.beam] : [...b.net, p.beam]; runBeam(s); } if (p.mood) s.mood = p.mood;
}
function setActor(s: WorldState, cur: Actor | undefined, o: any) {
  const { st, ac, cd, bo, at, stats, hp, deadT, ...r } = o;
  const a: Actor = cur ?? ({ x: at?.[0] ?? 0, z: at?.[1] ?? 0, px: at?.[0] ?? 0, pz: at?.[1] ?? 0, facing: at?.[2] ?? 0, pf: at?.[2] ?? 0, vx: 0, vz: 0, kx: 0, kz: 0, y: 0, hp: hp ?? 1, shield: 0, energy: 0, stamina: 0, ult: 0, poise: 1, revive: 0, bleedout: 0, deadT: 0, guarding: false, anim: { clip: 'idle', t: 0, dur: 0, seq: 0 }, statuses: [], action: null, cooldowns: {}, setup: null, stats: blankStats(), intent: emptyIntent(), mem: {} } as unknown as Actor);
  Object.assign(a, r); Object.assign(a.stats, stats); if (r.dead === false) { a.mem.wasDead = false; a.deadT = 0; } else if (r.dead && !a.mem.wasDead) { a.mem.wasDead = true; a.deadT = deadT ?? 0; }
  if (st) a.mem.st = st; if (ac !== undefined) a.mem.ac = ac; if (cd) a.mem.cd = cd; if (bo !== undefined) a.bleedout = bo;
  if (!cur) s.actors.push(a);
}
/** Statusliste mit laufenden Restzeiten. Neue Objekte gibt es nur, wenn der Server eine neue Liste schickt (`mem.st`); dazwischen laufen nur die Zeiten. */
function runStatuses(a: Actor, time: number) {
  const m = a.mem, src: any[] | undefined = m.st; if (m.stOf !== src) { m.stOf = src; m.stAll = (src ?? []).map((x) => ({ ...x })); a.statuses = []; } const all: any[] | undefined = m.stAll, out: any[] = a.statuses; if (!all) return;
  let n = 0; for (const x of all) { x.t = x.end - time; if (x.t > -0.3) out[n++] = x; } if (out.length !== n) out.length = n;
}
/** Laufende Aktion eines Fremden; ein neues Objekt je Aktion (`mem.ac`). */
function runAction(a: Actor, time: number) {
  const m = a.mem, ac = m.ac; if (!ac) { a.action = null; return; } const t = time - ac.start, total = ac.windup + ac.active + ac.recover; if (t > total + 0.3) { a.action = null; return; }
  if (m.acOf !== ac) { m.acOf = ac; m.acRun = { ...ac, t: 0, hit: 0, phase: 'windup' }; } const r = m.acRun; r.t = Math.max(0, t); r.phase = t < ac.windup ? 'windup' : t < ac.windup + ac.active ? 'active' : 'recover'; a.action = r;
}
/** Kündigungen gelten beim Eintreffen, nicht erst im verspäteten Bild: merkt sich die Aktionen der Gegner aus einem Paket. */
export function foretell(s: WorldState, p: SlowPatch | null | undefined) { for (const o of p?.set?.actors ?? []) if (o.ac !== undefined) { const a = s.actors.find((x) => x.id === o.id); if (a?.team === 'foes') a.mem.next = o.ac; } }
/** Aktion eines Gegners zur Zeit `time` auf dem Server; ein neues Objekt je Aktion. */
export function runSoon(a: Actor, time: number) {
  const m = a.mem, ac = m.next === undefined ? m.ac : m.next, t = ac ? time - ac.start : 0; if (!ac || a.dead || t > ac.windup + ac.active) { a.soon = null; return; }
  if (m.soonOf !== ac) { m.soonOf = ac; m.soonRun = { ...ac, t: 0, hit: 0, phase: 'windup' }; } const r = m.soonRun; r.t = Math.max(0, t); r.phase = t < ac.windup ? 'windup' : 'active'; a.soon = r;
}
/** Leitet laufende Zeiten für den aktuellen Darstellungszeitpunkt ab. */
export function tickDerived(s: WorldState, dt: number, localId: number) {
  for (const a of s.actors) {
    if (a.dead && !(a.fallen && a.deadT > 0.85)) { a.deadT += dt; keepKneeling(s.run, a); }
    // Beim Aufrichten ruht die Blutungszeit auf dem Server. Der Fortschritt kommt in Stufen, darum gilt er kurz nach.
    if (a.downed) { const up = a.revive - (a.mem.rv ?? 0); a.mem.rv = a.revive; a.mem.held = up > 0 ? 0.2 : up < 0 ? 0 : (a.mem.held ?? 0) - dt; if (a.mem.held <= 0) a.bleedout = Math.max(0, a.bleedout - dt); }
    runStatuses(a, s.time); if (a.id !== localId) runAction(a, s.time);
  }
  for (const z of s.zones) { z.t = Math.max(0, s.time - z.mem.start); if (z.followId) { const f = s.actors.find((a) => a.id === z.followId); if (f) { z.x = f.x; z.z = f.z; } } }
  for (const p of s.pickups) p.t += dt; runBeam(s);
}
export function applyFast(a: Actor, p: FastActor, n: FastActor, k: number, lerpAngle: (a: number, b: number, t: number) => number) {
  const jump = hypot(n.x - p.x, n.z - p.z) > 4; const m = jump ? (k < 0.5 ? 0 : 1) : k;
  a.x = a.px = p.x + (n.x - p.x) * m; a.z = a.pz = p.z + (n.z - p.z) * m; a.facing = a.pf = lerpAngle(p.f, n.f, m); a.y = p.y + (n.y - p.y) * k; a.vx = n.vx; a.vz = n.vz;
  applyBars(a, k < 0.5 ? p : n);
  const q = k < 0.5 ? p : n; if (a.anim.seq !== q.seq || a.anim.clip !== clipName(q.clip)) { a.anim.seq = q.seq; a.anim.clip = clipName(q.clip); } a.anim.dur = q.dur; a.anim.t = q.seq === n.seq && q.seq === p.seq ? p.at + (n.at - p.at) * k : q.at;
}
export function applyBars(a: Actor, q: FastActor) { a.hp = q.hp; a.shield = q.shield; a.energy = q.energy * a.stats.maxEnergy; a.stamina = q.stamina * a.stats.maxStamina; a.ult = q.ult; a.poise = q.poise * a.maxPoise; a.revive = q.revive; a.guarding = q.guarding; }
