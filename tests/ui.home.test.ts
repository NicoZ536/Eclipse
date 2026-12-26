/** Ein Muster für alle Häuser (docs/MENUES.md): Startseite mit wenigen Karten, eine Empfehlung, Sperren mit Ausweg. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hero } from './meta.helpers';
import { RESOURCE_IDS, REGION_RESOURCE, type ResourceId } from '../src/contracts/ids';
import { lackText, listed } from '../src/ui/panels/buildings/lack';
import { arrange, type Choice } from '../src/ui/panels/stations/home';
import '../src/sim/content';

const read = (f: string) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
const card = (id: string, o: Partial<Choice> = {}) => ({ id, label: id, text: id, ...o });
describe('Startseite', () => {
  it('empfiehlt höchstens eine Karte, den bezahlbaren Ausbau zuerst, und lässt die Reihenfolge stehen', () => {
    const l = [card('a'), card('b', { good: true }), card('c', { good: true }), card('works', { good: true })];
    expect(arrange(l).best?.id).toBe('works'); expect(arrange(l.slice(0, 3)).best?.id).toBe('b'); expect(arrange(l.slice(0, 1)).best).toBeNull(); expect(arrange(l).big.map((c) => c.id)).toEqual(['a', 'b', 'c', 'works']);
  });
  it('fasst Gesperrtes zusammen und empfiehlt weder Gesperrtes noch Nachschlagewerke', () => {
    const r = arrange([card('a', { good: true, shut: 'Stufe 1' }), card('b', { good: true, minor: true }), card('c')]); expect(r.best).toBeNull(); expect(r.shut.map((c) => c.id)).toEqual(['a']); expect(r.small.map((c) => c.id)).toEqual(['b']); expect(r.big.map((c) => c.id)).toEqual(['c']);
  });
});
describe('Was fehlt und woher es kommt', () => {
  it('nennt für jeden Stoff die Quelle, bei Gebietsstoffen das Gebiet', () => {
    const { p } = hero({}); for (const r of RESOURCE_IDS) p.resources[r] = 0;
    for (const r of RESOURCE_IDS) { const t = lackText(p, { [r]: 3 })!; expect(t, r).toMatch(/^Dir fehlen noch 3 /); expect(t.split('. ').length, r).toBe(2); if ((Object.values(REGION_RESOURCE) as ResourceId[]).includes(r)) expect(t, r).toMatch(/gibt es (in|im) /); }
    expect(lackText(p, { tidepearl: 1 })).toMatch(/^Dir fehlt noch 1 Gezeitenperle\./);
  });
  it('schweigt, wenn es reicht, und nennt nur das Fehlende', () => {
    const { p } = hero({}); p.resources.gold = 100; p.resources.moonwood = 5; expect(lackText(p, { gold: 100 })).toBeNull(); expect(lackText(p, { gold: 100, moonwood: 8 }, false)).toBe('Dir fehlen noch 3 Mondholz.'); expect(listed({ gold: 940, essence: 2, moonwood: 14 })).toBe('940 Gold, 2 Seelenessenz und 14 Mondholz');
  });
});
describe('Häuser', () => {
  /** Datei, Karten auf der Startseite ohne den Ausbau */ const HOUSES: [string, number][] = [['smithy', 4], ['market', 2], ['archive', 5], ['sanctuary', 2], ['training', 3], ['board', 2], ['harbor', 2]];
  it.each(HOUSES)('%s sagt, wofür es da ist, und bietet jeden Bereich als Karte an', (f, n) => {
    const s = read(`panels/${f}.ts`), say = /purpose: '([^']+)'/.exec(s)?.[1] ?? ''; expect(say).toMatch(/^Hier .*\.$/); expect(say.length).toBeLessThanOrEqual(70); expect(s.match(/choice: \(\) =>/g)).toHaveLength(n);
  });
  it('sperrt nichts ohne Ausweg: Fehlt eine Ausbaustufe, führt der Knopf zum Ausbau', () => { for (const f of ['smithy', 'archive', 'sanctuary']) expect(read(`panels/${f}.ts`), f).toContain('toWorks(ui, '); });
  it('nennt das Gleiche überall gleich', () => {
    const all = [...HOUSES.map(([f]) => f), 'hero/doll', 'hero/plan', 'itemview'].map((f) => read(`panels/${f}.ts`)).join('\n').replace(/\/\*[\s\S]*?\*\//g, ''); expect(all).not.toMatch(/Zähigkeit|'Einbauen'|'Entzünden'|'Umschmieden'|Tiegel glüht|Rohling'/);
  });
  it('das Archiv zeigt Späteres erst auf Wunsch', () => { expect(read('panels/archive.ts')).toMatch(/ahead \? row\('Später'/); });
});
