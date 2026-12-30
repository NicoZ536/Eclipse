import type { EnemyId } from '../../../contracts/ids';
import type { LevelMap } from '../../../contracts/sim';
import type { World } from '../../../sim/World';
import { solidAt } from '../../../sim/movement';
import { Enemies } from '../../../sim/registry';
import { compose, eliteMods, offerBoons, spawnChest, startFight, waveBudget, type Spawn } from '../../../sim/world/api';
import { fightIn, fightsOf, inRoom, roomById } from '../../../sim/world/encounters';
import { gathered } from '../../../sim/world/together';
import type { Encounter } from './rooms';
import { stageOf } from './place';

/** Eigene Begegnungen in Räumen. Die Kämpfe selbst führt das Spiel; hier stehen nur Anlass, Aufstellung und Lohn. */
const begun = (w: World): Record<number, boolean> => (w.mem.packFights ??= {});
/** Nimmt dem Spiel die Räume ab, die eine eigene Begegnung haben. */
export function claimRooms(w: World): void { const seen = (w.mem.spawned ??= {}) as Record<number, boolean>; for (const id of stageOf(w.map).fights.keys()) seen[id] = true; }

function waves(w: World, e: Encounter, depth: number): Spawn[][] {
  const own = Enemies.find(e.enemy as EnemyId); return Array.from({ length: Math.max(1, e.waves) }, (_, k) => { const elites = k === e.waves - 1 ? e.elites : 0; if (!own) return compose(w, waveBudget(w, depth, e.power * (k ? 0.85 : 1)), depth, elites); return Array.from({ length: e.count }, (_v, i): Spawn => ({ id: own.id as EnemyId, ...(i < elites ? { elite: eliteMods(w, depth) } : {}) })); });
}
export function playFights(w: World): void {
  const { fights } = stageOf(w.map); if (!fights.size || w.state.run.phase !== 'active') return; const m = begun(w);
  for (const [id, e] of fights) {
    if (e.kind === 'none' || m[id] || fightIn(w, id)) continue; const r = roomById(w, id); if (!r) continue; const pad = e.kind === 'guard' ? 15 : e.kind === 'arena' ? -1 : -r.r * 0.45; if (!w.players.some((p) => w.isAlive(p) && inRoom(r, p, pad)) || (e.kind === 'arena' && !gathered(w, r))) continue; m[id] = true;
    if (e.kind === 'ambush') { w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.4 }); for (const p of w.players) w.toast(p.id, 'Hinterhalt!', 'bad'); }
    startFight(w, id, { kind: e.kind, waves: waves(w, e, r.depth), lock: e.kind === 'arena', onDone: () => { if (e.reward) spawnChest(w, id, r.x, r.z + 2.5, e.reward); if (e.boon) for (const p of w.players) offerBoons(w, p.id, { title: 'Lohn des Kampfes' }); } });
  }
}
/** Setzt die Begegnung eines Raums auf Anfang: Wer noch steht, verschwindet, die Tore gehen auf. */
export function resetFight(w: World, id: number): void {
  const f = fightIn(w, id); if (f) { for (const a of f.ids) w.removeActor(a); f.done = true; w.mem.fights = fightsOf(w).filter((o) => o !== f); if (f.locked) for (const g of w.state.gates) if (g.roomId === id && g.closed) { g.closed = false; w.emit({ type: 'gate', gateId: g.id, closed: false }); } }
  const { run } = w.state; run.cleared = run.cleared.filter((r) => r !== id); delete begun(w)[id]; if (w.mem.spawned) delete w.mem.spawned[id]; claimRooms(w);
}
export const fightState = (w: World, id: number): string => { const f = fightIn(w, id); return f ? (f.active ? `Welle ${f.wave} von ${f.waves.length}` : 'wartet auf Helden') : w.state.run.cleared.includes(id) ? 'geräumt' : 'noch nicht begonnen'; };

/** Räume kamen, gingen oder änderten ihre Begegnung: Der Lauf zieht nach. */
export function syncRooms(w: World, old: LevelMap, next: LevelMap): void {
  const { run } = w.state, now = new Set(next.rooms.map((r) => r.id)), a = stageOf(old).fights, b = stageOf(next).fights; for (const { id } of old.rooms) if (!now.has(id)) { resetFight(w, id); run.discovered = run.discovered.filter((r) => r !== id); }
  for (const id of new Set([...a.keys(), ...b.keys()])) if (now.has(id) && JSON.stringify(a.get(id)) !== JSON.stringify(b.get(id))) resetFight(w, id); if (w.mem.keysLeft !== undefined) w.mem.keysLeft = next.rooms.filter((r) => r.tags.includes('key') && !run.cleared.includes(r.id)).length;
  // Wer jetzt im Fels steckt, tritt auf freien Boden
  if (old.solid !== next.solid) for (const c of w.state.actors) if (!c.dead && solidAt(next, c.x, c.z)) { const p = w.freeSpot(c.x, c.z, c.radius); c.x = c.px = p.x; c.z = c.pz = p.z; }
}
