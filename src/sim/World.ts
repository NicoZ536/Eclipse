import { COMPANION_IDS } from '../contracts/ids';
import type { ClassId, CompanionId, EliteModId, EnemyId, StatusId, SummonId, Element } from '../contracts/ids';
import type {
  Actor, DialogSpec, GameCommand, Intent, Interactable, LevelMap, MapSpec, Pickup, PlayerInput, PlayerSetup, Projectile, RunPlayerLoot,
  SimEvent, StatBlock, WorldState, Zone,
} from '../contracts/sim';
import { TICK } from '../contracts/sim';
import { Rng, hash2 } from '../core/rng';
import { clamp, dist2, hypot } from '../core/math';
import { Classes, Companions, DialogHandlers, Enemies, Summons } from './registry';
import { ActorGrid } from './spatial';
import { bodiesNear, bodyDist, syncLoose } from './colliders';
import { moveActors, moveOne, isFree, pathClear, shoveOf, solidAt } from './movement';
import { radiusOf } from './rules';
import { makeLevel } from './world/maker';
import { roomFor } from './world/placing';
import { footing } from './world/footing';
import { STOUT, updateDirector, initDirector, scaleEnemy } from './world/director';
import { rescaleParty } from './world/leave';
import { isWin } from './world/quiet';
import { welcomePlayer } from './world/join';
import { holdTurn } from './world/pathAltar';
import { updateInteractables } from './world/interactables';
import { controlPlayers } from './combat/control';
import { runAI } from './ai';
import { updateActions } from './combat/actions';
import { dealDamage, healActor, type DamageSpec } from './combat/damage';
import { applyStatus, removeStatus, updateStatuses } from './combat/status';
import { updateProjectiles } from './combat/projectiles';
import { updateZones } from './combat/zones';
import { updateDefeat, updateDowned } from './combat/downed';
import { updateEffects, recomputeStats } from './combat/effects';
import { updatePickups } from './loot';
import { takeSetup } from './intake';

export const emptyInput = (): PlayerInput => ({ seq: 0, mx: 0, mz: 0, aimX: 0, aimZ: 0, buttons: 0, targetId: 0 });
export const emptyIntent = (): Intent => ({ mx: 0, mz: 0, speed: 1, face: null, aimX: 0, aimZ: 0, targetId: 0, cast: null, dodge: false, guard: false, sprint: false });
export const zeroStats = (): StatBlock => ({
  maxHp: 100, maxEnergy: 100, maxStamina: 100, hpRegen: 0, energyRegen: 0, staminaRegen: 25, power: 10, armor: 0, critChance: 0.05, critDamage: 1.6,
  attackSpeed: 1, moveSpeed: 5.4, cdr: 0, healPower: 1, lifesteal: 0,
  elem: { physical: 0, fire: 0, ice: 0, lightning: 0, shadow: 0, arcane: 0, poison: 0, spirit: 0 }, resist: 0,
});

/** Ort und Blickrichtung eines Gegners, wie ein Spieler sie sah */ export type Seen = Readonly<Pick<Actor, 'x' | 'z' | 'facing'>>;
export interface SpawnOpts { level?: number; elite?: EliteModId[]; look?: 'emerge' | 'portal' | 'summon' | 'none'; ownerId?: number; roomId?: number }

/**
 * Autoritative Spielsimulation. Läuft ohne Browser (Tests, Host). Systeme sind Funktionen, die `World` verändern;
 * Inhalte kommen aus der Registry. Ausgabe nach außen: `state` (Abbild) und `events` (seit letztem drain()).
 */
