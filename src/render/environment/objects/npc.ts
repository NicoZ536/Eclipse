import type * as THREE from 'three';
import type { Actor, StatBlock } from '../../../contracts/sim';
import type { GameSession } from '../../../contracts/app';
import type { QualitySettings } from '../../quality';
import { figureOf } from '../../../data/npcs/book';
import type { Steps } from '../../figures/core/tables';

type NpcFigure = { root: THREE.Object3D; update(a: Actor, dt: number, s: GameSession): void; dispose?(): void; soften?(lamp: number, hatch: number): void; bone?(name: string, out: THREE.Vector3): THREE.Vector3 | null; /** feinstes Netz vorbereiten, siehe figures/nearby.ts */ prepare?(now?: boolean): boolean; face?(dir: number | null): void };
/** Woher die Gestalten kommen. Der Helfer für Requisiten stellt keine Bewohner auf und braucht darum weder Modelle noch Bewegungen; das Bild trägt sie hier ein (environment/index.ts). */
export interface NpcSource { has(id: string): boolean; make(npcId: string, q: QualitySettings, detail?: number): NpcFigure; /** baut ihr Modell in Schritten; danach kostet `make` fast nichts */ prepare?(npcId: string, q: QualitySettings, detail?: number): Steps; /** Liegt ihr Modell bereit? Sonst baute `make` es am Stück. */ ready?(npcId: string, q: QualitySettings): boolean }
let source: NpcSource | null = null; export const useNpcs = (s: NpcSource) => { source = s; };
/** Figur eines Ansässigen, sofern das Figurenpaket ein Modell dafür kennt; sonst null → Baukastengestalt. */
export function npcFigure(npcId: string, q: QualitySettings, /** Feinheit des Netzes statt der üblichen für Bewohner */ detail?: number): NpcFigure | null {
  npcId = figureOf(npcId); if (!source || !(source.has(npcId) || source.has(`npc_${npcId}`))) return null; try { return source.make(npcId, q, detail); } catch (e) { console.info('NPC-Figur nicht verfügbar:', npcId, e); return null; }
}
/** Leute ohne eigenen Namen */ const NAMELESS: Partial<Record<string, string>> = { npc: 'villager', merchant: 'merchant', lost_soul: 'lost_soul' };
type Shown = { kind: string; data?: Record<string, unknown> };
/** Kennung des Ansässigen; null = das Ding ist keiner */ export const nameOf = (i: Shown): string | null => { const base = NAMELESS[i.kind]; return base === undefined ? null : String(i.data?.npc ?? base); };
const known = (id: string): string | null => { const who = figureOf(id); return source && (source.has(who) || source.has(`npc_${who}`)) ? id : null; };
/** Gestalt eines Ansässigen: Gefangene tragen die Kleidung ihres Gewerbes (es steht am Käfig), mehrere davon verschiedene. null = niemand, für den es ein Modell gibt. `others` = benutzbare Dinge der Karte */
export function whoIs(i: Shown, others: readonly Shown[]): string | null {
  const id = nameOf(i); if (id === null) return null; const n = i.data?.who ?? i.data?.n, crew = typeof n === 'number' ? n : 0, folk = id === 'woodcutter' ? others.find((q) => q.kind === 'quest' && q.data?.folk)?.data!.folk : undefined;
  return (folk ? known(`${id}_${String(folk)}${crew % 3 || ''}`) : null) ?? (crew ? known(id + (crew % 3)) : null) ?? known(id);
}
/** Kennung seines Modells im Figurenpaket; null, wenn er keines hat, das die Bühne vorbauen kann */
export const modelIdOf = (i: Shown, others: readonly Shown[]): string | null => { const who = whoIs(i, others), id = who && figureOf(who); return !id ? null : source!.has('npc_' + id) ? 'npc_' + id : /* ein früherer Gegner */ source!.has(id) ? id : null; };
/** Stünde er sofort da, oder müsste sein Modell erst entstehen? */
export const npcReady = (i: Shown, others: readonly Shown[], q: QualitySettings): boolean => { const id = modelIdOf(i, others); return !id || !source?.ready || source.ready(id.replace(/^npc_/, ''), q); };
/** Ihr Modell in Schritten bauen, samt allem, was eine neue Figur daran misst */
export function* npcSteps(npcId: string, q: QualitySettings, detail?: number): Steps { npcId = figureOf(npcId); if (source?.prepare && source.has(`npc_${npcId}`)) yield* source.prepare(npcId, q, detail); }
/** Ruhender Akteur, der einer Figur genügt */
export function idleActor(npcId: string): Actor {
  const stats: StatBlock = { maxHp: 1, maxEnergy: 1, maxStamina: 1, hpRegen: 0, energyRegen: 0, staminaRegen: 0, power: 1, armor: 0, critChance: 0, critDamage: 1, attackSpeed: 1, moveSpeed: 0, cdr: 0, healPower: 1, lifesteal: 0, elem: { physical: 0, fire: 0, ice: 0, lightning: 0, shadow: 0, arcane: 0, poison: 0, spirit: 0 }, resist: 0 };
  return { id: -1, kind: 'companion', team: 'heroes', defId: npcId as Actor['defId'], name: npcId, level: 1, x: 0, z: 0, facing: 0, px: 0, pz: 0, pf: 0, vx: 0, vz: 0, kx: 0, kz: 0, y: 0, radius: 0.4, scale: 1, hp: 1, shield: 0, energy: 1, stamina: 1, ult: 0, stats, poise: 1, maxPoise: 1, action: null, statuses: [], cooldowns: {}, anim: { clip: 'idle', t: 0, dur: 0, seq: 0 }, guarding: false, downed: false, revive: 0, bleedout: 0, dead: false, deadT: 0, ownerId: 0, setup: null, potions: 0, elite: [], boss: null, look: null,
    intent: { mx: 0, mz: 0, speed: 0, face: null, aimX: 0, aimZ: 0, targetId: 0, cast: null, dodge: false, guard: false, sprint: false }, mem: {} };
}
