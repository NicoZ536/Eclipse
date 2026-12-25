/** Nebelmeer als Gebiet für die Aufträge: Bausteine der Inseln und je Auftrag ein eigenes Stück (gen/sections/mistsea). Die freie Fahrt mit allen vier Inseln baut gen/sea. */
import { SOLID } from '../canvas';
import { ISLE } from '../sea/isles';
import { mod } from '../sea/scenes';
import * as S from '../sea/scenes';
import { FREE } from './mistsea_free';
import { sea } from './mistsea_kit';
import { STORY } from './mistsea_story';
import type { RegionGen } from './types';

const camp = mod('Feuerstelle am Strand', [S.survivorCamp, S.cargo], { floor: 4, rim: ['driftwood', 'rock', null], n: 11 }), { holm, reef } = ISLE;
export const MISTSEA_GEN: RegionGen = {
  glow: ['#ffb45a', '#7fe0c8'], route: 'organic', base: SOLID.water, ground: holm.ground, gate: 'veil',
  fights: holm.fights, keys: [holm.key!, reef.key!], start: holm.start, camp, boss: ISLE.watch.boss!, secret: camp,
  sides: { shrine: holm.sides.shrine!, treasure: holm.sides.treasure!, event: holm.sides.event!, merchant: holm.sides.merchant!, puzzle: reef.sides.puzzle! },
  land() {}, room() {}, link() {}, wayside() {}, finish() {},
};
MISTSEA_GEN.sections = Object.fromEntries(Object.entries({ ...STORY, ...FREE }).map(([id, l]) => [`q_${id}`, sea(l, MISTSEA_GEN)]));