export class World {
  /** Eingespielter Inhalt (src/pack/live) sieht jede neue Welt vor ihrem ersten Schritt. Ohne Inhalt immer null. */ static born: ((w: World) => void) | null = null;
  state: WorldState;
  map: LevelMap;
  rng: Rng;
  events: SimEvent[] = [];
  /** Eingaben je Spieler-Akteur */
  inputs = new Map<number, PlayerInput>();
  /** Privater Speicher der Systeme (Director, Dialoge). Nicht synchronisiert. */
  mem: Record<string, any> = {};
  grid = new ActorGrid();
  /** Nur auf dem Spielserver: Spieler, deren Eingabe für diesen Schritt noch unterwegs ist. Ihre Figur macht ihn nicht mit und holt ihn mit `catchUp` nach. */ readonly held = new Set<number>();
  /** Nur auf dem Spielserver: Wartende, die Rolle und Parade nicht mehr schützen (net/HostLink). Sonst bliebe unverwundbar, wer mitten darin keine Eingaben mehr schickt. */ readonly bare = new Set<number>();
  /** Nur auf dem Spielserver: wo der Spieler die Gegner sah, als er drückte. Daran richtet sich sein Vorstoß aus, im Browser ebenso; sonst endete er auf beiden Seiten woanders. */ readonly sight = new Map<number, ReadonlyMap<number, Seen>>();
  private byId = new Map<number, Actor>();
  private nextId = 1;

  /** Nur für den Editor (src/editor/modules/profiler): meldet den Beginn jedes Abschnitts eines Schritts, null = Ende. Im Spiel immer null. */ static lap: ((part: string | null) => void) | null = null;

  /** `map`: bereits erzeugte Karte wiederverwenden (Client-Vorhersage). */
  constructor(spec: MapSpec, map?: LevelMap) {
    this.map = map ?? makeLevel(spec);
    this.rng = new Rng(hash2(spec.seed, 0x51ab));
    this.state = {
      tick: 0, time: 0, spec, actors: [], projectiles: [], zones: [], pickups: [],
      interactables: this.map.interactables.map((i) => ({ ...i, id: this.nextId++, progress: 0, data: { ...i.data } })),
      gates: this.map.gates.map((g) => ({ ...g, id: this.nextId++ })),
      run: {
        phase: spec.regionId === 'hub' ? 'hub' : 'active', regionId: spec.regionId, difficulty: spec.difficulty, seed: spec.seed, time: 0, endT: 0,
        objective: '', goal: null, discovered: [], cleared: [], enemiesLeft: 0, loot: {}, boons: {}, bossId: 0, secrets: 0,
      },
      mood: { eclipse: 0, danger: 0, arena: 0 },
    };
    initDirector(this); World.born?.(this);
  }

  // ------------------------------------------------------------ Ablauf
  step(dt = TICK) {
    const s = this.state, { lap } = World;
    s.tick++; s.time += dt;
    if (s.run.phase === 'active') s.run.time += dt; else if (s.run.phase !== 'hub') s.run.endT += dt;
    syncLoose(this.map, s.interactables);
    for (const a of s.actors) { a.px = a.x; a.pz = a.z; a.pf = a.facing; }
    for (const p of s.projectiles) { p.px = p.x; p.pz = p.z; }
    this.grid.rebuild(s.actors);
    lap?.('Steuerung'); controlPlayers(this, dt);
    lap?.('KI'); runAI(this, dt);
    lap?.('Aktionen'); updateActions(this, dt);
    lap?.('Bewegung'); moveActors(this, dt);
    this.grid.rebuild(s.actors);
    lap?.('Geschosse und Flächen'); updateProjectiles(this, dt);
    updateZones(this, dt);
    lap?.('Zustände'); updateStatuses(this, dt);
    updateEffects(this, dt);
    updateDowned(this, dt);
    lap?.('Weltobjekte'); updateInteractables(this, dt);
    updatePickups(this, dt);
    lap?.('Regie'); updateDirector(this, dt); updateDefeat(this, dt);
    this.cleanup(dt); lap?.(null);
  }

