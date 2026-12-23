/** Vier Wärter hinter den vereisten Türen: Mühle, Jägerhaus, Archiv, Glockenturm. Aufbau je Figur in eigenen Dateien. */
import type { Builder } from './index';
import { lodgeWarden } from './wardens_a_lodge';
import { archiveWarden } from './wardens_a_archive';
import { belfryWarden } from './wardens_a_belfry';
import { millWarden } from './wardens_a_mill';

export const WARDENS_A: Record<string, Builder> = {
  mill_warden: (_look, detail) => millWarden(detail),
  lodge_warden: (_look, detail) => lodgeWarden(detail),
  archive_warden: (_look, detail) => archiveWarden(detail),
  belfry_warden: (_look, detail) => belfryWarden(detail),
};
