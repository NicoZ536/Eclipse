/** Land im Morgen eingeschaltet: Reihenfolge, Freischaltung, Gespräche, Bewohner, Ziele, Karte und der Weg der Zähler durchs Netz. */
import '../src/film/morning';
import { SCRIPTS } from '../src/film/script';
import { describe, expect, it } from 'vitest';
import { REGION_GATE } from '../src/data/regions';
import { type BossId, DOOR_IDS, EXPEDITION_REGIONS, STORY_BOSSES } from '../src/contracts/ids';
import type { RunState } from '../src/contracts/sim';
import { GOALS } from '../src/data/goals';
import { loreOf } from '../src/data/lore';
import { HUB_NPCS, NPCS, npcById } from '../src/data/npcs';
import { EARLY_REGIONS, earlyFlag, MORNING } from '../src/data/stages';
import { isCore, type TalkDef } from '../src/data/story/types';
import { VISIONS } from '../src/data/story/visions';
import { newProfile } from '../src/meta/profile';
import { earlyOpen } from '../src/meta/early';
import { applyRunResult, canEnter, entryHint, updateUnlocks } from '../src/meta/run';
import { HostLink } from '../src/net/HostLink';
import { morningBrief } from '../src/net/morning';
import { World } from '../src/sim/World';
import { setCover, updateLight } from '../src/sim/world/light';
import { hasNews } from '../src/sim/world/talk';
import { storyOf } from '../src/sim/world/api';
import { bestiary, loreGroups } from '../src/ui/panels/buildings/library';
import { legPoints, marchTo, realmSvg, TALL, WIDE } from '../src/ui/panels/buildings/realm';
import { glyphFor } from '../src/ui/icons/icon';
import { GLYPHS } from '../src/ui/icons/glyphs';
import { arenaWorld, hero as fighter } from './ai.bot';
import { run, setupFor, world } from './helpers';
import { hero, loot, runState } from './meta.helpers';

/** Merker des Bosses, nach dem sich der Weg öffnet */ const LAST = `boss_${REGION_GATE.morningland as string}`;
const STEWARD = 'boss_house_steward', HEART = 'boss_eclipse_heart', reesa = npcById('veyra')!, talkOf = (npc: string, id: string): TalkDef => npcById(npc)!.talks.find((t) => t.id === id)!;
const words = (s: string) => s.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
/** alle Texte, die mit dieser Etappe dazukommen */
const NEW: TalkDef[] = [...NPCS.flatMap((n) => n.talks), ...VISIONS].filter((t) => /morning(?!$)|_morning$|shepherd|_early|brannoc_lantern|vision_sunrise/.test(t.id) && t.id !== 'vision_morning');

describe('Reihenfolge und Freischaltung', () => {
  it('öffnet sich mit dem Boss der Etappe davor', () => {
    const p = newProfile(); for (const b of STORY_BOSSES) p.story.bosses[b] = 'wanderer'; updateUnlocks(p, 40); expect(canEnter(p, 'morningland', 'wanderer')).toBe(false); expect(entryHint(p, 'morningland', 'wanderer')).toContain('Besiege zuerst den Boss');
    p.story.bosses[REGION_GATE.morningland as BossId] = 'wanderer'; expect(updateUnlocks(p, 40).join()).toContain('Das Land im Morgen'); expect(canEnter(p, 'morningland', 'wanderer')).toBe(true); expect(EXPEDITION_REGIONS.at(-1)).toBe('morningland');
  });
  it('Reesa bittet erst nach der Etappe davor darum und nennt Grund, Ziel und Weg; danach nicht mehr', () => {
    const t = talkOf('veyra', 'talk_veyra_morningway'), all = Object.values(t.steps).map((s) => s.text).join(' '); expect(t.needs).toEqual([LAST, HEART]); expect(t.until).toBe(STEWARD); expect(all).toMatch(/Sonne zuerst auf/); expect(all).toMatch(/verhängt alles mit Tüchern/); expect(all).toContain('Wählt am Portal „Das Land im Morgen“');
    const ids = reesa.talks.map((x) => x.id), at = (id: string) => ids.indexOf(id); expect(at('talk_veyra_morningway')).toBeGreaterThan(at('talk_veyra_doors')); expect(at('talk_veyra_morning')).toBeGreaterThan(at('talk_veyra_morningway')); expect(at('talk_veyra_early')).toBeGreaterThan(at('talk_veyra_morning'));
  });
  it('wer alles dazwischen auslässt, hört den Weg trotzdem und bekommt nach dem Sieg jedes Gespräch', () => {
    for (const id of ['veyra', 'ysolde', 'brannoc', 'maera', 'corvin', 'talla']) { const n = npcById(id)!; expect(n.idle.some((l) => l.needs?.join() === [LAST, HEART].join() && l.until === STEWARD && l.text.includes('Land im Morgen')), id).toBe(true); expect(n.talks.some((t) => t.needs?.join() === [HEART, STEWARD].join() && !t.later), id).toBe(true); }
    expect(VISIONS.find((v) => v.id === 'vision_sunrise')!.needs).toEqual([HEART, STEWARD]);
  });
  it('„Am frühen Morgen“ erklärt sie erst beim nächsten Besuch, damit ihr Sonnenaufgang für sich steht', () => {
    const said = reesa.talks.filter((t) => t.id !== 'talk_veyra_early').map((t) => t.id), first = world({ region: 'hub', empty: true, setup: { story: [HEART, STEWARD, ...said.filter((x) => x !== 'talk_veyra_morning')] } }), { w, p } = first; expect(hasNews(w, p.id, 'veyra')).toBe(true); storyOf(w, p.id).add('talk_veyra_morning'); expect(hasNews(w, p.id, 'veyra')).toBe(false);
    const next = world({ region: 'hub', empty: true, setup: { story: [HEART, STEWARD, ...said] } }); expect(hasNews(next.w, next.p.id, 'veyra')).toBe(true); expect(Object.values(talkOf('veyra', 'talk_veyra_early').steps).map((s) => s.text).join(' ')).toContain('„Am frühen Morgen“');
  });
});