  /** Ein versäumter Schritt eines Spielers: Steuerung, Aktionen und Bewegung, genau wie in der Vorhersage seines Browsers. */
  catchUp(a: Actor, dt = TICK) {
    if (a.dead) return; const one = [a]; a.px = a.x; a.pz = a.z;
    controlPlayers(this, dt, one); updateActions(this, dt, one); moveOne(this, a, dt);
  }

  /**
   * Nur Steuerung, Aktionen und Bewegung – für die Vorhersage der eigenen Figur auf dem Client. `bodies`: Abbilder der Gegner ringsum. An ihnen richtet sich der Vorstoß aus, und Bosse
   * versperren den Weg wie auf dem Server. Sie gelten nur für diesen Schritt; getroffen wird allein dort (ClientSession stellt `damage` stumm).
   */
  stepPredicted(bodies: readonly Actor[] = [], dt = TICK) {
    const s = this.state; s.tick++; s.time += dt;
    for (const a of s.actors) { a.px = a.x; a.pz = a.z; a.pf = a.facing; }
    // Sie stehen nur im Raster und unter ihrer Kennung: Gefunden werden sie, gerechnet wird für sie nichts
    for (const b of bodies) this.byId.set(b.id, b); this.grid.rebuild(bodies.length ? [...s.actors, ...bodies] : s.actors);
    try { controlPlayers(this, dt); updateActions(this, dt); moveActors(this, dt); } finally {
      s.projectiles.length = 0; s.zones.length = 0; s.pickups.length = 0; for (const b of bodies) this.byId.delete(b.id);
      if (s.actors.length > 1) { for (const a of s.actors.slice(1)) this.byId.delete(a.id); s.actors.length = 1; }
    }
  }

  private cleanup(dt: number) {
    const s = this.state;
    let removed = false;
    for (const a of s.actors) if (a.dead) { a.deadT += dt; if (a.deadT > (a.boss ? 8 : a.midboss ? 6 : 3) && a.kind !== 'player' && a.kind !== 'companion') { this.byId.delete(a.id); removed = true; } }
    if (removed) s.actors = s.actors.filter((a) => this.byId.has(a.id));
    if (s.tick % 600 === 0) this.forget();
  }
  /** Eingaben Gegangener und Bedrohung durch längst Verschwundene (Geister). Verklungene Reste ändern keine Summe mehr; Puppen hegen keinen Groll, bei ihnen klingt nichts ab. */
  private forget() {
    this.grid.trim(); for (const id of this.inputs.keys()) if (!this.byId.has(id)) this.inputs.delete(id);
    for (const a of this.state.actors) { const t = a.mem.threat as Record<string, number> | undefined; for (const k in t) if (!this.byId.has(+k) && (t[k]! < 1e-17 || a.defId === 'training_dummy')) delete t[k]; }
  }

  drain(): SimEvent[] { const e = this.events; this.events = []; return e; }
  emit(e: SimEvent) { this.events.push(e); }
  id() { return this.nextId++; }

  // ------------------------------------------------------------ Akteure
  actor(id: number): Actor | undefined { return this.byId.get(id); }
  /** Spieler, in der Reihenfolge der Akteure. Das Feld gilt, bis jemand dazukommt oder geht, und wird nie verändert, sondern ersetzt: nur lesen. */
  get players(): Actor[] { this.muster(); return this.playerList; }
  /** Spieler und Begleiter; wie `players` nur zum Lesen */
  get heroes(): Actor[] { this.muster(); return this.heroList; }
  private playerList: Actor[] = []; private heroList: Actor[] = []; private mustered: Actor[] | null = null; private count = 0; private last: Actor | undefined;
  /** Beide Listen werden je Schritt dutzendfach gefragt. Die Art eines Akteurs steht fest, neue hängen hinten an: Feld, Länge und Letzter verraten jede Änderung. */
  private muster() {
    const l = this.state.actors, n = l.length; if (l === this.mustered && n === this.count && l[n - 1] === this.last) return;
    this.mustered = l; this.count = n; this.last = l[n - 1]; this.playerList = l.filter((a) => a.kind === 'player'); this.heroList = l.filter((a) => a.kind === 'player' || a.kind === 'companion');
  }
  isAlive(a: Actor | null | undefined): a is Actor { return !!a && !a.dead && !a.downed && a.hp > 0; }
  hostile(a: Actor, b: Actor) { return a.team !== b.team; }

