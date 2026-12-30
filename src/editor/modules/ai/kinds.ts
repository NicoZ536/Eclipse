import type { Kit } from '../../game/kit';
import type { KindPatch } from '../../../pack/shape/entities';

/** Werte einer Art, wie sie im Spiel ohne Projekt stehen */
export interface Usual { id: string; name: string; desc: string; kind: 'enemy' | 'companion' | 'summon'; role: string; values: Required<Pick<KindPatch, 'hp' | 'power' | 'armor' | 'speed' | 'scale' | 'poise' | 'xp' | 'cost'>>; radius: number; resist: Record<string, number>; abilities: string[]; brain: string; sense: number; keep: number; boss: boolean; figure: string }
/** Hält die unveränderten Arten fest. Aufzurufen, sobald das Spiel bereitsteht und ehe das Projekt angewandt ist. */
export function usualKinds(kit: Kit): Map<string, Usual> {
  const { Enemies, Companions, Summons } = kit.registry, out = new Map<string, Usual>(), none = { armor: 0, scale: 1, poise: 0, xp: 0, cost: 0 };
  for (const d of Enemies.all()) out.set(d.id, { id: d.id, name: d.name, desc: d.desc, kind: 'enemy', role: d.role, values: { hp: d.hp, power: d.power, armor: d.armor, speed: d.speed, scale: d.scale, poise: d.poise, xp: d.xp, cost: d.cost }, radius: d.radius, resist: { ...d.resist } as Record<string, number>, abilities: [...d.abilities], brain: d.brain, sense: d.sense, keep: d.keep, boss: !!d.boss || !!d.midboss, figure: d.id });
  for (const d of Companions.all()) out.set(d.id, { id: d.id, name: d.name, desc: d.desc, kind: 'companion', role: 'Begleiter', values: { ...none, hp: d.stats.maxHp, power: d.stats.power, armor: d.stats.armor, speed: d.stats.moveSpeed }, radius: 0.45, resist: {}, abilities: [...d.abilities], brain: d.brain, sense: 0, keep: 0, boss: false, figure: d.id });
  for (const d of Summons.all()) out.set(d.id, { id: d.id, name: d.name, desc: '', kind: 'summon', role: 'Beschworen', values: { ...none, hp: d.hp, power: d.power, speed: d.speed, scale: d.scale }, radius: d.radius, resist: {}, abilities: [...d.abilities], brain: d.brain, sense: 0, keep: 0, boss: false, figure: d.id }); return out;
}
export const ROLES: Record<string, string> = { swarm: 'Schar', skirmisher: 'Plänkler', tank: 'Schildträger', ranged: 'Fernkampf', support: 'Helfer', drainer: 'Zehrer', bruiser: 'Brocken', boss: 'Boss', dummy: 'Übung' };
export const ELEMENTS: Record<string, string> = { physical: 'Körperlich', fire: 'Feuer', ice: 'Eis', lightning: 'Blitz', shadow: 'Schatten', arcane: 'Arkan', poison: 'Gift', spirit: 'Geist' };
