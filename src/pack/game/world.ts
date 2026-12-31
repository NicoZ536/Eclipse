/**
 * Die Welt eines eigenen Spiels: Figuren, Dinge, Geschosse, eine einfache Physik mit Schwerkraft und die Werte des Spiels. Sie rechnet in festen Schritten, würfelt nur mit eigenem Zufall
 * und kennt weder Bild noch Klang noch irgendetwas von Eclipse. Verhalten kommt aus Blaupausen (./blueprints).
 */
import { hypot } from '../../core/math';
import { atan2, cos, sin } from '../../core/exact';
import { Rng } from '../../core/rng';
import { type GameData, type Item, type Level, type Move, type Shoot, type Thing, personName } from '../shape/game';
import type { ScriptValue } from '../shape/scripts';
import type { Rules } from '../scripting/nodes/spiel';
import { Ways } from './ways';

export const TICK = 1 / 60;
/** Höchstzahl lebender Dinge und Geschosse: Eine Blaupause, die ohne Ende erzeugt, hält das Spiel nicht an */ export const MOST = { bodies: 1500, shots: 300, events: 2000 } as const;
/** Stufe, die eine Figur von selbst nimmt (m) */ const STEP = 0.36; const EPS = 1e-4;

export interface PlayerIn { /** Laufrichtung in der Welt, höchstens 1 lang */ mx: number; mz: number; /** Zielpunkt am Boden; null = Blickrichtung */ aim: { x: number; z: number } | null; /** eben gedrückte, eben gelöste und gehaltene Aktionen */ down: readonly string[]; up: readonly string[]; held: readonly string[] }
export const noInput = (): PlayerIn => ({ mx: 0, mz: 0, aim: null, down: [], up: [], held: [] });

export interface Body {
  id: number; /** Kennung des Dings, `hero` für Figuren */ thing: string; /** Exemplar im Spielfeld, aus dem es entstand */ item: string; name: string; /** Mitspieler 0..3, −1 = keine Figur */ player: number;
  x: number; y: number; z: number; px: number; py: number; pz: number; vx: number; vy: number; vz: number; rot: number; pr: number; w: number; h: number; d: number; scale: [number, number, number];
  hp: number; maxHp: number; team: 'none' | 'foes' | 'heroes'; solid: boolean; push: boolean; ghost: boolean; falls: boolean; /** offenes Tor: hält nichts mehr auf */ open: boolean; /** Schalterstand */ on: boolean; ground: number; dead: boolean; /** s seit dem Tod */ gone: number; /** s Schutz vor Treffern */ safe: number; /** wirkt gerade: Schlag, Schuss */ act: string; actT: number;
  move: Move; shoot: Shoot | null; /** Uhr der Bewaffnung */ load: number; /** Fortschritt auf dem Weg, Richtung beim Pendeln */ leg: number; way: number; ox: number; oy: number; oz: number; /** Platz nach dem Tod */ sx: number; sy: number; sz: number; link: string; text: string; /** wer sie gerade berührt */ near: number[]; /** Sprünge seit dem Boden, s seit dem Boden, s seit dem Wunsch zu springen */ hops: number; air: number; wish: number;
}
export interface Shot { id: number; x: number; y: number; z: number; px: number; py: number; pz: number; vx: number; vy: number; vz: number; team: Body['team']; damage: number; by: number; left: number; color: string; r: number }
export type What = 'taste' | 'los' | 'knopf' | 'wert' | 'fenster' | 'runde' | 'ende' | 'sound' | 'music' | 'touch' | 'leave' | 'died' | 'hurt' | 'spawn' | 'used' | 'arrived' | 'jump' | 'strike' | 'shoot' | 'text' | 'shake' | 'level' | 'gate' | 'talk' | 'pop' | 'camera' | 'fault' | 'raised' | 'motion';
export interface OwnEvent { type: 'script'; what: What; name: string; /** Auslöser */ actorId?: number; /** Gegenüber */ other?: number; v?: number; x?: number; y?: number; z?: number; text?: string }
export type Phase = 'play' | 'won' | 'lost';
/** Wer nach einem Sieg genannt wird: '' von selbst (je Person: die meisten Punkte, sonst niemand) · last = wer das letzte Ziel erreicht · now = wer irgendein Ziel zuerst erreicht, dann ist sofort Schluss · legs = wer in den meisten Spielfeldern zuerst am Ziel war · points = wer die meisten Punkte hat · none = alle gemeinsam */
export type Judge = '' | 'last' | 'now' | 'legs' | 'points' | 'none';
export const JUDGES: readonly Judge[] = ['', 'last', 'now', 'legs', 'points', 'none'];

const turn = (deg: number) => (deg * Math.PI) / 180;
const flip = (v: ScriptValue): number => (typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 1 : 0) : Number(v) || 0);

