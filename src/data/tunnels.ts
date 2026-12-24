/** Gänge der Unterstadt: Gebiete, die unter der Erde verbunden sind. Nach einem Boss kann man durch einen Gang gleich ins nächste weiterziehen. */
import type { RegionId } from '../contracts/ids';
import { UNDERCITY_READY } from './stages';

const LINKS: Partial<Record<RegionId, RegionId[]>> = {
  woods: ['valtheris', 'undercity'], valtheris: ['undercity', 'woods', 'sanctum'], sanctum: ['valtheris', 'ashlands'], ashlands: ['sanctum', 'citadel'], citadel: ['ashlands', 'frostcrown'], frostcrown: ['citadel'], undercity: ['woods', 'sanctum', 'ashlands'],
};
/** Merker im Spielstand: Erst wenn Osric besiegt ist, kennt man die Gänge */ export const TUNNEL_FLAG = 'boss_councilman';
export const tunnelsFrom = (r: RegionId): RegionId[] => (UNDERCITY_READY ? LINKS[r] ?? [] : []);
