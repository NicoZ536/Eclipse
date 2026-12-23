/** Ziele und Erfolge. Fortschritt wird aus dem Spielstand berechnet, Belohnungen verbucht meta/goals. */
import { pace } from './pace';
import type { BossId, ResourceId } from '../contracts/ids';
import { BOSS_IDS, DIFFICULTY_IDS, EQUIP_SLOTS } from '../contracts/ids';
import type { CharacterSave, ProfileSave } from '../contracts/meta';
import { housemates } from '../meta/common';
export type GoalCategory = 'journey' | 'combat' | 'collection' | 'hub';
export const GOAL_CATEGORY_NAME: Record<GoalCategory, string> = { journey: 'Reise', combat: 'Kampf', collection: 'Sammlung', hub: 'Zuflucht' };
export interface GoalDef {
  id: string; name: string; desc: string; icon: string; category: GoalCategory; target: number;
  reward: Partial<Record<ResourceId, number>>; progress(p: ProfileSave, c: CharacterSave): number;
}
/** Zähler aus meta/common liegen als Flags mit Präfix `n_`. */
const n = (p: ProfileSave, id: string) => p.story.flags[`n_${id}`] ?? 0;
const sum = (p: ProfileSave, f: (c: CharacterSave) => number) => housemates(p, p).reduce((s, c) => s + f(c), 0);
const best = (p: ProfileSave, f: (c: CharacterSave) => number) => housemates(p, p).reduce((s, c) => Math.max(s, f(c)), 0);
const reached = (p: ProfileSave, boss: BossId, diff: number) => (p.story.bosses[boss] !== undefined && DIFFICULTY_IDS.indexOf(p.story.bosses[boss]!) >= diff ? 1 : 0);
const items = (c: CharacterSave) => [...Object.values(c.equipment), ...c.inventory].filter((i) => !!i);
const g = (id: string, category: GoalCategory, icon: string, name: string, desc: string, target: number, reward: GoalDef['reward'], progress: GoalDef['progress']): GoalDef => ({ id, category, icon, name, desc, target, reward, progress });

