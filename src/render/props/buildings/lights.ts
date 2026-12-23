import type { PropKind } from '../../../contracts/ids';

/** Licht in Modellkoordinaten (dx/dz vor der Drehung des Gebäudes). */
export interface BuildingLight { dx: number; dz: number; y: number; color: string; intensity: number; range: number; flicker: number }
type L = [dx: number, dz: number, y: number, color: string, intensity: number, range: number, flicker: number];
const WARM = '#ffa458', EMBER = '#ff8a40', SOUL = '#6fb8ff', VIOLET = '#a85bff';
/** Laterne der Hüterin vor dem Portal: hellt Gesicht und Haar auf */ const LAMP: L = [-0.1, 4.3, 1.5, '#ffb468', 7, 3.4, 0.12];
const T: Partial<Record<PropKind, L[][]>> = {
  b_smithy: [[], [[-1.4, 0.3, 1.2, EMBER, 5, 5, 0.5]], [[-1.4, 0.4, 1.3, EMBER, 9, 6.5, 0.5], [2.4, 1.6, 1.8, WARM, 5, 5, 0.15]], [[-1.4, 0.6, 1.3, EMBER, 11, 7, 0.5], [1.2, 2.2, 1.9, WARM, 9, 7, 0.2]]],
  b_archive: [[], [[0.9, 1.2, 1.5, WARM, 5, 5, 0.3]], [[0.9, 1.2, 1.6, '#8fb8ff', 7, 6, 0.08], [-0.6, 0.9, 1.6, WARM, 5, 5, 0.2]], [[0.9, 1.2, 1.8, '#8fb8ff', 11, 8, 0.08], [-0.6, 0.9, 1.7, WARM, 8, 6, 0.2]]],
  b_sanctuary: [[[0, 1, 0.8, SOUL, 2.5, 4, 0.3]], [[0, 1.1, 1.4, SOUL, 7, 6, 0.35]], [[0, 1.1, 1.6, SOUL, 11, 7.5, 0.35], [-1.7, 1.3, 0.6, WARM, 4, 4, 0.5]], [[0, 1.1, 1.8, SOUL, 15, 9, 0.35], [-1.7, 1.6, 0.6, WARM, 3.5, 3.5, 0.5], [1.7, 1.6, 0.6, WARM, 3.5, 3.5, 0.5]]],
  b_market: [[], [[-0.2, 0.9, 1.7, WARM, 6, 5.5, 0.15]], [[-0.4, 0.8, 1.9, WARM, 9, 7, 0.15], [1.5, 1.2, 1.8, WARM, 6, 5, 0.15]], [[-0.6, 0.9, 2, WARM, 11, 7.5, 0.15], [1.5, 1.4, 1.9, WARM, 10, 7, 0.15]]],
  b_training: [[], [[0, -1.6, 1.8, WARM, 4, 5, 0.4]], [[-2.1, 0.6, 1.8, WARM, 6, 6, 0.45]], [[-1.9, 0.6, 1.9, WARM, 7, 6.5, 0.45], [1.9, 0.6, 1.9, WARM, 7, 6.5, 0.45]]],
  b_portal: [[LAMP], [[0, 0.8, 1.6, VIOLET, 5, 6, 0.25], LAMP], [[0, 0.8, 2, VIOLET, 12, 8, 0.2], LAMP], [[0, 0.9, 2.2, VIOLET, 18, 10, 0.18], [0, 2.2, 0.8, '#7fb4ff', 6, 6, 0.1], LAMP]],
};
export function buildingLights(kind: string, variant: number): BuildingLight[] { return (T[kind as PropKind]?.[Math.max(0, Math.min(3, variant))] ?? []).map(([dx, dz, y, color, intensity, range, flicker]) => ({ dx, dz, y, color, intensity, range, flicker })); }
