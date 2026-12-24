/**
 * Dauerlauf: Ein Zufallsspieler drückt alles durcheinander, nach jedem Tick werden Grundregeln der Simulation geprüft.
 * Gründlicher Lauf: FUZZ=<erster Startwert>,<Anzahl>,<Sekunden> npx vitest run tests/combat.fuzz.test.ts
 * Einen Fund wiederholen: FUZZ=<Startwert>,1,<Sekunden> (die Meldung nennt Startwert, Tick und Aufstellung).
 */
import { describe, expect, it } from 'vitest';
import type { Actor, LevelMap, PlayerSetup, SimEvent, Zone } from '../src/contracts/sim';
import type { ClassId, DifficultyId, EnemyId, RegionId, WeaponType } from '../src/contracts/ids';
import { CLASS_IDS, CLASS_WEAPONS, COMPANION_IDS, DIFFICULTY_IDS, EQUIP_SLOTS, EXPEDITION_REGIONS } from '../src/contracts/ids';
import { BTN, TICK } from '../src/contracts/sim';
import { Rng, hash2 } from '../src/core/rng';
import { World } from '../src/sim/World';
import { Abilities, Boons, Classes, EliteMods, Enemies, Regions, Statuses, Talents } from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';
import { solidAt } from '../src/sim/movement';
import { grantBoon } from '../src/sim/combat/boons';
import { stagger } from '../src/sim/combat/damage';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
import { attributePointsAt, learnTalent, talentPointsAt, talentStatus } from '../src/meta/progress';
import { generateItem } from '../src/data/items';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { SPECIALS } from '../src/data/specials';
import { spec } from './helpers';

// ------------------------------------------------------------ Aufstellung
const pickN = <T>(r: Rng, list: readonly T[], n: number) => r.shuffle([...list]).slice(0, n);

/** Zufälliger, aber gültiger Charakter: Talente nach den Regeln des Baums, passende Ausrüstung, bis zu drei Legendäre. */
function randomSetup(r: Rng, cls: ClassId, weapon: WeaponType, level: number, tough: number): PlayerSetup {
  const p = newProfile(),
    c = newCharacter('Fuzz', cls),
    def = Classes.get(cls);
  c.level = level;
  c.talentPoints = r.chance(0.3) ? 60 : talentPointsAt(level);
  for (let i = attributePointsAt(level); i > 0; i--) c.attributes[r.pick(['strength', 'dexterity', 'intelligence', 'vitality'] as const)]++;
  const own = Talents.all().filter((t) => t.classId === cls);
  while (c.talentPoints > 0) {
    const open = own.filter((t) => ['available', 'learned'].includes(talentStatus(c, t.id).state));
    if (!open.length) break;
    learnTalent(r.pick(open).id)(p, c);
  }
  if (r.chance(0.7))
    for (const slot of EQUIP_SLOTS)
      c.equipment[slot] = generateItem(r, {
        itemLevel: level,
        classId: cls,
        slot: slot === 'ring1' || slot === 'ring2' ? 'ring' : slot,
        ...(slot === 'weapon' ? { weapon } : {}),
      });
  c.loadout = {
    abilities: pickN(r, def.abilities, 4).map((a) => a.id) as PlayerSetup['abilities'],
    ultimate: r.pick(def.ultimates).id,
    special: r.chance(0.95) ? r.pick(SPECIALS).id : null,
  };
  const s = { ...buildSetup(p, c), weapon };
  s.effects = [...s.effects, ...pickN(r, LEGENDARIES, r.int(0, 3)).map((l) => ({ id: l.id, value: l.value }))];
  s.stats.maxHp = Math.round(s.stats.maxHp * tough);
  s.potions = r.int(0, 6);
  return s;
}
const giveBoons = (w: World, r: Rng, a: Actor, n: number) => {
  for (const b of pickN(
    r,
    Boons.all().filter((x) => !x.classId || x.classId === a.defId),
    n,
  ))
    for (let k = r.int(1, b.maxRank); k > 0; k--) grantBoon(w, a.id, b.id);
};

