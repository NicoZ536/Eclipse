/** Die Helfer laden nur, was sie selbst einbinden: Hier steht darum kein Import des Spielinhalts. */
import { expect, it, vi } from 'vitest';
import type { Chart } from '../src/app/chart';
import { unpackMap } from '../src/app/mapPack';
import type { MapSpec } from '../src/contracts/sim';
import { findDef } from '../src/render/props';
import type { PackedProp } from '../src/render/props/pack';
const spec: MapSpec = { regionId: 'woods', seed: 5, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, quest: { id: 'woods_scouts', kind: 'free', step: 'free', stage: 0, level: 1, site: 'w_bach' } };
const load = async (name: 'charts' | 'props') => {
  const sent: unknown[] = [], port = { onmessage: null as ((e: { data: unknown }) => void) | null, postMessage: (m: unknown) => sent.push(m) }; (globalThis as { self?: unknown }).self = port;
  vi.resetModules(); await (name === 'charts' ? import('../src/app/charts.worker') : import('../src/app/props.worker')); return { port, sent };
};
it('Karten von Aufträgen entstehen auch im Helfer', async () => {
  const { port, sent } = await load('charts'); port.onmessage!({ data: spec }); expect(sent.length).toBe(2); expect((JSON.stringify(sent[1]).match(/"kind":"quest"/g) ?? []).length).toBe(3);
  expect(unpackMap(sent[0] as ArrayBuffer), 'dieselbe Karte für den Requisitenhelfer').toEqual((sent[1] as Chart).map);
});
it('Requisiten von Aufträgen entstehen auch im Helfer', async () => {
  const maps = await load('charts'); maps.port.onmessage!({ data: spec }); const map = maps.sent[0] as ArrayBuffer, { port, sent } = await load('props'); port.onmessage!({ data: { map, q: { tier: 'low', shadows: false, detail: 0.55 } } }); await vi.waitFor(() => expect(sent.at(-2)).toBe('schluss'), { timeout: 30_000 }); // der Helfer lädt erst die Baupläne der Karte
  const kinds = new Set((sent.filter(Array.isArray) as PackedProp[][]).flat().map((p) => p.key.split('/')[1])), want = unpackMap(map).props.map((p) => p.kind); expect(want.filter((k) => findDef(k) && !kinds.has(k)), 'jede Requisite der Karte').toEqual([]); expect(kinds.size).toBeGreaterThan(40);
});
