import type { DifficultyId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { Enemies, Regions } from '../registry';
import { rollDrops } from '../loot';

export const DIFFICULTY: Record<DifficultyId, { name: string; hp: number; dmg: number; level: number; reward: number }> = {
  wanderer: { name: 'Wanderer', hp: 1, dmg: 1, level: 0, reward: 1 }, veteran: { name: 'Veteran', hp: 1.5, dmg: 1.35, level: 6, reward: 1.5 },
  nightmare: { name: 'Albtraum', hp: 2.3, dmg: 1.8, level: 14, reward: 2.2 }, eclipse: { name: 'Eclipse', hp: 3.4, dmg: 2.4, level: 24, reward: 3.2 },
};
export function scaleEnemy(w: World, a: Actor) {
  const d = DIFFICULTY[w.state.spec.difficulty], k = 1 + (a.level - 1) * 0.12, coop = w.players.length > 1 ? 1.6 : 1.25, el = a.elite.length ? 2.6 : 1;
  a.stats.maxHp = Math.round(a.stats.maxHp * k * d.hp * coop * el); a.stats.power *= k * d.dmg * (a.elite.length ? 1.25 : 1); a.stats.armor *= k; if (a.elite.length) { a.scale *= 1.2; a.radius *= 1.15; a.maxPoise *= 2; a.poise = a.maxPoise; }
}
/** Minimaler Director; Paket „Welt“ baut ihn aus. */
export function initDirector(w: World) { w.state.run.objective = w.state.run.phase === 'hub' ? 'Reise durch das Portal' : 'Finde das Herz des Gebiets'; w.mem.seen = 0; }
export function updateDirector(w: World, _dt: number) {
  const s = w.state, lvl = (Regions.find(s.spec.regionId)?.level ?? 1) + DIFFICULTY[s.spec.difficulty].level;
  for (const p of w.players) { const r = w.room(p.x, p.z); if (r < 0 || s.run.discovered.includes(r)) continue; s.run.discovered.push(r); w.emit({ type: 'room', roomId: r, what: 'enter' }); }
  if (s.run.phase === 'active') for (const r of w.map.rooms) {
    if ((w.mem.spawned ??= {})[r.id] || !w.players.some((p) => Math.hypot(p.x - r.x, p.z - r.z) < r.r + 14)) continue; w.mem.spawned[r.id] = true;
    const reg = Regions.get(s.spec.regionId);
    if (r.type === 'boss' && reg.boss) s.run.bossId = w.spawnEnemy(reg.boss, r.x, r.z, { level: lvl, roomId: r.id }).id;
    else if (r.type === 'combat' || r.type === 'elite') for (let i = 0; i < 4; i++) w.spawnEnemy(w.rng.weighted(reg.enemies.map((e) => ({ w: e.w, v: e.id }))), r.x + w.rng.range(-4, 4), r.z + w.rng.range(-4, 4), { level: lvl, roomId: r.id, elite: r.type === 'elite' && i === 0 ? ['frenzied'] : [] });
  }
  s.run.enemiesLeft = s.actors.filter((a) => a.team === 'foes' && !a.dead).length;
  for (; w.mem.seen < w.events.length; w.mem.seen++) { const e = w.events[w.mem.seen]!; if (e.type !== 'death' || e.kind !== 'enemy') continue; const d = Enemies.get(e.defId);
    for (const p of w.players) { w.lootOf(p.id).xp += d.xp; w.emit({ type: 'reward', playerId: p.id, xp: d.xp }); }
    rollDrops(w, e.defId, e.x, e.z, e.boss ? 'boss' : e.elite ? 'elite' : 'normal');
    if (e.boss && d.boss) { w.emit({ type: 'bossDown', bossId: d.boss.id }); w.addInteractable({ kind: 'exit_portal', x: e.x, z: e.z + 3, rot: 0, radius: 1, state: 0, prompt: 'Heimkehren', hold: 0.8, roomId: -1, data: {} }); } }
  if (w.mem.seen >= w.events.length) w.mem.seen = 0; // Ereignispuffer wird nach jedem Tick geleert
}