export class OwnWorld {
  /** Form, die der gemeinsame Ablauf der Blaupausen erwartet */ readonly state: { time: number; tick: number; actors: Body[] } = { time: 0, tick: 0, actors: [] };
  readonly mem: Record<string, unknown> = {}; /** Blaupausen fragen danach wie in Eclipse */ get map(): null { return null; } events: OwnEvent[] = []; readonly rng: Rng; shots: Shot[] = []; level!: Level; phase: Phase = 'play'; /** Text zum Ende */ verdict = ''; values: Record<string, ScriptValue> = {}; inputs: PlayerIn[] = [];
  /** Punkte und Leben je Person, wenn das Spiel es will und mehrere spielen */ people: Record<'punkte' | 'leben', number[]> | null = null; /** Leben wurden vergeben: Wer keines mehr hat, scheidet aus */ private mortal = false; judge: Judge = ''; /** Spielfelder, in denen jemand zuerst am Ziel war */ legs: number[] = []; /** wer das Ende auslöste, −1 = niemand */ private ender = -1;
  /** Figuren dürfen schlagen und schießen */ fights = true; /** Uhr: Richtung, 0 = steht */ clock: -1 | 0 | 1 = 0; readonly things: ReadonlyMap<string, Thing>; private nextId = 1; private byId = new Map<number, Body>(); private due: { do: 'level' | 'restart'; id: string } | null = null; /** Feste Körper, die sich nicht bewegen; der Rest wird einzeln gefragt */ private still: Body[] = []; private stale = true;
  /** Läuft nach jedem Schritt; hier hängen die Blaupausen */ scripts: ((w: OwnWorld, dt: number) => void) | null = null;

  constructor(readonly game: Readonly<GameData>, readonly players = 1, seed = 1, private saved: Readonly<Record<string, ScriptValue>> = {}, private first = '') { this.rng = new Rng(seed); this.things = new Map(game.things.map((t) => [t.id, t])); this.begin(); }

  // ------------------------------------------------------------ Aufbau
  private begin() {
    this.values = { punkte: 0, leben: 0, zeit: 0, runde: 0 }; for (const v of this.game.values) this.values[v.name] = v.save && this.saved[v.name] !== undefined && typeof this.saved[v.name] === typeof v.value ? this.saved[v.name]! : v.value;
    const nil = () => Array.from({ length: this.players }, () => 0); this.people = this.game.each && this.players > 1 ? { punkte: nil(), leben: nil() } : null; this.mortal = false; this.judge = ''; this.legs = nil(); this.ender = -1;
    this.phase = 'play'; this.verdict = ''; this.clock = 0; this.fights = true; for (const k of Object.keys(this.mem)) delete this.mem[k]; this.enter(this.first && this.game.levels.some((l) => l.id === this.first) ? this.first : this.game.levels[0]!.id);
  }
  /** Gespeicherte Werte für das nächste Mal */ keep(): Record<string, ScriptValue> { return Object.fromEntries(this.game.values.filter((v) => v.save).map((v) => [v.name, this.values[v.name]!])); }
  private enter(id: string) {
    this.ways.reset();
    const l = this.game.levels.find((x) => x.id === id); if (!l) return; this.level = l; this.state.actors = []; this.byId.clear(); this.shots = []; this.stale = true;
    /* Stände der Exemplare und alles, was gerade wartet, gehören zum alten Spielfeld */ const own = this.mem.skripte as { state: Record<string, unknown>; auto?: object } | undefined, kept = own?.state; if (own) delete own.auto; if (kept) for (const [k, st] of Object.entries(kept)) if (k.includes('#')) delete kept[k]; else Object.assign(st as object, { later: [], jobs: [], stack: [] });
    for (const i of l.items) this.place(i); for (let p = 0; p < this.players; p++) this.hero(p); this.emit({ what: 'level', name: l.id });
  }
  private hero(p: number) {
    const { hero } = this.game, s = this.level.start, off = (p - (this.players - 1) / 2) * 1.2, [w, h, d] = hero.look.size, b = this.make({ thing: 'hero', name: hero.name, player: p, x: s.x + off, y: s.y, z: s.z, rot: s.rot, w, h, d, hp: hero.hp, team: 'heroes', falls: true });
    b.solid = false; b.sx = b.x; b.sy = b.y; b.sz = b.z; /* Wer ausgeschieden ist, sieht auch im nächsten Spielfeld nur zu */ if (this.out(p)) { b.dead = true; b.gone = 9; b.hp = 0; } return b;
  }
  private make(o: Partial<Body> & Pick<Body, 'thing' | 'x' | 'y' | 'z' | 'w' | 'h' | 'd'>): Body {
    const b: Body = { id: this.nextId++, item: '', name: '', player: -1, px: o.x, py: o.y, pz: o.z, vx: 0, vy: 0, vz: 0, rot: 0, pr: o.rot ?? 0, scale: [1, 1, 1], hp: 0, maxHp: o.hp ?? 0, team: 'none', solid: true, push: false, ghost: false, falls: false, open: false, on: false, ground: -1, dead: false, gone: 0, safe: 0, act: '', actT: 0, move: { kind: 'none', speed: 0, by: [0, 0, 0], range: 0, path: '' }, shoot: null, load: 0, leg: 0, way: 1, ox: o.x, oy: o.y, oz: o.z, sx: o.x, sy: o.y, sz: o.z, link: '', text: '', near: [], hops: 0, air: 0, wish: 9, ...o };
    this.state.actors.push(b); this.byId.set(b.id, b); this.stale = true; return b;
  }
  /** Stellt ein Exemplar in die Welt */
  place(i: Omit<Item, 'id'> & { id?: string }): Body | null {
    const t = this.things.get(i.thing); if (!t || this.state.actors.length >= MOST.bodies) return null; const [sx, sy, sz] = i.scale ?? [1, 1, 1], s = t.look.size, a = turn(i.rot), c = Math.abs(cos(a)), n = Math.abs(sin(a)), w = s[0] * sx, d = s[2] * sz;
    // Körper stehen gerade zu den Achsen; gedreht zählt der Kasten, der sie umschließt
    return this.make({ thing: t.id, item: i.id ?? '', name: i.name ?? t.name, x: i.x, y: i.y, z: i.z, rot: i.rot, w: w * c + d * n, h: s[1] * sy, d: w * n + d * c, scale: [sx, sy, sz], hp: t.hp, team: t.team, solid: t.body === 'solid' || t.body === 'push', push: t.body === 'push', ghost: t.body === 'none', falls: t.body === 'push' || (t.look.form === 'figure' && t.move.kind !== 'path'), move: t.move, shoot: t.shoot, link: i.link ?? '', text: i.text ?? '', load: t.shoot ? t.shoot.every * 0.5 : 0 });
  }

