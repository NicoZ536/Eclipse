/** Level, Attribute, Talente, Fähigkeiten und Belegung. */
import type { AbilityDef, TalentDef } from '../contracts/defs';
import type { AttributeId, CharacterSave, MetaAction, ProfileSave } from '../contracts/meta';
import { ATTRIBUTE_IDS, ATTRIBUTE_NAME } from '../contracts/meta';
import { Abilities, Classes, Enemies, Talents } from '../sim/registry';
import { SPECIALS, findSpecial } from '../data/specials';
import { sanctuaryPerk } from '../data/sanctuary';
import { CURVES, afterglowXp, pace, xpForLevel } from '../data/pace';
import { type Cost, done, fail, grant, pay } from './common';

export const MAX_LEVEL = 30, ATTRIBUTES_PER_LEVEL = 3, TALENTS_PER_LEVEL = 1;
export { xpForLevel };
/** Auf Höchstlevel füllt Erfahrung die „Nachglut“: Jede volle Leiste schenkt Rohstoffe. */
export const AFTERGLOW_REWARD: Cost = { gold: 1200, essence: 120, shards: 10 };

export const attributePointsAt = (level: number) => (level - 1) * ATTRIBUTES_PER_LEVEL;
export const talentPointsAt = (level: number) => (level - 1) * TALENTS_PER_LEVEL;
export const talentRanks = (c: CharacterSave): number => Object.values(c.talents).reduce((a, b) => a + b, 0);

/** Boni auf erhaltene Erfahrung durch Basis und Heiligtum. */
export const xpBonus = (p: ProfileSave): number => p.hub.buildings.training * 0.05 + p.hub.buildings.archive * 0.03 + sanctuaryPerk(p.hub.sanctuary, 'xp');

/** Erfahrung, die der Balken auf diesem Level fasst (`character.xp` zählt innerhalb des Levels). */
export const barOf = (level: number): number => (level >= MAX_LEVEL ? afterglowXp() : xpForLevel(level));
/** Rechnet einen angefangenen Balken aus einer anderen Kurve um, vor wie zurück: Der Anteil bleibt, nie kommt dadurch ein Aufstieg hinzu oder geht einer verloren. */
export function carryXp(level: number, xp: number, curve: unknown): number {
  const from = typeof curve === 'number' ? curve : 1, old = CURVES[from], bar = barOf(level); if (from === pace().curve || !old) return Math.min(bar - 1, xp);
  const was = level >= MAX_LEVEL ? old.afterglow : old.level(level); if (was === bar) return Math.min(bar - 1, xp); /* gleich langer Balken: nichts umrechnen, sonst fräße die Rundung einen Punkt */
  return Math.min(bar - 1, Math.floor((Math.max(0, xp) / was) * bar));
}
/** Schreibt Erfahrung gut; liefert Aufstiege und gefüllte Nachglut-Leisten. */
export function gainXp(p: ProfileSave, c: CharacterSave, amount: number): { levels: number; afterglow: number; learnable: string[] } {
  c.xp += Math.max(0, Math.round(amount)); let levels = 0, afterglow = 0; const from = c.level;
  while (c.level < MAX_LEVEL && c.xp >= xpForLevel(c.level)) { c.xp -= xpForLevel(c.level); c.level++; levels++; c.attributePoints += ATTRIBUTES_PER_LEVEL; c.talentPoints += TALENTS_PER_LEVEL; }
  if (c.level >= MAX_LEVEL) while (c.xp >= afterglowXp()) { c.xp -= afterglowXp(); afterglow++; grant(p, AFTERGLOW_REWARD); }
  const learnable = levels ? learnables(c).filter((a) => a.level > from && a.level <= c.level && !c.unlockedAbilities.includes(a.id) && !(findSpecial(a.id)?.needs && !p.story.bosses[findSpecial(a.id)!.needs!])).map((a) => a.id) : [];
  return { levels, afterglow, learnable };
}