export const GOALS: readonly GoalDef[] = [
  // Reise
  g('g_first_run', 'journey', 'portal', 'Der erste Schritt', 'Kehre von einer Expedition zurück.', 1, { gold: 150, essence: 15 }, (p) => sum(p, (c) => c.stats.runs)),
  g('g_stag', 'journey', 'boss', 'Der erste Splitter', 'Besiege den Hohlen Hirsch.', 1, { gold: 300, essence: 30 }, (p) => reached(p, 'hollow_stag', 0)),
  g('g_guardian', 'journey', 'boss', 'Der zweite Splitter', 'Besiege den Gefallenen Wächter.', 1, { gold: 500, essence: 50, shards: 4 }, (p) => reached(p, 'fallen_guardian', 0)),
  g('g_oracle', 'journey', 'boss', 'Der dritte Splitter', 'Besiege das Ertrunkene Orakel.', 1, { gold: 700, essence: 70, shards: 6 }, (p) => reached(p, 'drowned_oracle', 0)),
  g('g_tyrant', 'journey', 'boss', 'Der vierte Splitter', 'Besiege Karhaz, den Aschefürsten.', 1, { gold: 900, essence: 90, shards: 8 }, (p) => reached(p, 'ash_tyrant', 0)),
  g('g_heart', 'journey', 'eclipse', 'Die Sonne ist frei', 'Besiege das Herz der Eclipse.', 1, { gold: 1500, essence: 150, shards: 15 }, (p) => reached(p, 'eclipse_heart', 0)),
  g('g_veteran', 'journey', 'eclipse', 'Kampferprobt', 'Besiege jeden Boss auf Veteran oder höher.', 5, { essence: 300, shards: 25 }, (p) => BOSS_IDS.reduce((s, b) => s + reached(p, b, 1), 0)),
  g('g_nightmare', 'journey', 'eclipse', 'Wach im Albtraum', 'Besiege jeden Boss auf Albtraum oder höher.', 5, { essence: 600, shards: 50 }, (p) => BOSS_IDS.reduce((s, b) => s + reached(p, b, 2), 0)),
  g('g_eclipse', 'journey', 'eclipse', 'Sonnenfinsternis', 'Besiege das Herz der Eclipse auf dem höchsten Schwierigkeitsgrad.', 1, { gold: 10000, essence: 1000, shards: 100 }, (p) => reached(p, 'eclipse_heart', 3)),
  g('g_level10', 'journey', 'level', 'Kein Anfänger mehr', 'Erreiche Level 10.', 10, { gold: 400, essence: 40 }, (p) => best(p, (c) => c.level)),
  g('g_level20', 'journey', 'level', 'Erfahren', 'Erreiche Level 20.', 20, { gold: 1200, essence: 120, shards: 10 }, (p) => best(p, (c) => c.level)),
  g('g_level30', 'journey', 'level', 'Meister', 'Erreiche Level 30.', 30, { gold: 3000, essence: 300, shards: 30 }, (p) => best(p, (c) => c.level)),
  // Kampf
  g('g_kills1', 'combat', 'skull', 'Klingenprobe', 'Besiege 100 Gegner.', 100, { gold: 200, essence: 20 }, (p) => sum(p, (c) => c.stats.kills)),
  g('g_kills2', 'combat', 'skull', 'Schrecken der Verlorenen', 'Besiege 1.000 Gegner.', 1000, { gold: 1000, shards: 10 }, (p) => sum(p, (c) => c.stats.kills)),
  g('g_kills3', 'combat', 'skull', 'Eine ganze Armee', 'Besiege 5.000 Gegner.', 5000, { gold: 5000, shards: 40 }, (p) => sum(p, (c) => c.stats.kills)),
  g('g_bosses', 'combat', 'boss', 'Immer wieder siegreich', 'Kehre 15-mal siegreich zurück.', 15, { essence: 250, shards: 20 }, (p) => sum(p, (c) => c.stats.victories)),
  g('g_unscathed', 'combat', 'shield', 'Ohne zu fallen', 'Schließe eine Expedition auf Veteran oder höher ab, ohne zu Boden zu gehen.', 1, { essence: 150, shards: 12 }, (p) => n(p, 'unscathed')),
  { ...g('g_swift', 'combat', 'time', 'Kurzer Prozess', '', 1, { gold: 800, essence: 80 }, (p) => n(p, 'swift')), /* Aufträge sind von Natur aus kurz, dort zählt nur der Weg zum Boss */ get desc() { return pace().chapters ? 'Besiege einen Boss und kehre in weniger als 10 Minuten zurück.' : 'Schließe eine Expedition in weniger als 10 Minuten ab.'; } },
  g('g_return', 'combat', 'revive', 'Noch einmal', 'Siege in einem Gebiet, in dem du schon einmal gescheitert bist.', 1, { gold: 400, essence: 60 }, (p) => n(p, 'return')),
  // Sammlung
  g('g_legend', 'collection', 'legendary', 'Die erste Legende', 'Finde einen legendären Gegenstand.', 1, { essence: 80, shards: 6 }, (p) => n(p, 'legendary')),
  g('g_legends', 'collection', 'legendary', 'Legendensammler', 'Finde 15 legendäre Gegenstände.', 15, { essence: 400, shards: 40 }, (p) => n(p, 'legendary')),
  g('g_mythic', 'collection', 'mythic', 'Einmalig', 'Finde einen mythischen Gegenstand.', 1, { essence: 300, shards: 40 }, (p) => n(p, 'mythic')),
  g('g_set', 'collection', 'set', 'Aus einem Guss', 'Trage alle vier Teile eines Sets.', 4, { essence: 300, shards: 30 }, (p) => best(p, (c) => { const m = new Map<string, Set<string>>(); for (const i of Object.values(c.equipment)) if (i?.setId) m.set(i.setId, (m.get(i.setId) ?? new Set()).add(i.slot)); return Math.max(0, ...[...m.values()].map((s) => s.size)); })),
  g('g_dressed', 'collection', 'armor', 'Gerüstet', 'Belege alle zehn Ausrüstungsplätze.', 10, { gold: 300, essence: 25 }, (p) => best(p, (c) => EQUIP_SLOTS.filter((s) => c.equipment[s]).length)),
  g('g_lore1', 'collection', 'lore', 'Spurenleser', 'Finde 10 Aufzeichnungen.', 10, { essence: 120 }, (p) => p.story.lore.length),
  g('g_lore2', 'collection', 'lore', 'Volles Bücherregal', 'Finde 30 Aufzeichnungen.', 30, { essence: 500, shards: 30 }, (p) => p.story.lore.length),
  g('g_secrets', 'collection', 'secret', 'Hinter den Wänden', 'Entdecke 10 Geheimnisse.', 10, { gold: 800, essence: 100 }, (p) => n(p, 'secrets')),
  // Zuflucht
  g('g_hearth', 'hub', 'building', 'Die Glut nähren', 'Baue ein Gebäude aus.', 1, { gold: 150, moonwood: 10 }, (p) => Object.values(p.hub.buildings).reduce((a, b) => a + b, 0)),
  g('g_haven', 'hub', 'building', 'Ein Ort zum Bleiben', 'Baue alle Gebäude mindestens auf Stufe 1.', 6, { gold: 800, shards: 8 }, (p) => Object.values(p.hub.buildings).filter((l) => l >= 1).length),
  g('g_citadel', 'hub', 'building', 'Die Letzte Glut brennt', 'Baue alle Gebäude vollständig aus.', 18, { gold: 5000, shards: 60 }, (p) => Object.values(p.hub.buildings).reduce((a, b) => a + b, 0)),
  g('g_smith', 'hub', 'forge', 'Funkenflug', 'Bringe einen Gegenstand auf +5.', 5, { gold: 500, essence: 60 }, (p) => best(p, (c) => Math.max(0, ...items(c).map((i) => i!.upgrade)))),
  g('g_master', 'hub', 'forge', 'Meisterstück', 'Bringe einen Gegenstand auf +10.', 10, { gold: 2500, shards: 25 }, (p) => best(p, (c) => Math.max(0, ...items(c).map((i) => i!.upgrade)))),
  g('g_ancestors', 'hub', 'sanctuary', 'Dank der Seelen', 'Erwirb 10 Ränge im Heiligtum.', 10, { essence: 200, shards: 10 }, (p) => Object.values(p.hub.sanctuary).reduce((a, b) => a + b, 0)),
];
