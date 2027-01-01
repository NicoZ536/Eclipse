import { describe, expect, it } from 'vitest';
import { swapsFor } from '../src/editor/modules/game/replace';

const o = { strict: false, whole: true }, lines = (...l: string[]) => l.map((now) => ({ key: now, now })), to = (l: ReturnType<typeof swapsFor>) => l.map((x) => x.to);
describe('In vielen Zeilen ersetzen', () => {
  it('ganze Wörter, auch mit Umlauten am Rand, und die Schreibung des Anfangs bleibt', () => {
    expect(to(swapsFor(lines('Gold und gold', 'GOLD!', 'Goldstück', 'Übergold', 'Silber'), 'gold', 'münzen', o))).toEqual(['Münzen und münzen', 'MÜNZEN!']); expect(to(swapsFor(lines('Goldstück'), 'gold', 'silber', { ...o, whole: false }))).toEqual(['Silberstück']); expect(to(swapsFor(lines('Gold und gold'), 'gold', 'Erz', { strict: true, whole: true }))).toEqual(['Gold und Erz']);
  });
  it('Zeichen mit Sonderbedeutung sind nur Zeichen', () => { expect(to(swapsFor(lines('Kostet 5 (fünf) $&'), '(fünf)', '$1', { strict: true, whole: false }))).toEqual(['Kostet 5 $1 $&']); expect(swapsFor(lines('abc'), '.', 'x', { strict: false, whole: false })).toEqual([]); expect(swapsFor(lines('abc'), ' ', 'x', o)).toEqual([]); });
  it('nennt Zeilen, die nicht gehen, statt sie zu zerstören', () => { const [a] = swapsFor([{ key: 'Noch {1} Gold', now: 'Noch {1} Gold' }], '{1}', 'viel', { strict: true, whole: false }); expect(a!.fault).toMatch(/\{1\}/); expect(swapsFor(lines('Gold'), 'Gold', '', o)[0]!.fault).toMatch(/leer/); expect(swapsFor(lines('Gold'), 'Gold', 'x'.repeat(5000), o)[0]!.fault).toMatch(/lang/); });
  it('gleicher Text ist keine Änderung', () => { expect(swapsFor(lines('Gold'), 'gold', 'gold', o)).toEqual([]); });
});
