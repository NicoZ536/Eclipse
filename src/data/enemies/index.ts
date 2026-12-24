/** Gegner und Beschwörungen. Werte gelten für Stufe 1 (siehe scaleEnemy). */
import type { EnemyDef } from '../../contracts/defs';
import type { Element, EnemyId } from '../../contracts/ids';
import { Abilities, Enemies, Summons, reg } from '../../sim/registry';
import { foe } from './abilities';
import './frostcrown';
import './chain';
import './morningland';
import './undercity';
import './soldiers';
import './mistsea';

type Row = Omit<EnemyDef, 'id' | 'name' | 'desc' | 'family' | 'role' | 'brain' | 'scale' | 'armor' | 'keep'> & Partial<Pick<EnemyDef, 'scale' | 'armor' | 'keep' | 'brain'>>;
const e = (id: EnemyId, name: string, desc: string, family: EnemyDef['family'], role: EnemyDef['role'], r: Row): EnemyDef => ({ id, name, desc, family, role, brain: id, scale: 1, armor: 8, keep: 1.4, ...r });
const res = (o: Partial<Record<Element, number>>) => o;

reg(Enemies,
  e('lost', 'Verlorener', 'Ein Toter, der keine Ruhe findet, seit die Sonne weg ist. Allein ist er schwach, in Gruppen gefährlich.', 'lost', 'swarm', { hp: 213, power: 24, speed: 3.3, radius: 0.45, poise: 30, xp: 8, abilities: ['lost_claw', 'lost_lunge'], sense: 12, cost: 1, resist: res({ shadow: 0.2, spirit: -0.25 }) }),
  e('shadow_hunter', 'Schattenjäger', 'Schleicht sich an euch vorbei und greift von hinten an.', 'demon', 'skirmisher', { hp: 277, power: 28, speed: 5.2, radius: 0.45, poise: 32, xp: 13, abilities: ['sh_slash', 'sh_backstab', 'sh_shadowstep'], sense: 15, cost: 2, resist: res({ shadow: 0.4, spirit: -0.2 }) }),
  e('cursed_knight', 'Verfluchter Ritter', 'Steht fest hinter seinem Schild. Greif ihn von hinten an und weich seinem Urteil aus, denn blocken lässt es sich nicht.', 'knight', 'tank', { hp: 742, power: 32, armor: 50, speed: 2.7, radius: 0.6, scale: 1.15, poise: 110, xp: 26, abilities: ['ck_judgement', 'ck_bash', 'ck_cleave'], sense: 12, keep: 1.8, cost: 4, resist: res({ shadow: 0.2, lightning: -0.25 }) }),
  e('mist_witch', 'Nebelhexe', 'Verflucht dich aus der Ferne und ruft Schattlinge. Greif sie an, während sie zaubert, dann muss sie abbrechen.', 'caster', 'ranged', { hp: 270, power: 29, speed: 3, radius: 0.45, poise: 25, xp: 18, abilities: ['mw_call', 'mw_hex', 'mw_mist', 'mw_bolt'], sense: 14, keep: 7.5, cost: 3, resist: res({ shadow: 0.3, fire: -0.25 }) }),
  e('soul_eater', 'Seelenfresser', 'Saugt dir Leben und Energie ab und heilt sich damit. Schlag schnell zu, sonst wird er wieder gesund.', 'demon', 'drainer', { hp: 432, power: 29, speed: 3.7, radius: 0.5, scale: 1.05, poise: 48, xp: 20, abilities: ['se_drain', 'se_burst', 'se_bite'], sense: 13, cost: 3, resist: res({ spirit: 0.4, fire: -0.2 }) }),
  e('colossus', 'Koloss', 'Ein Riese aus Stein. Er ist langsam, aber seine Schläge treffen alles in der Nähe.', 'giant', 'bruiser', { hp: 1936, power: 59, armor: 30, speed: 2, radius: 1.3, scale: 2, poise: 320, xp: 60, abilities: ['co_quake', 'co_slam', 'co_sweep', 'co_boulder'], sense: 13, keep: 2.2, cost: 8, resist: res({ physical: 0.15, poison: 0.5, ice: -0.2 }) }),
  e('shadeling', 'Schattling', 'Ein kleines Wesen aus Dunkelheit. Es beißt und kommt selten allein.', 'demon', 'swarm', { hp: 82, power: 15, speed: 4.6, radius: 0.3, scale: 0.6, poise: 10, xp: 2, armor: 0, abilities: ['sl_scratch', 'sl_leap'], sense: 12, keep: 1, cost: 0.5, resist: res({ shadow: 0.3, fire: -0.25 }) }),
  e('thorn_beast', 'Dornenbestie', 'Nimmt Anlauf und rennt alles nieder. Eine Wand hält sie auf.', 'beast', 'skirmisher', { hp: 363, power: 29, speed: 4.9, radius: 0.6, poise: 50, xp: 15, abilities: ['tb_charge', 'tb_spikes', 'tb_bite'], sense: 14, cost: 2.5, resist: res({ poison: 0.5, fire: -0.35 }) }),
  e('ruin_archer', 'Ruinenschütze', 'Schießt aus der Ferne auf dich und läuft weg, wenn du näher kommst.', 'lost', 'ranged', { hp: 213, power: 29, speed: 3.3, radius: 0.45, poise: 25, xp: 14, abilities: ['ra_volley', 'ra_kick', 'ra_shot'], sense: 16, keep: 9, cost: 2, resist: res({ poison: 0.4, spirit: -0.2 }) }),
  e('drowned', 'Ertrunkener', 'Ein Verlorener, der im Heiligtum ertrunken ist. Er hält dich fest, damit andere dich treffen.', 'lost', 'swarm', { hp: 346, power: 28, speed: 2.9, radius: 0.5, scale: 1.05, poise: 45, xp: 13, abilities: ['dr_grab', 'dr_spew', 'dr_slam'], sense: 11, cost: 1.5, resist: res({ ice: 0.4, fire: 0.2, lightning: -0.35 }) }),
  e('tide_priest', 'Gezeitenpriester', 'Heilt und schützt andere Gegner. Töte ihn zuerst.', 'caster', 'support', { hp: 339, power: 28, speed: 3, radius: 0.45, scale: 1.05, poise: 30, xp: 24, abilities: ['tp_mend', 'tp_veil', 'tp_wave', 'tp_bolt'], sense: 13, keep: 7.5, cost: 3.5, resist: res({ ice: 0.4, lightning: -0.35 }) }),
  e('ember_fiend', 'Glutteufel', 'Stürmt schwer verletzt auf dich zu und sprengt sich in die Luft.', 'demon', 'swarm', { hp: 180, power: 28, speed: 5.1, radius: 0.4, scale: 0.85, poise: 20, xp: 12, abilities: ['ef_detonate', 'ef_dash', 'ef_slash'], sense: 14, keep: 1.1, cost: 1.5, resist: res({ fire: 0.75, ice: -0.4 }) }),
  e('ash_shaman', 'Aschenschamane', 'Setzt den Boden in Brand und macht andere Gegner stärker. Besiege ihn zuerst.', 'caster', 'support', { hp: 397, power: 28, speed: 3, radius: 0.5, scale: 1.1, poise: 35, xp: 26, abilities: ['as_rally', 'as_pool', 'as_embers'], sense: 14, keep: 7.5, cost: 3.5, resist: res({ fire: 0.6, ice: -0.35 }) }),
  e('eclipse_acolyte', 'Eclipse-Akolyth', 'Verschwindet und taucht woanders wieder auf. Schlag zu, sobald er wieder da ist.', 'caster', 'ranged', { hp: 386, power: 29, speed: 3.2, radius: 0.45, scale: 1.05, poise: 35, xp: 28, abilities: ['ea_beam', 'ea_rifts', 'ea_blink', 'ea_orb'], sense: 15, keep: 8, cost: 4, resist: res({ arcane: 0.4, shadow: 0.4, spirit: -0.25 }) }),
  e('training_dummy', 'Trainingspuppe', 'Heilt sich von selbst.', 'dummy', 'dummy', { brain: 'dummy', hp: 100000, power: 0, armor: 0, speed: 0, radius: 0.5, poise: 500, xp: 0, abilities: [], sense: 0, keep: 0, cost: 0 }),
);

