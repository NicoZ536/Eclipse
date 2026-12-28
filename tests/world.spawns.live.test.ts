/** „In manchen Missionen stecken Gegner fest, weil sie in Objekten erscheinen“: In echten Läufen kommt jeder Gegner dort heraus, wo er gerade erschienen ist, auch wenn ein Auftrag ihn danach noch umsetzt (Wellen am Feuer, Hauptleute, Zwischenbosse, Duelle). */
import { describe, expect, it } from 'vitest';
import './helpers';
import { usePace } from '../src/data/pace';
import { hasWayOut } from '../src/sim/world/footing';
import { MISSIONS, specOf, type Mission } from './missions.rules';
import { playRun } from './world.bot';

usePace(true);
const moved = (m: Mission) => m.text.kind === 'hold' || m.text.kind === 'captain' || !!m.text.chief || (m.text.beats ?? []).includes('duel');
/** Brut und Zielscheiben gehören an ihren Platz und laufen nie */ const FIXED = /^(beat_core|training_dummy|ward_)/;
const list = MISSIONS.filter(moved);
describe('Gegner in laufenden Aufträgen', () => {
  it('es gibt solche Aufträge', () => { expect(list.length).toBeGreaterThan(15); });
  it.each(list.filter((_, k) => k % 3 === 0).map((m) => [m.id, m] as const))('%s', { timeout: 60_000 }, (_id, m) => {
    const seen = new Set<number>(), stuck: string[] = []; let n = 0;
    playRun({ region: m.site.region, seed: 77, cls: 'guardian', level: m.level + 10, boost: 2, maxMin: 12, quest: specOf(m, 77).quest, watch: (w) => { for (const a of w.state.actors) { if (a.team !== 'foes' || seen.has(a.id)) continue; seen.add(a.id); if (a.dead || FIXED.test(a.defId)) continue; n++; if (!hasWayOut(w, a.x, a.z, a.radius)) stuck.push(`${a.defId} bei ${a.x.toFixed(1)},${a.z.toFixed(1)}`); } } });
    expect(n).toBeGreaterThan(8); expect(stuck).toEqual([]);
  });
});