  // ------------------------------------------------------------ Zugriff
  emit(e: Omit<OwnEvent, 'type'>) { if (this.events.length < MOST.events) this.events.push({ type: 'script', ...e }); }
  /** Ereignisse seit dem letzten Mal, für Bild und Klang */ drain(): OwnEvent[] { const e = this.events; this.events = []; return e; }
  body(id: number): Body | undefined { return this.byId.get(id); }
  get heroes(): Body[] { return this.state.actors.filter((b) => b.player >= 0); }
  itemBody(id: string): Body | undefined { return this.state.actors.find((b) => b.item === id && !b.dead); }
  nameOf(ref: string): string { const b = ref.startsWith('a:') ? this.byId.get(Number(ref.slice(2))) : undefined; return b ? (b.player >= 0 && this.players > 1 && this.game.hero.names?.[b.player] ? personName(this.game.hero, b.player) : b.player > 0 ? `${b.name} ${b.player + 1}` : b.name) : 'niemand'; }
  /** Mitspieler hinter einem Körper, −1 = keiner */ private who(by: number): number { return by ? this.byId.get(by)?.player ?? -1 : -1; }
  /** Zählt dieser Wert je Person? */ private shared(name: string): number[] | null { return this.people && (name === 'punkte' || name === 'leben') ? this.people[name] : null; }
  /** Keine Leben mehr: Diese Person sieht nur noch zu */ out(p: number): boolean { return this.mortal && !!this.people && this.people.leben[p]! <= 0; }
  /** Wert des Spiels; nennt man eine Figur, zählt bei Punkten und Leben je Person der ihre. Ohne sie: die meisten Punkte, alle Leben zusammen. */
  get(name: string, by = 0): ScriptValue { const l = this.shared(name), p = l ? this.who(by) : -1; return l && p >= 0 ? l[p]! : this.values[name] ?? 0; }
  /** Zählt dazu: je Person bei der Figur, die es auslöst; ohne sie bei allen */
  change(name: string, n: number, by = 0): number {
    const l = this.shared(name), p = this.who(by); if (!l) { const v = flip(this.get(name)) + n; this.set(name, v, by); return flip(this.get(name)); } for (let i = 0; i < l.length; i++) if (p < 0 || i === p) l[i] = Math.max(-1e9, Math.min(1e9, l[i]! + n)); this.total(name, l, by); return p >= 0 ? l[p]! : flip(this.values[name]!);
  }
  private total(name: string, l: readonly number[], by: number) { if (name === 'leben' && l.some((x) => x > 0)) this.mortal = true; const to = name === 'leben' ? l.reduce((s, x) => s + Math.max(0, x), 0) : Math.max(...l); if (to === this.values[name]) return; this.values[name] = to; this.emit({ what: 'wert', name, actorId: by, v: to }); }
  /** Schreibt einen Wert; je Person gilt er für alle */
  set(name: string, v: ScriptValue, by = 0) {
    if (!Object.hasOwn(this.values, name)) throw new Error(`Den Wert „${name}“ gibt es nicht.`); const l = this.shared(name); if (l) { l.fill(Math.max(-1e9, Math.min(1e9, flip(v)))); this.total(name, l, by); return; } const was = this.values[name]!, to = typeof was === 'number' ? Math.max(-1e9, Math.min(1e9, flip(v))) : typeof was === 'boolean' ? !!v && v !== 'false' : String(v).slice(0, 200); if (to === was) return; this.values[name] = to; this.emit({ what: 'wert', name, actorId: by, ...(typeof to === 'number' ? { v: to } : { text: String(to) }) });
  }
  finish(won: boolean, text = '', by = 0) { if (this.phase !== 'play') return; this.ender = this.who(by); if (won && this.ender >= 0) this.legs[this.ender]!++; this.phase = won ? 'won' : 'lost'; this.verdict = text; this.clock = 0; this.emit({ what: 'ende', name: this.phase, text }); }
  /** Wechsel gelten ab dem nächsten Schritt: Mitten in einer Blaupause verschwände ihr sonst der Boden */
  goTo(id: string) { this.due ??= { do: 'level', id }; }
  /** Ein Ziel führt weiter: Wer es zuerst erreicht, gewinnt dieses Spielfeld */
  advance(id: string, by = 0) { const p = this.who(by); if (this.due) return; if (this.judge === 'now' && this.players > 1 && p >= 0) { this.finish(true, '', by); return; } if (p >= 0) this.legs[p]!++; this.goTo(id); }
  /** Wer gewonnen hat: Nummer der Person, −1 = alle oder noch offen, −2 = unentschieden */
  get winner(): number {
    if (this.phase !== 'won' || this.players < 2) return -1; const best = (l: readonly number[]) => { const top = Math.max(...l), who = l.flatMap((v, i) => (v === top ? [i] : [])); return who.length === 1 ? who[0]! : -2; };
    switch (this.judge) { case 'none': return -1; case 'last': case 'now': if (this.ender >= 0) return this.ender; break; case 'legs': return best(this.legs); } return this.people ? best(this.people.punkte) : -1;
  }
  restart(how: 'level' | 'game') { this.due = { do: how === 'game' ? 'restart' : 'level', id: this.level.id }; }
  get lastLevel(): boolean { return this.game.levels[this.game.levels.length - 1]?.id === this.level.id; }
  nextLevel(): string | null { const l = this.game.levels, i = l.findIndex((x) => x.id === this.level.id); return l[i + 1]?.id ?? null; }

