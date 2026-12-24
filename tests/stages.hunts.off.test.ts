/** Türen offen, Jagdbrett noch nicht freigeschaltet: Von der Jagd ist nirgends etwas zu sehen. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), HUNTS_READY: false, LIGHT_READY: false, CHAIN_READY: false }));
import '../src/sim/content';
import { CAPTAINS, boardOpen } from '../src/data/hunts/captains';
import { GOALS } from '../src/data/goals';
import { HUB_NPCS } from '../src/data/npcs';
import { newProfile } from '../src/meta/profile';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { bestiary } from '../src/ui/panels/buildings/library';

const BUILD = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, HINT = /Jagdbrett|Hauptm(a|ä)nn|Hauptleute|Kettenglied/i;
describe('Jagdbrett ausgeschaltet', () => {
  it('kein Brett, keine Spur, kein Soldat, auch wenn der Spielstand schon eine Jagd kennt', () => {
    expect(boardOpen(() => true)).toBe(false);
    for (const regionId of ['hub', 'woods', 'citadel'] as const) { const spec = { regionId, seed: 5, difficulty: 'wanderer' as const, buildings: BUILD }, w = new World(spec, generateLevel(spec)); for (let i = 0; i < 90; i++) w.step(); expect(w.state.interactables.filter((i) => i.kind.startsWith('hunt_')), regionId).toEqual([]); expect(w.state.run.hunt).toBeUndefined(); }
  });
  it('niemand spricht davon, kein Ziel und kein Eintrag im Archiv nennt sie', () => {
    for (const n of HUB_NPCS) for (const t of n.talks) expect(/^talk_hunt|board/.test(t.id), t.id).toBe(false); expect(GOALS.filter((g) => HINT.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]);
    const p = newProfile(), names = new Set(Object.values(CAPTAINS).map((c) => c.name)); expect(bestiary(p, true).filter((b) => names.has(b.def.name) || /^sol_|war_hound/.test(b.def.id)).map((b) => b.def.id)).toEqual([]);
  });
});