describe('Texte', () => {
  it('sind kurz, vollständig beantwortet und tragen eine Stimmung', () => {
    expect(NEW.length).toBeGreaterThanOrEqual(16);
    for (const t of NEW) for (const [k, s] of Object.entries(t.steps)) for (const text of [s.text, ...(s.alt ?? []).map((a) => a[1])]) {
      const at = `${t.id}.${k}`; expect(text.length, at).toBeLessThanOrEqual(240); expect(words(text), at).toBeLessThanOrEqual(50); expect(text, at).not.toMatch(/"|\.\.\.| - |\bfort\b|\bbeide\b/); if (!t.id.startsWith('vision')) expect(s.tone, at).toBeTruthy(); else expect(s.tone, at).toBeUndefined();
      for (const o of s.options) { expect(words(o[0]), at).toBeLessThanOrEqual(9); if (o[0].endsWith('?')) expect(o[1], `${at}: ${o[0]}`).toBeTruthy(); }
    }
    for (const t of NEW) expect(Object.values(t.steps).some(isCore), t.id).toBe(true);
  });
  it('sieben Seiten von Albrecht erzählen der Reihe nach Sommer, Abfahrt, Nachricht und warum es dunkel ist', () => {
    const l = loreOf('morningland'); expect(l.map((x) => x.id)).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `morning_${n}`)); for (const x of l) { expect(words(x.text), x.id).toBeLessThanOrEqual(50); expect(x.text, x.id).toMatch(/Albrecht(, Haushofmeister)?$/); }
    expect(l[0]!.text).toMatch(/Tochter von Fürst Karhaz/); expect(l[2]!.text).toMatch(/Berta, die Köchin/); expect(l[3]!.text).toMatch(/Winterburg.*Fahrt los, das Wetter hält/); expect(l[4]!.text).toMatch(/Linn ist erfroren/); expect(l[5]!.text).toMatch(/alle Läden geschlossen/); expect(l[6]!.text).toMatch(/Mechthild/);
  });
  it('das Bild am Feuer zeigt Linns letzten Sommer; Reesas Hügel erzählt der Film', () => { expect(VISIONS.find((v) => v.id === 'vision_sunrise')!.steps.child!.text).toMatch(/Laterne.*neben ein Blumenbeet/); expect(SCRIPTS.m_close.captions.map((c) => c.text).join(' ')).toMatch(/Mit sieben .*Hügel/); });
});

