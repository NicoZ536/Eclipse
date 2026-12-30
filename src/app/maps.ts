/** Kartenbau in Teilen: der Kern und zu jeder Karte nur, was sie braucht. Genutzt vom Kartenhelfer (./charts.worker) und, falls er ausfällt, von der Seite selbst (./charts, `mapMaker`). */
import type { MapSpec } from '../contracts/sim';
import { LOST } from './chart';
import { Late } from '../core/late';
import '../sim/world/builder';
import { hasPart, partsOf, type PartId } from '../sim/world/gen/parts';

const late = (name: string, load: () => Promise<unknown>) => new Late(`Kartenbau ${name}`, load);
const PARTS: Record<PartId, Late<unknown>> = {
  hub: late('Zuflucht', () => import('../sim/world/gen/parts/map_hub')), prolog: late('Anfang', () => import('../sim/world/gen/parts/map_prolog')),
  woods: late('Wälder', () => import('../sim/world/gen/parts/map_woods')), valtheris: late('Valtheris', () => import('../sim/world/gen/parts/map_valtheris')),
  sanctum: late('Heiligtum', () => import('../sim/world/gen/parts/map_sanctum')), ashlands: late('Aschelande', () => import('../sim/world/gen/parts/map_ashlands')),
  citadel: late('Zitadelle', () => import('../sim/world/gen/parts/map_citadel')), frostcrown: late('Frostkrone', () => import('../sim/world/gen/parts/map_frostcrown')),
  lightsands: late('Wüste', () => import('../sim/world/gen/parts/map_lightsands')), skychain: late('Kette', () => import('../sim/world/gen/parts/map_skychain')),
  mistsea: late('Nebelmeer, Aufträge', () => import('../sim/world/gen/parts/map_mistsea')), sea: late('Nebelmeer', () => import('../sim/world/gen/parts/map_sea')),
  undercity: late('Unterstadt', () => import('../sim/world/gen/parts/map_undercity')), morningland: late('Land im Morgen', () => import('../sim/world/gen/parts/map_morningland')),
  doors: late('Türen', () => import('../sim/world/gen/parts/map_doors')), hunts: late('Jagden', () => import('../sim/world/gen/parts/map_hunts')),
  lands: late('Eigene Gebiete', () => import('../sim/world/gen/parts/map_lands')), sections: late('Abschnitte', () => import('../sim/world/gen/parts/map_sections')),
};
const missing = (spec: MapSpec) => partsOf(spec).filter((id) => !hasPart(id));
/** Ist alles für diese Karte da? Holt sonst, was fehlt; nach einem Fehlschlag beim nächsten Fragen nach einer Pause wieder. */
export function fetchParts(spec: MapSpec): boolean { const l = missing(spec); for (const id of l) PARTS[id].fetch(); return !l.length; }
/** Dasselbe als Versprechen. Bricht ab, wenn ein Teil nach mehreren Versuchen nicht kommt. */
export async function wholeParts(spec: MapSpec): Promise<void> {
  while (!fetchParts(spec)) {
    const l = missing(spec), mute = l.find((id) => PARTS[id].now), lost = l.find((id) => PARTS[id].failed); if (mute) throw new Error(`Teil des Kartenbaus meldet sich nicht an: ${mute}`); if (lost) throw new Error(`${LOST}${PARTS[lost].name}`);
    await Promise.race([Promise.all(l.map((id) => PARTS[id].next())), new Promise((ok) => setTimeout(ok, 250))]);
  }
}