  /** Zugriff der gemeinsamen Bausteine des Spielrahmens (src/pack/scripting/nodes/spiel.ts) */
  readonly rules: Rules = {
    get: (n, by) => this.get(n, by), set: (n, v, by) => this.set(n, v, by), change: (n, v, by) => this.change(n, v, by), finish: (won, text, by) => this.finish(won, text, by), menu: (id, open, by) => this.emit({ what: 'fenster', name: id, v: open ? 1 : 0, actorId: by }),
    clock: (way) => { this.clock = way; }, round: () => { const n = flip(this.get('runde')) + 1; this.set('runde', n); this.emit({ what: 'runde', name: 'runde', v: n }); }, restart: (how) => this.restart(how), fight: (on) => { this.fights = on; },
  };

  // ------------------------------------------------------------ Wirkungen
  hurt(b: Body, n: number, from: Body | null = null) {
    if (b.dead || n <= 0 || b.maxHp <= 0 || this.phase !== 'play' || (b.player >= 0 && b.safe > 0)) return; b.hp = Math.max(0, b.hp - n); if (b.player >= 0) b.safe = this.game.hero.safe; this.emit({ what: 'hurt', name: b.thing, actorId: b.id, other: from?.id, v: n, x: b.x, y: b.y + b.h, z: b.z }); if (b.hp <= 0) this.kill(b, from);
  }
  heal(b: Body, n: number) { if (!b.dead && n > 0) { b.hp = Math.min(b.maxHp, b.hp + n); this.emit({ what: 'pop', name: 'heal', actorId: b.id, x: b.x, y: b.y + b.h, z: b.z, text: `+${Math.round(n)}` }); } }
  kill(b: Body, from: Body | null = null) { if (b.dead) return; b.dead = true; b.gone = 0; b.hp = 0; b.vx = b.vy = b.vz = 0; this.stale = true; this.emit({ what: 'died', name: b.thing, actorId: b.id, other: from?.id, x: b.x, y: b.y, z: b.z }); }
  /** Nimmt ein Ding ohne Tod aus der Welt */
  remove(b: Body) { if (b.player >= 0 || !this.byId.has(b.id)) return; this.byId.delete(b.id); this.state.actors = this.state.actors.filter((x) => x !== b); this.stale = true; }
  respawn(b: Body) { Object.assign(b, { x: b.sx, y: b.sy, z: b.sz, px: b.sx, py: b.sy, pz: b.sz, vx: 0, vy: 0, vz: 0, hp: b.maxHp, dead: false, gone: 0, safe: Math.max(1, this.game.hero.safe), near: [] }); this.emit({ what: 'spawn', name: b.thing, actorId: b.id, x: b.x, y: b.y, z: b.z }); }
  teleport(b: Body, x: number, y: number, z: number) { b.x = b.px = x; b.y = b.py = y; b.z = b.pz = z; b.vx = b.vy = b.vz = 0; this.stale = true; /* Was am Ziel steht, hat sie nicht eben erst berührt: Sonst schickte ein Portal sie sofort zurück */ b.near = this.contacts(b); this.emit({ what: 'spawn', name: b.thing, actorId: b.id, x, y, z }); }
  fire(b: Body, o: { damage: number; speed: number; color: string; range: number; to?: { x: number; y: number; z: number } | null; turn?: number; team?: Body['team'] }) {
    if (this.shots.length >= MOST.shots) return; const y = b.y + b.h * 0.6; let dx: number, dy = 0, dz: number; if (o.to) { dx = o.to.x - b.x; dy = o.to.y - y; dz = o.to.z - b.z; } else { const a = turn(b.rot + (o.turn ?? 0)); dx = sin(a); dz = cos(a); } const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, k = o.speed / l;
    this.shots.push({ id: this.nextId++, x: b.x, y, z: b.z, px: b.x, py: y, pz: b.z, vx: dx * k, vy: dy * k, vz: dz * k, team: o.team ?? b.team, damage: o.damage, by: b.id, left: o.range / o.speed, color: o.color, r: 0.16 }); b.act = 'shoot'; b.actT = 0.25; this.emit({ what: 'shoot', name: b.thing, actorId: b.id, x: b.x, y, z: b.z });
  }
  /** Schlag nach vorn: trifft alles Zerstörbare der anderen Seite im Bogen */
  strike(b: Body, reach: number, arc: number, damage: number, push: number) {
    b.act = 'strike'; b.actT = 0.28; this.emit({ what: 'strike', name: b.thing, actorId: b.id, v: reach, x: b.x, y: b.y + b.h * 0.6, z: b.z }); const a = turn(b.rot), fx = sin(a), fz = cos(a), open = cos(turn(Math.min(360, arc) / 2));
    for (const o of [...this.state.actors]) { if (o === b || o.dead || o.maxHp <= 0 || (b.team !== 'none' && o.team === b.team) || o.y > b.y + b.h || o.y + o.h < b.y) continue; const dx = o.x - b.x, dz = o.z - b.z, l = hypot(dx, dz), edge = Math.max(o.w, o.d) / 2; if (l - edge > reach || (l > edge && (dx * fx + dz * fz) / l < open)) continue; this.hurt(o, damage, b); if (!o.dead && push && !o.solid) this.shove(o, dx, dz, push); }
  }
  shove(b: Body, dx: number, dz: number, m: number) { const l = hypot(dx, dz) || 1; b.vx += (dx / l) * m * 5; b.vz += (dz / l) * m * 5; }
  use(b: Body) {
    let best: Body | null = null, bd = this.game.hero.reach; for (const o of this.state.actors) { if (o === b || o.dead || o.player >= 0 || o.ghost || !this.useful(o)) continue; const d = Math.max(0, hypot(o.x - b.x, o.z - b.z) - Math.max(o.w, o.d) / 2); if (d <= bd && Math.abs(o.y - b.y) < Math.max(2, o.h)) { bd = d; best = o; } } if (best) this.emit({ what: 'used', name: best.thing, actorId: b.id, other: best.id });
  }
  /** Dinge, auf die eine Blaupause „Benutzt“ hört; setzen die Blaupausen */ usable: ReadonlySet<string> = new Set();
  useful(o: Body): boolean { return this.usable.has(o.thing); }
  /** Nächstes Benutzbares in Reichweite, für die Anzeige */
  reach(b: Body): Body | null { let best: Body | null = null, bd = this.game.hero.reach; for (const o of this.state.actors) { if (o === b || o.dead || o.ghost || !this.useful(o)) continue; const d = Math.max(0, hypot(o.x - b.x, o.z - b.z) - Math.max(o.w, o.d) / 2); if (d <= bd && Math.abs(o.y - b.y) < Math.max(2, o.h)) { bd = d; best = o; } } return best; }
  gate(b: Body, open: boolean) { if (b.open === open) return; b.open = open; this.stale = true; this.emit({ what: 'gate', name: b.thing, actorId: b.id, v: open ? 1 : 0, x: b.x, y: b.y, z: b.z }); }

