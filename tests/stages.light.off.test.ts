/** Jagdbrett offen, Wüste noch nicht freigeschaltet: Vom Leuchtturm ist nirgends etwas zu sehen. */
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { import.meta.env.VITE_ETAPPEN = '3'; }); // Etappen 1 bis 3 an, der Rest aus
import '../src/sim/content';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { CHAPTERS, questText } from '../src/data/chapters';
import { NPCS } from '../src/data/npcs';
import { chapterView, questFlags } from '../src/meta/chapters';
import { usePace } from '../src/data/pace';
import { GOALS } from '../src/data/goals';
import { HUB_NPCS } from '../src/data/npcs';
import { REGION_GATE } from '../src/data/regions';
import { SPECIALS } from '../src/data/specials';
import { LIGHT } from '../src/data/stages';
import { JOBS } from '../src/data/hunts/jobs';
import { findBase, generateItem } from '../src/data/items';
import { Rng } from '../src/core/rng';
import { CLASS_IDS } from '../src/contracts/ids';
import { sourcesOf } from '../src/sim/loot';
import { ARRIVAL } from '../src/data/story/arrival';
import { BELL_FLAG } from '../src/data/story/types';
import { world, run } from './helpers';
import { newProfile } from '../src/meta/profile';
import { exchangeable } from '../src/meta/actions';
import { updateUnlocks } from '../src/meta/run';
import { recordStory } from '../src/meta/story';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { bestiary, loreGroups } from '../src/ui/panels/buildings/library';
import { PLACES } from '../src/ui/panels/buildings/realm';

const BUILD = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, HINT = /Leuchtturm|Lichtwärterin|Nesrin|Kasimir|Turmlicht|Sonnenglas|Handspiegel|Tarik/i;
describe('Wüste ausgeschaltet', () => {
  it('Karte und Freischaltung kennen sie nicht, auch wenn der Spielstand die Bedingung schon erfüllt', () => {
    expect(EXPEDITION_REGIONS).not.toContain('lightsands'); expect(PLACES).not.toContain('lightsands'); expect(REGION_GATE.lightsands).toBeUndefined(); expect(SPECIALS.some((s) => HINT.test(`${s.name} ${s.desc}`))).toBe(false);
    const p = newProfile(); for (const f of LIGHT.gate) recordStory(p, f); updateUnlocks(p, 30); expect(p.story.unlockedRegions).not.toContain('lightsands'); expect(exchangeable(p, 'sunglass')).toBe(false);
  });
  it('es gibt kein Kapitel, keinen Auftrag, keine Belohnung und kein Gespräch dazu', () => {
    usePace(true); expect(CHAPTERS.lightsands).toBeUndefined(); for (const id of ['sands_trail', 'sands_nesrin', 'sands_village', 'sands_colors', 'sands_polishing']) expect(questText(id), id).toBeUndefined();
    const p = newProfile(); for (const f of LIGHT.gate) recordStory(p, f); (p.story.chapters ??= {}).lightsands = { stage: 3, free: 0, have: 0, fails: 0, n: 3, log: [] }; expect(chapterView(p, 'lightsands')).toBeNull(); expect(questFlags(p).filter((f) => f.includes('sands_'))).toEqual([]);
    for (const n of NPCS) for (const t of n.talks) expect(/_sands_/.test(t.id), t.id).toBe(false); usePace(false);
  });
  it('kein Eintrag im Archiv, kein Ziel, kein Gespräch', () => {
    const p = newProfile(), names = /light_keeper|chain_marshal|dune_walker|sand_jackal|glass_beetle|mirror_bearer|lamp_moth|oil_carrier|tomb_guard/; expect(bestiary(p, true).filter((b) => names.test(b.def.id)).map((b) => b.def.id)).toEqual([]); expect(loreGroups(p).some((g) => g.region === 'lightsands' || HINT.test(g.name))).toBe(false);
    expect(GOALS.filter((g) => HINT.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]); for (const n of HUB_NPCS) for (const l of [...n.idle.map((i) => i.text), ...n.talks.flatMap((t) => Object.values(t.steps).map((s) => s.text))]) expect(HINT.test(l), l).toBe(false);
  });
  it('in den anderen Gebieten steht kein Turm und dreht sich kein Licht', () => { for (const regionId of ['hub', 'woods', 'frostcrown'] as const) { const spec = { regionId, seed: 5, difficulty: 'wanderer' as const, buildings: BUILD }, w = new World(spec, generateLevel(spec)); for (let i = 0; i < 90; i++) w.step(); expect(w.state.run.beam, regionId).toBeUndefined(); expect(w.map.tower).toBeUndefined(); expect(w.state.interactables.some((i) => ['crank', 'stand_mirror', 'wind_stone'].includes(i.kind))).toBe(false); } });
  it('im Hof steht weder Tarik noch die Glocke, auch wenn der Spielstand beides schon kennt', () => {
    const { w } = world({ region: 'hub', setup: { story: [...LIGHT.gate, 'links_12', 'boss_light_keeper', BELL_FLAG, 'boss_eclipse_heart'] } }); run(w, 6); expect(w.state.interactables.some((i) => i.data.npc === 'tarik' || i.data.bell)).toBe(false); expect(HINT.test(w.state.run.objective ?? '')).toBe(false);
  });
  it('kein Auftrag, kein Ereignis, kein Fund und keine Zeile führt in die Wüste', () => {
    expect(JOBS.filter((d) => (d.region as string) === 'lightsands' || HINT.test(`${d.title} ${d.text}`)).map((d) => d.id)).toEqual([]); for (const r of ['hub', ...EXPEDITION_REGIONS] as const) for (const l of ARRIVAL[r] ?? []) if (!l.needs) expect(HINT.test(l.text), l.text).toBe(false);
    for (const regionId of EXPEDITION_REGIONS) for (let seed = 1; seed <= 12; seed++) { const m = generateLevel({ regionId, seed, difficulty: 'wanderer', buildings: BUILD }); expect(m.interactables.filter((i) => String(i.data?.event ?? '').startsWith('light_')), `${regionId} ${seed}`).toEqual([]); }
    const rng = new Rng(5), places = [...EXPEDITION_REGIONS.map(sourcesOf), ['market', 'market2'], ['smithy', 'smithy2'], ['doors'], []] as ReturnType<typeof sourcesOf>[]; for (const at of places) for (let i = 0; i < 600; i++) { const it = generateItem(rng, { itemLevel: 40, classId: CLASS_IDS[i % 4]!, min: i % 2 ? 'legendary' : undefined, at }); expect(['lightsands', 'light_keeper'], it.name).not.toContain(findBase(it.baseId)!.from); }
  });
});
