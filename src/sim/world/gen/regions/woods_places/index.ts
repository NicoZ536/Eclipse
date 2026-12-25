/** Alle Auftragsorte der Wälder, Kennung wie in gen/sections/woods */
import type { Place } from './kit';
import { froschmoos } from './cellar';
import * as doors from './doors';
import * as land from './land';
import { rosen } from './morning';
import { drechsler } from './sands';
import * as story from './story';
import * as water from './water';

export const PLACES: Record<string, Place> = {
  q_woods_fog: story.fog, q_woods_cutters: story.cutters, q_woods_hunter: story.hunter, q_woods_thorns: story.thorns, q_woods_stag: story.stag,
  q_woods_letters: water.letters, q_woods_herbs: land.garden, q_woods_wagon: water.ford, q_woods_flour: water.flour, q_woods_scouts: land.rampart, q_woods_graves: land.graves, q_woods_roots: water.spring, q_woods_greymaw: land.pastures, q_woods_piper: water.bog,
  q_valtheris_carpenters: water.raft, q_valtheris_honey: land.orchard, q_valtheris_ambush: land.road, q_valtheris_post: land.gorge, q_valtheris_poacher: land.caves,
  q_sanctum_resin: land.giant, q_sanctum_mushrooms: land.fungus, q_ash_colliers: land.kilns, q_cit_forest: land.shards, q_frost_resin: land.windfall,
  q_doors_mill: doors.mill, q_doors_lodge: doors.lodge, q_doors_dough: doors.dough, q_doors_collector: doors.collector, q_sands_handles: drechsler, q_cellar_moss: froschmoos, q_morning_roses: rosen,
};
