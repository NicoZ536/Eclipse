/** Zeichnet Kämpfe der echten Simulation als Klangwünsche auf: Grundlage für die Lasttests und für den Messstand e2e/audio.mjs. */
import '../src/sim/content';
import { Combat } from '../src/audio/combat';
import type { Cue, Desk, LoopCue, Point, Scene } from '../src/audio/desk';
import type { DuckName } from '../src/audio/ducking';
import { WorldMood } from '../src/audio/mood';
import { WorldPart } from '../src/audio/world';
import { EXPEDITION_REGIONS, type ClassId, type EnemyId, type RegionId, type WeaponType } from '../src/contracts/ids';
import { BLEEDOUT, REVIVE_TIME, reviveActor } from '../src/sim/combat/downed';
import { Regions } from '../src/sim/registry';
import { drive } from './combat.bot';
import { arena, setupFor } from './combat.kit';

export type Wish = { t: number; ear: Point; cue: Cue } | { t: number; ear: Point; duck: DuckName; hold?: number; held?: boolean } | { t: number; ear: Point; stop: string } | { t: number; ear: Point; retime: string; end: number } | { t: number; ear: Point; lift: string; db: number } | { t: number; ear: Point; move: (Point & { id: number })[] } | { t: number; ear: Point; loop: string; loopCue: LoopCue };
export interface Recording { name: string; seconds: number; wishes: Wish[]; /** Zeitpunkte eigener Treffer, je Simulationsschritt einer */ ownHits: number[]; /** Beginn jedes Ausholens eines Bosses */ bossCasts: { t: number; ability: string; windup: number }[] }
type Hero = [ClassId, WeaponType];
const FOUR: Hero[] = [['guardian', 'hammer'], ['shade', 'daggers'], ['arcanist', 'runefocus'], ['soulcaller', 'soulstaff']];
const PACK = ['lost', 'lost', 'shadow_hunter', 'cursed_knight', 'mist_witch', 'soul_eater', 'thorn_beast', 'thorn_beast', 'ruin_archer', 'ember_fiend', 'ash_shaman', 'shadeling', 'shadeling', 'lost', 'drowned', 'colossus', 'eclipse_acolyte', 'tide_priest'] as EnemyId[];
export const SCENES: Record<string, { heroes: Hero[]; foes: EnemyId[]; seconds: number; /** bestimmt Musik und Hall */ region?: RegionId; /** Startwert, sonst 7: Die Aufnahme soll ein dichter Kampf sein */ seed?: number }> = {
  vier18: { heroes: FOUR, foes: PACK, seconds: 30, seed: 3 }, solo6: { heroes: [['guardian', 'sword_shield']], foes: PACK.slice(0, 6), seconds: 30 },
  ...Object.fromEntries(['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'].map((b, i) => [`boss_${b}`, { heroes: FOUR, foes: [b as EnemyId], seconds: 40, region: EXPEDITION_REGIONS[i] }])),
  // je Gebiet dessen eigene Gegner gegen vier Helden
  ...Object.fromEntries(EXPEDITION_REGIONS.map((region) => { const own = Regions.get(region).enemies.map((e) => e.id); return [`vier_${region}`, { heroes: FOUR, foes: Array.from({ length: 12 }, (_, i) => own[i % own.length]!), seconds: 24, region }]; })),
};