reg(Abilities,
  foe('sg_strike', 'Geisterklinge', 2.1, 0.3, 0.9, { slot: 'companion', element: 'spirit', turn: 6, recover: 0.3, hits: [{ at: 0, shape: { k: 'cone', r: 2.5, arc: 1.7 }, damage: 1, knockback: 0.3 }], tags: ['summon'] }),
  foe('sg_guard', 'Geisterschild', 2.8, 0.4, 8, { slot: 'companion', element: 'spirit', anim: 'slam', recover: 0.4, hits: [{ at: 0, shape: { k: 'circle', r: 3 }, damage: 0.8, status: [{ id: 'taunt', dur: 2.5 }] }], tags: ['summon', 'aoe'] }),
  foe('ls_dive', 'Seelensturz', 3.4, 0.25, 1.1, { slot: 'companion', element: 'spirit', anim: 'leap', lunge: 2.2, active: 0.18, recover: 0.3, hits: [{ at: 0.14, shape: { k: 'cone', r: 1.7, arc: 2.2 }, damage: 1 }], tags: ['summon'] }),
  foe('sc_flurry', 'Schattenreigen', 2, 0.15, 0.7, { slot: 'companion', element: 'shadow', turn: 8, active: 0.25, recover: 0.2, lunge: 0.8, hits: [{ at: 0, shape: { k: 'cone', r: 2.4, arc: 2 }, damage: 0.6 }, { at: 0.2, shape: { k: 'cone', r: 2.4, arc: 2 }, damage: 0.6 }], tags: ['summon'] }),
);
reg(Summons,
  { id: 'spirit_guard', name: 'Geisterwächter', brain: 'summon_melee', hp: 130, power: 0.5, speed: 5.4, radius: 0.45, scale: 1, life: 20, abilities: ['sg_guard', 'sg_strike'] },
  { id: 'lost_soul', name: 'Verlorene Seele', brain: 'summon_melee', hp: 40, power: 0.4, speed: 6.2, radius: 0.35, scale: 0.9, life: 10, abilities: ['ls_dive'] },
  { id: 'shadow_clone', name: 'Schattenbild', brain: 'summon_melee', hp: 50, power: 0.4, speed: 6.4, radius: 0.4, scale: 1, life: 4, abilities: ['sc_flurry'] },
);
