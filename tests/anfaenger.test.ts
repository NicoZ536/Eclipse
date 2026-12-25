/** Vorschläge aus dem Anfängertest (docs/befunde/anfaenger-kapitel1.md): Ausbauziel, Abwechslung, Wellen mit Ort, Zeichen am Archiv. */
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spec, world } from './helpers';
import { BUILDING_IDS, type RegionId } from '../src/contracts/ids';
import type { ProfileSave } from '../src/contracts/meta';
import type { QuestSpec } from '../src/contracts/sim';
import { CHAPTERS, questText } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { SEAL_OF } from '../src/data/quests/seals';
import { buildFlag, toldFlag } from '../src/data/story/types';
import { upgradeBuilding } from '../src/meta/actions';
import { chapterView } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult } from '../src/meta/run';
import { buildSetup } from '../src/meta/setup';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { storyOf } from '../src/sim/world/api';
import { use } from '../src/sim/world/interactables';
import { BUILD_GOAL } from '../src/sim/world/hub';
import { NPCS } from '../src/data/npcs';
import { unfoldBy } from '../src/ui/panels/stations/unfold';
import { newsAt } from '../src/ui/hud/logic';

beforeAll(() => usePace(true)); afterAll(() => usePace());
const hero = () => { const p = newProfile(), c = newCharacter('Test', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; return { p, c }; };
/** Zuflucht, in der alle Gespräche geführt sind; Geschichts-Flags landen wie in der App im Spielstand */
function home(p: ProfileSave, c = p.characters[0]!) {
  for (const n of Object.values(NPCS)) for (const t of n.talks) p.story.flags[t.id] = 1;
  const w = new World({ ...spec('hub'), buildings: { ...p.hub.buildings } }, generateLevel({ ...spec('hub'), buildings: { ...p.hub.buildings } })), a = w.addPlayer(buildSetup(p, c));
  const pass = (sec: number) => { for (let i = 0; i < sec * 30; i++) { w.step(1 / 30); for (const e of w.drain()) if (e.type === 'story') { p.story.flags[e.flag] = 1; a.setup = buildSetup(p, c); } } return w.state.run.objective; };
  const door = (id: string) => w.state.interactables.find((i) => i.kind === 'building' && i.data.building === id)!, enter = (id: string) => { const i = door(id); a.x = i.x; a.z = i.z; use(w, i, a); };
  return { w, a, pass, door, enter };
}
const rich = (p: ProfileSave) => { for (const r in p.resources) p.resources[r as keyof typeof p.resources] = 9999; };

describe('Ausbauziel in der Zuflucht', () => {
  it('kommt erst, wenn es für den Ausbau reicht, und führt zur Tür', () => {
    const { p } = hero(); expect(home(p).pass(2)).not.toMatch(/Baut/);
    p.resources.gold = 50000; p.resources.moonwood = 1; expect(home(p).pass(2)).not.toMatch(/Baut/); rich(p);
    const h = home(p), d = h.door('smithy'); expect(h.pass(2)).toBe('Baut bei Brannoc die Schmiede aus'); expect(h.w.state.run.goal).toEqual({ x: d.x, z: d.z });
  });
  it('bleibt den Besuch über stehen, endet mit dem Betreten und kommt nie wieder', () => {
    const { p } = hero(); rich(p); const h = home(p); expect(h.pass(20)).toMatch(/Schmiede/); expect(p.story.flags[toldFlag('smithy')]).toBe(1); h.enter('smithy'); expect(h.pass(20)).toMatch(/Portal/); // höchstens ein Hinweis je Besuch
    const seen: string[] = []; for (let i = 0; i < 8; i++) seen.push(home(p).pass(8)); expect(seen.filter((s) => /Baut/.test(s))).toEqual(BUILD_GOAL.slice(1).map((g) => g[1])); expect(seen.slice(5).join()).not.toMatch(/Baut/);
  });
  it('nennt jedes Gebäude und schweigt, sobald es gebaut oder das Gold ausgegeben ist', () => {
    expect(BUILD_GOAL.map((g) => g[0]).sort()).toEqual([...BUILDING_IDS].sort()); const { p, c } = hero(); rich(p); expect(upgradeBuilding('smithy')(p, c).ok).toBe(true); expect(buildSetup(p, c).story).not.toContain(buildFlag('smithy')); expect(home(p).pass(2)).toMatch(/Trainingsplatz/);
    const h = home(p); h.pass(1); p.resources.gold = 0; h.a.setup = buildSetup(p, c); expect(h.pass(1)).not.toMatch(/Baut/);
  });
  it('schweigt zu mehreren', () => { const { p } = hero(); rich(p); const h = home(p); h.w.addPlayer(buildSetup(p, p.characters[0]!)); expect(h.pass(3)).not.toMatch(/Baut/); });
});

describe('Zeichen über dem Archiv', () => {
  it('steht, bis man dort war, und kommt bei der nächsten Fähigkeit wieder', () => {
    const { p, c } = hero(); rich(p); const news = (h: ReturnType<typeof home>) => { h.pass(1); return h.door('archive').data.news as number[]; }; expect(news(home(p))).toEqual([]);
    c.level = 2; const h = home(p); expect(news(h)).toEqual([h.a.id]); expect(newsAt(h.door('archive'), h.w.state.interactables, { x: 0, z: 0 }, h.a.id, null)).toBe(true); h.enter('archive'); expect(news(h)).toEqual([]); expect(news(home(p))).toEqual([]);
    c.level = 5; expect(news(home(p))).toHaveLength(1); p.resources.gold = 0; expect(news(home(p))).toEqual([]); // ohne Gold gibt es dort nichts zu tun
  });
  it('gilt für jeden Wanderer einer Welt einzeln', () => {
    const { p, c } = hero(), d = newCharacter('Zwei', 'guardian'); rich(p); p.characters.push(d); c.level = d.level = 2; const h = home(p, c); h.pass(1); h.enter('archive'); h.pass(1);
    expect(buildSetup(p, c).story!.some((f) => f.startsWith('learn_'))).toBe(false); expect(buildSetup(p, d).story!.some((f) => f.startsWith('learn_'))).toBe(true); for (const f of buildSetup(p, d).story!) expect(f).toMatch(/^[\w-]{1,48}$/);
  });
});

describe('Auswahl der Aufträge', () => {
  const regions = Object.keys(CHAPTERS) as RegionId[];
  function play(r: RegionId) {
    const { p, c } = hero(), kinds: string[] = []; p.story.unlockedRegions = [...new Set([...p.story.unlockedRegions, r])].filter((x) => (x as string) !== 'doors'); if ((r as string) === 'doors') { p.story.bosses.frost_nurse = 'wanderer'; p.story.chapters ??= {}; }
    for (let i = 0; i < 40; i++) {
      const v = chapterView(p, r)!; if (v.done) break; const again = chapterView(structuredClone(p), r)!; expect(JSON.stringify(again.offers)).toBe(JSON.stringify(v.offers));
      const q: QuestSpec = v.offers[0]!.spec, next = questText(v.step!.id)!.kind; if (!v.step!.due) expect(q.kind, `${r} ${i}: Art des Hauptauftrags steht vorn`).not.toBe(next); kinds.push(q.kind);
      applyRunResult(p, c, { regionId: r, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1], secrets: 0, bossDown: q.kind === 'boss', quest: { ...q, need: 3, done: 3, complete: true, marks: [], what: '' } } as never, { xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 } as never, true);
      if (q.step === 'boss') break;
    }
    return kinds;
  }
  it.each(regions)('%s: wer immer das Erste nimmt, spielt abwechslungsreich', (r) => {
    const k = play(r); expect(k.at(-1)).toBe(CHAPTERS[r]!.boss.kind); for (let i = 1; i < k.length; i++) expect(k[i], k.join(' ')).not.toBe(k[i - 1]);
    for (let i = 0; i + 5 <= k.length; i++) for (const x of new Set(k)) if (x !== 'door' /* jede Tür hat eigene Regel, eigenen Wärter und eigene Abläufe; dazwischen liegt immer etwas anderes */) expect(k.slice(i, i + 5).filter((y) => y === x).length, `${x} zu oft: ${k.join(' ')}`).toBeLessThanOrEqual(2);
  });
});

