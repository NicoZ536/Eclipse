/**
 * Teile des Kartenbaus: je Gebiet einer, dazu Nebelmeer, Prolog, Zuflucht, Orte hinter Türen, Jagden und die Abschnitte der Aufträge. Jeder meldet sich unter ./parts selbst an.
 * Der Kern (../builder) fragt nur hier nach. So hängt kein Gebiet fest an ihm, und wer eine Karte braucht, lädt genau deren Teile (app/maps).
 */
import type { DoorId, RegionId } from '../../../contracts/ids';
import type { MapSpec } from '../../../contracts/sim';
import { questText } from '../../../data/chapters';
import { DOORS_READY, doorsOf } from '../../../data/doors';
import { LANDS } from '../../../data/lands';
import type { withDoor } from './annex';
import type { generateHub } from './hub';
import type { baseSpec, handLevel, rollLayout, rolledGen } from './lands';
import type { generateProlog, generateRoad } from './prolog';
import type { RegionGen } from './regions/types';
import type { generateSea } from './sea';
import { siteOf } from './sites';

interface Special {
  hub: typeof generateHub; /** erste Mission und die alte Straße */ prolog: { generateProlog: typeof generateProlog; generateRoad: typeof generateRoad };
  /** freie Fahrt durchs Nebelmeer; dessen Aufträge baut der Teil `mistsea` */ sea: typeof generateSea;
  doors: typeof withDoor; hunts: (site: string, whole: RegionGen) => RegionGen | undefined;
  /** alle eigenen Abschnitte der Aufträge und die Szenen an ihren Zielen, angemeldet über `addSite` und `setDress` */ sections: true;
  /** eigene Gebiete des Inhaltspakets */ lands: { baseSpec: typeof baseSpec; handLevel: typeof handLevel; rollLayout: typeof rollLayout; rolledGen: typeof rolledGen };
}
type Bag = Record<Exclude<RegionId, 'hub'>, RegionGen> & Special;
export type PartId = keyof Bag;

const have: Partial<Bag> = {};
export const addPart = <K extends PartId>(id: K, p: Bag[K]) => { have[id] = p; };
export const hasPart = (id: PartId) => id in have;
export function part<K extends PartId>(id: K): Bag[K] { const p = have[id]; if (!p) throw new Error(`Teil des Kartenbaus nicht geladen: ${id}`); return p as Bag[K]; }

/** Abschnitt einer Jagd vom Jagdbrett? */
export const isHunt = (site: string) => site.startsWith('q_hunt_');
/** Tür dieser Karte, wenn sie feststeht. Am Ende eines Auftrags steht sie im letzten Raum, und es geht wirklich hinein */
export const doorOf = (spec: MapSpec): DoorId | undefined => (spec.quest?.kind === 'door' ? questText(spec.quest.id)?.door : undefined) ?? spec.door?.id;
/** Bekommt diese Karte eine vereiste Tür? */
export const withDoorOf = (spec: MapSpec): boolean => DOORS_READY && !spec.scene && spec.regionId !== 'hub' && spec.regionId !== 'mistsea' && (!!spec.door || !spec.quest || spec.quest.kind === 'door') && (!!doorOf(spec) || doorsOf(spec.regionId).length > 0);
/** Was der Bau dieser Karte braucht. Folgt denselben Fragen wie `bareLevel` und `draft` im Kern; `tests/world.parts.test.ts` baut jede Karte nur mit diesen Teilen. */
export function partsOf(spec: MapSpec): PartId[] {
  if (spec.scene === 'prolog') return ['prolog']; const land = LANDS.get(spec.regionId); if (land) return [land.base, 'lands']; if (spec.quest?.kind === 'own') { const { quest: _, ...free } = spec; return partsOf(free); } if (spec.regionId === 'hub') return ['hub'];
  const q = spec.quest, l: PartId[] = q ? ['sections'] : [];
  if (q && siteOf(q.site)?.road) l.push('prolog'); else if (spec.regionId === 'mistsea' && !q) l.push('sea'); else { l.push(spec.regionId); if (q && isHunt(q.site)) l.push('hunts'); }
  if (withDoorOf(spec)) l.push('doors'); return l;
}
