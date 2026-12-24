/** Veröffentlichungsprobe Etappe 1: Vier Spielstände, wie sie Spieler mitbringen. Wer wird wann zur Frostkrone geschickt, und taucht etwas aus den Etappen 2 bis 8 auf? */
import { beforeAll, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { import.meta.env.VITE_ETAPPEN = '1'; });
import { run, spec } from './helpers';
import { passage } from './meta.passage';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import type { ProfileSave } from '../src/contracts/meta';
import { ITEM_BASES } from '../src/data/items';
import { usePace } from '../src/data/pace';
import { canEnter } from '../src/meta/run';
import { importText, seal } from '../src/meta/saving/envelope';
import { stampFormat } from '../src/meta/saving/format';
import { buildSetup } from '../src/meta/setup';
import { marketOffers } from '../src/meta/actions';
import { newCharacter, newProfile } from '../src/meta/profile';
import { knownRegions, specialShown } from '../src/meta/aside';
import { goalList } from '../src/meta/goals';
import { nextSteps } from '../src/meta/next';
import { learnables } from '../src/meta/progress';
import { bestiary, loreGroups } from '../src/ui/panels/buildings/library';
import { PLACES, realmSvg, WIDE } from '../src/ui/panels/buildings/realm';
import { World } from '../src/sim/World';
import { storyOf } from '../src/sim/world/api';
import { openTalk } from '../src/sim/world/talk';
import { generateLevel } from '../src/sim/world/generator';

