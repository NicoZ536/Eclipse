/** Definitionen (statische Inhalte). Inhalte sind Daten plus kleine Verhaltensfunktionen und werden über sim/registry registriert. */
import type { World } from '../sim/World';
import type { AnimClip, BossId, ClassId, CompanionId, Element, EliteModId, EnemyId, MiniBossId, MidbossId, RegionId, StatusId, SummonId, WeaponType } from './ids';
import type { Actor, EffectRef, Projectile, Shape, StatBlock, Zone } from './sim';

export interface AbilityCtx { w: World; a: Actor; def: AbilityDef; /** Zielrichtung */ aim: number; aimX: number; aimZ: number; target: Actor | null }

export interface StatusApply { id: StatusId; dur: number; stacks?: number; value?: number; chance?: number }

/** Deklarativer Treffer einer Fähigkeit. */
export interface HitSpec {
  /** Sekunden nach Beginn der aktiven Phase */ at: number;
  shape: Shape;
  /** Koeffizient auf stats.power */ damage: number;
  element?: Element; heavy?: boolean;
  status?: StatusApply[];
  /** Meter, negativ = heranziehen */ knockback?: number;
  /** Haltungsschaden */ poise?: number;
  /** Mittelpunkt: Akteur (Standard) oder Zielpunkt */ origin?: 'self' | 'aim';
  tags?: string[]; fx?: string;
  /** nur aus dem Inhaltspaket: was auf diesen Treffer folgt */ after?(c: AbilityCtx, hit: readonly Actor[]): void;
}

export interface AbilityDef {
  id: string; name: string; desc: string; icon: string;
  slot: 'light' | 'heavy' | 'active' | 'ultimate' | 'enemy' | 'companion' | 'special';
  classId?: ClassId; /** nur mit dieser Waffe */ weapon?: WeaponType;
  element: Element;
  cooldown: number; energy?: number; stamina?: number;
  windup: number; active: number; recover: number;
  /** Tempo skaliert mit attackSpeed */ hasted?: boolean;
  anim: AnimClip;
  /** Bewegungsfaktor während der Aktion 0..1 */ move?: number;
  /** Vorstoß in Metern während der aktiven Phase */ lunge?: number;
  /** Blickrichtung während windup nachführen (Rad/s) */ turn?: number;
  /** So lange vor dem Treffer bleibt die nachgeführte Richtung stehen (Sekunden) */ lock?: () => number;
  /** Einsatzreichweite für KI und Autoziel */ range: number; /** Geschosse fächern so weit zur Seite auf (rad) */ fan?: number;
  aim: 'direction' | 'point' | 'target' | 'self';
  /** Warnfläche während windup (Gegner). Standard: Form des ersten Treffers */ telegraph?: Shape | null;
  /** nicht parierbar / nicht blockbar (rote Warnung) */ unblockable?: boolean;
  /** Superrüstung während der Aktion */ armored?: boolean;
  /** folgender Angriff der leichten Kette */ next?: string;
  /** Sekunden im Ausklang, bis ein neuer Angriff ihn abbrechen darf (Ausweichen/Blocken immer sofort). Standard 0 */ commit?: number;
  /** Ausweichen bricht auch die aktive Phase ab (lange Kanäle, Serien) */ dodgeCancel?: boolean;
  hits?: HitSpec[];
  /** Schlagworte für Synergien, z. B. 'frost','pull','aoe','protect','heavy','lightning','mark' */ tags: string[];
  /** nur aus dem Inhaltspaket: Klang und Bildwirkung wie diese Fähigkeit · eigene Schadensart */ like?: string; kind?: string;
  onStart?(c: AbilityCtx): void; onActive?(c: AbilityCtx): void; onTick?(c: AbilityCtx, t: number, dt: number): void; onEnd?(c: AbilityCtx): void;
}

