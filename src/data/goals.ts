/** Ziele und Erfolge. Fortschritt wird aus dem Spielstand berechnet, Belohnungen verbucht meta/goals. */
import { pace } from './pace';
import type { BossId, ResourceId } from '../contracts/ids';
import { DIFFICULTY_IDS, DOOR_IDS, EQUIP_SLOTS, SMITH_IDS, STORY_BOSSES } from '../contracts/ids';
import type { CharacterSave, ProfileSave } from '../contracts/meta';
import { JOBS, jobFlag } from './hunts/jobs';
import { CHAIN, CHAIN_READY, DOOR, DOORS_READY, FROST, FROST_READY, EARLY_REGIONS, earlyFlag, HUNT, HUNTS_READY, LIGHT, LIGHT_READY, SEA, SEA_READY, MORNING, MORNING_READY, UNDER, UNDERCITY_READY } from './stages';
import { findBase } from './items/bases';
import { LIGHT_LORE } from './story/light';
import { BELL_FLAG } from './story/types';
import { SEA_EVENTS } from './events/seaList';
import { housemates } from '../meta/common';
export type GoalCategory = 'journey' | 'combat' | 'collection' | 'hub';
export const GOAL_CATEGORY_NAME: Record<GoalCategory, string> = { journey: 'Reise', combat: 'Kampf', collection: 'Sammlung', hub: 'Zuflucht' };
export interface GoalDef {
  id: string; name: string; desc: string; icon: string; category: GoalCategory; target: number;
  reward: Partial<Record<ResourceId, number>>; progress(p: ProfileSave, c: CharacterSave): number;
  /** gehört zu dem, was nach der Haupthandlung kommt: steht erst dann in der Liste */ late?: true;
}
/** Zähler aus meta/common liegen als Flags mit Präfix `n_`. */
const n = (p: ProfileSave, id: string) => p.story.flags[`n_${id}`] ?? 0;
const sum = (p: ProfileSave, f: (c: CharacterSave) => number) => housemates(p, p).reduce((s, c) => s + f(c), 0);
const best = (p: ProfileSave, f: (c: CharacterSave) => number) => housemates(p, p).reduce((s, c) => Math.max(s, f(c)), 0);
const reached = (p: ProfileSave, boss: BossId, diff: number) => (p.story.bosses[boss] !== undefined && DIFFICULTY_IDS.indexOf(p.story.bosses[boss]!) >= diff ? 1 : 0);
const items = (c: CharacterSave) => [...Object.values(c.equipment), ...c.inventory].filter((i) => !!i);
const g = (id: string, category: GoalCategory, icon: string, name: string, desc: string, target: number, reward: GoalDef['reward'], progress: GoalDef['progress']): GoalDef => ({ id, category, icon, name, desc, target, reward, progress });

