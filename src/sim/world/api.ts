/** Werkzeugkasten für Ereignisse, Interaktionen und Dialoge. Inhalte in `data/events` benutzen nur dies und `World`. */
import type { ResourceId } from '../../contracts/ids';
import type { DialogOption, DialogSpec, Interactable } from '../../contracts/sim';
import type { BoonDef } from '../../contracts/defs';
import type { World } from '../World';
import * as loot from '../loot';
import { grantBoon } from '../combat/effects';
import { Boons, DialogHandlers } from '../registry';
import { eventDef } from './events/registry';
import { compose, fightIn, roomById, startFight, waveBudget, type FightOpts } from './encounters';

export { runEffect, clearRunEffects, type RunEffectId } from './effects';
export { compose, waveBudget, fightIn, roomById, eliteMods, startFight, type Spawn } from './encounters';

export const rewardScale = (w: World): number => w.mem.reward ?? 1;
export const calm = (w: World, roomId: number) => !fightIn(w, roomId);

// ------------------------------------------------------------ Dialoge
let serial = 0;
/** Stellt eine Frage im Namen eines Ereignisses; die Antwort landet in dessen `choose` ('close' = weggegangen). */
export function ask(w: World, playerId: number, i: Interactable, d: { title?: string; speaker?: string; text: string; options: DialogOption[]; kind?: DialogSpec['kind'] }) {
  const ev = eventDef(i.data.event)!; w.openDialog(playerId, { id: `ev_${ev.id}_${++serial % 10000}`, title: d.title ?? ev.name, speaker: d.speaker, text: d.text, kind: d.kind ?? 'choice', options: d.options }, 'event', { i: i.id });
}
DialogHandlers.add('event', (w, pid, option, data) => { const i = w.state.interactables.find((o) => o.id === data.i), ev = i && eventDef(i.data.event); if (ev && i) ev.choose?.(w, pid, option, i); });
export const story = (w: World, playerId: number, flag: string) => { const s = storyOf(w, playerId); if (!s.has(flag)) { s.add(flag); w.emit({ type: 'story', playerId, flag }); } };
/** Bekannte Geschichts-Flags eines Spielers: Spielstand plus dieser Lauf. */
export function storyOf(w: World, playerId: number): Set<string> {
  const m = (w.mem.story ??= {}) as Record<number, Set<string>>, s = (m[playerId] ??= new Set()); for (const f of w.actor(playerId)?.setup?.story ?? []) s.add(f); return s;
}
export const storyAll = (w: World, flag: string) => { for (const p of w.players) story(w, p.id, flag); };

// ------------------------------------------------------------ Belohnungen und Preise
export const goldOf = (w: World, playerId: number) => w.lootOf(playerId).resources.gold ?? 0;
/** Bezahlt mit im Lauf gefundenen Ressourcen. */
export function pay(w: World, playerId: number, res: ResourceId, amount: number): boolean { const r = w.lootOf(playerId).resources, have = r[res] ?? 0; if (have < amount) return false; r[res] = have - amount; return true; }
/** Persönliche Ressourcen, die zu Boden fallen. `amount` wird mit Schwierigkeit skaliert. */
export function dropResource(w: World, playerId: number, resource: ResourceId, amount: number, x: number, z: number) {
  const n = Math.max(1, Math.round(amount * rewardScale(w))), piles = Math.min(5, Math.max(1, Math.round(n / 25)));
  for (let k = 0; k < piles; k++) w.spawnPickup({ kind: 'resource', resource, ownerId: playerId, amount: Math.floor(n / piles) + (k < n % piles ? 1 : 0), x: x + w.rng.range(-0.9, 0.9), z: z + w.rng.range(-0.9, 0.9) });
}
export const dropForAll = (w: World, resource: ResourceId, amount: number, x: number, z: number) => { for (const p of w.players) dropResource(w, p.id, resource, amount, x, z); };
export const healOrb = (w: World, x: number, z: number, frac = 0.25) => { for (const p of w.players) w.spawnPickup({ kind: 'health', ownerId: p.id, amount: frac, x: x + w.rng.range(-0.8, 0.8), z: z + w.rng.range(-0.8, 0.8) }); };
export function giveXp(w: World, playerId: number, xp: number) { const n = Math.round(xp * rewardScale(w)); w.lootOf(playerId).xp += n; w.emit({ type: 'reward', playerId, xp: n }); }
/** Inhalt einer Truhe, je Spieler getrennt. Stufe 1 gewöhnlich, 2 kostbar, 3 prächtig, 4 Bosstruhe. */
export function openChest(w: World, tier: number, x: number, z: number) {
  const roll = (loot as any).rollChest as ((w: World, playerId: number, tier: number, x: number, z: number) => void) | undefined;
  for (const p of w.players) { if (roll) roll(w, p.id, tier, x, z); else { dropResource(w, p.id, 'gold', 30 + tier * 35, x, z + 1); if (tier > 1) dropResource(w, p.id, 'essence', tier * 3, x, z + 1); if (tier > 2) dropResource(w, p.id, 'shards', tier - 1, x, z + 1); } }
  w.emit({ type: 'fx', fx: 'chest_open', x, z, r: 1 + tier * 0.4, element: 'arcane' });
}
export function spawnChest(w: World, roomId: number, x: number, z: number, tier: number) { const p = w.freeSpot(x, z, 0.8); return w.addInteractable({ kind: 'chest', x: p.x, z: p.z, rot: 0, radius: 0.8, state: 0, prompt: 'Truhe öffnen', hold: 0.6, roomId, data: { tier } }); }