  private make(p: Partial<Actor> & Pick<Actor, 'kind' | 'team' | 'defId' | 'name' | 'stats' | 'x' | 'z'>): Actor {
    const a: Actor = {
      id: this.nextId++, level: 1, facing: 0, px: p.x, pz: p.z, pf: 0, vx: 0, vz: 0, kx: 0, kz: 0, y: 0, radius: radiusOf(p.defId, 0.45), scale: 1,
      hp: p.stats.maxHp, shield: 0, energy: p.stats.maxEnergy, stamina: p.stats.maxStamina, ult: 0, poise: 50, maxPoise: 50, action: null, statuses: [], cooldowns: {},
      anim: { clip: 'idle', t: 0, dur: 0, seq: 0 }, guarding: false, downed: false, revive: 0, bleedout: 0, dead: false, deadT: 0, ownerId: 0,
      setup: null, potions: 0, elite: [], boss: null, look: null, intent: emptyIntent(), mem: {}, ...p,
    };
    a.pf = a.facing;
    this.state.actors.push(a); this.byId.set(a.id, a);
    return a;
  }

  /** `tint`: Farbsatz, der gleiche Klassen unterscheidet (SOCIAL, contracts/social) */
  addPlayer(raw: PlayerSetup, tint: 0 | 1 | 2 | 3 = 0): Actor {
    const setup = takeSetup(raw);
    // Zwei Reihen zu zwei, die zweite hinter der ersten
    const k = this.players.length, back = Math.floor(k / 2) * (Math.cos(this.map.spawn.facing) > 0 ? -1.4 : 1.4), at = this.freeSpot(this.map.spawn.x + (k % 2) * 1.4, this.map.spawn.z + back, 0.5);
    const a = this.make({ kind: 'player', team: 'heroes', defId: setup.classId as ClassId, name: setup.name, level: setup.level, stats: structuredClone(setup.stats), setup, look: setup.look, potions: setup.potions, x: at.x, z: at.z, facing: this.map.spawn.facing, maxPoise: 60, poise: 60, ...(tint ? { tint } : {}) });
    this.inputs.set(a.id, emptyInput());
    this.lootOf(a.id); this.state.run.boons[a.id] = [];
    recomputeStats(this, a); a.hp = a.stats.maxHp; a.energy = a.stats.maxEnergy; a.stamina = a.stats.maxStamina;
    return a;
  }
  /** Jemand kommt mitten in der Mission dazu und erscheint neben `beside`. Ab jetzt gilt alles für die größere Gruppe (world/join). Ob gerade Ruhe ist, prüft der Aufrufer (world/quiet). */
  join(raw: PlayerSetup, beside: number, tint: 0 | 1 | 2 | 3 = 0): Actor { const from = this.players.length, a = this.addPlayer(raw, tint); welcomePlayer(this, a, beside, from); return a; }
  /** Übernimmt geänderte Ausrüstung/Talente eines Spielers, Lebensanteil bleibt erhalten. */
  updateSetup(playerId: number, raw: PlayerSetup, turn = false) {
    const a = this.actor(playerId); if (!a || a.kind !== 'player' || !raw || typeof raw !== 'object') return;
    const setup = takeSetup(raw, a.setup!.classId); if (holdTurn(this, a, setup, turn)) return;
    const frac = a.hp / a.stats.maxHp;
    a.setup = setup; a.look = setup.look; a.level = setup.level; a.name = setup.name; a.defId = setup.classId;
    if (this.state.run.phase === 'hub') a.potions = setup.potions;
    recomputeStats(this, a);
    a.hp = a.hp > 0 ? Math.min(a.stats.maxHp, a.stats.maxHp * frac) : 0; /* ohne Mindestwert: sonst heilte Hin- und Herwechseln */ a.energy = Math.min(a.energy, a.stats.maxEnergy); a.stamina = Math.min(a.stamina, a.stats.maxStamina);
  }
  /**
   * Ein Platz wurde endgültig frei (Mitspieler gegangen oder Frist abgelaufen). Lauf und Boss richten sich sofort nach den Verbliebenen;
   * bleibt nur einer, stößt `companion` zu ihm (die Wahl aus dessen Stand).
   */
  playerLeft(id: number, companion?: CompanionId): Actor | null {
    this.removeActor(id); const left = this.players, o = left[0];
    if (!companion || left.length !== 1 || !o || this.state.actors.some((a) => a.kind === 'companion' && !a.dead)) return null;
    const p = this.state.run.phase; return p === 'victory' || p === 'failed' ? null : this.addCompanion(o.id, Companions.find(companion) ? companion : COMPANION_IDS[0]!, o.level);
  }
  removeActor(id: number) {
    const from = this.players.length; this.dropActor(id); const to = this.players.length; if (to && to < from) rescaleParty(this, from, to);
  }
  private dropActor(id: number) {
    this.closeDialogs(id); this.byId.delete(id); this.inputs.delete(id); this.state.actors = this.state.actors.filter((a) => a.id !== id);
    // Akteur-IDs kehren nie wieder. Funde und Segen eines Laufs bleiben für die Abrechnung, in der Zuflucht gibt es keine.
    for (const k of ['dialogLines', 'pings', 'story', 'storyBefore', 'pity']) delete this.mem[k]?.[id];
    for (const k in this.mem.talkTurn) if (k.startsWith(`${id}:`)) delete this.mem.talkTurn[k];
    if (this.state.run.phase === 'hub') { delete this.state.run.loot[id]; delete this.state.run.boons[id]; }
  }

