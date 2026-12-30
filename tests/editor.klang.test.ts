import { describe, expect, it } from 'vitest';
import { fingerprint, likeness, loudness, measure } from '../src/editor/modules/audio/measure';
import { groupOf, titleOf } from '../src/editor/modules/audio/names';

const rate = 48000, sine = (hz: number, amp: number, s: number, lead = 0) => { const d = new Float32Array(Math.round((s + lead) * rate)); for (let i = Math.round(lead * rate); i < d.length; i++) d[i] = Math.sin((i / rate) * hz * 2 * Math.PI) * amp; return { rate, data: [d] }; };
const name = (id: string) => ({ lost: 'Verlorene', ash_tyrant: 'Aschetyrann' })[id];

describe('Messung', () => {
  it('Lautheit nach BS.1770: 997 Hz mit voller Aussteuerung einkanalig = −3 LUFS, halbe Amplitude 6 dB leiser', () => { const full = loudness(sine(997, 1, 3)); expect(full).toBeCloseTo(-3.01, 0); expect(full - loudness(sine(997, 0.5, 3))).toBeCloseTo(6.02, 1); });
  it('Spitze, Dauer und Stille am Anfang', () => { const m = measure(sine(440, 0.5, 1, 0.25)); expect(m.dur).toBeCloseTo(1.25, 2); expect(m.peak).toBeCloseTo(-6.02, 1); expect(m.lead).toBeCloseTo(0.25, 1); });
  it('Gleiches klingt gleich, auch leiser; Verschiedenes nicht', () => { const a = fingerprint(sine(440, 0.8, 0.6)); expect(likeness(a, fingerprint(sine(440, 0.2, 0.6)))).toBeGreaterThan(0.98); const up = sine(440, 0.8, 0.6), d = up.data[0]!; for (let i = 0; i < d.length; i++) d[i] = d[i]! * (i / d.length) ** 4; expect(likeness(a, fingerprint(up))).toBeLessThan(0.95); });
  it('Stille stürzt nicht ab', () => { const m = measure({ rate, data: [new Float32Array(4800)] }); expect(Number.isNaN(m.lufs)).toBe(false); expect(m.peak).toBeLessThan(-100); });
});
describe('Namen', () => {
  const title = (id: string, kind: Parameters<typeof titleOf>[0]['kind'] = 'effect', what?: string) => titleOf({ id, kind }, what, name);
  it('nennt Klänge in Alltagssprache', () => {
    expect(title('slam')).toBe('Wuchtschlag auf den Boden'); expect(title('en_lost_death')).toBe('Tod · Verlorene'); expect(title('boss_ash_tyrant_roar')).toBe('Brüllen · Aschetyrann'); expect(title('ak_segen_c', 'accent')).toBe('Segen (in C)'); expect(title('ak_boss_phase_ash_tyrant_2', 'accent')).toBe('Wandlung 2 · Aschetyrann'); expect(title('ak_letztes_siegel_d', 'accent')).toBe('Letztes Siegel (in D)'); expect(title('x_y', 'effect', '… ufer; Wellen')).toBe('Ufer'); expect(title('laut/lost/happy', 'voice')).toBe('Verlorene fröhlich'); expect(title('unbekannt_neu')).toBe('unbekannt neu');
  });
  it('ordnet Pakete Gruppen zu', () => { expect(groupOf({ id: 'a', kind: 'effect', pack: 'fam:lost' }, name)).toBe('Gegner · Verlorene'); expect(groupOf({ id: 'cat_purr', kind: 'effect', pack: 'basis' }, name)).toBe('Kuschel und Gizmo'); expect(groupOf({ id: 'a', kind: 'effect', pack: 'neu' }, name)).toBe('Neu'); });
});
