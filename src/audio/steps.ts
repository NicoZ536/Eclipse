import { GROUND, type ClassId, type CompanionId, type EnemyId } from '../contracts/ids';
import type { Actor, LevelMap } from '../contracts/sim';
import { PRIO, type Cue, type Desk, type Limit, type Point, type Scene } from './desk';

/** Schritte (docs/SOUNDDESIGN.md, 7.4): Sohle nach Boden, Ausrüstung nach Klasse, Nässe nach flachem Wasser. */
const BY_GROUND: Record<number, string> = {
  [GROUND.path]: 'foot_dirt', [GROUND.dirt]: 'foot_dirt', [GROUND.grass]: 'foot_grass', [GROUND.moss]: 'foot_grass', [GROUND.stone]: 'foot_stone', [GROUND.tile]: 'foot_tile',
  [GROUND.shallow]: 'step_water', [GROUND.ash]: 'step_ash', [GROUND.ember]: 'step_ash', [GROUND.corrupted]: 'foot_crystal', [GROUND.wood]: 'foot_wood',
};
export const STEP_SOUNDS = [...new Set(Object.values(BY_GROUND))];
const groundAt = (map: Pick<LevelMap, 'w' | 'ground'> | undefined, x: number, z: number) => map?.ground?.[Math.floor(z) * map.w + Math.floor(x)];
export function stepSound(map: Pick<LevelMap, 'w' | 'ground'> | undefined, x: number, z: number): string { const g = groundAt(map, x, z); return g === undefined ? 'foot_dirt' : BY_GROUND[g] ?? 'foot_dirt'; }
/** Moos ist weicher als Gras: tiefer und ohne Höhen */ const SOFT = { rate: 0.92, hz: 4000 };
/** Strecke je Fuß in m: gehen und laufen, rasch laufen, sprinten. Passt zu den Füßen der Figuren. */
export const strideOf = (speed: number, sprint = false) => (sprint ? 1.7 : speed <= 5.2 ? 1.45 : 1.55);

/** Zählt die wirklich zurückgelegte Strecke eines Akteurs: vx/vz bleiben in der Pause und an Wänden stehen. */
class Gait {
  private pos: Point | null = null; private left = 0;
  reset() { this.pos = null; }
  /** true, wenn in diesem Bild ein Fuß aufsetzt */
  tick(a: Actor, stride: number, min = 1.5): boolean {
    const p = this.pos, d = p ? Math.hypot(a.x - p.x, a.z - p.z) : 0; if (p) { p.x = a.x; p.z = a.z; } else this.pos = { x: a.x, z: a.z };
    if (!d || d > 2 || a.action || Math.hypot(a.vx, a.vz) <= min || (this.left -= d) > 0) return false; this.left = Math.max(0, this.left + stride); return true;
  }
}
const sprints = (a: Actor) => a.anim?.clip === 'sprint';
/** Sohle der eigenen Figur */
export class Steps {
  private gait = new Gait();
  reset() { this.gait.reset(); }
  update(a: Actor, map: LevelMap | undefined): Cue | null { return this.gait.tick(a, strideOf(Math.hypot(a.vx, a.vz), sprints(a))) ? sole(a, map, 'own') : null; }
}
function sole(a: Point, map: LevelMap | undefined, bus: Cue['bus']): Cue { const c: Cue = { name: stepSound(map, a.x, a.z), bus, prio: PRIO.back, send: 0.6, fallback: 'foot_dirt' }; if (groundAt(map, a.x, a.z) === GROUND.moss) { c.rate = SOFT.rate; c.hz = SOFT.hz; } return c; }

