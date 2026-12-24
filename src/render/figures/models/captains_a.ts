/** Sechs Hauptleute aus Wäldern, Valtheris und Heiligtum, dazu Karhaz' Kriegshund und die beiden Dinge, die sie aufstellen. Aufbau und Bewegung je Figur in eigenen Dateien. */
import type { Builder } from './index';
import { bannerBearer } from './captains_a_banner';
import { warHound } from './captains_a_dog';
import { drummer } from './captains_a_drum';
import { ferrywoman } from './captains_a_ferry';
import { houndmaster } from './captains_a_hound';
import { shieldLord } from './captains_a_shield';
import { surgeon } from './captains_a_surgeon';
import { tonicFlask, warBanner } from './captains_a_things';

export const CAPTAINS_A: Record<string, Builder> = {
  cap_banner: (_look, detail) => bannerBearer(detail),
  cap_drummer: (_look, detail) => drummer(detail),
  cap_ferryman: (_look, detail) => ferrywoman(detail),
  cap_houndmaster: (_look, detail) => houndmaster(detail),
  cap_shield: (_look, detail) => shieldLord(detail),
  cap_surgeon: (_look, detail) => surgeon(detail),
  war_hound: (_look, detail) => warHound(detail), war_banner: (_look, detail) => warBanner(detail), tonic_flask: (_look, detail) => tonicFlask(detail),
};