  // ------------------------------------------------------------ Ein Schritt
  step(dt = TICK) {
    /* Holt niemand die Ereignisse ab (Prüfung ohne Bild), beginnt die Liste neu */ if (this.events.length > MOST.events / 2) this.events = [];
    const s = this.state; s.tick++; s.time += dt; if (this.due) { const d = this.due; this.due = null; if (d.do === 'restart') { this.saved = { ...this.saved, ...this.keep() }; this.begin(); } else if (this.phase === 'play') this.enter(d.id); }
    for (const b of s.actors) { b.px = b.x; b.py = b.y; b.pz = b.z; b.pr = b.rot; } for (const q of this.shots) { q.px = q.x; q.py = q.y; q.pz = q.z; }
    if (this.phase === 'play') {
      if (this.clock) { const was = flip(this.values.zeit!), to = Math.max(0, was + this.clock * dt); this.values.zeit = to; if (Math.ceil(to) !== Math.ceil(was)) this.emit({ what: 'wert', name: 'zeit', v: to }); }
      if (this.stale) { this.still = s.actors.filter((b) => b.solid && !b.dead && !b.open && !b.push && b.move.kind === 'none'); this.stale = false; }
      this.loose = s.actors.filter((b) => b.solid && !b.dead && !b.open && (b.push || b.move.kind !== 'none'));
      for (const b of [...s.actors]) if (!b.dead) { b.safe = Math.max(0, b.safe - dt); b.actT = Math.max(0, b.actT - dt); if (!b.actT) b.act = ''; if (b.player >= 0) this.drive(b, this.inputs[b.player] ?? IDLE, dt); else { this.roam(b, dt); if (b.shoot) this.shootAt(b, b.shoot, dt); } }
      this.fly(dt); this.touches(); this.bury(dt);
    }
    this.scripts?.(this, dt);
  }
  /** Die Zeit steht, aber ein Fenster hat etwas gemeldet: nur die Blaupausen antworten. Sagt, ob es etwas zu tun gab. */
  react(): boolean { if (!this.events.length || this.phase !== 'play') return false; this.scripts?.(this, 0); return true; }
  private loose: Body[] = [];
  private readonly ways = new Ways();

