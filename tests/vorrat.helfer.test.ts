/** Im Requisitenhelfer fehlt, was nur dem Zeichnen dient (tools/bau.ts, `withoutDrawing`). Seine Netze müssen dieselben sein wie die des vollständigen Helfers, Zahl für Zahl: samt Stufen, Schatten, Grundrissen und Raumgittern. */
import { beforeAll, describe, expect, it } from 'vitest';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import type { MapSpec } from '../src/contracts/sim';
import { qualityFor } from '../src/render/quality';
import type { PropsQuality } from '../src/render/environment/propsOf';
import { helperFiles, helperThread, sums, type Files } from './vorrat.kit';
import '../src/sim/content';

const spec = (regionId: MapSpec['regionId'], more: Partial<MapSpec> = {}): MapSpec => ({ regionId, seed: 5, difficulty: 'wanderer', playerCount: 1, buildings: {}, ...more }) as MapSpec;
const of = (tier: 'low' | 'medium' | 'high'): PropsQuality => { const { shadows, detail } = qualityFor(tier); return { tier, shadows, detail }; };
describe('derselbe Inhalt mit und ohne Zeichencode', { timeout: 120_000 }, () => {
  let whole: Files, lean: Files; beforeAll(async () => { [whole, lean] = await Promise.all([helperFiles({ drawing: true }), helperFiles()]); }, 60_000);
  const made = async (files: Files, s: MapSpec, q: PropsQuality) => { const h = await helperThread(files); try { return sums(await h.props(s, q)); } finally { await h.end(); } };
  it.concurrent.each<[string, MapSpec, PropsQuality]>([
    ...EXPEDITION_REGIONS.map((r): [string, MapSpec, PropsQuality] => [`${r}, niedrig`, spec(r), of('low')]), ['Zuflucht, mittel', spec('hub', { seed: 7 }), of('medium')], ['Zuflucht am Morgen, hoch', spec('hub', { seed: 7, dawn: true }), of('high')], ['erste Mission, mittel', spec('woods', { seed: 7, scene: 'prolog' }), of('medium')],
  ])('%s', async (_name, s, q) => {
    const [a, b] = await Promise.all([made(whole, s, q), made(lean, s, q)]); expect(Object.keys(a).length).toBeGreaterThan(50); expect(Object.keys(a).filter((k) => k.includes('#')).length, 'Modelle aus Dateien').toBeGreaterThan(5); expect(Object.keys(a).filter((k) => a[k] !== b[k])).toEqual([]); expect(Object.keys(b).length).toBe(Object.keys(a).length);
  });
});
