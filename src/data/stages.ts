/**
 * Stellschrauben der nachgelieferten Etappen (docs/INHALTE.md): Level, Preise und Belohnungen an einer Stelle,
 * damit sie sich verschieben lassen, wenn sich die Länge des Hauptspiels ändert. Gegnerwerte wachsen von selbst mit dem Level des Gebiets.
 */
import type { ResourceId } from '../contracts/ids';
type Price = Partial<Record<ResourceId, number>>;

/** E1 · Die Frostkrone */
export const FROST = {
  level: 19,
  lantern: { level: 19, cost: { gold: 1500, essence: 180, wintersilver: 20 } as Price },
  goals: {
    nurse: { gold: 1100, essence: 110, shards: 10 }, nurseDark: { essence: 500, shards: 40 }, warden: { gold: 500, essence: 50, shards: 4 }, unfrozen: { gold: 700, essence: 80 },
    fires: { gold: 900, essence: 90 }, lore: { essence: 200, shards: 15 }, events: { gold: 1000, shards: 12 }, lantern: { essence: 100, shards: 8 },
  } satisfies Record<string, Price>,
};