// ------------------------------------------------------------ Zufallsspieler
interface Hands {
  until: number;
  buttons: number;
  mx: number;
  mz: number;
  aim: number;
}
const KEYS = Object.values(BTN);
/** Hält eine zufällige Tastenkombination für einige Ticks; manchmal flackern die Tasten in jedem Tick. */
function mash(w: World, r: Rng, a: Actor, h: Hands) {
  if (w.state.tick >= h.until) {
    h.until = w.state.tick + (r.chance(0.6) ? r.int(1, 6) : r.int(8, 45));
    h.aim = r.int(0, 5);
    h.buttons = 0;
    for (let n = r.chance(0.12) ? 13 : r.int(0, 3); n > 0; n--) h.buttons |= r.pick(KEYS);
    if (r.chance(0.12)) {
      // Waffe in Ruhe benutzen: Kette bis zum letzten Schlag oder schwerer Angriff
      const heavy = r.chance(0.5);
      h.until = w.state.tick + (heavy ? 40 : r.int(60, 150));
      h.aim = 4;
      h.buttons = heavy ? BTN.heavy : BTN.attack;
    }
    const dir = r.range(0, Math.PI * 2),
      len = r.chance(0.3) ? 0 : r.range(0.2, 1.4);
    h.mx = Math.sin(dir) * len;
    h.mz = Math.cos(dir) * len;
  }
  const t = w.nearest(a.x, a.z, 14, (b) => b.team === 'foes' && b.id % 3 !== h.aim) ?? w.nearest(a.x, a.z, 30, (b) => b.team === 'foes');
  // Meist auf Gegner, sonst auf sich selbst, weit daneben oder auf Verbündete und Tote zielen.
  const at = h.aim === 0 ? a : h.aim === 1 || !t ? { x: a.x + h.mz * 40, z: a.z - h.mx * 40 } : t,
    other = h.aim === 2 ? r.pick(w.state.actors).id : (t?.id ?? 0);
  const chase = t && h.aim >= 3 && Math.hypot(t.x - a.x, t.z - a.z) > 3,
    d = chase ? Math.atan2(t.x - a.x, t.z - a.z) : 0;
  w.inputs.set(a.id, {
    seq: 0,
    mx: chase ? Math.sin(d) : h.mx,
    mz: chase ? Math.cos(d) : h.mz,
    aimX: at.x,
    aimZ: at.z,
    targetId: h.aim === 1 ? 0 : other,
    buttons: r.chance(0.15) ? h.buttons ^ r.int(0, 0x1fff) : h.buttons,
  });
}

// ------------------------------------------------------------ Grundregeln
const LIMIT = {
  /** Ticks in einer Wand. Bis `resolveCircle` (sim/movement) in Innenecken sicher hinausschiebt, hängen kleine Geister dort bis zu 2 s; danach auf 1 senken. */ wall: 240,
  actors: 110,
  zones: 160,
  shots: 160,
  events: 400,
  /** Anteil der Kampfzeit */ invulnerable: 0.4,
  /** … gemessen erst ab dieser Kampfdauer */ longFight: 30,
  /** längste Unverwundbarkeit am Stück in s: Tanz, letzte Rettung und Aufstehen hintereinander */ stretch: 6.5,
};
/** Dauerzonen (Bossarena, Haltungsauren) enden nicht durch Zeit, sondern mit ihrem Träger. */
const lasting = (z: Zone) => z.life >= 999;
interface Report {
  problems: Map<string, string>;
  peak: { actors: number; zones: number; shots: number; events: number };
  /** Unverwundbar-Anteil je Spieler */ safe: number[];
  /** längster Anteil handlungsunfähiger Gegner */ locked: number;
  /** längste Zeit in einer Wand (Ticks) */ wall: number;
  /** ausgeführte Fähigkeiten */ casts: Set<string>;
  ticks: number;
  hash: string;
  ended: string;
}

