/** Abschnitte der Geschichte in den Aschelanden: Zolltor, Karhaz’ Haus, Schmiede, Kette, Feuerring, Damm zum Krater. Die Räume stehen in ashlands_orte1 und 2. */
import type { Look } from './ashlands_kit';
import { COURIERS, SLED, SMITH } from './ashlands_orte1';
import { FIRES, KARHAZ, LINKS } from './ashlands_orte2';

export const STORY: Record<string, Look> = {
  /** Zollstraße, handgesetzt */ ash_couriers: COURIERS,

  /** Garten um Karhaz’ Haus */ ash_sled: SLED,
  /** Werkhallen */ ash_smith: SMITH,

  /** Glieder über dem Abgrund */ ash_links: LINKS,
  /** Sichel um den Lavasee */ ash_fires: FIRES,
  /** Prachtstraße zum Krater */ ash_karhaz: KARHAZ,
};