describe('Wendel', () => {
  it('wer Albrecht als Gast besiegt, bevor sein eigener Weg zu Ende ist, erfährt das Ende nicht: kein Gespräch, kein Bild, kein Wendel, kein früher Morgen', () => {
    const flags = ['boss_hollow_stag', STEWARD, 'boss_cloth_weaver'], open = (needs?: string[]) => (needs ?? []).every((f) => flags.includes(f)); const { w } = world({ region: 'hub', setup: { story: flags } }); run(w, 1.2); expect(w.state.interactables.some((i) => i.data.npc === 'guest_shepherd')).toBe(false);
    for (const n of NPCS) for (const t of [...n.talks, ...n.idle]) if (t.needs?.includes(STEWARD) || t.needs?.includes('talk_veyra_morningway')) expect(open(t.needs), `${n.id}: ${JSON.stringify(t.needs)}`).toBe(false); for (const v of VISIONS) if (v.needs?.includes(STEWARD)) expect(open(v.needs), v.id).toBe(false);
    const q = newProfile(); q.story.bosses = { hollow_stag: 'wanderer', house_steward: 'wanderer' }; updateUnlocks(q, 12); expect(q.story.unlockedRegions).not.toContain('morningland'); expect(earlyOpen(q, 'woods')).toBe(false);
  });
  it('zieht nach dem Sieg über Albrecht ein, frei stehend, neben allen Geretteten', () => {
    const none = world({ region: 'hub', setup: { story: [HEART] } }); run(none.w, 1); expect(none.w.state.interactables.some((i) => i.data.npc === 'guest_shepherd')).toBe(false);
    const { w } = world({ region: 'hub', setup: { story: [HEART, STEWARD, 'talk_guest_lodge', ...DOOR_IDS.map((d) => `door_${d}`)] } }); run(w, 1.2); const me = w.state.interactables.filter((i) => i.data.npc === 'guest_shepherd'); expect(me).toHaveLength(1); expect(me[0]!.data.news).toHaveLength(1); expect(me[0]!.prompt).toBe('Mit Wendel sprechen');
    for (const b of w.state.interactables) if (b !== me[0]) expect(Math.hypot(me[0]!.x - b.x, me[0]!.z - b.z), `${b.kind} ${b.data.npc ?? b.data.building ?? ''}`).toBeGreaterThan(2.5); const c = w.map.rooms[0]!; expect(Math.hypot(me[0]!.x - c.x, me[0]!.z - c.z)).toBeGreaterThan(4);
  });
  it('erzählt je Besuch eines und sucht die Morgenaufgaben aus, sobald Reesa davon gesprochen hat', () => {
    const t = npcById('guest_shepherd')!.talks; expect(t.map((x) => x.id)).toEqual(['talk_guest_shepherd', 'talk_shepherd_fog', 'talk_shepherd_saw', 'talk_shepherd_early', 'talk_shepherd_all']); expect(t[1]!.later).toBe('talk_guest_shepherd'); expect(t[2]!.later).toBe('talk_shepherd_fog'); expect(t[3]!.needs).toContain('talk_veyra_early'); expect(t[4]!.needs).toEqual(expect.arrayContaining(EARLY_REGIONS.map(earlyFlag)));
    expect(HUB_NPCS.map((n) => n.id)).not.toContain('guest_shepherd');
  });
});