export const GEAR: Record<ClassId, string> = { guardian: 'gear_guardian', shade: 'gear_shade', arcanist: 'gear_arcanist', soulcaller: 'gear_soulcaller' };
const AS_CLASS: Record<CompanionId, ClassId> = { c_guardian: 'guardian', c_arcanist: 'arcanist', c_hunter: 'shade', c_healer: 'soulcaller' };
/** Rüstung ab Stufe 0 leiser, ab Stufe 3 voll; Sprint trägt stärker auf */ const gearDb = (a: Actor) => Math.min(1.5, ((a.look?.armorTier ?? 1) - 3) * 1.5) + (sprints(a) ? 2 : 0);
/** Zweite Schicht unter dem Schritt eines Bosses */ interface Under { name: string; db: number; rate: number }
/** Eigener Klang je Gegner: Name (null = Sohle nach Boden), dB, Strecke je Fuß, Rate, zweite Schicht */
const FOES: Partial<Record<EnemyId, [name: string | null, db: number, stride: number, rate?: number, under?: Under]>> = {
  lost: ['bone_step', 0, 1.1], ruin_archer: ['bone_step', 0, 1.2], cursed_knight: ['knight_step', 0, 1.3], thorn_beast: ['paw_step', 0, 0.75], drowned: ['wet_step', 0, 1.1], colossus: ['heavy_step', 0, 1.9], 
  /* Man soll hören, woher er kommt: Rüstung über dem Tritt, Glut darin */ fallen_guardian: ['heavy_step', 5, 1.8, 1, { name: 'knight_step', db: 6, rate: 0.8 }], ash_tyrant: ['heavy_step', 5, 2, 0.9, { name: 'mt_ember', db: -4, rate: 0.75 }], hollow_stag: ['hoof_step', 5, 0.95, 0.9],
  /** sucht den ungeschützten Rücken: fast lautlos */ shadow_hunter: [null, -14, 1.5], mist_witch: [null, -6, 1.2], tide_priest: [null, -4, 1.2], ember_fiend: [null, -4, 1.3], ash_shaman: [null, -4, 1.2],
};
/** Schattlinge, Akolythen, Seelenfresser, Orakel und Herz schweben oder huschen: keine Schritte. */ export const foeStep = (id: string) => FOES[id as EnemyId] ?? null;
/** Klänge seiner Schritte samt zweiter Schicht */ export const treadsOf = (id: string): string[] => { const f = foeStep(id); return [f?.[0], f?.[4]?.name].filter((n): n is string => !!n); };
/** Schritte je Gebiet, die aus Gegnerpaketen stammen und vorab liegen sollen */ export const WET = 'wet_step', LAND = 'cloak_land';

/** höchstens so viele Schrittklänge zugleich, fremde zusammen halb so viele */ export const VOICES = 6; const OTHERS = 3; /** Länge eines Schrittklangs in s, aufgerundet */ const LENGTH = 0.35;
/** Gegner in diesem Umkreis, alle 0,25 s neu gewählt */ const FOE_RANGE = 14, FOE_MAX = 3, PICK = 0.25, PARTNER = -6; /** ab hier sind fremde Schritte nur Lärm */ const FIGHT = 0.35; /** Nässe nach flachem Wasser in s */ const DRY = 4;
/** Kennungen und eigener Mindestabstand fremder Schritte: Sie dürfen den eigenen auf gleichem Boden weder sperren noch ihm eine Stimme nehmen. */ const IDS = Array.from({ length: 8 }, (_, i) => `step:${i}`), farLimits = new Map<string, Limit[]>(), farLimit = (n: string) => { let l = farLimits.get(n); if (!l) farLimits.set(n, (l = [{ key: `far_${n}`, every: 0.05 }])); return l; };