export interface ClassDef {
  id: ClassId; name: string; title: string; role: string; desc: string; lore: string;
  primary: 'strength' | 'dexterity' | 'intelligence';
  base: StatBlock; /** Zuwachs je Level */ perLevel: Partial<Record<'maxHp' | 'maxEnergy' | 'power' | 'armor', number>>;
  startAttributes: Record<'strength' | 'dexterity' | 'intelligence' | 'vitality', number>;
  /** Startfähigkeiten in Slot-Reihenfolge */ startAbilities: [string, string, string, string];
  /** alle erlernbaren aktiven Fähigkeiten mit Freischaltlevel */ abilities: { id: string; level: number }[];
  ultimate: string; /** weitere Ultimates mit Freischaltlevel */ ultimates: { id: string; level: number }[];
  weapons: { type: WeaponType; name: string; desc: string; /** erste Fähigkeit der leichten Kette */ light: string; heavy: string }[];
  color: string; difficulty: 1 | 2 | 3;
}

export interface TalentDef {
  id: string; classId: ClassId; /** Spezialisierung, drei je Klasse */ spec: string; name: string; icon: string; maxRank: number;
  /** Position im Baum: Reihe 0..6, Spalte 0..2 innerhalb der Spezialisierung */ row: number; col: number; requires: string[];
  kind: 'passive' | 'upgrade' | 'alternate' | 'keystone' | 'synergy';
  /** Beschreibung mit eingesetztem Rangwert */ desc(rank: number): string;
  /** Effekte, die beim angegebenen Rang im PlayerSetup landen */ effects(rank: number): EffectRef[];
}
export interface SpecDef { id: string; classId: ClassId; name: string; desc: string; icon: string }

/** Effektmodul: Verhalten von Talenten, Legendären, Segen und Heiligtum-Boni. Jeder Haken ist optional. */
export interface EffectDef {
  id: string;
  /** weitere Effekte, die dieser mitbringt (z. B. Kennwerte) */ grants?(value: number): EffectRef[];
  /** verändert die fertigen Werte vor dem Lauf (nur Zahlen) */ stats?(s: StatBlock, value: number): void;
  onHit?(c: EffectCtx & { target: Actor; amount: number; crit: boolean; heavy: boolean; element: Element; tags: string[] }): void;
  onHurt?(c: EffectCtx & { source: Actor | null; amount: number }): void;
  onKill?(c: EffectCtx & { target: Actor }): void;
  onCast?(c: EffectCtx & { ability: AbilityDef }): void;
  onDodge?(c: EffectCtx): void;
  /** Ein Angriff ging wegen der Ausweichrolle ins Leere; perfect = im letzten Moment */ onEvade?(c: EffectCtx & { source: Actor | null; perfect: boolean }): void;
  /** Tödlicher Treffer; true = abgewendet (der Haken setzt das Leben selbst) */ onLethal?(c: EffectCtx & { source: Actor | null }): boolean;
  /** Eigene Beteiligung an einer Synergie (als Auslöser oder Vorbereiter) */ onSynergy?(c: EffectCtx & { id: string; target: Actor; /** der andere Beteiligte, 0 = allein */ mateId?: number }): void;
  onParry?(c: EffectCtx & { source: Actor }): void;
  /** Angriff mit der Deckung abgefangen, ohne Parade */ onBlock?(c: EffectCtx & { source: Actor }): void;
  onHeal?(c: EffectCtx & { target: Actor; amount: number }): void;
  onTick?(c: EffectCtx, dt: number): void;
  /** Multiplikator auf ausgehenden Schaden */ outgoing?(c: EffectCtx & { target: Actor; element: Element; heavy: boolean; tags: string[] }): number;
  /** zusätzliche kritische Trefferchance gegen dieses Ziel (0.1 = +10 %) */ crit?(c: EffectCtx & { target: Actor; element: Element }): number;
  /** Multiplikator auf Synergieschaden */ synergy?(c: EffectCtx & { id: string }): number;
  /** Multiplikator auf erlittenen Schaden */ incoming?(c: EffectCtx & { source: Actor | null; element: Element; /** auslösende Fähigkeit; fehlt bei Folgeschaden */ ability?: string; heavy?: boolean; tags?: string[] }): number;
  /** Multiplikator auf eigene Heilung */ healing?(c: EffectCtx & { target: Actor }): number;
}
export interface EffectCtx { w: World; a: Actor; value: number }