describe('Ziele und Zähler', () => {
  it('neun Ziele mit den Beträgen aus MORNING', () => { const l = GOALS.filter((g) => g.id.startsWith('g_morning_')); expect(l).toHaveLength(9); expect(l.map((g) => g.reward).sort()).toEqual(Object.values(MORNING.goals).sort()); for (const g of l) expect(GLYPHS[g.icon] ?? glyphFor(g.icon), g.id).toBeTruthy(); });
  it('ein Lauf zählt Ruhende, geöffnete Plätze und die Morgenaufgabe seines Gebiets', () => {
    const { p, c } = hero(), at = (id: string) => GOALS.find((g) => g.id === id)!.progress(p, c), end = (o: Parameters<typeof runState>[0], x: Partial<RunState>) => applyRunResult(p, c, { ...runState(o), ...x }, loot(), false);
    end({ region: 'morningland' }, { rested: 40, opened: 12, bright: true }); expect([at('g_morning_rested'), at('g_morning_bright'), p.story.flags.n_opened]).toEqual([40, 1, 12]); expect(at('g_morning_early')).toBe(0);
    end({ region: 'woods' }, { rested: 25, bright: true, early: { task: 'rest', need: 20, done: 25, complete: true } }); expect([at('g_morning_rested'), at('g_morning_bright'), at('g_morning_early'), at('g_morning_early_all')]).toEqual([65, 1, 1, 1]);
    end({ region: 'woods' }, { early: { task: 'open', need: 9, done: 3, complete: false } }); end({ region: 'woods' }, { early: { task: 'open', need: 9, done: 9, complete: true } }); expect([at('g_morning_early'), at('g_morning_early_all')]).toEqual([2, 1]); expect(p.story.flags[earlyFlag('woods')]).toBe(1);
    for (const r of EARLY_REGIONS.slice(1)) end({ region: r }, { early: { task: 'race', need: 1, done: 1, complete: true } }); expect(at('g_morning_early_all')).toBe(5); expect(p.story.goals).toContain('g_morning_early_all');
  });
  it('„alles hell“ gilt, sobald alles außerhalb der Arena offen ist, und bleibt', () => {
    const w = arenaWorld({ region: 'morningland', seed: 4, r: 17 }); fighter(w, 'guardian', 20); w.state.interactables = []; const add = (x: number, arena?: boolean) => w.addInteractable({ kind: 'sun_cloth', x, z: 40, rot: 0, radius: 0.9, state: 0, prompt: 'auf', hold: 0.8, roomId: 0, data: arena ? { arena } : {} }), a = add(36), b = add(44), c = add(40, true);
    const tick = () => { for (let i = 0; i < 30; i++) { w.state.tick++; updateLight(w, 1 / 60); } }; tick(); expect(w.state.run.bright).toBeUndefined(); setCover(w, a, true); setCover(w, c, true); tick(); expect(w.state.run.bright).toBeUndefined(); setCover(w, c, false); setCover(w, b, true); tick(); expect(w.state.run.bright).toBe(true); setCover(w, a, false); tick(); expect(w.state.run.bright).toBe(true);
  });
  it('kommen geprüft und begrenzt durch die Leitung', () => {
    const w = new World({ regionId: 'woods', seed: 3, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }), link = new HostLink(w, 1, setupFor('guardian')); expect(Object.keys(link.result().run)).not.toEqual(expect.arrayContaining(['rested']));
    Object.assign(w.state.run, { sun: 0.6, opened: 7, rested: 21, bright: true, early: { task: 'open', need: 6, done: 7, complete: true } }); const r = link.result().run; expect(r).toMatchObject({ sun: 0.6, opened: 7, rested: 21, bright: true, early: { task: 'open', need: 6, done: 7, complete: true } }); expect(r.early).not.toBe(w.state.run.early);
    expect(morningBrief({ sun: 9, opened: 1e9, rested: -4, bright: 'ja' as never, early: { task: 'gold' as never, need: 1, done: 1, complete: true } })).toEqual({ sun: 1, opened: 2000 }); expect(morningBrief({ sun: NaN, opened: NaN, rested: 3.7, early: { task: 'race', need: Infinity, done: 2, complete: 1 as never } })).toEqual({ rested: 3, early: { task: 'race', need: 0, done: 2, complete: false } });
  });
});

describe('Karte und Archiv', () => {
  it('liegt am rechten Rand, und der Weg zweigt an der Zitadelle ab', () => {
    expect(marchTo('morningland')).toEqual(['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'morningland']);
    for (const l of [WIDE, TALL]) { const at = l.places.morningland, leg = legPoints(l, 'morningland'), c = l.places.citadel; for (const r of EXPEDITION_REGIONS) if (r !== 'morningland' && l === WIDE) expect(at.x, r).toBeGreaterThan(l.places[r].x); expect(Math.hypot(leg[0]![0] - c.x, leg[0]![1] - c.y)).toBeLessThan(85); for (const [x, y] of leg) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(l.w); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(l.h); } expect(realmSvg(l, EXPEDITION_REGIONS)).not.toMatch(/NaN|undefined/); }
  });
  it('Gegner, Bosse und Aufzeichnungen stehen im Archiv, bekannt erst nach dem Betreten', () => {
    const p = newProfile(), here = () => bestiary(p, true).filter((b) => b.regions.includes('morningland')); expect(here()).toEqual([]); p.story.bosses.eclipse_heart = 'wanderer'; expect(here().map((b) => b.def.id)).toEqual(expect.arrayContaining(['veil_walker', 'scarecrow', 'cloth_weaver', 'house_steward'])); expect(here().filter((b) => b.def.boss).every((b) => !b.known)).toBe(true); p.story.unlockedRegions.push('morningland'); p.story.bosses.house_steward = 'wanderer'; expect(here().find((b) => b.def.id === 'veil_walker')!.known).toBe(true); expect(here().find((b) => b.def.id === 'house_steward')!.known).toBe(true);
    p.story.lore = ['morning_1']; const g = loreGroups(p).find((x) => x.region === 'morningland')!; expect([g.name, g.found.length, g.total]).toEqual(['Das Land im Morgen', 1, 7]);
  });
  it('Rohstoff, Zustände und Dinge zum Öffnen haben eigene Zeichen', () => { const l = ['dawnamber', 'daylit', 'sunstruck', 'shaded', 'sun_cloth', 'sun_shutter']; expect(new Set(l.map((id) => GLYPHS[id])).size).toBe(l.length); for (const id of l) expect(GLYPHS[id], id).toBeTruthy(); });
});