export function record(name: string): Recording {
  const { heroes, foes, seconds, seed: first = 7 } = SCENES[name]!, random = Math.random; let seed = first; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try {
    const { w, p } = arena(heroes[0]![0], { weapon: heroes[0]![1], level: 12, seed: first }), team = [p]; w.map.arena = { x: p.x, z: p.z, r: 13 };
    for (const [c, weapon] of heroes.slice(1)) { const q = w.addPlayer(setupFor(c, { level: 12, weapon })); q.x = q.px = p.x + team.length * 1.2 - 2; q.z = q.pz = p.z + 1; team.push(q); }
    const g = { localId: p.id, state: w.state, map: w.map } as unknown as Scene['g'], out: Recording = { name, seconds, wishes: [], ownHits: [], bossCasts: [] }, parts = [new Combat(), new WorldPart()], at = () => ({ t: w.state.time, ear: { x: p.x, z: p.z } }), mood = new WorldMood(), holds = new Map<DuckName, boolean>(), /** wem ein Klang folgt, und wie lange höchstens */ led = new Map<number, number>();
    const note = (duck: DuckName, hold?: number) => { out.wishes.push({ ...at(), duck, hold }); return null; }, desk = { play: (cue: Cue) => { if (cue.follow) led.set(cue.follow, w.state.time + 4); out.wishes.push({ ...at(), cue }); }, lift: (lift: string, db: number) => out.wishes.push({ ...at(), lift, db }), stop: (stop: string) => out.wishes.push({ ...at(), stop }), retime: (retime: string, end: number) => out.wishes.push({ ...at(), retime, end }), loop: (loop: string, c: LoopCue) => out.wishes.push({ ...at(), loop, loopCue: c }), ready: () => true, duck: { trigger: note, hold: (duck: DuckName, held: boolean) => { if (holds.get(duck) === held || (!held && !holds.has(duck))) return; holds.set(duck, held); out.wishes.push({ ...at(), duck, held }); }, release() {} } } as unknown as Desk, start = w.state.time;
    for (let i = 0; i < seconds * 60; i++) {
      const alive = w.state.actors.filter((a) => a.team === 'foes' && !a.dead).length;
      if (i % 30 === 0) for (let k = alive; k < foes.length; k++) { const an = Math.random() * 6.28, r = 5 + Math.random() * 6, e = w.spawnEnemy(foes[k]!, p.x + Math.sin(an) * r, p.z + Math.cos(an) * r, { level: 12 }); e.mem.alert = true; }
      /* Wer liegt, steht so schnell wieder, wie ein Gefährte ihn aufrichtet: Fallen alle, endet der Lauf, und der Rest der Aufnahme wäre still */ for (const q of team) if (q.downed && q.bleedout < BLEEDOUT - REVIVE_TIME) reviveActor(w, q, 0, 0.6);
      for (const q of team) { /* Wer fällt, steht nach fünf Sekunden wieder: Die Aufnahme soll ein dichter Kampf bleiben, egal wie der Zufall fällt */ if (q.downed && q.bleedout < BLEEDOUT - 5) reviveActor(w, q, p.id, 0.6); drive(w, q); q.hp = Math.max(q.hp, q.stats.maxHp * 0.6); if (i % 600 === 300) q.ult = 100; }
      w.step(); const events = w.drain(); if (events.some((e) => e.type === 'hit' && !e.dot && e.srcId === p.id && e.dstId !== p.id)) out.ownHits.push(w.state.time);
      for (const e of events) { if (e.type === 'cast' && e.phase === 'windup') { const a = w.state.actors.find((x) => x.id === e.actorId); if (a?.boss && a.action) out.bossCasts.push({ t: w.state.time, ability: e.ability, windup: a.action.windup }); } for (const x of parts) x.handle(e, g, desk); }
      const s: Scene = { g, screen: 'game', me: p, boss: w.state.actors.find((a) => a.boss && !a.dead) ?? null, danger: w.state.mood.danger, eclipse: 0, now: w.state.time, dt: 1 / 60, room: 'platz', roomIndex: 0, mood, phone: false, speaker: false }; for (const x of parts) x.update(s, desk); const move = w.state.actors.filter((a) => led.get(a.id)! > w.state.time).map((a) => ({ id: a.id, x: a.x, z: a.z })); if (move.length) out.wishes.push({ ...at(), move });
    }
    for (const x of out.wishes) x.t -= start; out.ownHits = out.ownHits.map((t) => t - start); for (const c of out.bossCasts) c.t -= start; return out;
  } finally { Math.random = random; }
}