/** Alle Füße: eigene in drei Schichten, Partner und die drei nächsten Gegner. */
export class Footwork {
  private own = new Steps(); private gaits = new Map<number, Gait>(); private live: { until: number; /** nur fremde */ id?: string }[] = []; private count = 0; private foes: number[] = []; private next = 0; private wet = -99; private walked = 0; private still = 0; private airborne = false;
  reset() { this.own.reset(); this.gaits.clear(); this.live = []; this.foes = []; this.next = 0; this.wet = -99; this.walked = this.still = 0; this.airborne = false; }
  /** klingende Schrittstimmen */ voices(now: number) { let n = 0; for (const v of this.live) if (v.until > now) n++; return n; }
  private say(c: Cue, now: number, own: boolean, desk: Desk) {
    let all = 0, others = 0; for (let i = this.live.length - 1; i >= 0; i--) { const v = this.live[i]!; if (v.until <= now) this.live.splice(i, 1); else { all++; if (v.id) others++; } }
    if (!own && (others >= OTHERS || all >= VOICES)) return;
    if (all >= VOICES) { const i = this.live.findIndex((v) => v.id); if (i < 0) return; desk.stop(this.live.splice(i, 1)[0]!.id!, 0.03); } // der älteste fremde weicht
    if (!own) { c.id = IDS[this.count++ % IDS.length]!; c.limits = farLimit(c.name); } this.live.push({ until: now + (c.when ?? 0) + LENGTH, id: c.id }); desk.play(c);
  }
  update(s: Scene, desk: Desk) {
    const me = s.me, now = s.now ?? 0; if (!me) return; const map = s.g.map as LevelMap | undefined, step = this.own.update(me, map), gear = GEAR[me.defId as ClassId];
    if (step) {
      this.say(step, now, true, desk); this.walked++; if (step.name === 'step_water') this.wet = now; else if (now - this.wet < DRY) this.say({ name: WET, bus: 'own', prio: PRIO.back, send: 0.6, db: -4 - (now - this.wet) * 1.5 }, now, true, desk);
      if (gear) this.say({ name: gear, bus: 'own', prio: PRIO.back, send: 0.3, db: gearDb(me) }, now, true, desk);
    }
    // Setzbewegung: Die Rüstung kommt einen Augenblick nach den Füßen zur Ruhe.
    const speed = Math.hypot(me.vx, me.vz); if (speed > 1.5) this.still = 0; else if (this.walked > 2 && !me.action && (this.still += s.dt || 0) >= 0.08) { this.walked = 0; if (gear) this.say({ name: gear, bus: 'own', prio: PRIO.back, send: 0.3, db: gearDb(me) - 4 }, now, true, desk); }
    const air = me.action?.id === 'dodge' || (me.y ?? 0) > 0.15; if (this.airborne && !air && !me.downed && !me.dead) this.say({ name: LAND, bus: 'own', prio: PRIO.back, send: 0.3 }, now, true, desk); this.airborne = air;
    this.others(s, me, now, map, desk);
  }
  private others(s: Scene, me: Actor, now: number, map: LevelMap | undefined, desk: Desk) {
    const { actors } = s.g.state, fight = s.danger >= FIGHT; if (now >= this.next || now < this.next - 1) { this.next = now + PICK; this.choose(actors, me); }
    for (const a of actors) {
      if (a.id === me.id || a.dead || a.downed) continue; const partner = a.kind === 'player' || a.kind === 'companion'; if ((fight && !a.boss) || !(partner || this.foes.includes(a.id))) continue;
      const foe = partner ? null : foeStep(a.defId); if (!partner && !foe) continue; let g = this.gaits.get(a.id); if (!g) this.gaits.set(a.id, (g = new Gait()));
      if (!g.tick(a, partner ? strideOf(Math.hypot(a.vx, a.vz), sprints(a)) : foe![2], partner ? 1.5 : 0.5) || Math.hypot(a.x - me.x, a.z - me.z) > 20) continue; const at = { x: a.x, z: a.z }, bus = a.boss ? 'boss' : 'world';
      this.say(foe?.[0] ? { name: foe[0], bus, prio: PRIO.back, at, db: foe[1], rate: foe[3], send: 0.6 } : { ...sole(a, map, bus), at, db: partner ? PARTNER : foe![1] }, now, false, desk);
      const under = foe?.[4]; if (under) this.say({ name: under.name, bus, prio: PRIO.back, at, db: under.db, rate: under.rate, when: 0.025, send: 0.6 }, now, false, desk);
      if (partner) { const own = GEAR[(AS_CLASS[a.defId as CompanionId] ?? a.defId) as ClassId]; if (own && desk.ready?.(own)) this.say({ name: own, bus, prio: PRIO.back, at, db: PARTNER + gearDb(a), send: 0.3 }, now, false, desk); }
    }
  }
  /** Die drei nächsten Gegner, die überhaupt Schritte haben; Bosse immer */
  private choose(actors: readonly Actor[], me: Point) {
    const near = actors.filter((a) => a.team === 'foes' && !a.dead && foeStep(a.defId) && Math.hypot(a.x - me.x, a.z - me.z) < (a.boss ? 30 : FOE_RANGE)); this.foes = near.sort((a, b) => Number(!!b.boss) - Number(!!a.boss) || Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).slice(0, FOE_MAX).map((a) => a.id);
    if (this.gaits.size > 24) this.gaits.clear();
  }
}
