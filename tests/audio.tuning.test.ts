import { describe, expect, it } from 'vitest';
import { MANIFEST } from '../src/audio/manifest';
import { infoOf } from '../src/audio/mix';
import { BOSS_KEY, KEY } from '../src/audio/music';
import { OLD, ROOT, SINGS, octaves, tuned } from '../src/audio/tuning';

const keys = [...new Set([...Object.values(KEY), ...Object.values(BOSS_KEY)])];
const cents = (hz: number, root: number) => 1200 * Math.min(Math.abs(octaves(hz, root)), Math.abs(octaves(hz, root * 1.5)));
describe('Tonale Effekte stimmen mit der Musik', () => {
  it('jede Tonart hat einen Grundton', () => { expect(keys.length).toBeGreaterThan(3); expect(keys.filter((k) => !ROOT[k])).toEqual([]); });
  it('jeder eingestimmte Klang trifft in jeder Tonart Grundton oder Quinte auf 10 Cent, höchstens eine große Terz verschoben', () => {
    for (const n of SINGS) for (const take of (MANIFEST.sfx[n] ?? []).keys()) { const tone = infoOf(n).tone?.[take]; expect(tone, n).toBeTruthy(); for (const k of keys) { const r = tuned(n, take, k); expect(cents(tone! * r, ROOT[k]!), `${n} in ${k}`).toBeLessThan(10); expect(Math.abs(12 * Math.log2(r)), `${n} in ${k}`).toBeLessThanOrEqual(3.6); } }
  });
  it('ältere ohne messbaren Hauptton wandern mit der Tonart', () => { for (const [n, r] of Object.entries(OLD)) { expect(MANIFEST.sfx[n], n).toBeDefined(); expect(tuned(n, 0, 'd')).toBeCloseTo(r, 6); expect(12 * Math.log2(tuned(n, 0, 'e') / r)).toBeCloseTo(2, 2); } });
  it('Geräusche und Unbekanntes behalten ihre Rate', () => { expect(tuned('bd_light', 0, 'e', 1.1)).toBe(1.1); expect(tuned('ui_slide', 0, 'e', 1.2)).toBe(1.2); expect(tuned('pr_gold', 0, '?', 0.9)).toBe(0.9); });
});
