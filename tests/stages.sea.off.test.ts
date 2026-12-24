/** Nebelmeer noch nicht freigeschaltet: Nirgends ist etwas davon zu sehen, auch nicht, wenn der Spielstand es schon kennt. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), SEA_READY: false }));
import '../src/sim/content';
import { BOSS_IDS, EXPEDITION_REGIONS } from '../src/contracts/ids';
import { GOALS } from '../src/data/goals';
import { boatLevel, harborOpen, mealOf } from '../src/data/harbor';
import { HUB_NPCS } from '../src/data/npcs';
import { REGION_GATE } from '../src/data/regions';
import { newProfile } from '../src/meta/profile';
import { updateUnlocks } from '../src/meta/run';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { bestiary, loreGroups } from '../src/ui/panels/buildings/library';
import { PLACES } from '../src/ui/panels/buildings/realm';
import { setupFor } from './helpers';

const BUILD = { smithy: 3, archive: 3, sanctuary: 3, market: 3, training: 3, portal: 3 }, HINT = /Nebelmeer|Signalfeuer|Heringsholm|Glockenriff|Wrackstrand|Frauke|Onno|\bRuna\b|Sönke|\bGesche\b|\bHarm\b|Nebelbernstein|Strandgut/;
const FOES = /^(wreck_|shell_crab|storm_gull|anchor_hauler|fog_|lure_fisher|creek_eel|net_master|fleet_captain|boat_hull)/;
/** Ein Stand, der bei eingeschaltetem Nebelmeer entstanden ist */
const known = () => { const p = newProfile(); for (const b of BOSS_IDS) p.story.bosses[b] = 'eclipse'; Object.assign(p.story.flags, { boss_fleet_captain: 1, boat_1: 1, meal_soup: 1, isle_holm: 1, n_signals: 4, talk_corvin_family: 1 }); p.story.lore.push('sea_1'); p.resources.seaamber = 40; return p; };

describe('Nebelmeer ausgeschaltet', () => {
  it('Karte, Freischaltung und Archiv kennen es nicht', () => {
    expect(EXPEDITION_REGIONS).not.toContain('mistsea'); expect(PLACES).not.toContain('mistsea'); expect(REGION_GATE).not.toHaveProperty('mistsea');
    const p = known(); updateUnlocks(p, 60); expect(p.story.unlockedRegions).not.toContain('mistsea');
    expect(bestiary(p, true).filter((b) => FOES.test(b.def.id)).map((b) => b.def.id)).toEqual([]); expect(loreGroups(p).some((g) => g.region === 'mistsea' || HINT.test(g.name))).toBe(false);
  });
  it('niemand spricht davon, kein Ziel verlangt es', () => {
    for (const n of HUB_NPCS) { expect(HINT.test(n.name), n.name).toBe(false); for (const l of n.idle) expect(HINT.test(l.text), l.text).toBe(false); for (const t of n.talks) expect(HINT.test(JSON.stringify(t)), t.id).toBe(false); }
    expect(GOALS.filter((g) => HINT.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]);
  });
  it('in der Zuflucht steht kein Hafen und kein Bewohner der Inseln', () => {
    const has = (f: string) => !!known().story.flags[f]; expect(harborOpen(has)).toBe(false); expect(boatLevel(has)).toBe(0); expect(mealOf(has)).toBeUndefined();
    const spec = { regionId: 'hub' as const, seed: 5, difficulty: 'wanderer' as const, buildings: BUILD }, w = new World(spec, generateLevel(spec)), setup = setupFor('guardian'); setup.story = Object.keys(known().story.flags); w.addPlayer(setup); for (let i = 0; i < 180; i++) w.step();
    expect(w.state.interactables.filter((i) => i.kind === 'harbor' || /frauke|onno/.test(String(i.data.npc))).map((i) => i.kind)).toEqual([]);
  });
  it('die alten Gebiete enthalten weder Boot noch Gezeiten', () => { for (const regionId of EXPEDITION_REGIONS) { const m = generateLevel({ regionId, seed: 9, difficulty: 'wanderer', buildings: BUILD }); expect(m.sea, regionId).toBeUndefined(); expect(m.interactables.some((i) => ['boat', 'landing', 'signal_fire', 'flotsam'].includes(i.kind))).toBe(false); } });
});
