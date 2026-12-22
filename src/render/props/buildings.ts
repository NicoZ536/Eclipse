import { def } from './kit';
import { buildSmithy } from './buildings/smithy';
import { buildArchive } from './buildings/archive';
import { buildSanctuary } from './buildings/sanctuary';
import { buildMarket } from './buildings/market';
import { buildTraining } from './buildings/training';
import { buildPortal } from './buildings/portal';
export { buildingLights, type BuildingLight } from './buildings/lights';

/** Gebäude der Heimatbasis: Variante = Ausbaustufe 0–3, Vorderseite +z, Grundfläche ~6×5 m. */
def('b_smithy', 4, buildSmithy, true);
def('b_archive', 4, buildArchive, true);
def('b_sanctuary', 4, buildSanctuary, true);
def('b_market', 4, buildMarket, true);
def('b_training', 4, buildTraining, true);
def('b_portal', 4, buildPortal, true);
