/**
 * Aschelande, Frostkrone, Zitadelle, Wüste, Land im Morgen, Himmelskette, Jagden und Zuflucht: Was fest aussieht, hält auf; nichts schwebt über dem Boden oder dem Abgrund; kein Ziel liegt ganz hinter Hohem.
 * Mehr Startwerte: tests/karten.masse.ts.
 */
import { describe, expect, it } from 'vitest';
import { generateLevel } from '../src/sim/world/generator';
import { GROUND, LATE_BODY } from '../src/sim/world/gen/canvas';
import { probe } from './karten.kit';
import { thingsOf } from './overlap.kit';
import { doorCases, hubCases, questCases, regionCases, type Case } from './overlap.maps';

const MINE = ['ashlands', 'frostcrown', 'citadel', 'lightsands', 'morningland', 'skychain'] as const, CHECKS = ['steckt', 'im Gelände', 'schwebt', 'verdeckt', 'unerreichbar', 'außerhalb', 'durchlaufen'];
/** Mit Grund erlaubt */
const FINE: [check: string, text: RegExp][] = [
  /* Glied und Kette hängen über ihrem Schacht */ ['schwebt', /^chain_link/],
  /* Der Laden an der Rückwand gehört zum Rätsel „Das Haus mit den vier Läden“: Man geht um das Haus herum */ ['verdeckt', /sun_shutter.*farmhouse/],
  /* Der Stand ist breiter als der Mensch, an dem gemessen wird */ ['verdeckt', /merchant/],
  /* Wer auf dem Stamm sitzt, dessen Beine verdeckt er */ ['verdeckt', /_sit\).*log/],
];
const firm = new RegExp(`^(${Object.keys(LATE_BODY).join('|')}) .*\\((?:[5-9]\\d|100) %\\)`);
const bad = (cases: Case[]) => cases.flatMap((c) => probe(c, CHECKS).filter((f) => (f.check !== 'durchlaufen' || firm.test(f.text)) && !FINE.some(([k, t]) => k === f.check && t.test(f.text))).map((f) => `${c.name}: ${f.check} ${f.text} bei ${f.at} (${f.room})`));

describe('Objekte stehen fest, frei und sichtbar', () => {
  it.each(MINE)('%s: jeder Auftrag', (r) => { const l = questCases(7).filter((c) => c.spec.regionId === r); expect(l.length).toBeGreaterThan(5); expect(bad(l)).toEqual([]); }, 120000);
  it.each(MINE)('%s: freie Karten', (r) => { expect(bad(regionCases([1, 2, 3, 14], [r]))).toEqual([]); }, 120000);
  it('Jagden in allen Gebieten', () => { const l = questCases(7).filter((c) => c.name.startsWith('hunt_')); expect(l.length).toBeGreaterThan(10); expect(bad(l)).toEqual([]); }, 120000);
  it('Zuflucht in jedem Stand', () => { expect(bad(hubCases())).toEqual([]); }, 120000);
  it('Mehl, Kohle, Heu und Bienenkörbe stehen nicht im Teich', () => {
    const wet = [...regionCases([26, 29], ['morningland']), ...questCases(7).filter((c) => c.name.startsWith('ash_fires'))].flatMap((c) => { const m = generateLevel(c.spec); return m.props.filter((p) => ['flour_sacks', 'beehive', 'coal_heap', 'haystack'].includes(p.kind) && m.ground[Math.floor(p.z) * m.w + Math.floor(p.x)] === GROUND.shallow).map((p) => `${c.name}: ${p.kind} bei ${p.x.toFixed(1)},${p.z.toFixed(1)}`); });
    expect(wet).toEqual([]);
  });
  it('die Wände der Orte hinter vereisten Türen ragen nicht in die Karte davor', () => {
    for (const c of doorCases()) { const m = generateLevel(c.spec), room = m.rooms.find((r) => r.tags.includes('annex'))!, top = room.z - 38; expect(m.solid.length).toBe(m.w * m.h); const walls = thingsOf(m).things.filter((t) => t.kind.startsWith('hall_')); expect(walls.length, c.name).toBeGreaterThan(20); for (const t of walls) expect(t.z - t.solid.reach * t.scale, c.name).toBeGreaterThan(top); }
  }, 60000);
});
