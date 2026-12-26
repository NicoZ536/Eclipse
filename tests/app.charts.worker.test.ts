/** Der Helfer hat eigene Module. Vergisst er einen Inhalt, baut er andere Karten als Hauptfaden und Server: ohne Ereignisse, und ein Umzug träfe falsche Dinge. */
import { beforeAll, expect, it, vi } from 'vitest';
import type { MapSpec } from '../src/contracts/sim';
import type { Chart } from '../src/app/chart';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';

const buildings = { smithy: 1, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, port: { onmessage?: (e: { data: MapSpec }) => void; postMessage(m: Chart): void; got?: Chart } = { postMessage(m) { this.got = m; } };
const specs: MapSpec[] = [...EXPEDITION_REGIONS.flatMap((regionId) => [3, 8, 898326281].map((seed): MapSpec => ({ regionId, seed, difficulty: 'wanderer', buildings }))),
  { regionId: 'woods', seed: 4, difficulty: 'wanderer', buildings, quest: { id: 'woods_fog', kind: 'traces', step: 'free', stage: 0, level: 2, site: 'w_see' } }, { regionId: 'hub', seed: 7, difficulty: 'wanderer', buildings }];
const made: string[] = [], events: number[] = [], text = (c: { map: Chart['map'] }) => JSON.stringify([c.map.rooms, c.map.interactables, c.map.props.length, c.map.gates]);
beforeAll(async () => { vi.stubGlobal('self', port); vi.resetModules(); await import('../src/app/charts.worker'); for (const s of specs) { port.onmessage!({ data: structuredClone(s) }); made.push(text(port.got!)); } events.push((await import('../src/sim/world/events/registry')).allEvents().length); vi.unstubAllGlobals(); vi.resetModules(); }, 120_000);

it('baut dieselben Karten wie das vollständige Spiel und kennt jedes Ereignis', async () => {
  await import('../src/sim/content'); const { generateLevel } = await import('../src/sim/world/generator'), { allEvents } = await import('../src/sim/world/events/registry'); expect(events[0]).toBe(allEvents().length);
  specs.forEach((s, i) => expect(made[i] === text({ map: generateLevel(s) }), `${s.regionId} ${s.seed}`).toBe(true));
}, 120_000);

it('der Helfer für Requisiten kennt dieselben Ereignisse', async () => {
  const count = async (load: () => Promise<unknown>) => { vi.resetModules(); vi.stubGlobal('self', { postMessage() {} }); await load(); const n = (await import('../src/sim/world/events/registry')).allEvents().length; vi.unstubAllGlobals(); vi.resetModules(); return n; };
  expect(await count(() => import('../src/app/props.worker'))).toBe(await count(async () => { await import('../src/sim/content'); await import('../src/data/quests/late'); /* so steht es im Lauf: Einige lädt erst der Kartenbau */ }));
}, 120_000);
