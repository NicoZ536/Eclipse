/** Die Helfer laden nur, was sie selbst einbinden: Hier steht darum kein Import des Spielinhalts. */
import { expect, it } from 'vitest';
import type { MapSpec } from '../src/contracts/sim';
const spec: MapSpec = { regionId: 'woods', seed: 5, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, quest: { id: 'woods_scouts', kind: 'free', step: 'free', stage: 0, level: 1, site: 'w_bach' } };
const load = async (name: 'charts' | 'props') => {
  const sent: unknown[] = [], port = { onmessage: null as ((e: { data: unknown }) => void) | null, postMessage: (m: unknown) => sent.push(m) }; (globalThis as { self?: unknown }).self = port;
  await (name === 'charts' ? import('../src/app/charts.worker') : import('../src/app/props.worker')); return { port, sent };
};
it('Karten von Aufträgen entstehen auch im Helfer', async () => {
  const { port, sent } = await load('charts'); port.onmessage!({ data: spec }); expect(sent.length).toBe(1); expect((JSON.stringify(sent[0]).match(/"kind":"quest"/g) ?? []).length).toBe(3);
});
it('Requisiten von Aufträgen entstehen auch im Helfer', async () => {
  const { port, sent } = await load('props'); port.onmessage!({ data: { spec, q: 'low' } }); expect(sent.at(-2)).toBe('schluss');
});
