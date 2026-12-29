/** Der Helfer hat eigene Module. Vergisst er einen Inhalt, baut er andere Karten als Hauptfaden und Server: ohne Ereignisse, und ein Umzug träfe falsche Dinge. */
import { beforeAll, expect, it, vi } from 'vitest';
import type { MapSpec } from '../src/contracts/sim';
import type { Chart } from '../src/app/chart';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';

const buildings = { smithy: 1, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, port: { onmessage?: (e: { data: MapSpec }) => void; postMessage(m: Chart): void; got?: Chart } = { postMessage(m) { this.got = m; /* zuletzt kommt die Karte, davor dieselbe als Speicherstück */ } };
const specs: MapSpec[] = [...EXPEDITION_REGIONS.flatMap((regionId) => [3, 8, 898326281].map((seed): MapSpec => ({ regionId, seed, difficulty: 'wanderer', buildings }))),
  { regionId: 'woods', seed: 4, difficulty: 'wanderer', buildings, quest: { id: 'woods_fog', kind: 'traces', step: 'free', stage: 0, level: 2, site: 'w_see' } }, { regionId: 'hub', seed: 7, difficulty: 'wanderer', buildings }];
const made: string[] = [], events: number[] = [], text = (c: { map: Chart['map'] }) => JSON.stringify([c.map.rooms, c.map.interactables, c.map.props.length, c.map.gates]);
beforeAll(async () => { vi.stubGlobal('self', port); vi.resetModules(); await import('../src/app/charts.worker'); for (const s of specs) { port.onmessage!({ data: structuredClone(s) }); made.push(text(port.got!)); } events.push((await import('../src/sim/world/events/registry')).allEvents().length); vi.unstubAllGlobals(); vi.resetModules(); }, 120_000);

it('baut dieselben Karten wie das vollständige Spiel und kennt jedes Ereignis', async () => {
  await import('../src/sim/content'); const { generateLevel } = await import('../src/sim/world/generator'), { allEvents } = await import('../src/sim/world/events/registry'); expect(events[0]).toBe(allEvents().length);
  specs.forEach((s, i) => expect(made[i] === text({ map: generateLevel(s) }), `${s.regionId} ${s.seed}`).toBe(true));
}, 120_000);

it('der Helfer für Requisiten baut aus der gereichten Karte dieselben Modelle wie das vollständige Spiel, auch die der Ereignisse', async () => {
  const q = { tier: 'low', shadows: false, detail: 0.55 } as const, l = specs.filter((s) => s.seed === 8 || s.regionId === 'hub' || s.quest); await import('../src/sim/content'); const { generateLevel } = await import('../src/sim/world/generator'), { packMap, unpackMap } = await import('../src/app/mapPack'), { buildPropsOf } = await import('../src/render/environment/propsOf'), { clearPropCache, propCache } = await import('../src/render/props');
  const want = l.map((s) => { const map = generateLevel(s); clearPropCache(); buildPropsOf(map, q); const back = unpackMap(packMap(map)); expect(JSON.stringify(back)).toBe(JSON.stringify(map)); expect(back.solid).toEqual(map.solid); expect(back.sea?.bar).toEqual(map.sea?.bar); return { pack: packMap(map), keys: [...propCache.keys()].sort(), events: map.interactables.filter((i) => i.data.event).length }; }); expect(want.reduce((n, w) => n + w.events, 0)).toBeGreaterThan(5);
  const sent: unknown[] = [], own: { onmessage?: (e: { data: unknown }) => void; postMessage(m: unknown): void } = { postMessage: (m) => sent.push(m) }; vi.stubGlobal('self', own); await import('../src/app/props.worker');
  for (const [i, w] of want.entries()) { clearPropCache(); sent.length = 0; own.onmessage!({ data: { map: w.pack, q } }); await vi.waitFor(() => expect(sent).toContain('schluss'), { timeout: 60_000 }); /* der Helfer lädt erst die Baupläne der Karte */ expect((sent.filter(Array.isArray) as { key: string }[][]).flat().map((p) => p.key).sort(), l[i]!.regionId).toEqual(w.keys); } vi.unstubAllGlobals(); vi.resetModules();
}, 120_000);
