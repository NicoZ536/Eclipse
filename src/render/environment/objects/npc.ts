import type * as THREE from 'three';
import type { Actor, StatBlock } from '../../../contracts/sim';
import type { GameSession } from '../../../contracts/app';
import * as Figures from '../../figures';
import { MODELS } from '../../figures/models';
import type { QualitySettings } from '../../quality';

type NpcFigure = { root: THREE.Object3D; update(a: Actor, dt: number, s: GameSession): void; dispose?(): void };
/** Figur eines Ansässigen, sofern das Figurenpaket ein Modell dafür kennt; sonst null → Baukastengestalt. */
export function npcFigure(npcId: string, q: QualitySettings): NpcFigure | null {
  const make = (Figures as unknown as { createNpcFigure?: (id: string, q: QualitySettings) => NpcFigure }).createNpcFigure; if (typeof make !== 'function' || !(npcId in MODELS || `npc_${npcId}` in MODELS)) return null;
  try { const f = make(npcId, q); return f?.root && typeof f.update === 'function' ? f : null; } catch (e) { console.info('NPC-Figur nicht verfügbar:', npcId, e); return null; }
}
/** Modell eines Ansässigen vorab bauen (je nach Gestalt 50 bis 150 ms) */
export function prepareNpc(npcId: string, q: QualitySettings) { const id = [`npc_${npcId}`, npcId].find((k) => k in MODELS); if (id) for (const _ of Figures.prewarmFigures([id], q)) void _; }
/** Ruhender Akteur, der einer Figur genügt */
export function idleActor(npcId: string): Actor {
  const stats: StatBlock = { maxHp: 1, maxEnergy: 1, maxStamina: 1, hpRegen: 0, energyRegen: 0, staminaRegen: 0, power: 1, armor: 0, critChance: 0, critDamage: 1, attackSpeed: 1, moveSpeed: 0, cdr: 0, healPower: 1, lifesteal: 0, elem: { physical: 0, fire: 0, ice: 0, lightning: 0, shadow: 0, arcane: 0, poison: 0, spirit: 0 }, resist: 0 };
  return { id: -1, kind: 'companion', team: 'heroes', defId: npcId as Actor['defId'], name: npcId, level: 1, x: 0, z: 0, facing: 0, px: 0, pz: 0, pf: 0, vx: 0, vz: 0, kx: 0, kz: 0, y: 0, radius: 0.4, scale: 1, hp: 1, shield: 0, energy: 1, stamina: 1, ult: 0, stats, poise: 1, maxPoise: 1, action: null, statuses: [], cooldowns: {}, anim: { clip: 'idle', t: 0, dur: 0, seq: 0 }, guarding: false, downed: false, revive: 0, bleedout: 0, dead: false, deadT: 0, ownerId: 0, setup: null, potions: 0, elite: [], boss: null, look: null,
    intent: { mx: 0, mz: 0, speed: 0, face: null, aimX: 0, aimZ: 0, targetId: 0, cast: null, dodge: false, guard: false, sprint: false }, mem: {} };
}
