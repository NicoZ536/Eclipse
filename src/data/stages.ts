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

/** E2 · Vereiste Türen */
export const DOOR = {
  /** Orte und Beute richten sich nach den Helden, denn mit Linns Laterne sind sie stärker als das Gebiet davor: so viele Level unter ihrem Mittel, nie unter dem Gebiet */ below: 1,
  /** Erfahrung für jeden Sieg über einen Wärter */ xp: 120,
  goals: {
    first: { gold: 700, essence: 70 }, half: { gold: 1400, essence: 140, shards: 10 }, all: { essence: 500, shards: 40 }, hard: { essence: 300, shards: 25 },
    unscathed: { gold: 900, essence: 90 }, trick: { gold: 1000, essence: 100, shards: 8 }, jorid: { gold: 600, essence: 60 }, guests: { gold: 1200, shards: 12 },
  } satisfies Record<string, Price>,
};
