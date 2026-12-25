/** Zu welcher Insel ein Raum des Nebelmeers gehört. */
import type { IsleId } from '../../../../contracts/ids';
import type { MapRoom } from '../../../../contracts/sim';

export const isleOf = (r: Pick<MapRoom, 'tags'>): IsleId | null => (r.tags.find((t) => t.startsWith('isle:'))?.slice(5) as IsleId | undefined) ?? null;