  addCompanion(ownerId: number, companionId: CompanionId, level: number): Actor {
    const d = Companions.get(companionId); const o = this.actor(ownerId);
    const at = this.freeSpot((o?.x ?? this.map.spawn.x) + 1.5, (o?.z ?? this.map.spawn.z) + 1, 0.5, o);
    const stats = structuredClone(d.stats); const k = 1 + (level - 1) * 0.13;
    stats.maxHp = Math.round(stats.maxHp * k); stats.power *= k; stats.armor *= k;
    return this.make({ kind: 'companion', team: 'heroes', defId: companionId, name: d.name, level, stats, look: d.look, ownerId, x: at.x, z: at.z, maxPoise: 80, poise: 80 });
  }

  spawnEnemy(defId: EnemyId, x: number, z: number, o: SpawnOpts = {}): Actor {
    const d = Enemies.get(defId); const at = footing(this, x, z, radiusOf(defId, d.radius) * (o.elite?.length ? STOUT : 1), { from: o.ownerId ? this.actor(o.ownerId) : undefined, roomId: o.roomId });
    const stats = zeroStats();
    stats.maxHp = d.hp; stats.power = d.power; stats.armor = d.armor; stats.moveSpeed = d.speed; stats.maxStamina = 100;
    for (const k in d.resist ?? {}) stats.elem[k as Element] = 0;
    const a = this.make({
      kind: 'enemy', team: 'foes', defId, name: d.name, level: o.level ?? 1, stats, radius: radiusOf(defId, d.radius), scale: d.scale, x: at.x, z: at.z,
      facing: this.rng.range(-Math.PI, Math.PI), maxPoise: d.poise, poise: d.poise, elite: o.elite ?? [], ownerId: o.ownerId ?? 0,
      boss: d.boss ? { id: d.boss.id, phase: 1, phases: d.boss.phases.length + 1, transition: 0 } : null,
      ...(d.midboss ? { midboss: { id: d.midboss.id, phase: 1, phases: 2, transition: 0 } } : {}),
    });
    a.mem.roomId = o.roomId ?? -1; a.mem.homeX = at.x; a.mem.homeZ = at.z;
    scaleEnemy(this, a); a.hp = a.stats.maxHp;
    this.emit({ type: 'spawn', actorId: a.id, look: o.look ?? 'none' });
    return a;
  }

