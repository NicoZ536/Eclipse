/** Nebelmeer noch nicht freigeschaltet: Nirgends ist etwas davon zu sehen, auch nicht, wenn der Spielstand es schon kennt. */
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { import.meta.env.VITE_ETAPPEN = '5'; }); // Etappen 1 bis 5 an, der Rest aus
import '../src/sim/content';
import { BOSS_IDS, CLASS_IDS, EXPEDITION_REGIONS } from '../src/contracts/ids';
import { Rng } from '../src/core/rng';
import { ITEM_BASES, generateItem } from '../src/data/items';
import { localBases } from '../src/data/items/bases';
import type { Source } from '../src/data/items/sources';
import { GOALS } from '../src/data/goals';
import { boatLevel, harborOpen, mealOf } from '../src/data/harbor';
import { HUB_NPCS } from '../src/data/npcs';
import { REGION_GATE } from '../src/data/regions';
import { CHAPTERS, questText } from '../src/data/chapters';
import { chapterView, questFlags, questsIn } from '../src/meta/chapters';
import { newProfile } from '../src/meta/profile';
import { repairProfile } from '../src/meta/saving/repair';
import { SITES } from '../src/sim/world/gen/sites';
import { updateUnlocks } from '../src/meta/run';
import { sourcesOf } from '../src/sim/loot';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { bestiary, loreGroups } from '../src/ui/panels/buildings/library';
import { PLACES } from '../src/ui/panels/buildings/realm';
import { setupFor } from './helpers';

const BUILD = { smithy: 3, archive: 3, sanctuary: 3, market: 3, training: 3, portal: 3 }, HINT = /Nebelmeer|Signalfeuer|Heringsholm|Glockenriff|Wrackstrand|Swantje|Onno|\bRuna\b|Sönke|\bGesche\b|\bHarm\b|Nebelbernstein|Strandgut/;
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
  it('es gibt weder sein Kapitel noch dessen Schauplätze, und ein Stand, der es schon kennt, bleibt unberührt', () => {
    expect(CHAPTERS).not.toHaveProperty('mistsea'); expect(SITES.some((s) => s.region === 'mistsea')).toBe(false); expect(questText('sea_pilot')).toBeUndefined();
    const p = known(); p.story.unlockedRegions.push('mistsea'); p.story.chapters = { mistsea: { stage: 2, free: 1, have: 0, fails: 0, n: 4, log: [{ id: 'sea_net', site: 'm_holm_nord' }] } }; const back = repairProfile(structuredClone(p)).profile; expect(back.story.chapters!.mistsea).toEqual(p.story.chapters.mistsea);
    expect(chapterView(back, 'mistsea')).toBeNull(); expect(questFlags(back).filter((f) => /sea_/.test(f))).toEqual([]); for (const r of EXPEDITION_REGIONS) expect(questsIn(back, r).filter((q) => HINT.test(q.id) || q.kind === 'pilot'), r).toEqual([]);
  });
  it('in der Zuflucht steht kein Hafen und kein Bewohner der Inseln', () => {
    const has = (f: string) => !!known().story.flags[f]; expect(harborOpen(has)).toBe(false); expect(boatLevel(has)).toBe(0); expect(mealOf(has)).toBeUndefined();
    const spec = { regionId: 'hub' as const, seed: 5, difficulty: 'wanderer' as const, buildings: BUILD }, w = new World(spec, generateLevel(spec)), setup = setupFor('guardian'); setup.story = Object.keys(known().story.flags); w.addPlayer(setup); for (let i = 0; i < 180; i++) w.step();
    expect(w.state.interactables.filter((i) => i.kind === 'harbor' || /swantje|onno/.test(String(i.data.npc))).map((i) => i.kind)).toEqual([]);
  });
  it('die alten Gebiete enthalten weder Boot noch Gezeiten', () => { for (const regionId of EXPEDITION_REGIONS) { const m = generateLevel({ regionId, seed: 9, difficulty: 'wanderer', buildings: BUILD }); expect(m.sea, regionId).toBeUndefined(); expect(m.interactables.some((i) => ['boat', 'landing', 'signal_fire', 'flotsam'].includes(i.kind))).toBe(false); } });
  it('seine Funde fallen nirgends, liegen in keinem Handel und kommen aus keiner Schmiede', () => {
    const SEA: Source[] = ['mistsea', 'fleet_captain'], own = ITEM_BASES.filter((b) => SEA.includes(b.from!)), ids = new Set(own.map((b) => b.id)), rng = new Rng(23); expect(own).toHaveLength(29);
    const places: Source[][] = [...EXPEDITION_REGIONS.map(sourcesOf), ['market', 'market2'], ['smithy', 'smithy2'], ['doors'], []];
    for (const at of places) { expect(at.some((s) => SEA.includes(s))).toBe(false); for (const c of CLASS_IDS) expect(localBases(at, c).filter((b) => ids.has(b.id))).toEqual([]); for (let i = 0; i < 1200; i++) { const it = generateItem(rng, { itemLevel: 40, classId: CLASS_IDS[i % 4]!, min: i % 2 ? 'legendary' : undefined, at }); expect(ids.has(it.baseId), it.name).toBe(false); } }
    const NAMES = new RegExp(own.map((b) => b.name).join('|')); expect(GOALS.filter((g) => NAMES.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]);
  });
});
