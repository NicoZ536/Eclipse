/** Jagdbrett offen, die Kette noch nicht freigeschaltet: Vom Aufstieg ist nirgends etwas zu sehen. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), CHAIN_READY: false }));
import '../src/sim/content';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { GOALS } from '../src/data/goals';
import { HUB_NPCS } from '../src/data/npcs';
import { REGION_GATE } from '../src/data/regions';
import { nextSteps } from '../src/meta/next';
import { newCharacter, newProfile } from '../src/meta/profile';
import { canEnter, updateUnlocks } from '../src/meta/run';
import { World } from '../src/sim/World';
import { bestiary, loreGroups, visions } from '../src/ui/panels/buildings/library';
import { PLACES, TALL, WIDE } from '../src/ui/panels/buildings/realm';
import { setupFor } from './helpers';

const HINT = /Kette hinauf|Kette des Tages|Frauke|Arnulf|Rastplatz|Haltering|Bestmarke|Glieder der Kette/i, BUILD = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 };
const done = () => { const p = newProfile(), c = newCharacter('Probe', 'guardian'); c.level = 30; p.characters.push(c); p.activeCharacter = c.id; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse'] as const) { p.story.bosses[b] = 'eclipse'; p.story.flags[`boss_${b}`] = 1; } updateUnlocks(p, 30); return { p, c }; };
describe('Kette ausgeschaltet', () => {
  it('Portal, Karte und Freischaltung kennen sie nicht', () => {
    const { p, c } = done(); expect(EXPEDITION_REGIONS).not.toContain('skychain'); expect(PLACES).not.toContain('skychain'); expect(REGION_GATE.skychain).toBeUndefined(); expect(p.story.unlockedRegions).not.toContain('skychain'); expect(canEnter(p, 'skychain', 'wanderer')).toBe(false); expect(nextSteps(p, c).some((s) => HINT.test(s.title + s.text))).toBe(false);
    for (const l of [WIDE, TALL]) expect(l.places.skychain).toEqual({ x: 0, y: 0, k: 1 }); // das Blatt bekommt keinen Platz dafür
  });
  it('Archiv, Ziele und Gespräche nennen sie nicht', () => {
    const { p } = done(); expect(bestiary(p, true).filter((b) => /^link_|^chain_(father|daughter)/.test(b.def.id) || HINT.test(b.def.name)).map((b) => b.def.id)).toEqual([]); expect(loreGroups(p).some((g) => g.region === 'skychain' || HINT.test(g.name))).toBe(false); expect(GOALS.filter((g) => HINT.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]); expect(visions(p).some((v) => HINT.test(v.title + v.text.join()))).toBe(false);
    for (const n of HUB_NPCS) { for (const t of n.talks) expect(/chain/.test(t.id), t.id).toBe(false); for (const l of n.idle) expect(HINT.test(l.text), l.text).toBe(false); }
  });
  it('das Ziel in der Zuflucht nennt sie nicht, auch wenn der Spielstand sie schon kennt', () => { const w = new World({ regionId: 'hub', seed: 7, difficulty: 'wanderer', buildings: BUILD }), { p, c } = done(); p.story.climb = { best: 9 }; w.addPlayer({ ...setupFor('guardian'), story: Object.keys(p.story.flags) } as never); void c; for (let i = 0; i < 90; i++) w.step(); expect(w.state.run.objective).not.toMatch(HINT); expect(w.state.run.objective).not.toContain('Kette'); });
});
