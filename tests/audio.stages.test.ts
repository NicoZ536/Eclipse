import { describe, expect, it } from 'vitest';
import { MANIFEST, SOUNDS } from '../src/audio/manifest';
import { KETTLE, OAR, STAGE_AIR, STAGE_FX, STAGE_HIT, STAGE_LAID, STAGE_NEEDED, STAGE_ZONE, ownFx, ownHits, ownSteps, ownZones } from '../src/audio/stages';

describe('Eigene Klänge der Etappen', () => {
  const own = [...Object.values(STAGE_FX), ...Object.values(STAGE_ZONE), ...Object.values(STAGE_LAID)].map((o) => o[0]).concat(Object.values(STAGE_HIT), KETTLE, OAR);
  it('jeder hat eine Datei und wird mit jemandem geladen', () => { for (const n of [...own, ...STAGE_NEEDED]) expect(MANIFEST.sfx[n]?.length, n).toBeGreaterThan(0); for (const n of own) expect(STAGE_NEEDED.has(n), n).toBe(true); });
  it('keiner ist lauter als die lautesten Schläge der Bosse, Beiwerk der Umgebung bleibt leise', () => {
    for (const [k, [n, db = 0]] of [...Object.entries(STAGE_FX), ...Object.entries(STAGE_ZONE), ...Object.entries(STAGE_LAID)]) expect(SOUNDS[n]!.level + db, k).toBeLessThanOrEqual(8);
    for (const [r, air] of Object.entries(STAGE_AIR)) { expect(MANIFEST.ambience[r], r).toBeTruthy(); for (const n of air) expect(SOUNDS[n]!.level, n).toBeLessThanOrEqual(-10); }
  });
  it('ersetzt nur, was eine Etappe mitbringt', () => {
    const fx: Record<string, [string, number, number, number?]> = { ebb_horn: ['sig_ravens', 4, 4, 0.55], slam: ['slam', -3, 0.1] }; ownFx(fx); expect(fx).toEqual({ ebb_horn: ['sea_horn_ebb', 0, 4, 1], slam: ['slam', -3, 0.1] });
    const zones = { crowd_run: { name: 'ab_hs_charge', every: 0.4, rate: 1.1 }, web: { name: 'x', every: 1 } }; ownZones(zones, STAGE_ZONE); expect(zones.crowd_run).toEqual({ name: 'un_crowd', every: 0.4, db: 0, rate: 1 }); expect(zones.web.name).toBe('x'); expect(Object.keys(zones)).toHaveLength(2);
    const hits: Record<string, [string, string]> = { os_gavel: ['fg_draw', 'slam'] }; ownHits(hits); expect(hits).toEqual({ os_gavel: ['fg_draw', 'un_gavel'] }); const steps = { 1: 'foot_dirt' }; ownSteps(steps); expect(steps).toEqual({ 1: 'foot_dirt' });
  });
});