const doors = (p: ProfileSave) => DOOR_IDS.filter((d) => p.story.flags[`door_${d}`]).length;
export const GOALS: readonly GoalDef[] = [
  // Reise
  g('g_first_run', 'journey', 'portal', 'Der erste Schritt', 'Kehre von einer Expedition zurück.', 1, { gold: 150, essence: 15 }, (p) => sum(p, (c) => c.stats.runs)),
  g('g_stag', 'journey', 'boss', 'Der erste Splitter', 'Besiege den Hohlen Hirsch.', 1, { gold: 300, essence: 30 }, (p) => reached(p, 'hollow_stag', 0)),
  g('g_guardian', 'journey', 'boss', 'Der zweite Splitter', 'Besiege den Gefallenen Wächter.', 1, { gold: 500, essence: 50, shards: 4 }, (p) => reached(p, 'fallen_guardian', 0)),
  g('g_oracle', 'journey', 'boss', 'Der dritte Splitter', 'Besiege das Ertrunkene Orakel.', 1, { gold: 700, essence: 70, shards: 6 }, (p) => reached(p, 'drowned_oracle', 0)),
  g('g_tyrant', 'journey', 'boss', 'Der vierte Splitter', 'Besiege Karhaz, den Aschefürsten.', 1, { gold: 900, essence: 90, shards: 8 }, (p) => reached(p, 'ash_tyrant', 0)),
  g('g_heart', 'journey', 'eclipse', 'Die Sonne ist frei', 'Besiege das Herz der Eclipse.', 1, { gold: 1500, essence: 150, shards: 15 }, (p) => reached(p, 'eclipse_heart', 0)),
  g('g_veteran', 'journey', 'eclipse', 'Kampferprobt', 'Besiege die fünf Bosse der Hauptreise auf Veteran oder höher.', 5, { essence: 300, shards: 25 }, (p) => STORY_BOSSES.reduce((s, b) => s + reached(p, b, 1), 0)),
  g('g_nightmare', 'journey', 'eclipse', 'Wach im Albtraum', 'Besiege die fünf Bosse der Hauptreise auf Albtraum oder höher.', 5, { essence: 600, shards: 50 }, (p) => STORY_BOSSES.reduce((s, b) => s + reached(p, b, 2), 0)),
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
  ...[...(FROST_READY ? frostGoals() : []), ...(DOORS_READY ? doorGoals() : []), ...(SEA_READY ? seaGoals() : []), ...(UNDERCITY_READY ? underGoals() : [])].map((x): GoalDef => ({ ...x, late: true })),
];
/** Nebelmeer */
function seaGoals() { const has = (p: ProfileSave, f: string) => (p.story.flags[f] ? 1 : 0); return [
  g('g_captain', 'journey', 'boss', 'Ein Wort bis zum Morgen', 'Besiege Kapitänin Runa im Nebelmeer.', 1, SEA.goals.captain, (p) => reached(p, 'fleet_captain', 0)),
  g('g_captain_dark', 'journey', 'boss', 'Das dunkelste Wasser', 'Besiege Kapitänin Runa auf Albtraum oder höher.', 1, SEA.goals.captainDark, (p) => reached(p, 'fleet_captain', 2)),
  g('g_keepers', 'combat', 'boss', 'Drei alte Wachen', 'Besiege Sönke, Gesche und Harm auf ihren Inseln.', 3, SEA.goals.keepers, (p) => has(p, 'boss_net_master') + has(p, 'boss_fog_ringer') + has(p, 'boss_wreck_bosun')),
  g('g_signals', 'journey', 'fire', 'Leuchtfeuer', 'Entzünde zehn Signalfeuer.', 10, SEA.goals.fires, (p) => n(p, 'signals')),
  g('g_signals_all', 'journey', 'fire', 'Volles Licht', 'Besiege Runa in einem Lauf, in dem alle drei Signalfeuer brennen.', 1, SEA.goals.allFires, (p) => n(p, 'signals_all')),
  g('g_dry', 'journey', 'shield', 'Trockene Füße', 'Kehre siegreich aus dem Nebelmeer zurück, ohne dass euer Boot kentert.', 1, SEA.goals.dry, (p) => n(p, 'sea_dry')),
  g('g_salvage', 'collection', 'bag', 'Strandgut', 'Berge 25-mal Treibgut aus dem Wasser.', 25, SEA.goals.salvage, (p) => n(p, 'salvage')),
  g('g_sealore', 'collection', 'lore', 'Elskes Tagebuch', 'Finde alle sieben Aufzeichnungen des Nebelmeers.', 7, SEA.goals.lore, (p) => p.story.lore.filter((id) => id.startsWith('sea_')).length),
  g('g_seaevents', 'collection', 'eye', 'Gestrandet', 'Erlebe acht der zehn Ereignisse des Nebelmeers.', 8, SEA.goals.events, (p) => SEA_EVENTS.filter((k) => p.story.flags[`event_sea_${k}`]).length),
  g('g_family', 'hub', 'person', 'Der Name Falk', 'Sprich mit Swantje und danach mit Corvin über ihre gemeinsame Familie.', 1, SEA.goals.family, (p) => has(p, 'talk_corvin_family')),
]; }
/** Frostkrone */
function frostGoals() { return [
  g('g_nurse', 'journey', 'boss', 'Ein Licht für Linn', 'Besiege Edda, die Amme, in der Frostkrone.', 1, FROST.goals.nurse, (p) => reached(p, 'frost_nurse', 0)),
  g('g_nurse_dark', 'journey', 'boss', 'Der längste Winter', 'Besiege Edda, die Amme, auf Albtraum oder höher.', 1, FROST.goals.nurseDark, (p) => reached(p, 'frost_nurse', 2)),
  g('g_warden', 'combat', 'boss', 'Freie Fahrt', 'Besiege Halvar, den Schneeräumer, auf dem Pass.', 1, FROST.goals.warden, (p) => (p.story.flags.boss_snow_warden ? 1 : 0)),
  g('g_unfrozen', 'combat', 'shield', 'Warme Hände', 'Kehre siegreich aus der Frostkrone zurück, ohne dass einer von euch ganz erfriert.', 1, FROST.goals.unfrozen, (p) => n(p, 'unfrozen')),
  g('g_fires', 'collection', 'fire', 'Laternenanzünder', 'Entzündet zusammen 60 Feuer in der Frostkrone.', 60, FROST.goals.fires, (p) => n(p, 'fires')),
  g('g_frostlore', 'collection', 'lore', 'Was der Schnee bewahrt', 'Finde alle acht Aufzeichnungen der Frostkrone.', 8, FROST.goals.lore, (p) => p.story.lore.filter((id) => id.startsWith('frost_')).length),
  g('g_frostevents', 'collection', 'eye', 'Gäste im Winter', 'Erlebe alle fünf Ereignisse der Frostkrone.', 5, FROST.goals.events, (p) => ['table', 'prisoner', 'lanterns', 'hound', 'coat'].filter((k) => p.story.flags[`event_frost_${k}`]).length),
  g('g_lantern', 'hub', 'sp_lantern', 'Ein Feuer zum Mitnehmen', 'Lerne im Archiv, Linns Laterne zu benutzen.', 1, FROST.goals.lantern, (p) => best(p, (c) => (c.unlockedAbilities.includes('sp_lantern') ? 1 : 0))),
  ...(HUNTS_READY ? huntGoals() : []),
  ...(LIGHT_READY ? lightGoals() : []),
  ...(CHAIN_READY ? chainGoals() : []),
  ...(MORNING_READY ? morningGoals() : []),
]; }
/** Jagdbrett */
const flags = (p: ProfileSave, pre: string) => Object.keys(p.story.flags).filter((f) => f.startsWith(pre)).length;
function huntGoals() { return [
  g('g_hunt', 'journey', 'mark', 'Das erste Glied', 'Besiege einen Hauptmann vom Jagdbrett und bring das Kettenglied nach Hause.', 1, HUNT.goals.first, (p) => flags(p, 'hunt_cap_')),
  g('g_hunt_half', 'journey', 'mark', 'Sechs Barren', 'Bringe Brannoc die Kettenglieder von sechs Hauptleuten.', 6, HUNT.goals.half, (p) => flags(p, 'hunt_cap_')),
  g('g_hunt_all', 'journey', 'mark', 'Keine neue Kette', 'Bringe Brannoc die Kettenglieder aller elf Hauptleute.', 11, HUNT.goals.all, (p) => flags(p, 'hunt_cap_')),
  g('g_hunt_hard', 'combat', 'boss', 'Harte Jagd', 'Beende drei Jagden auf Veteran oder höher.', 3, HUNT.goals.hard, (p) => n(p, 'hunts_hard')),
  g('g_tracks', 'collection', 'eye', 'Fährtenleser', 'Lest zusammen 20 Spuren der Hauptleute.', 20, HUNT.goals.tracks, (p) => n(p, 'tracks')),
  g('g_job', 'hub', 'scroll', 'Gern geschehen', 'Erfülle fünf verschiedene Aufträge vom Jagdbrett.', 5, HUNT.goals.jobs, (p) => JOBS.filter((d) => p.story.flags[jobFlag(d.id)]).length),
  g('g_jobs', 'hub', 'scroll', 'Auf euch ist Verlass', 'Erfülle fünfzehn verschiedene Aufträge vom Jagdbrett.', 15, HUNT.goals.jobsMany, (p) => JOBS.filter((d) => p.story.flags[jobFlag(d.id)]).length),
  g('g_rules', 'hub', 'scroll', 'Alles schon gemacht', 'Erfülle Aufträge mit allen acht verschiedenen Regeln.', 8, HUNT.goals.rules, (p) => new Set(JOBS.filter((d) => p.story.flags[jobFlag(d.id)]).map((d) => d.rule)).size),
]; }
/** Wüste am Leuchtturm */
function lightGoals() { return [
  g('g_keeper', 'journey', 'boss', 'Das letzte Licht', 'Besiege Nesrin, die Lichtwärterin, in der Wüste am Leuchtturm.', 1, LIGHT.goals.keeper, (p) => reached(p, 'light_keeper', 0)),
  g('g_keeper_dark', 'journey', 'boss', 'Blind vor Licht', 'Besiege Nesrin, die Lichtwärterin, auf Albtraum oder höher.', 1, LIGHT.goals.keeperDark, (p) => reached(p, 'light_keeper', 2)),
  g('g_marshal', 'combat', 'boss', 'Der zwölfte Hauptmann', 'Besiege Kasimir, den Kettenführer, in seinem Feldlager.', 1, LIGHT.goals.marshal, (p) => (p.story.flags.boss_chain_marshal ? 1 : 0)),
  g('g_cool', 'combat', 'shield', 'Kühler Kopf', 'Kehre siegreich aus der Wüste am Leuchtturm zurück, ohne dass einer von euch im Licht verbrennt.', 1, LIGHT.goals.cool, (p) => n(p, 'cool')),
  g('g_mirror', 'hub', 'sp_mirror', 'Licht in der Hand', 'Lerne im Archiv, den Handspiegel zu benutzen.', 1, LIGHT.goals.mirror, (p) => best(p, (c) => (c.unlockedAbilities.includes('sp_mirror') ? 1 : 0))),
  g('g_cranks', 'collection', 'heat', 'Am Hebel', 'Dreht zusammen 25-mal das Turmlicht mit einer Kurbel.', 25, LIGHT.goals.cranks, (p) => n(p, 'cranks')),
  g('g_twelfth', 'journey', 'mark', 'Der Klöppel', 'Bringe Brannoc das zwölfte Kettenglied, das Kasimir getragen hat.', 1, LIGHT.goals.link, (p) => (p.story.flags[BELL_FLAG] ? 1 : 0)),
  g('g_bell', 'hub', 'person', 'Es läutet!', 'Sprich mit Anselm, dem Glöckner, wenn die Glocke in der Zuflucht hängt.', 1, LIGHT.goals.bell, (p) => (p.story.flags.talk_anselm_bell ? 1 : 0)),
  g('g_lightlore', 'collection', 'lore', 'Briefe an Nesrin', 'Finde alle zehn Schriftstücke in der Wüste am Leuchtturm.', LIGHT_LORE.length, LIGHT.goals.lore, (p) => p.story.lore.filter((id) => id.startsWith('light_')).length),
  g('g_lightevents', 'collection', 'eye', 'Auf dem Weg zum Turm', 'Erlebe sechs verschiedene Ereignisse in der Wüste am Leuchtturm.', 6, LIGHT.goals.events, (p) => flags(p, 'event_light_')),
  g('g_lightfinds', 'collection', 'armor', 'Glas und Messing', 'Trage oder besitze mit einem Wanderer acht verschiedene Fundstücke aus der Wüste am Leuchtturm.', 8, LIGHT.goals.finds, (p) => best(p, (c) => new Set(items(c).map((i) => i!.baseId).filter((id) => ['lightsands', 'light_keeper'].includes(findBase(id)?.from ?? ''))).size)),
  g('g_lightjobs', 'hub', 'scroll', 'Post aus der Wüste', 'Erfülle alle drei Aufträge vom Jagdbrett, die in die Wüste am Leuchtturm führen.', 3, LIGHT.goals.jobs, (p) => JOBS.filter((d) => d.region === 'lightsands' && p.story.flags[jobFlag(d.id)]).length),
]; }
/** Die Kette hinauf */
function chainGoals() { const high = (p: ProfileSave) => p.story.climb?.best ?? 0; return [
  g('g_chain', 'journey', 'mark', 'Der erste Rastplatz', 'Löse in einem Aufstieg fünf Glieder der Kette.', 5, CHAIN.goals.first, high),
  g('g_chain_ten', 'journey', 'mark', 'Über den Wolken', 'Löse in einem Aufstieg zehn Glieder der Kette.', 10, CHAIN.goals.ten, high),
  g('g_chain_twenty', 'journey', 'mark', 'Da oben wird es kalt', 'Löse in einem Aufstieg zwanzig Glieder der Kette.', 20, CHAIN.goals.twenty, high),
  g('g_chain_thirty', 'journey', 'mark', 'Fast am Himmel', 'Löse in einem Aufstieg dreißig Glieder der Kette.', 30, CHAIN.goals.thirty, high),
  g('g_smiths', 'combat', 'boss', 'Familie ist Familie', 'Besiege Frauke und Arnulf, die beiden Schmiede der Kette.', 2, CHAIN.goals.smiths, (p) => SMITH_IDS.filter((b) => p.story.flags[`boss_${b}`]).length),
  g('g_chain_days', 'collection', 'clock', 'Jeden Tag ein Stück', 'Löse an sieben verschiedenen Tagen fünf Glieder der Kette des Tages. Es müssen keine Tage hintereinander sein.', 7, CHAIN.goals.days, (p) => n(p, 'chain_days')),
  g('g_burdens', 'combat', 'shield', 'Schwer beladen', 'Kehre mit drei Lasten zugleich von der Kette heim.', 3, CHAIN.goals.burdens, (p) => p.story.climb?.load ?? 0),
  g('g_links', 'collection', 'mark', 'Glied für Glied', 'Löse insgesamt 150 Glieder der Kette.', 150, CHAIN.goals.links, (p) => n(p, 'links')),
]; }
/** Unterstadt */
function underGoals() { return [
  g('g_osric', 'journey', 'lock', 'Aufgeschlossen', 'Besiege Osric, den Ratsherrn, in der Unterstadt von Valtheris.', 1, UNDER.goals.osric, (p) => reached(p, 'councilman', 0)),
  g('g_osric_dark', 'journey', 'boss', 'Hinter der letzten Tür', 'Besiege Osric, den Ratsherrn, auf Albtraum oder höher.', 1, UNDER.goals.osricDark, (p) => reached(p, 'councilman', 2)),
  g('g_crier', 'combat', 'boss', 'Ruhe auf der Treppe', 'Besiege Wenzel, den Ausrufer, in der Unterstadt.', 1, UNDER.goals.crier, (p) => (p.story.flags.boss_town_crier ? 1 : 0)),
  g('g_quiet', 'combat', 'eye', 'Mucksmäuschenstill', 'Kehre siegreich aus der Unterstadt zurück, ohne dass Osric jemanden von euch hört, wenn er lauscht.', 1, UNDER.goals.quiet, (p) => n(p, 'quiet_run')),
  g('g_bells', 'collection', 'eye', 'Es hat geläutet', 'Läutet zusammen 50 Glocken in der Unterstadt.', 50, UNDER.goals.bells, (p) => n(p, 'bells')),
  g('g_underlore', 'collection', 'lore', 'Gretas Backbuch', 'Finde alle acht Aufzeichnungen der Unterstadt.', 8, UNDER.goals.lore, (p) => p.story.lore.filter((id) => id.startsWith('greta_')).length),
  g('g_underevents', 'collection', 'eye', 'Nachbarn von unten', 'Erlebe alle acht Ereignisse der Unterstadt.', 8, UNDER.goals.events, (p) => flags(p, 'event_under_')),
  g('g_tunnel', 'journey', 'lock', 'Unten durch', 'Durchquere in einem Lauf zwei Gebiete durch einen Gang und besiege beide Bosse.', 1, UNDER.goals.tunnel, (p) => n(p, 'tunnels')),
]; }
/** Vereiste Türen */
function doorGoals() { return [
  g('g_door', 'journey', 'lock', 'Aufgetaut', 'Öffne mit Linns Laterne eine vereiste Tür und befreie die Menschen dahinter.', 1, DOOR.goals.first, (p) => doors(p)),
  g('g_doors_half', 'journey', 'lock', 'Vier Türen offen', 'Befreie die Menschen hinter vier verschiedenen vereisten Türen.', 4, DOOR.goals.half, (p) => doors(p)),
  g('g_doors_all', 'journey', 'lock', 'Niemand mehr im Eis', 'Befreie die Menschen hinter allen acht vereisten Türen.', 8, DOOR.goals.all, (p) => doors(p)),
  g('g_doors_hard', 'combat', 'boss', 'Harte Wärter', 'Besiege drei Wärter auf Veteran oder höher.', 3, DOOR.goals.hard, (p) => n(p, 'doors_hard')),
  g('g_doors_clean', 'combat', 'shield', 'Alle bleiben stehen', 'Besiege einen Wärter, ohne dass jemand von euch zu Boden geht.', 1, DOOR.goals.unscathed, (p) => n(p, 'doors_clean')),
  g('g_tricked', 'combat', 'eye', 'Mit eigenen Waffen', 'Bringe Wärter oder andere Bosse zehnmal dazu, in ihre eigene Falle zu laufen.', 10, DOOR.goals.trick, (p) => n(p, 'tricked')),
  g('g_jorid', 'collection', 'person', 'Eine Zeugin', 'Befreie die Jägerin Jorid aus dem Jägerhaus in den Verlorenen Wäldern.', 1, DOOR.goals.jorid, (p) => (p.story.flags.door_lodge ? 1 : 0)),
  g('g_guests', 'hub', 'person', 'Neue Nachbarn', 'Sprich in der Zuflucht mit vier Menschen, die du aus dem Eis befreit hast.', 4, DOOR.goals.guests, (p) => DOOR_IDS.filter((d) => p.story.flags[`talk_guest_${d}`]).length),
]; }
/** Land im Morgen. Ereignisse merken sich als `event_morning_<name>` */
function morningGoals() { return [
  g('g_morning_steward', 'journey', 'boss', 'Ein ganzer Sonnenaufgang', 'Besiege Albrecht, den Haushofmeister, im Land im Morgen.', 1, MORNING.goals.steward, (p) => reached(p, 'house_steward', 0)),
  g('g_morning_dark', 'journey', 'boss', 'Alle Fenster auf', 'Besiege Albrecht, den Haushofmeister, auf Albtraum oder höher.', 1, MORNING.goals.stewardDark, (p) => reached(p, 'house_steward', 2)),
  g('g_morning_weaver', 'combat', 'boss', 'Feierabend am Webstuhl', 'Besiege Mechthild, die Weberin, im Land im Morgen.', 1, MORNING.goals.weaver, (p) => (p.story.flags.boss_cloth_weaver ? 1 : 0)),
  g('g_morning_rested', 'combat', 'daylit', 'Schlaft gut', 'Lege im Tageslicht insgesamt 60 Verlorene zur Ruhe.', 60, MORNING.goals.rested, (p) => n(p, 'rested')),
  g('g_morning_bright', 'collection', 'sun_shutter', 'Alles hell', 'Öffne im Land im Morgen in einem einzigen Lauf alle Tücher und Läden. Der Wintergarten von Albrecht zählt nicht mit.', 1, MORNING.goals.bright, (p) => n(p, 'bright')),
  g('g_morning_lore', 'collection', 'lore', 'Albrechts Haushaltsbuch', 'Finde alle sieben Seiten aus Albrechts Haushaltsbuch im Land im Morgen.', 7, MORNING.goals.lore, (p) => p.story.lore.filter((id) => id.startsWith('morning_')).length),
  g('g_morning_events', 'collection', 'eye', 'Früh unterwegs', 'Erlebe alle acht Ereignisse im Land im Morgen.', 8, MORNING.goals.events, (p) => flags(p, 'event_morning_')),
  g('g_morning_early', 'journey', 'daylit', 'Frühaufsteher', 'Erfülle eine Morgenaufgabe in einem alten Gebiet.', 1, MORNING.goals.early, (p) => n(p, 'early')),
  g('g_morning_early_all', 'journey', 'daylit', 'Überall wird es hell', 'Erfülle in allen fünf alten Gebieten je eine Morgenaufgabe.', EARLY_REGIONS.length, MORNING.goals.earlyAll, (p) => EARLY_REGIONS.filter((r) => p.story.flags[earlyFlag(r)]).length),
]; }