describe('Wellen am Siegel', () => {
  const seals = Object.values(CHAPTERS).flatMap((c) => [...c!.stages.map((s) => s.story), ...c!.pool]).filter((q) => q.kind === 'seals');
  it('kennt für jeden Siegelauftrag einen Namen', () => { for (const q of seals) expect(SEAL_OF[q.id], q.id).toMatch(/^(des|der) # [A-ZÄÖÜ]/); expect(Object.keys(SEAL_OF).sort()).toEqual(seals.map((q) => q.id).sort()); });
  it('nennt in der Auftragszeile, das wievielte Siegel gerade bewacht wird', () => {
    const q = seals.find((x) => x.id === 'woods_roots')!, s = { ...spec('woods', 5), quest: { id: q.id, kind: 'seals', step: 'free', stage: 0, level: 1, site: q.sites[0]!, beats: ['guard', 'guard', 'guard'] /* Abläufe führen ihre eigene Zeile */ } } as Parameters<typeof generateLevel>[0], m = generateLevel(s), w = new World(s, m), a = w.addPlayer(world().p.setup!);
    const seen = new Set<string>(); storyOf(w, a.id);
    for (const r of m.rooms.filter((x) => x.tags.some((t) => /^mark/.test(t)))) {
      a.x = r.x; a.z = r.z; for (let i = 0; i < 1800 && !w.state.run.cleared.includes(r.id); i++) { a.hp = a.stats.maxHp; w.step(1 / 30); w.drain(); if (/Welle/.test(w.state.run.objective)) seen.add(w.state.run.objective); if (i % 30 === 29) for (const e of w.state.actors) if (e.team === 'foes' && !e.dead) w.damage(null, e, { amount: 1e9, flat: true, element: 'physical' }); }
    }
    expect([...seen].slice(0, 4)).toEqual(['Wächter der ersten Wurzel: Welle 1 von 2', 'Wächter der ersten Wurzel: Welle 2 von 2', 'Wächter der zweiten Wurzel: Welle 1 von 3', 'Wächter der zweiten Wurzel: Welle 2 von 3']); expect([...seen].at(-1)).toMatch(/^Wächter der dritten Wurzel/);
  });
});

describe('Auftrag am Portal im Hochformat', () => {
  it('blendet den Grund nirgends aus; auf kurzen Schirmen weicht der Ablauf', () => {
    const css = ['portal', 'chapters'].map((f) => readFileSync(new URL(`../src/ui/styles/${f}.css`, import.meta.url), 'utf8')).join('\n'), hidden = [...css.matchAll(/([^{}]+)\{[^{}]*display:none[^{}]*\}/g)].map((m) => m[1]!);
    expect(hidden.filter((s) => s.includes('.rq-why'))).toEqual([]); expect(hidden.some((s) => s.includes('.rq-how'))).toBe(true);
  });
  it('rollt die gewählte Karte ganz ins Blatt', () => {
    const read = { top: 100, bottom: 300 }; expect(unfoldBy(read, { top: 120, bottom: 220 }, true)).toBe(0); expect(unfoldBy(read, { top: 220, bottom: 340 }, false)).toBe(40); expect(unfoldBy(read, { top: 220, bottom: 340 }, true)).toBe(68);
    expect(unfoldBy(read, { top: 60, bottom: 180 }, true)).toBe(-40); expect(unfoldBy(read, { top: 130, bottom: 400 }, true)).toBe(30); // zu hoch: Der Anfang bleibt lesbar
  });
});