/** Prüft auch, dass der Zustand verlustfrei durch JSON geht: nur endliche Zahlen, Texte, Wahrheitswerte, Listen und schlichte Objekte. */
function unclean(v: unknown, path: string): string | null {
  if (typeof v === 'number') return Number.isFinite(v) ? null : `${path} = ${v}`;
  if (v === null || v === undefined || typeof v === 'string' || typeof v === 'boolean') return null;
  if (typeof v !== 'object') return `${path} ist ${typeof v}`;
  if (!Array.isArray(v) && Object.getPrototypeOf(v) !== Object.prototype) return `${path} ist kein schlichtes Objekt`;
  for (const k in v)
    if (k !== 'mem') {
      const bad = unclean((v as Record<string, unknown>)[k], `${path}.${k}`);
      if (bad) return bad;
    }
  return null;
}
class Checker {
  private acts = new WeakMap<object, number>();
  private born = new Map<number, number>();
  private wall = new Map<number, number>();
  private held = new Map<number, number>();
  readonly report: Report = {
    problems: new Map(),
    peak: { actors: 0, zones: 0, shots: 0, events: 0 },
    safe: [],
    locked: 0,
    wall: 0,
    casts: new Set(),
    ticks: 0,
    hash: '',
    ended: '',
  };
  private time = new Map<number, { all: number; safe: number; run: number }>();
  private cc = new Map<number, { all: number; off: number }>();
  constructor(
    private w: World,
    private label: string,
  ) {}
  fail(kind: string, detail: string) {
    if (!this.report.problems.has(kind)) this.report.problems.set(kind, `${this.label}, Tick ${this.w.state.tick}: ${kind}: ${detail}`);
  }

  tick(events: SimEvent[]) {
    const { w } = this,
      s = w.state,
      p = this.report.peak;
    this.report.ticks++;
    for (const a of s.actors) this.actor(a);
    for (const e of events) if (e.type === 'cast' && e.phase === 'active') this.report.casts.add(e.ability);
    const age = (id: number) => {
      const b = this.born.get(id) ?? s.time;
      this.born.set(id, b);
      return s.time - b;
    };
    for (const z of s.zones) {
      const t = age(z.id),
        owner = w.actor(z.followId || z.ownerId);
      if (!lasting(z)) {
        if (t > z.arm + z.life + 0.1 || z.arm + z.life > 45)
          this.fail('Zone lebt zu lange', `${z.look} ${t.toFixed(2)} s, erlaubt ${z.arm + z.life}`);
      } else if ((owner && !owner.dead && !owner.downed) || (!z.ownerId && z.tags.includes('mark')) /* Teil des Geländes, etwa ein Strudel */) this.held.set(z.id, s.time);
      else if (s.time - (this.held.get(z.id) ?? s.time - t) > 0.3) this.fail('Dauerzone ohne Träger', z.look);
    }
    for (const q of s.projectiles)
      if (age(q.id) > 12 || (q.life <= 0 && !q.mem.done)) this.fail('Geschoss lebt zu lange', `${q.look} ${age(q.id).toFixed(2)} s`);
    p.actors = Math.max(p.actors, s.actors.length);
    p.zones = Math.max(p.zones, s.zones.length);
    p.shots = Math.max(p.shots, s.projectiles.length);
    p.events = Math.max(p.events, events.length);
    if (s.actors.length > LIMIT.actors) this.fail('Zu viele Akteure', `${s.actors.length}`);
    if (s.zones.length > LIMIT.zones) this.fail('Zu viele Zonen', `${s.zones.length}`);
    if (s.projectiles.length > LIMIT.shots) this.fail('Zu viele Geschosse', `${s.projectiles.length}`);
    if (events.length > LIMIT.events) this.fail('Ereignisflut', `${events.length}`);
    if (new Set(s.actors.map((a) => a.id)).size !== s.actors.length) this.fail('Doppelte Akteur-ID', '');
    const bad =
      unclean(events, 'events') ?? (s.tick % 30 ? null : unclean(s, 'state')) ?? (s.tick % 5 ? null : unclean([s.projectiles, s.zones], 'objekte'));
    if (bad) this.fail('Kein sauberes JSON', bad);
  }

