import type { AbilityDef, BoonDef, ClassDef, CompanionDef, EffectDef, EliteModDef, EnemyDef, RegionDef, SpecDef, StatusDef, SummonDef, SynergyDef, TalentDef } from '../contracts/defs';
import type { Actor, Interactable } from '../contracts/sim';
import type { World } from './World';

export type Brain = (w: World, a: Actor, dt: number) => void;
export interface InteractableHandler {
  /** false = nicht (mehr) benutzbar */ canUse?(w: World, i: Interactable, by: Actor): boolean;
  use(w: World, i: Interactable, by: Actor): void;
  tick?(w: World, i: Interactable, dt: number): void;
}
export type DialogHandler = (w: World, playerId: number, option: string, data: any) => void;

export class Registry<T> {
  private m = new Map<string, T>();
  constructor(private label: string) {}
  add(id: string, v: T) { if (this.m.has(id)) throw new Error(`${this.label} doppelt registriert: ${id}`); this.m.set(id, v); }
  get(id: string): T { const v = this.m.get(id); if (!v) throw new Error(`${this.label} unbekannt: ${id}`); return v; }
  find(id: string): T | undefined { return this.m.get(id); }
  all(): T[] { return [...this.m.values()]; }
  ids(): string[] { return [...this.m.keys()]; }
}

export const Abilities = new Registry<AbilityDef>('Fähigkeit');
export const Classes = new Registry<ClassDef>('Klasse');
export const Talents = new Registry<TalentDef>('Talent');
export const Specs = new Registry<SpecDef>('Spezialisierung');
export const Effects = new Registry<EffectDef>('Effekt');
export const Boons = new Registry<BoonDef>('Segen');
export const Synergies = new Registry<SynergyDef>('Synergie');
export const Statuses = new Registry<StatusDef>('Status');
export const Enemies = new Registry<EnemyDef>('Gegner');
/** Art, von der eine im Inhaltspaket abgeleitete Gegnerart ihre Eigenheiten hat; alle anderen sind sie selbst */ export const kinOf = (id: string): string => Enemies.find(id)?.kin ?? id;
export const Companions = new Registry<CompanionDef>('Begleiter');
export const Summons = new Registry<SummonDef>('Beschwörung');
export const EliteMods = new Registry<EliteModDef>('Elite-Modifikator');
export const Regions = new Registry<RegionDef>('Region');
export const Brains = new Registry<Brain>('KI-Hirn');
export const InteractableHandlers = new Registry<InteractableHandler>('Interaktion');
export const DialogHandlers = new Registry<DialogHandler>('Dialog');

export const reg = <T extends { id: string }>(r: { add(id: string, v: T): void }, ...defs: T[]) => { for (const d of defs) r.add(d.id, d); };
