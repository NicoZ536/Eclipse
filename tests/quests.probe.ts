/** Probe-Abschnitt nach docs/MISSIONEN.md für Prüfungen, unabhängig von den gezeichneten Gebieten: Start, drei Ziele und Ende liegen hintereinander. */
import type { QuestKind, QuestSpec } from '../src/contracts/sim';
import type { RegionId } from '../src/contracts/ids';
import { Regions } from '../src/sim/registry';
import { addSite, type Site } from '../src/sim/world/gen/sites';
import { section } from '../src/sim/world/gen/sections/kit';

const REGIONS: Exclude<RegionId, 'hub' | 'mistsea'>[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];
export const PROBES: [RegionId, string][] = REGIONS.map((region) => {
  const id = `q_probe_${region}`; addSite(section(region as Site['region'], id, {
    place: `Probe ${region}`, w: 150, h: 130, start: 'S', marks: 'B D F', end: 'G',
    nodes: { S: ['start', 20, 108, 10], A: ['fight', 48, 92, 11], B: ['fight', 34, 58, 12], C: ['side', 14, 30, 8], D: ['fight', 66, 34, 12], E: ['fight', 92, 62, 11], F: ['fight', 118, 88, 12], G: ['fight', 130, 48, 12] },
    links: 'S-A A-B B-D D-E E-F F-G B~C',
  })); return [region, id];
});
export const probeSpec = (kind: QuestKind, region: RegionId, o: Partial<QuestSpec> = {}): QuestSpec => ({ id: `probe_${kind}`, kind, step: 'free', stage: 0, level: Regions.get(region).level, site: `q_probe_${region}`, ...o });