  private actor(a: Actor) {
    const { w } = this,
      who = `${a.defId}#${a.id}`,
      max = a.stats,
      eps = 1e-6;
    for (const k of [
      'x',
      'z',
      'y',
      'facing',
      'vx',
      'vz',
      'kx',
      'kz',
      'hp',
      'shield',
      'energy',
      'stamina',
      'ult',
      'poise',
      'revive',
      'bleedout',
    ] as const)
      if (!Number.isFinite(a[k])) this.fail(`${k} nicht endlich`, `${who} ${a[k]}`);
    const range = (name: string, v: number, hi: number) => {
      if (v < 0 || v > hi + eps) this.fail(`${name} außerhalb`, `${who} ${v} von ${hi}, Aktion ${a.action?.id}`);
    };
    range('Leben', a.hp, max.maxHp);
    range('Energie', a.energy, max.maxEnergy);
    range('Ausdauer', a.stamina, max.maxStamina);
    range('Ultimate', a.ult, 100);
    range('Schild', a.shield, Infinity);
    range('Wiederbelebung', a.revive, 1);
    range('Haltung', a.poise, a.maxPoise);
    if (!a.dead && !a.downed && a.hp <= 0) this.fail('Lebt ohne Leben', who);
    if ((a.y < -1e-6 && a.defId !== 'snow_lurker' && a.defId !== 'creek_eel' && a.defId !== 'tunnel_digger') /* graben oder tauchen */ || (a.y > 1e-6 && !a.statuses.some((q) => q.id === 'aboard') && !(a.mem.dash?.h > 0) && !a.mem.leap)) this.fail('Schwebt ohne Sprung', `${who} y=${a.y} Aktion ${a.action?.id}`);
    const stuck = !a.dead && solidAt(w.map, a.x, a.z) ? (this.wall.get(a.id) ?? 0) + 1 : 0;
    this.wall.set(a.id, stuck);
    this.report.wall = Math.max(this.report.wall, stuck);
    if (stuck > LIMIT.wall) this.fail('Steckt in der Wand', `${who} ${a.x.toFixed(2)}/${a.z.toFixed(2)} Aktion ${a.action?.id}`);
    for (const k in a.cooldowns) if (!(a.cooldowns[k]! > 0)) this.fail('Abklingzeit ungültig', `${who} ${k} ${a.cooldowns[k]}`);
    const ids = new Set<string>();
    for (const st of a.statuses) {
      if (ids.has(st.id)) this.fail('Status doppelt', `${who} ${st.id}`);
      ids.add(st.id);
      if (!(st.t > -TICK && st.t <= st.dur + eps) || !(st.stacks >= 0 && st.stacks <= Statuses.get(st.id).maxStacks))
        this.fail('Status ungültig', `${who} ${JSON.stringify(st)}`);
    }
    if (a.dead) return;
    const act = a.action,
      off = w.has(a, 'stun') || w.has(a, 'freeze');
    if (act) {
      // Unterkühlung dehnt Aktionen; mehr als ihre gedehnte Dauer darf keine stehen bleiben.
      const n = (this.acts.get(act) ?? 0) + (off ? 0 : TICK);
      this.acts.set(act, n);
      if (n > (act.windup + act.active + act.recover) / 0.85 + 0.1)
        this.fail('Aktion endet nicht', `${who} ${act.id} ${act.phase} ${n.toFixed(2)} s`);
    }
    if (a.kind === 'player' && !a.downed && w.state.run.phase === 'active') {
      const t = this.time.get(a.id) ?? { all: 0, safe: 0, run: 0 };
      this.time.set(a.id, t);
      t.all += TICK;
      if (w.has(a, 'invulnerable') || (act?.id === 'dodge' && act.phase === 'active')) {
        t.safe += TICK;
        t.run += TICK;
        if (t.run > LIMIT.stretch) this.fail('Unverwundbar am Stück', `${who} ${t.run.toFixed(1)} s`);
      } else t.run = 0;
    }
    if (a.kind === 'enemy') {
      const t = this.cc.get(a.id) ?? { all: 0, off: 0 };
      this.cc.set(a.id, t);
      t.all += TICK;
      if (off || act?.id === 'stagger') t.off += TICK;
    }
  }
  finish(): Report {
    const r = this.report,
      s = this.w.state;
    for (const t of this.time.values())
      if (t.all > LIMIT.longFight) {
        r.safe.push(t.safe / t.all);
        if (t.safe / t.all > LIMIT.invulnerable)
          this.fail('Dauerhaft unverwundbar', `${Math.round((t.safe / t.all) * 100)} % von ${t.all.toFixed(0)} s`);
      }
    for (const t of this.cc.values()) if (t.all > 10) r.locked = Math.max(r.locked, t.off / t.all);
    r.hash = JSON.stringify(s, (k, v) => (k === 'mem' ? undefined : v));
    r.ended = s.run.phase;
    const back = JSON.stringify(JSON.parse(r.hash));
    if (back !== r.hash) this.fail('JSON nicht verlustfrei', '');
    return r;
  }
}