// ---------------------------------------------------------------- Attribute
export const spendAttribute = (id: AttributeId, n: number): MetaAction => (_p, c) => {
  if (!ATTRIBUTE_IDS.includes(id) || !Number.isInteger(n) || n < 1) return fail('Ungültige Auswahl');
  if (c.attributePoints < n) return fail('Nicht genug Attributpunkte');
  c.attributePoints -= n; c.attributes[id] += n; return done(`${ATTRIBUTE_NAME[id]} +${n}`);
};
const respecPrice = (p: ProfileSave, c: CharacterSave): Cost => { const f = [1, 0.5, 0, 0][p.hub.buildings.training] ?? 0; return f ? { gold: Math.round((40 + 22 * c.level) * f) } : {}; };
/** Kosten für das Zurücksetzen von Talenten; ab Trainingsplatz Stufe 2 kostenlos. */
export const talentResetCost = (p: ProfileSave, c: CharacterSave): Cost => respecPrice(p, c);
export const attributeResetCost = (p: ProfileSave, c: CharacterSave): Cost => respecPrice(p, c);
export const resetAttributes = (): MetaAction => (p, c) => {
  const start = Classes.get(c.classId).startAttributes, spent = ATTRIBUTE_IDS.reduce((s, a) => s + c.attributes[a] - start[a], 0);
  if (spent <= 0) return fail('Keine Attributpunkte verteilt');
  const no = pay(p, attributeResetCost(p, c)); if (no) return no;
  c.attributes = { ...start }; c.attributePoints += spent; return done('Attribute zurückgesetzt');
};

// ---------------------------------------------------------------- Talente
const specTalents = (t: TalentDef) => Talents.all().filter((x) => x.classId === t.classId && x.spec === t.spec);
/** Ränge, die in tieferen Reihen derselben Spezialisierung liegen müssen: zwei je Reihe, höchstens so viele, wie es dort gibt. */
export function talentGate(t: TalentDef): number { const below = specTalents(t).filter((x) => x.row < t.row).reduce((s, x) => s + x.maxRank, 0); return Math.min(t.row * 2, below); }
export type TalentState = 'learned' | 'available' | 'locked' | 'maxed';
/** Zustand eines Talents für den Baum, bei `locked` mit Grund. `available` meint „erlernbar, sobald ein Punkt frei ist“. */
export function talentStatus(c: CharacterSave, id: string): { state: TalentState; rank: number; reason?: string } {
  const t = Talents.find(id), rank = c.talents[id] ?? 0;
  if (!t || t.classId !== c.classId) return { state: 'locked', rank, reason: 'Gehört nicht zu deiner Klasse' };
  if (rank >= t.maxRank) return { state: 'maxed', rank };
  const open = t.requires.find((r) => !c.talents[r]); if (open) return { state: 'locked', rank, reason: `Benötigt: ${Talents.find(open)?.name ?? open}` };
  const spent = specTalents(t).filter((x) => x.row < t.row).reduce((s, x) => s + (c.talents[x.id] ?? 0), 0), gate = talentGate(t);
  if (spent < gate) return { state: 'locked', rank, reason: `Benötigt ${gate} Punkte in den Reihen davor (${spent}/${gate})` };
  return { state: rank ? 'learned' : 'available', rank };
}
export const learnTalent = (id: string): MetaAction => (_p, c) => {
  const t = Talents.find(id); if (!t) return fail('Unbekanntes Talent');
  const s = talentStatus(c, id); if (s.state === 'maxed') return fail('Höchster Rang erreicht'); if (s.state === 'locked') return fail(s.reason!);
  if (c.talentPoints < 1) return fail('Keine Talentpunkte');
  c.talentPoints--; c.talents[id] = s.rank + 1; return done(`${t.name} – Rang ${s.rank + 1}`);
};
export const resetTalents = (): MetaAction => (p, c) => {
  const n = talentRanks(c); if (!n) return fail('Keine Talente erlernt');
  const no = pay(p, talentResetCost(p, c)); if (no) return no;
  c.talents = {}; c.talentPoints += n; return done('Talente zurückgesetzt');
};