usePace(true); beforeAll(() => { usePace(true); });
const today = (p: ProfileSave) => { const raw = JSON.parse(JSON.stringify(stampFormat(p))) as any; for (const r of ['wintersilver', 'sunglass', 'seaamber', 'bellbrass', 'dawnamber']) delete raw.resources[r]; raw.story.unlockedRegions = raw.story.unlockedRegions.filter((r: string) => r !== 'frostcrown'); delete raw.story.later; for (const f in raw.story.flags) if (/^told_build_/.test(f)) delete raw.story.flags[f]; return importText(seal(raw, 1, 'x', 1)).profile; };
/** Besuch in der Zuflucht: führt jedes Gespräch mit Reesa, zu dem der Wegweiser schickt, und nennt sie samt dem Ziel danach */
function visit(p: ProfileSave) {
  const c = p.characters.find((x) => x.id === p.activeCharacter)!, s = { ...spec('hub'), buildings: { ...p.hub.buildings } }, w = new World(s, generateLevel(s)), a = w.addPlayer(buildSetup(p, c)), told: string[] = []; for (const b of Object.keys(p.hub.buildings)) storyOf(w, a.id).add(`told_build_${b}`); run(w, 1);
  for (let i = 0; i < 40 && w.state.run.objective === 'Sprecht mit Reesa am Portal'; i++) { w.drain(); openTalk(w, a.id, 'veyra'); const e = w.drain().find((x) => x.type === 'dialog'), id = e?.type === 'dialog' ? e.dialog.id.replace(/_\d+$/, '') : '?'; w.mem.dialogLines = {}; told.push(id); storyOf(w, a.id).add(id); p.story.flags[id] = 1; run(w, 1); } return { told, goal: w.state.run.objective };
}
let finished: ProfileSave | undefined; /** Alle Kapitel wirklich gespielt; der Durchgang dauert, darum nur einmal */ const done = (): ProfileSave => { const p = structuredClone(finished ??= passage({ cls: 'guardian', seed: 1 }).p); p.story.flags.prolog_done = 1; for (const b in p.story.bosses) p.story.flags[`boss_${b}`] = 1; return p; };
const boss5 = (p: ProfileSave) => !!p.story.bosses.eclipse_heart;
describe('Mit genau Etappe 1', () => {
  it('ein neues Spiel erfährt nichts von der Frostkrone', () => { const p = newProfile(), c = newCharacter('Neu', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; p.story.flags.prolog_done = 1; const v = visit(p); expect(v.told.join()).not.toMatch(/frost/); expect(v.goal).not.toMatch(/Frost/); expect(canEnter(p, 'frostcrown', 'wanderer')).toBe(false); });
  it('mitten in Kapitel 3 ebenso wenig', () => { const { p } = passage({ cls: 'arcanist', seed: 3, until: (_p, n) => n.region === 'sanctum' && n.step === 'story' }), q = today(p); expect(boss5(q)).toBe(false); expect(q.story.unlockedRegions).toContain('sanctum'); const v = visit(q); expect(v.told.join()).not.toMatch(/frost/); expect(v.goal).not.toMatch(/Frost/); expect(canEnter(q, 'frostcrown', 'wanderer')).toBe(false); });
  it('wer die fünf Kapitel gerade beendet hat, hört erst das Ende, dann Reesas Bitte und wird hingeschickt', () => {
    const q = today(done()); expect(boss5(q)).toBe(true); const v = visit(q); expect(v.told.indexOf('talk_veyra_frostway')).toBeGreaterThan(v.told.indexOf('talk_veyra_after_heart')); expect(v.told).toContain('talk_veyra_after_heart'); expect(v.goal).toBe('Geht durch das Portal in die Frostkrone'); expect(canEnter(q, 'frostcrown', 'wanderer')).toBe(true);
  });
  it('wer schon im Endspiel ist und alles gehört hat, bekommt genau die Bitte', () => {
    const p = done(); p.characters[0]!.level = 30; for (const b of Object.keys(p.story.bosses)) (p.story.bosses as Record<string, string>)[b] = 'eclipse'; while (visit(p).told.length); delete p.story.flags.talk_veyra_frostway; const q = today(p); for (const k of Object.keys(q.story.flags)) expect(k).not.toMatch(/frost/);
    const v = visit(q); expect(v.told).toEqual(['talk_veyra_frostway']); expect(v.goal).toBe('Geht durch das Portal in die Frostkrone'); expect(visit(q).told).toEqual([]);
    q.story.bosses.frost_nurse = 'wanderer'; q.story.flags.boss_frost_nurse = 1; const after = visit(q); expect(after.told).toEqual(['talk_veyra_frost']); expect(after.goal).toBe('Geht durch das Portal und besiegt die Bosse noch einmal');
  });
  it('Karte, Archiv, Handbuch und Ziele nennen die Frostkrone erst nach dem Herz der Eclipse oder wenn man als Gast dort war', () => {
    const p = newProfile(), c = newCharacter('Neu', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; const seen = () => [knownRegions(p).includes('frostcrown'), specialShown(p, c, 'sp_lantern'), bestiary(p, true).some((b) => b.regions.includes('frostcrown')), loreGroups(p).some((g) => g.region === 'frostcrown'), goalList(p, c).some((g) => g.id === 'g_nurse')];
    expect(seen()).toEqual([false, false, false, false, false]); p.story.bosses.eclipse_heart = 'wanderer'; expect(seen()).toEqual([true, true, true, true, true]); p.story.bosses = { frost_nurse: 'wanderer' }; expect(seen()).toEqual([true, true, true, true, true]);
    // auch der Ausblick nach einem Lauf, der sonst jedem ab Level 20 Edda nannte
    c.level = 26; c.unlockedAbilities = learnables(c).map((l) => l.id).filter((id) => id !== 'sp_lantern'); p.story.bosses = {}; expect(JSON.stringify(nextSteps(p, c))).not.toMatch(/Laterne|Edda/); p.story.bosses = { eclipse_heart: 'wanderer' }; expect(JSON.stringify(nextSteps(p, c))).toMatch(/Laterne/);
    expect(realmSvg(WIDE, ['woods'], PLACES.filter((r) => r !== 'frostcrown')).length).toBeLessThan(realmSvg(WIDE, ['woods']).length);
  });
  it('Läden und Beute zeigen nichts aus späteren Etappen', () => {
    const later = new Set(ITEM_BASES.filter((b) => b.from && /^(doors|lightsands|light_keeper|mistsea|fleet_captain|morningland|house_steward|skychain|undercity|councilman)$/.test(b.from)).map((b) => b.id)); expect(later.size).toBeGreaterThan(50); expect(EXPEDITION_REGIONS).toEqual(['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown']);
    const p = done(), q = today(p), c = q.characters[0]!; c.level = 30; for (const b in q.hub.buildings) q.hub.buildings[b as 'smithy'] = 3; for (let i = 0; i < 80; i++) { q.hub.market.seed = i + 1; for (const o of marketOffers(q, c)) expect(later.has(o.item.baseId), o.item.name).toBe(false); }
    for (const x of p.characters[0]!.inventory) expect(later.has(x.baseId)).toBe(false);
  });
});