  spawnSummon(defId: SummonId, owner: Actor, x: number, z: number, life?: number): Actor {
    const d = Summons.get(defId); const at = this.freeSpot(x, z, radiusOf(defId, d.radius), owner); const stats = zeroStats();
    stats.maxHp = d.hp * (1 + owner.level * 0.12); stats.power = owner.stats.power * d.power; stats.moveSpeed = d.speed;
    const a = this.make({ kind: 'summon', team: owner.team, defId, name: d.name, level: owner.level, stats, radius: radiusOf(defId, d.radius), scale: d.scale, x: at.x, z: at.z, facing: owner.facing, ownerId: owner.id, look: defId === 'shadow_clone' ? owner.look : null });
    a.mem.life = life ?? d.life;
    this.emit({ type: 'spawn', actorId: a.id, look: 'summon' });
    return a;
  }

  // ------------------------------------------------------------ Welt-Objekte
  spawnProjectile(p: Partial<Projectile> & Pick<Projectile, 'look' | 'element' | 'team' | 'ownerId' | 'x' | 'z' | 'dir' | 'speed'>): Projectile {
    const o: Projectile = { id: this.nextId++, px: p.x, pz: p.z, y: 1.1, radius: 0.35, life: 2, pierce: 0, homing: 0, targetId: 0, mem: {}, ...p };
    this.state.projectiles.push(o); return o;
  }
  spawnZone(p: Partial<Zone> & Pick<Zone, 'look' | 'element' | 'team' | 'ownerId' | 'x' | 'z' | 'shape' | 'life'>): Zone {
    const o: Zone = { id: this.nextId++, rot: 0, t: 0, arm: 0, followId: 0, tags: [], mem: {}, ...p };
    this.state.zones.push(o); return o;
  }
  spawnPickup(p: Partial<Pickup> & Pick<Pickup, 'kind' | 'x' | 'z' | 'amount'>): Pickup {
    // Mitten in Fels, Grube oder Baumstamm käme niemand an den Fund heran
    const at = solidAt(this.map, p.x, p.z) || bodiesNear(this.map, p.x, p.z).some((b) => bodyDist(b, p.x, p.z) < 0.1) ? this.freeSpot(p.x, p.z, 0.25) : p, o: Pickup = { id: this.nextId++, ownerId: 0, t: 0, ...p, x: at.x, z: at.z }; this.state.pickups.push(o); return o;
  }
  addInteractable(p: Omit<Interactable, 'id' | 'progress'>): Interactable {
    const o: Interactable = { ...roomFor(this, p), id: this.nextId++, progress: 0 }; this.state.interactables.push(o); return o;
  }

  // ------------------------------------------------------------ Kampf (Fassade; Umsetzung in sim/combat)
  damage(src: Actor | null, target: Actor, spec: DamageSpec): number { return dealDamage(this, src, target, spec); }
  heal(src: Actor | null, target: Actor, amount: number): number { return healActor(this, src, target, amount); }
  status(target: Actor, id: StatusId, dur: number, o: { src?: Actor | null; stacks?: number; value?: number; linkId?: number } = {}) { applyStatus(this, target, id, dur, o); }
  clearStatus(target: Actor, id: StatusId) { removeStatus(this, target, id); }
  has(a: Actor, id: StatusId) { const l = a.statuses; for (let i = 0; i < l.length; i++) if (l[i]!.id === id) return true; return false; }
  /** Stößt weg (positiv) oder zieht heran (negativ), Betrag in Metern. */
  push(a: Actor, dir: number, meters: number) {
    if (a.boss || a.midboss || a.maxPoise >= 400) return;
    const k = meters * 6 * shoveOf(a); a.kx += Math.sin(dir) * k; a.kz += Math.cos(dir) * k;
  }