  /** Fester Körper, der diesen Kasten schneidet */
  private hits(b: Body, x: number, y: number, z: number): Body | null {
    for (const l of [this.still, this.loose]) for (const o of l) if (o !== b && !o.open && !o.dead && Math.abs(o.x - x) < (o.w + b.w) / 2 - EPS && Math.abs(o.z - z) < (o.d + b.d) / 2 - EPS && y < o.y + o.h - EPS && y + b.h > o.y + EPS) return o; return null;
  }
  private get floor(): boolean { return this.level.w > 0 && this.level.d > 0; }
  private onFloor(x: number, z: number) { return this.floor && Math.abs(x) <= this.level.w / 2 && Math.abs(z) <= this.level.d / 2; }
  /** Bewegt einen Körper an Hindernissen entlang; Kisten gibt er dabei Schwung weiter */
  private slide(b: Body, dx: number, dz: number, pushes = 0) {
    for (const axis of ['x', 'z'] as const) {
      const v = axis === 'x' ? dx : dz; if (!v) continue; const to = b[axis] + v; let x = axis === 'x' ? to : b.x, z = axis === 'z' ? to : b.z; const o = this.hits(b, x, b.y, z);
      if (o) {
        const rise = o.y + o.h - b.y; if (rise <= STEP && b.falls && b.ground >= 0 && !this.hits(b, x, o.y + o.h, z)) { b.y = o.y + o.h; b[axis] = to; continue; }
        if (o.push && pushes && b.y + STEP >= o.y - EPS) { const was = o[axis]; this.slide(o, axis === 'x' ? v * 0.6 : 0, axis === 'z' ? v * 0.6 : 0, pushes - 1); if (o[axis] !== was) { b[axis] += o[axis] - was; continue; } }
        const edge = (axis === 'x' ? o.w + b.w : o.d + b.d) / 2; b[axis] = o[axis] - Math.sign(v) * edge; if (axis === 'x') { b.vx = 0; b.way = -b.way; } else b.vz = 0; continue;
      }
      if (this.level.fence && this.floor && b.y > -0.5) { const half = (axis === 'x' ? this.level.w - b.w : this.level.d - b.d) / 2; b[axis] = Math.max(-half, Math.min(half, to)); } else b[axis] = to;
    }
  }
  private fall(b: Body, dt: number) {
    const g = this.level.gravity; if (!g) { b.ground = 0; b.vy = 0; return; } b.vy = Math.max(-40, b.vy - g * dt); let y = b.y + b.vy * dt; const was = b.ground; b.ground = -1; const o = this.hits(b, b.x, y, b.z);
    if (o) { if (b.vy <= 0 && b.y >= o.y + o.h - STEP - 0.2) { y = o.y + o.h; b.ground = o.id; } else if (b.vy > 0) y = Math.min(b.y, o.y - b.h); else y = b.y; b.vy = 0; }
    if (y <= 0 && b.y >= -0.3 && this.onFloor(b.x, b.z)) { y = 0; b.vy = 0; b.ground = 0; } b.y = y; if (b.ground >= 0) { b.air = 0; b.hops = 0; } else { b.air += dt; if (was >= 0 && b.vy <= 0) b.vy = Math.min(b.vy, 0); }
    if (b.y < -this.level.depth) { if (b.player >= 0) this.kill(b); else if (b.push) this.teleport(b, b.ox, b.oy, b.oz); else this.remove(b); }
  }
  private drive(b: Body, i: PlayerIn, dt: number) {
    const { hero } = this.game, flat = this.level.flat, mx = Number.isFinite(i.mx) ? i.mx : 0, mz = flat || !Number.isFinite(i.mz) ? 0 : i.mz, l = hypot(mx, mz), k = l > 1 ? 1 / l : 1, grip = Math.min(1, dt * (b.ground >= 0 ? 14 : 7)); b.vx += (mx * k * hero.speed - b.vx) * grip; b.vz += (mz * k * hero.speed - b.vz) * grip; if (flat) { b.vz = 0; b.z = this.level.start.z; }
    if (i.aim && b.act) b.rot = this.angle(i.aim.x - b.x, i.aim.z - b.z, b.rot); else if (l > 0.1) b.rot = this.angle(mx, mz, b.rot);
    for (const n of i.down) this.emit({ what: 'taste', name: n, actorId: b.id }); for (const n of i.up) this.emit({ what: 'los', name: n, actorId: b.id }); if (i.down.includes('use')) this.use(b);
    b.wish = i.down.includes('jump') ? 0 : b.wish + dt; if (hero.jump > 0 && b.wish < 0.12) { const first = b.hops === 0 && (b.ground >= 0 || b.air < 0.1); if (first || b.hops <= hero.air) { if (first || b.hops > 0 || hero.air > 0) { b.vy = Math.sqrt(2 * this.level.gravity * hero.jump); b.hops = first ? 1 : Math.max(1, b.hops) + 1; b.ground = -1; b.air = 1; b.wish = 9; this.emit({ what: 'jump', name: 'hero', actorId: b.id }); } } }
    if (b.vy > 0 && i.up.includes('jump')) b.vy *= 0.5; this.slide(b, b.vx * dt, b.vz * dt, 1); this.fall(b, dt);
  }
  private angle(x: number, z: number, or: number): number { return x || z ? (atan2(x, z) * 180) / Math.PI : or; }
  aim(b: Body): void { const a = this.inputs[b.player]?.aim; if (a) b.rot = this.angle(a.x - b.x, a.z - b.z, b.rot); }
  private nearest(b: Body, team: 'foes' | 'heroes', range: number): Body | null { let best: Body | null = null, bd = range; for (const o of this.state.actors) if (o.team === team && !o.dead && o !== b) { const d = hypot(o.x - b.x, o.z - b.z); if (d <= bd) { bd = d; best = o; } } return best; }
  private roam(b: Body, dt: number) {
    const m = b.move, fx = b.x, fy = b.y, fz = b.z; let wx = 0, wz = 0; const keep = Math.max(0, 1 - dt * 6);
    switch (m.kind) {
      case 'patrol': { const [ax, ay, az] = m.by, len = Math.sqrt(ax * ax + ay * ay + az * az); if (len < 0.01) break; b.leg += (b.way * m.speed * dt) / len; if (b.leg >= 1) { b.leg = 1; b.way = -1; } else if (b.leg <= 0) { b.leg = 0; b.way = 1; } const tx = b.ox + ax * b.leg, tz = b.oz + az * b.leg; if (b.falls) { wx = (tx - b.x) / dt; wz = (tz - b.z) / dt; const top = m.speed * 1.2, l = hypot(wx, wz); if (l > top) { wx *= top / l; wz *= top / l; } if (hypot(ax, az) > 0.01) b.rot = this.angle(ax * b.way, az * b.way, b.rot); } else { b.x = tx; b.y = b.oy + ay * b.leg; b.z = tz; this.carry(b, b.x - fx, b.y - fy, b.z - fz); return; } break; }
      case 'chase': case 'flee': { const t = this.nearest(b, 'heroes', m.range); if (!t) break; const s = m.kind === 'chase' ? 1 : -1, dx = (t.x - b.x) * s, dz = (t.z - b.z) * s, l = hypot(dx, dz); if (l > 0.05 && (s < 0 || l > (t.w + b.w) / 2 - 0.1)) {
          /* Verfolger gehen um Wände, Bäume und Kisten herum; seitlich gesehen gibt es kein Drumherum */ const by = s > 0 && this.floor && !this.level.flat ? this.ways.next(b, t, () => [...this.still, ...this.loose].filter((o) => o !== b && !o.open && !o.dead), this.level, this.state.time, STEP) : null, gx = by ? by.x - b.x : dx, gz = by ? by.z - b.z : dz, gl = by ? hypot(gx, gz) : l;
          wx = (gx / gl) * m.speed; wz = (gz / gl) * m.speed; b.rot = this.angle(gx, gz, b.rot);
        } else if (l > 0.05) b.rot = this.angle(dx, dz, b.rot); break; }
      case 'wander': { /* `wish` ist bei Dingen frei: Zeit bis zum nächsten Entschluss */ if (b.wish > 3) b.wish = 0; b.wish -= dt; if (b.wish <= 0) { b.wish = this.rng.range(1, 3); b.leg = this.rng.range(0, Math.PI * 2); b.way = this.rng.chance(0.7) ? 1 : 0; if (hypot(b.x - b.ox, b.z - b.oz) > m.range) { b.leg = atan2(b.ox - b.x, b.oz - b.z); b.way = 1; } } if (b.way) { wx = sin(b.leg) * m.speed; wz = cos(b.leg) * m.speed; b.rot = (b.leg * 180) / Math.PI; } break; }
      case 'path': { const p = this.level.paths.find((x) => x.id === m.path)?.points; if (!p?.length || b.leg >= p.length) break; const [tx, ty, tz] = p[b.leg]!, dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz), go = m.speed * dt; if (l <= go) { b.x = tx; b.y = ty; b.z = tz; b.leg++; if (b.leg >= p.length) this.emit({ what: 'arrived', name: m.path, actorId: b.id }); } else { b.x += (dx / l) * go; b.y += (dy / l) * go; b.z += (dz / l) * go; b.rot = this.angle(dx, dz, b.rot); } if (b.solid) this.carry(b, b.x - fx, b.y - fy, b.z - fz); return; }
    }
    if (this.level.flat && b.falls) wz = 0; if (!b.falls && m.kind === 'none') return; b.vx *= keep; b.vz *= keep; this.slide(b, (wx + b.vx) * dt, (wz + b.vz) * dt); if (b.falls) this.fall(b, dt);
  }
  /** Eine bewegte Plattform nimmt mit, was auf ihr steht */
  private carry(b: Body, dx: number, dy: number, dz: number) { if (!b.solid) return; for (const o of this.state.actors) if (o.ground === b.id && !o.dead && o.falls) { this.slide(o, dx, dz); o.y += dy; } }
  private shootAt(b: Body, s: Shoot, dt: number) { b.load -= dt; if (b.load > 0) return; const t = this.nearest(b, s.at, s.range); if (!t) { b.load = 0.1; return; } b.load = s.every; b.rot = this.angle(t.x - b.x, t.z - b.z, b.rot); this.fire(b, { damage: s.damage, speed: s.speed, color: s.color, range: s.range * 1.4, to: { x: t.x, y: t.y + t.h / 2, z: t.z }, team: s.at === 'foes' ? 'heroes' : 'foes' }); }
  private fly(dt: number) {
    for (const q of this.shots) {
      q.left -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (this.onFloor(q.x, q.z) && q.y < 0) q.left = 0; if (q.left <= 0) continue;
      for (const o of this.state.actors) { if (o.dead || o.id === q.by || o.open || o.ghost || Math.abs(o.x - q.x) > o.w / 2 + q.r || Math.abs(o.z - q.z) > o.d / 2 + q.r || q.y < o.y - q.r || q.y > o.y + o.h + q.r) continue; const foe = o.maxHp > 0 && o.team !== q.team; if (foe) this.hurt(o, q.damage, this.byId.get(q.by) ?? null); if (foe || (o.solid && o.team !== q.team)) { q.left = 0; this.emit({ what: 'pop', name: 'hit', x: q.x, y: q.y, z: q.z }); break; } }
    }
    this.shots = this.shots.filter((q) => q.left > 0);
  }
  private contacts(b: Body): number[] { const now: number[] = []; for (const o of this.state.actors) if (o !== b && !o.dead && !o.ghost && !o.open && Math.abs(o.x - b.x) < (o.w + b.w) / 2 + 0.05 && Math.abs(o.z - b.z) < (o.d + b.d) / 2 + 0.05 && b.y < o.y + o.h + 0.05 && b.y + b.h > o.y - 0.05) now.push(o.id); return now; }
  /** Wer berührt was? Gemeldet werden Anfang und Ende, dazwischen jede halbe Sekunde (`v` = 1). */
  private touches() {
    const l = this.state.actors, movers = l.filter((b) => !b.dead && !b.ghost && (b.player >= 0 || b.push || (b.falls && b.move.kind !== 'none')));
    for (const b of movers) {
const now = this.contacts(b), again = (this.state.tick + b.id) % 30 === 0;
      for (const id of now) if (!b.near.includes(id)) this.emit({ what: 'touch', name: this.byId.get(id)!.thing, actorId: b.id, other: id }); else if (again) this.emit({ what: 'touch', name: this.byId.get(id)!.thing, actorId: b.id, other: id, v: 1 }); for (const id of b.near) if (!now.includes(id)) this.emit({ what: 'leave', name: this.byId.get(id)?.thing ?? '', actorId: b.id, other: id }); b.near = now;
    }
  }
  private bury(dt: number) { for (const b of [...this.state.actors]) { if (!b.dead) continue; b.gone += dt; if (b.player < 0) { if (b.gone > 0.5) this.remove(b); } else if (b.gone > 1.1 && !this.out(b.player)) this.respawn(b); } }

  /** Prüfsumme des Zustands: gleiche Eingaben ergeben überall dasselbe */
  digest(): string { let h = 2166136261; const add = (n: number) => { h = Math.imul(h ^ (Math.round(n * 1000) | 0), 16777619); }; for (const b of this.state.actors) { add(b.id); add(b.x); add(b.y); add(b.z); add(b.hp); } for (const q of this.shots) { add(q.x); add(q.z); } for (const v of Object.values(this.values)) add(typeof v === 'number' ? v : String(v).length); if (this.people) for (const l of [this.people.punkte, this.people.leben]) for (const v of l) add(v); return (h >>> 0).toString(16); }
}
const IDLE = noInput();
