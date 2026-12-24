/** Bosse des Nebelmeers: Sönke, Gesche, Harm und Kapitänin Runa */
import type { Builder } from './index';
import { netMaster } from './bosses_d_net';
import { fogRinger } from './bosses_d_ringer';
import { wreckBosun } from './bosses_d_bosun';
import { fleetCaptain } from './bosses_d_captain';

export const BOSSES_SEA: Record<string, Builder> = {
  net_master: (_l, detail) => netMaster(detail),
  fog_ringer: (_l, detail) => fogRinger(detail),
  wreck_bosun: (_l, detail) => wreckBosun(detail),
  fleet_captain: (_l, detail) => fleetCaptain(detail),
};
