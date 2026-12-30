/** Ein Kampf ohne Bild: echte Simulation in einer runden Arena, gesteuert vom Bot. */
import type { ClassId, CompanionId, DifficultyId, EnemyId, RegionId } from '../../../../contracts/ids';
import { BTN, type Actor, type LevelMap } from '../../../../contracts/sim';
import { GRIT } from '../../../../data/stages';
import { newCharacter, newProfile } from '../../../../meta/profile';
import { buildSetup } from '../../../../meta/setup';
import { gearCurve } from '../../../../sim/ai';
import { Enemies, Regions } from '../../../../sim/registry';
import { World } from '../../../../sim/World';
import { SKILLS, createBot } from './bot';

export interface FightPlan { cls: ClassId; level: number; difficulty: DifficultyId; region: RegionId; /** Gegnerkennung → Anzahl; `boss` = Boss des Gebiets */ foes: { id: string; n: number }[]; companion: string | null; /** Helden derselben Klasse */ heroes: number; /** Faktor auf Kraft und Leben gegenüber üblicher Ausrüstung */ gear: number; skill: keyof typeof SKILLS; /** Abbruch nach s */ limit: number; /** abweichende Ausstattung des Helden */ wear?: { abilities?: string[]; ultimate?: string; weapon?: string; /** nur Waffe, keine Fähigkeiten */ mute?: boolean }; /** Ziele stehen still und halten alles aus: misst nur den Schaden */ still?: boolean }
export interface FightResult { won: boolean; time: number; /** Schaden des ersten Helden je Sekunde */ dps: number; /** Stürze aller Helden */ downs: number; /** Leben am Ende, 0..1 */ left: number; taken: number; /** schwerster Treffer gegen den ersten Helden, Anteil seines Lebens */ worst?: number; /** seine Quelle */ by?: string }

export function arena(region: RegionId, seed: number, r: number): LevelMap {
  const w = 80, h = 72, x = 40, z = 35, solid = new Uint8Array(w * h).fill(1); for (let cz = 0; cz < h; cz++) for (let cx = 0; cx < w; cx++) if (Math.hypot(cx + 0.5 - x, cz + 0.5 - z) <= r) solid[cz * w + cx] = 0;
  return { regionId: region, seed, w, h, solid, fill: new Uint8Array(w * h), ground: new Uint8Array(w * h), props: [], lights: [], interactables: [], gates: [], arena: { x, z, r }, rooms: [{ id: 0, type: 'boss', x, z, r, name: 'Arena', links: [], depth: 1, tags: [] }], spawn: { x, z: z + r * 0.7, facing: Math.PI } };
}
/** Held mit üblicher Ausrüstung seiner Stufe. Nach der Zitadelle gehört dazu, was Türen, Jagdbrett und Schmiede bringen. */
function enlist(w: World, p: FightPlan): Actor { const c = newCharacter('Bot', p.cls); c.level = p.level; const s = buildSetup(newProfile(), c), g = GRIT[p.region], k = p.gear * gearCurve(p.level) * (g ? (g.hp + g.power) / 2 : 1); s.stats.power *= k; s.stats.maxHp *= k; const o = p.wear; if (o) { if (o.weapon) s.weapon = o.weapon as typeof s.weapon; if (o.ultimate) s.ultimate = o.ultimate; o.abilities?.forEach((id, i) => { if (i < 4) s.abilities[i] = id; }); } return w.addPlayer(s); }
/** Rechnet einen Kampf. Gleicher Plan und Startwert ergeben immer dasselbe. */
export function fight(p: FightPlan, seed: number): FightResult {
  const big = p.foes.some((f) => f.id === 'boss'), giant = big || p.foes.some((f) => Enemies.find(f.id)?.boss), w = new World({ regionId: p.region, seed, difficulty: p.difficulty, buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }, arena(p.region, seed, giant ? 17 : 14)); w.mem.spawned = { 0: true };
  const heroes = Array.from({ length: Math.max(1, Math.min(4, p.heroes)) }, () => enlist(w, p)), me = heroes[0]!, bot = createBot(seed, SKILLS[p.skill] ?? SKILLS.normal!), a = w.map.arena!, level = w.mem.level as number; if (p.companion && heroes.length === 1) w.addCompanion(me.id, p.companion as CompanionId, p.level);
  const ids = p.foes.flatMap((f) => (f.id === 'boss' ? [] : Array.from({ length: f.n }, () => f.id))), foes: Actor[] = []; if (big) { const id = Regions.get(p.region).boss; if (!id) throw new Error('Dieses Gebiet hat keinen eigenen Boss.'); const b = w.spawnEnemy(id, a.x, a.z - 4, { level, roomId: 0 }); foes.push(b); w.state.run.bossId = b.id; }
  ids.forEach((id, i) => { const lone = !!Enemies.find(id)?.boss, an = Math.PI + ((i + 0.5) / ids.length - 0.5) * 2.2; const e = w.spawnEnemy(id as EnemyId, a.x + Math.sin(an) * (lone ? 4 : 7), a.z + Math.cos(an) * (lone ? 4 : 7), { level, roomId: 0 }); foes.push(e); if (lone) w.state.run.bossId = e.id; if (p.still) { e.mem.brain = 'dummy'; e.stats.maxHp = e.hp = 1e9; e.x = me.x + (i - (ids.length - 1) / 2) * 1.6; e.z = me.z - 2.6; } });
  let t = 0, downs = 0, taken = 0, worst = 0, by = ''; const mine = new Set(heroes.map((h) => h.id));
  for (; t < p.limit && w.state.run.phase === 'active' && foes.some((f) => !f.dead); t += 1 / 60) { for (const h of heroes) if (w.actor(h.id)) { bot(w, h); const i = p.wear?.mute ? w.inputs.get(h.id) : undefined; if (i) i.buttons &= ~(BTN.a1 | BTN.a2 | BTN.a3 | BTN.a4 | BTN.ult); if (p.still) h.energy = h.stats.maxEnergy; } w.step(); for (const e of w.drain()) { if (e.type === 'downed' && mine.has(e.actorId)) downs++; else if (e.type === 'hit' && e.dstId === me.id) { taken += e.amount; if (e.amount > worst * me.stats.maxHp) { worst = e.amount / me.stats.maxHp; by = w.actor(e.srcId)?.action?.id ?? ''; } } } if (heroes.every((h) => h.downed || h.dead)) break; }
  return { won: foes.every((f) => f.dead), time: t, dps: w.lootOf(me.id).damage / Math.max(1, t), downs, left: Math.max(0, me.hp / me.stats.maxHp), taken: taken / Math.max(1, t), worst, by };
}