export interface BoonDef {
  id: string; name: string; icon: string; element: Element; rarity: 'common' | 'rare' | 'epic'; maxRank: number;
  classId?: ClassId; desc(rank: number): string; effects(rank: number): EffectRef[];
}

export interface SynergyDef {
  id: string; name: string; desc: string; icon: string; element: Element;
  /** Vorbedingung am Ziel oder am Ort */ setup: { status?: StatusId[]; zoneTag?: string };
  /** Auslöser: Schlagworte/Element des Treffers */ trigger: { tags?: string[]; element?: Element[]; heavy?: boolean };
  /** muss von zwei verschiedenen Helden stammen (Begleiter zählt) */ coop: boolean;
  /** Sperrzeit je Ziel */ cooldown: number;
  apply(c: { w: World; by: Actor; withId: number; target: Actor; amount: number; zone?: Zone }): void;
}

export interface StatusDef {
  id: StatusId; name: string; desc: string; icon: string; element: Element; good: boolean; maxStacks: number;
  /** Tick-Intervall in Sekunden, 0 = kein Tick */ tick: number;
}

export interface EnemyDef {
  id: EnemyId; name: string; desc: string; family: 'lost' | 'beast' | 'knight' | 'caster' | 'demon' | 'giant' | 'boss' | 'dummy';
  role: 'swarm' | 'skirmisher' | 'tank' | 'ranged' | 'support' | 'drainer' | 'bruiser' | 'boss' | 'dummy';
  /** registriertes KI-Hirn */ brain: string;
  hp: number; power: number; armor: number; speed: number; radius: number; scale: number; poise: number; xp: number;
  resist?: Partial<Record<Element, number>>;
  abilities: string[];
  /** Wahrnehmungsradius */ sense: number; /** bevorzugter Abstand */ keep: number;
  /** Kosten im Begegnungsbudget */ cost: number;
  /** nur aus dem Inhaltspaket: abgeleitet von dieser Art · Modell einer anderen Figur · Einfärbung mit Stärke 0..1 */ kin?: string; figure?: string; coat?: [color: string, share: number];
  boss?: { id: BossId; title: string; /** Phasenwechsel unterhalb dieser Lebensanteile */ phases: number[]; epitaph: string };
  /** Zwischengegner: Gebiet, Beiname, Lebensanteil der Wendung */ midboss?: { id: MidbossId; region: RegionId; title: string; turn: number };
}
export interface CompanionDef { id: CompanionId; name: string; role: string; desc: string; brain: string; stats: StatBlock; abilities: string[]; look: Actor['look']; /** nur aus dem Inhaltspaket: Modell einer anderen Figur */ figure?: string }
export interface SummonDef { id: SummonId; name: string; brain: string; hp: number; power: number; speed: number; radius: number; scale: number; life: number; abilities: string[]; /** nur aus dem Inhaltspaket: Modell einer anderen Figur */ figure?: string }
export interface EliteModDef { id: EliteModId; name: string; desc: string; color: string; onSpawn?(w: World, a: Actor): void; onTick?(w: World, a: Actor, dt: number): void; onHit?(w: World, a: Actor, target: Actor, /** verlorenes Leben des Ziels */ amount: number): void; onDeath?(w: World, a: Actor): void }

export interface RegionDef {
  id: RegionId; name: string; subtitle: string; desc: string; level: number;
  /** Nebengebiet: Was man schon weiß, solange der Weg noch zu ist. Es steht dann mit Namen auf der Karte. */ rumor?: string; /** Warum niemand hinkommt, solange es verschlossen ist; ein Satz unter der Karte */ blocked?: string; boss: Exclude<BossId, MiniBossId> | null; /** steht in einem Siegelraum */ mini?: MiniBossId; enemies: { id: EnemyId; w: number }[];
  /** Farbstimmung für Umgebung und UI */
  palette: { sky: string; fog: string; ambient: string; key: string; keyIntensity: number; accent: string; ground: string; fogNear: number; fogFar: number };
  weather: 'none' | 'fog' | 'rain' | 'ash' | 'motes' | 'embers' | 'snow';
}

export type { Projectile };