// ------------------------------------------------------------ Einsatz
/** Störungen, die ein Kampf mit sich bringen kann, hier nur häufiger. */
function mishap(w: World, r: Rng, p: Actor, retune: () => PlayerSetup) {
  const foes = w.state.actors.filter((a) => a.team === 'foes' && !a.dead);
  switch (r.int(0, 12)) {
    case 0:
      stagger(w, p);
      break;
    case 1:
      w.status(p, r.pick(['stun', 'freeze', 'root', 'silence', 'chill', 'wet', 'curse', 'poison'] as const), r.range(0.3, 3), {
        src: r.pick(foes) ?? null,
      });
      break;
    case 2:
      w.push(p, r.range(0, 6.28), r.range(-4, 4));
      break;
    case 3:
      w.command(p.id, { cmd: 'setup', setup: retune() });
      break;
    case 4:
      giveBoons(w, r, p, 1);
      break;
    case 5:
      for (const f of pickN(
        r,
        foes.filter((x) => !x.boss),
        3,
      ))
        w.damage(p, f, { amount: 1e6, flat: true, element: 'physical' });
      break;
    case 6: {
      const h = r.pick(w.heroes);
      if (h.kind === 'companion' || w.players.length > 1) w.damage(null, h, { amount: 1e7, flat: true, element: 'physical', dot: true });
      break;
    }
    case 7: {
      const f = foes.find((x) => !x.boss);
      if (f) {
        f.hp = 0.01;
      }
      break;
    }
    case 8:
      for (const id of ['mark', 'burn', 'poison', 'bleed', 'chill', 'shock', 'wet', 'weaken', 'curse', 'soulbind'] as const) {
        const f = r.pick(foes);
        if (f) w.status(f, id, 5, { src: p, linkId: r.pick(foes).id });
      }
      break;
    // Ultimates häufiger als im Spiel, aber selten genug, dass die Unverwundbarkeit noch etwas aussagt.
    default:
      p.energy = p.stats.maxEnergy;
      for (const k in p.cooldowns) delete p.cooldowns[k];
      if ((p.mem.fuzzUlt ?? 0) <= w.state.time) {
        p.ult = 100;
        p.mem.fuzzUlt = w.state.time + 30;
      }
  }
}

