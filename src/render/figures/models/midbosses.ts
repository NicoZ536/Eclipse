/** Die fünf Zwischengegner, je Gebiet einer. Aufbau und Bewegungen stehen je Figur in midboss_*.ts. */
import type { Builder } from './index';
import { chainMaster } from './midboss_master';
import { chainSmith } from './midboss_smith';
import { highPriest } from './midboss_priest';
import { ravenHunter } from './midboss_raven';
import { wallCaptain } from './midboss_captain';

export const MIDBOSSES: Record<string, Builder> = {
  raven_hunter: (_look, detail) => ravenHunter(detail),
  wall_captain: (_look, detail) => wallCaptain(detail),
  high_priest: (_look, detail) => highPriest(detail),
  chain_smith: (_look, detail) => chainSmith(detail),
  chain_master: (_look, detail) => chainMaster(detail),
};