// ------------------------------------------------------------ Segen
/** Zieht `n` verschiedene Segen, die dieser Spieler noch verbessern kann. */
export function drawBoons(w: World, playerId: number, n: number): BoonDef[] {
  const cls = w.actor(playerId)?.defId, have = w.state.run.boons[playerId] ?? [], rare = { common: 6, rare: 3, epic: 1 }, pool = Boons.all().filter((b) => (!b.classId || b.classId === cls) && (have.find((h) => h.id === b.id)?.rank ?? 0) < b.maxRank), out: BoonDef[] = [];
  while (out.length < n && pool.length) { const b = w.rng.weighted(pool.map((v) => ({ w: rare[v.rarity], v }))); out.push(b); pool.splice(pool.indexOf(b), 1); } return out;
}
/** Segenauswahl; ohne verfügbare Segen gibt es Essenz. */
export function offerBoons(w: World, playerId: number, o: { n?: number; title?: string; text?: string; /** zusätzliche Ränge */ extra?: number } = {}) {
  const list = drawBoons(w, playerId, o.n ?? 3), a = w.actor(playerId); if (!a) return; if (!list.length) { dropResource(w, playerId, 'essence', 6, a.x, a.z); return; }
  const have = w.state.run.boons[playerId] ?? [];
  w.openDialog(playerId, { id: `boon_${++serial % 10000}`, kind: 'boon', title: o.title ?? 'Ein Segen antwortet', text: o.text ?? 'Wähle, was euch weiterträgt.', options: list.map((b) => { const r = (have.find((h) => h.id === b.id)?.rank ?? 0) + 1; return { id: b.id, label: r > 1 ? `${b.name} ${'I'.repeat(Math.min(3, r))}` : b.name, desc: b.desc(r), tone: b.element, icon: b.icon }; }) }, 'boon', { extra: o.extra ?? 0, list: list.map((b) => b.id) });
}
DialogHandlers.add('boon', (w, pid, option, data) => { const id = option === 'close' ? data.list[0] : option; for (let k = 0; k <= data.extra; k++) { const b = Boons.find(id), r = w.state.run.boons[pid]?.find((h) => h.id === id)?.rank ?? 0; if (b && r < b.maxRank) grantBoon(w, pid, id); } });

// ------------------------------------------------------------ Prüfungen
/** Abgesperrte Wellenprüfung im Raum eines Ereignisses. */
export function startTrial(w: World, roomId: number, o: { waves: number; strength?: number; elites?: number; onWave?: FightOpts['onWave']; onDone(w: World): void }) {
  const r = roomById(w, roomId)!; const waves = Array.from({ length: o.waves }, (_, k) => compose(w, waveBudget(w, r.depth, (o.strength ?? 0.8) * (1 + k * 0.15)), r.depth, k === o.waves - 1 ? o.elites ?? 0 : 0));
  return startFight(w, roomId, { kind: 'trial', lock: true, waves, onWave: o.onWave, onDone: o.onDone });
}