// ---------------------------------------------------------------- Fähigkeiten und Archiv
export interface Learnable { id: string; name: string; kind: 'ability' | 'ultimate' | 'special'; level: number; /** nötige Archivstufe */ archive: number; def: AbilityDef | undefined }
/** Alles, was dieser Charakter je erlernen kann. */
export function learnables(c: CharacterSave): Learnable[] {
  const cls = Classes.get(c.classId), name = (id: string) => Abilities.find(id)?.name ?? id;
  const ab = cls.abilities.map(({ id, level }): Learnable => ({ id, level, kind: 'ability', name: name(id), archive: level <= 8 ? 0 : level <= 14 ? 1 : 2, def: Abilities.find(id) }));
  const ul = cls.ultimates.map(({ id, level }): Learnable => ({ id, level, kind: 'ultimate', name: name(id), archive: level <= 1 ? 0 : 1, def: Abilities.find(id) }));
  return [...ab, ...ul, ...SPECIALS.map((s): Learnable => ({ id: s.id, level: s.level, kind: 'special', name: s.name, archive: 0, def: Abilities.find(s.id) }))];
}
/** Preis im Archiv; null = bereits erlernt oder unbekannt. */
export function abilityCost(p: ProfileSave, c: CharacterSave, id: string): Cost | null {
  const l = learnables(c).find((x) => x.id === id); if (!l || c.unlockedAbilities.includes(id)) return null;
  const base: Cost = findSpecial(id)?.cost ?? (l.kind === 'ultimate' ? { gold: 60 * l.level, essence: 12 * l.level, shards: 8 } : { gold: 25 * l.level, essence: 5 + 5 * l.level });
  const f = 1 - p.hub.buildings.archive * 0.1, out: Cost = {}; for (const k in base) out[k as keyof Cost] = Math.max(1, Math.round(base[k as keyof Cost]! * f)); return out;
}
/** Grund, warum etwas noch nicht erlernt werden kann, sonst null (Kosten ausgenommen). */
export function learnBlock(p: ProfileSave, c: CharacterSave, id: string): string | null {
  const l = learnables(c).find((x) => x.id === id); if (!l) return 'Für diese Klasse nicht erlernbar';
  if (c.unlockedAbilities.includes(id)) return 'Bereits erlernt';
  const boss = findSpecial(id)?.needs; if (boss && !p.story.bosses[boss]) return `Besiege zuerst: ${Enemies.get(boss).name}`;
  if (c.level < l.level) return `Ab Level ${l.level}`;
  if (p.hub.buildings.archive < l.archive) return `Das geht erst ab Archiv Stufe ${l.archive}.`; return null;
}
export const unlockAbility = (id: string): MetaAction => (p, c) => {
  const block = learnBlock(p, c, id); if (block) return fail(block);
  const no = pay(p, abilityCost(p, c, id)!); if (no) return no;
  c.unlockedAbilities.push(id); if (findSpecial(id) && !c.loadout.special) c.loadout.special = id;
  return done(`Erlernt: ${learnables(c).find((x) => x.id === id)!.name}`);
};
export const setAbility = (slot: 0 | 1 | 2 | 3, id: string): MetaAction => (_p, c) => {
  if (![0, 1, 2, 3].includes(slot)) return fail('Ungültiger Platz');
  if (!learnables(c).some((l) => l.id === id && l.kind === 'ability')) return fail('Keine Fähigkeit deiner Klasse');
  if (!c.unlockedAbilities.includes(id)) return fail('Noch nicht erlernt');
  const a = c.loadout.abilities, other = a.indexOf(id); if (other === slot) return done();
  if (other >= 0) a[other] = a[slot]; a[slot] = id; return done();
};
export const setUltimate = (id: string): MetaAction => (_p, c) => {
  if (!learnables(c).some((l) => l.id === id && l.kind === 'ultimate')) return fail('Keine ultimative Fähigkeit deiner Klasse');
  if (!c.unlockedAbilities.includes(id)) return fail('Noch nicht erlernt');
  c.loadout.ultimate = id; return done();
};
export const setSpecial = (id: string | null): MetaAction => (_p, c) => {
  if (id !== null && !findSpecial(id)) return fail('Unbekannter Gegenstand');
  if (id !== null && !c.unlockedAbilities.includes(id)) return fail('Noch nicht erlernt');
  c.loadout.special = id; return done();
};