const maps = new Map<string, LevelMap>();
/** Kartenerzeugung ist teuer und hier nicht Prüfgegenstand: je Region reichen drei Karten. */
function mapOf(region: RegionId, seed: number): LevelMap {
  const key = `${region}${seed}`,
    map = maps.get(key) ?? generateLevel(spec(region, seed));
  maps.set(key, map);
  return map;
}

/** Ein kompletter Zufallslauf. Klasse, Waffe, Region, Begleitung und Boss wechseln mit dem Startwert systematisch durch. */
export function mission(seed: number, seconds: number): Report {
  const r = new Rng(hash2(seed, 0xf0cc)),
    cls = CLASS_IDS[seed % 4]!,
    weapon = CLASS_WEAPONS[cls][(seed >> 2) % 3]!,
    region = EXPEDITION_REGIONS[(seed * 3 + (seed >> 4)) % EXPEDITION_REGIONS.length]!,
    mate = (seed + (seed >> 3)) % 6,
    bossy = seed % 3 === 0 && !!Regions.get(region).boss;
  const difficulty: DifficultyId = r.chance(0.7) ? 'wanderer' : r.pick(DIFFICULTY_IDS),
    level = r.int(1, 30),
    tough = r.pick([1, 4, 25]),
    def = Regions.get(region);
  const w = new World({ ...spec(region, 1000 + (seed % 3)), difficulty }, mapOf(region, 1000 + (seed % 3)));
  w.mem.spawned = Object.fromEntries(w.map.rooms.map((x) => [x.id, true]));
  const tune = (c: ClassId, wp: WeaponType) => () => randomSetup(r, c, wp, level, tough),
    one = tune(cls, weapon),
    p = w.addPlayer(one());
  // Partner: alle vier Begleiter, ein zweiter Spieler (auch gleicher Klasse) oder niemand.
  const cls2 = r.chance(0.3) ? cls : r.pick(CLASS_IDS),
    two = tune(cls2, r.pick(CLASS_WEAPONS[cls2])),
    q = mate === 4 ? w.addPlayer(two()) : null;
  if (mate < 4) w.addCompanion(p.id, COMPANION_IDS[mate]!, level);
  const check = new Checker(
    w,
    `Startwert ${seed} (${cls}/${weapon}${q ? ` + ${cls2}` : mate < 4 ? ` + ${COMPANION_IDS[mate]}` : ''}, ${region}${bossy ? ' Boss' : ''}, Level ${level})`,
  );
  const room = (bossy ? w.map.rooms.find((x) => x.type === 'boss') : undefined) ?? w.map.rooms.find((x) => x.type === 'combat')!, // auf der Kette gibt es keinen Bossraum
    hands = [p, q].flatMap((a) => (a ? [{ a, h: { until: 0, buttons: 0, mx: 0, mz: 0, aim: 0 } as Hands, tune: a === p ? one : two }] : []));
  for (const a of w.state.actors) {
    const at = w.freeSpot(room.x + r.range(-4, 4), room.z + r.range(-4, 4), a.radius);
    a.x = a.px = at.x;
    a.z = a.pz = at.z;
  }
  for (const { a } of hands) giveBoons(w, r, a, r.int(0, 8));
  if (bossy) {
    const b = w.spawnEnemy(def.boss!, room.x, room.z, { level: def.level, roomId: room.id });
    b.stats.maxHp *= r.pick([0.15, 0.5, 1]);
    b.hp = b.stats.maxHp;
  }
  const wave = () => {
    for (let n = r.int(2, bossy ? 3 : 6); n > 0; n--) {
      const id: EnemyId = r.chance(0.15)
        ? r.pick(Enemies.all().filter((e) => e.role !== 'boss' && e.role !== 'dummy')).id
        : r.weighted(def.enemies.map((e) => ({ w: e.w, v: e.id })));
      w.spawnEnemy(id, room.x + r.range(-6, 6), room.z + r.range(-6, 6), {
        level: def.level,
        roomId: room.id,
        elite: r.chance(0.3)
          ? pickN(
              r,
              EliteMods.all().map((m) => m.id),
              r.int(1, 3),
            )
          : [],
      });
    }
  };
  wave();
  const end = Math.round(seconds * 60);
  try {
    for (let i = 0, after = 0; i < end && after < 90; i++) {
      for (const { a, h } of hands) if (w.actor(a.id)) mash(w, r, a, h);
      const { a, tune: again } = r.pick(hands);
      if (r.chance(0.02) && w.isAlive(a) && w.actor(a.id)) mishap(w, r, a, again);
      // Der Mitspieler verlässt die Partie, seine Zonen, Geschosse und Geister bleiben zurück.
      if (q && i === Math.round(end * 0.8) && seed % 2 === 0) w.removeActor(q.id);
      if (i % 90 === 0 && w.state.actors.filter((x) => x.team === 'foes' && !x.dead).length < 3) wave();
      w.step();
      check.tick(w.drain());
      if (w.state.run.phase !== 'active') after++;
    }
  } catch (e) {
    check.fail('Ausnahme', (e as Error).stack?.split('\n').slice(0, 7).join('\n') ?? String(e));
  }
  return check.finish();
}