  // ------------------------------------------------------------ Abfragen
  /** Lebende Akteure im Kreis (Rand zählt mit Akteurradius). */
  query(x: number, z: number, r: number, filter?: (a: Actor) => boolean): Actor[] {
    const out: Actor[] = []; out.length = this.gather(x, z, r, filter, out); return out;
  }
  /** Wie `query`, schreibt ab Stelle 0 nach `out` und liefert die Zahl. */
  private gather(x: number, z: number, r: number, filter: ((a: Actor) => boolean) | undefined, out: Actor[]): number {
    const n = this.grid.collect(x, z, r + 2.5, out); let k = 0;
    for (let i = 0; i < n; i++) { const a = out[i]!; if (!a.dead && !a.downed && dist2(a.x, a.z, x, z) <= (r + a.radius) ** 2 && (!filter || filter(a))) out[k++] = a; }
    return k;
  }
  enemiesOf(a: Actor, x: number, z: number, r: number) { return this.query(x, z, r, (b) => b.team !== a.team); }
  nearest(x: number, z: number, r: number, filter: (a: Actor) => boolean): Actor | null {
    let best: Actor | null = null, bd = Infinity; const l = this.grid.take(), n = this.gather(x, z, r, filter, l);
    for (let i = 0; i < n; i++) { const a = l[i]!, d = dist2(a.x, a.z, x, z); if (d < bd) { bd = d; best = a; } }
    this.grid.give(l); return best;
  }
  /** Wo Spieler `a` den Gegner `b` sieht: auf dem Spielserver dort, wo er beim Tastendruck stand, sonst da, wo er ist. Alles, was die Figur zu einem Ziel hin bewegt, fragt hier. */
  seenBy(a: Actor, b: Actor): Seen { return this.sight.get(a.id)?.get(b.id) ?? b; }
  /** Sieht er ihn noch stehen? Was auf dem Server eben fiel, gilt weiter als Ziel: Das Bild des Spielers hat den Vorstoß schon gezeigt. */
  standsFor(a: Actor, b: Actor): boolean { const s = b.team === a.team ? undefined : this.sight.get(a.id); return s ? s.has(b.id) : this.isAlive(b); }
  /** Wie `nearest`, aus der Sicht von Spieler `a` */
  nearestTo(a: Actor, x: number, z: number, r: number, filter: (b: Actor) => boolean): Actor | null {
    if (!this.sight.has(a.id)) return this.nearest(x, z, r, filter); let best: Actor | null = null, bd = Infinity;
    for (const b of this.state.actors) { if (b === a || !this.standsFor(a, b) || b.downed) continue; const p = this.seenBy(a, b), d = dist2(p.x, p.z, x, z); if (d < bd && d <= (r + b.radius) ** 2 && filter(b)) { bd = d; best = b; } }
    return best;
  }
  /**
   * Nächster freier Platz. Mit `from` nur Plätze, die von dort geradlinig erreichbar sind (nicht hinter Wand oder geschlossenem Tor);
   * gibt es keinen, gilt `from` selbst.
   */
  freeSpot(x: number, z: number, r: number, from?: { x: number; z: number }): { x: number; z: number } {
    const ok = (nx: number, nz: number) => isFree(this, nx, nz, r) && (!from || pathClear(this, from.x, from.z, nx, nz));
    if (ok(x, z)) return { x, z };
    for (let d = 0.7; d < 14; d += 0.7) for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2 + d; const nx = x + Math.sin(an) * d, nz = z + Math.cos(an) * d; if (ok(nx, nz)) return { x: nx, z: nz }; }
    return from ? { x: from.x, z: from.z } : { x, z };
  }
  room(x: number, z: number) { let best = -1, bd = Infinity; for (const r of this.map.rooms) { const d = hypot(r.x - x, r.z - z) / r.r; if (d < bd) { bd = d; best = r.id; } } return bd < 1.15 ? best : -1; }

  // ------------------------------------------------------------ Dialoge, Befehle, Beute
  openDialog(playerId: number, dialog: DialogSpec, handler: string, data: any = {}) {
    (this.mem.dialogs ??= {})[`${playerId}:${dialog.id}`] = { playerId, dialog, handler, data, options: dialog.options.filter((o) => !o.disabled).map((o) => o.id) };
    this.emit({ type: 'dialog', playerId, dialog });
  }
  /** Stellt noch unbeantwortete Dialoge erneut zu (Mitspieler nach Wiederverbindung). */
  reopenDialogs(playerId: number) {
    const p = this.state.run.phase; if (p === 'victory' || p === 'failed') return;
    for (const d of Object.values<any>(this.mem.dialogs ?? {})) if (d.playerId === playerId) this.emit({ type: 'dialog', playerId, dialog: d.dialog });
  }
  /** Nimmt offene Dialoge zurück, ohne ihre Wahl auszuführen (Laufende, Figur entfernt). */
  private closeDialogs(playerId?: number) {
    const all = (this.mem.dialogs ?? {}) as Record<string, { playerId: number; dialog: DialogSpec }>;
    for (const [key, d] of Object.entries(all)) if (playerId === undefined || d.playerId === playerId) { delete all[key]; this.emit({ type: 'dialogClose', playerId: d.playerId, id: d.dialog.id }); }
  }
  command(playerId: number, c: GameCommand) {
    // Kommt ungeprüft vom Mitspieler, auch noch für eben Gegangene.
    if (!c || typeof c !== 'object' || this.actor(playerId)?.kind !== 'player') return;
    if (c.cmd === 'setup') this.updateSetup(playerId, c.setup, c.turn === true);
    else if (c.cmd === 'ping') {
      // Nur echte Zahlen, innerhalb der Karte, höchstens alle 0,3 s.
      if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) return;
      const last = (this.mem.pings ??= {}) as Record<number, number>, now = this.state.time; if (now - (last[playerId] ?? -1) < 0.3) return; last[playerId] = now;
      this.emit({ type: 'ping', playerId, x: clamp(c.x, 0, this.map.w), z: clamp(c.z, 0, this.map.h) });
    }
    else if (c.cmd === 'abandon') this.endRun(isWin(this.state.run));
    else if (c.cmd === 'dialog' && typeof c.dialogId === 'string' && typeof c.option === 'string') {
      const ph = this.state.run.phase; if (ph !== 'hub' && ph !== 'active') return; // nach Laufende ändert keine späte Antwort mehr das Ergebnis
      const key = `${playerId}:${c.dialogId}`; const d = this.mem.dialogs?.[key];
      if (!d || !(d.options.includes(c.option) || c.option === 'close')) return;
      delete this.mem.dialogs[key]; this.emit({ type: 'dialogClose', playerId, id: c.dialogId });
      DialogHandlers.get(d.handler)(this, playerId, c.option, d.data);
    }
  }
  lootOf(playerId: number): RunPlayerLoot { return (this.state.run.loot[playerId] ??= { xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }); }
  endRun(victory: boolean) {
    const r = this.state.run; if (r.phase !== 'active') return;
    r.phase = victory ? 'victory' : 'failed'; r.endT = 0; this.closeDialogs(); this.emit({ type: 'runEnd', victory });
  }
  toast(playerId: number, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'info') { this.emit({ type: 'toast', playerId, text, tone }); }
  clampPower(v: number) { return clamp(v, 0, 1e6); }
}
