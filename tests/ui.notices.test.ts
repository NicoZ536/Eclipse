/** Karten der Gruppe: Eine abgelaufene Frist darf die Seite nicht anhalten. */
import { describe, expect, it } from 'vitest';
import { justOver } from '../src/ui/social/notices';

describe('Abgelaufene Fristen', () => {
  it('jede Karte meldet ihren Ablauf genau ein Mal, auch wenn sie stehen bleibt', () => {
    const muster: { until: number; over?: true } = { until: 100 }, cards = [muster]; expect(justOver(cards, 99)).toBe(false); let turns = 0; /* so wie Zeichnen und Nachsehen einander rufen */ while (justOver(cards, 100) && turns < 50) turns++;
    expect(turns).toBe(1); expect(justOver(cards, 5000)).toBe(false);
  });
  it('eine weitere Karte meldet sich für sich, eine ohne Frist nie', () => { const a: { until: number; over?: true } = { until: 10 }, b: { until: number; over?: true } = { until: 20 }; expect(justOver([a, b, { until: Infinity }], 15)).toBe(true); expect(justOver([a, b], 16)).toBe(false); expect(justOver([a, b], 20)).toBe(true); expect(justOver([a, b], 30)).toBe(false); });
});