// ------------------------------------------------------------ Tests
const [FROM, COUNT, SECONDS] = (process.env.FUZZ ?? '0,64,12').split(',').map(Number) as [number, number, number];
describe('Dauerlauf mit Zufallseingaben', () => {
  it('hält in jedem Tick alle Grundregeln ein', () => {
    const found = new Map<string, string[]>(),
      peak = { actors: 0, zones: 0, shots: 0, events: 0 },
      ends: Record<string, number> = {},
      casts = new Set<string>();
    let safe = 0,
      locked = 0,
      wall = 0,
      ticks = 0;
    for (let s = FROM; s < FROM + COUNT; s++) {
      const m = mission(s, SECONDS);
      ticks += m.ticks;
      ends[m.ended] = (ends[m.ended] ?? 0) + 1;
      safe = Math.max(safe, ...m.safe);
      locked = Math.max(locked, m.locked);
      wall = Math.max(wall, m.wall);
      for (const c of m.casts) casts.add(c);
      for (const k of ['actors', 'zones', 'shots', 'events'] as const) peak[k] = Math.max(peak[k], m.peak[k]);
      for (const [k, v] of m.problems) found.set(k, [...(found.get(k) ?? []), v]);
    }
    // Alles, was Spieler wirken können, muss wirklich vorgekommen sein – sonst prüft der Lauf weniger, als er behauptet.
    const missing = Abilities.all()
      .filter((d) => (d.slot === 'special' || (d.classId && !d.id.startsWith('basic_'))) && !casts.has(d.id))
      .map((d) => d.id);
    if (process.env.FUZZ) {
      process.stdout.write(
        `FUZZ ${FROM}+${COUNT}: ${ticks} Ticks, Ausgang ${JSON.stringify(ends)}, Spitzen ${JSON.stringify(peak)}, unverwundbar höchstens ${Math.round(safe * 100)} %, Gegner gebannt höchstens ${Math.round(locked * 100)} %, in Wänden höchstens ${wall} Ticks, nie gewirkt: ${missing.join(' ') || 'nichts'}\n`,
      );
      for (const [k, l] of found)
        process.stdout.write(
          `FUND ${k} (${l.length}x)\n${l
            .slice(0, 4)
            .map((x) => `  ${x}`)
            .join('\n')}\n`,
        );
    }
    expect([...found.values()].map((l) => l[0])).toEqual([]);
    if (COUNT >= 48) expect(missing.filter((id) => Abilities.get(id).slot !== 'light')).toEqual([]);
  }, 600000);

  it('liefert für denselben Startwert dasselbe Ergebnis', () => {
    for (const s of [3, 6, 13, 20]) expect(mission(s, 6).hash).toBe(mission(s, 6).hash);
  }, 60000);
});
