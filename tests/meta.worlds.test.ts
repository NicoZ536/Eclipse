/** Jedes neue Spiel ist ein eigener Spielstand. Alte Stände bleiben, wie sie sind. */
import { KNOWN_42 } from '../src/meta/saving/shelf';
import { describe, expect, it } from 'vitest';
import { hero, item, loot, runState } from './meta.helpers';
import { CLASS_IDS } from '../src/contracts/ids';
import { PLAIN_SAVE, WORLDS_SAVE, type OpenRun, type ProfileSave } from '../src/contracts/meta';
import { goalList } from '../src/meta/goals';
import { bookRun } from '../src/meta/booking';
import { worldFor } from '../src/meta/common';
import { newCharacter, newProfile } from '../src/meta/profile';
import { PROLOG_REST, completeProlog, prologState, seasoned } from '../src/meta/prolog';
import { briefOf, contentSum, setbacks } from '../src/meta/saving/compare';
import { carryGear } from '../src/meta/saving/gear';
import { checksum, exportText, importText, open, seal } from '../src/meta/saving/envelope';
import { repairProfile } from '../src/meta/saving/repair';
import { buildSetup } from '../src/meta/setup';
import { activate, removeCharacter, sharers, startWorld } from '../src/meta/worlds';
import { heroOf } from '../server/rooms/hero';
import { usePace } from '../src/data/pace';
usePace(false); // prüft die bisherige Stellung, auch wenn CHAPTERS_LIVE an ist

/** Stand der früheren Fassung: `n` Charaktere teilen sich alles */
function old(n: number): ProfileSave {
  const { p } = hero({ hub: 2 }); p.characters = CLASS_IDS.slice(0, n).map((c, i) => { const x = newCharacter(`Alt${i}`, c); x.level = 5 + i; x.attributePoints = (4 + i) * 3; x.talentPoints = 4 + i; x.stats.runs = 3; x.playTime = 900 * (i + 1); x.inventory.push(item({ rarity: 'rare' })); return x; });
  p.activeCharacter = p.characters.at(-1)!.id; Object.assign(p.resources, { gold: 777, shards: 5 }); p.hub.sanctuary = {}; Object.assign(p.story, { flags: { prolog_done: 1, n_secrets: 3 }, lore: ['veyra_1'], bosses: { hollow_stag: 'wanderer' }, unlockedRegions: ['woods', 'valtheris'], goals: ['g_first_run'] }); return p;
}
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T, load = (p: ProfileSave) => importText(seal(p, 1, 'x', 1)).profile;
/** Kennung, wie sie die Fassung vor den Welten bildete; sie liegt in den Merkzetteln aller Geräte */
function formerSum(p: ProfileSave): string {
  const sorted = (v: any): any => { if (Array.isArray(v)) return v.map(sorted); if (!v || typeof v !== 'object') return v; const o: any = {}; for (const k of Object.keys(v).sort()) if (v[k] !== undefined) o[k] = sorted(v[k]); return o; };
  const { updatedAt: _u, settings: _s, activeCharacter: _a, openRun: _r, ...rest } = p; return checksum(JSON.stringify(sorted({ ...rest, resources: Object.fromEntries(Object.entries(p.resources).filter(([r]) => (KNOWN_42.resources as readonly string[]).includes(r))) /* mehr Rohstoffe gab es damals nicht */, characters: p.characters.map((c) => ({ ...c, playTime: 0 })) })));
}
const run = (p: ProfileSave): OpenRun => ({ id: 'lauf', characterId: p.characters[0]!.id, savedAt: 1, phase: 'active', regionId: 'woods', difficulty: 'wanderer', seed: 1, time: 60, cleared: [1], secrets: 0, loot: loot({ xp: 50, resources: { gold: 100 } }) });
/** Neues Spiel im selben Konto */
const fresh = (p: ProfileSave, name = 'Neu', cls = 'shade' as const) => { const c = newCharacter(name, cls); startWorld(p, c); activate(p, c.id); return c; };

describe('Alte Stände', () => {
  it.each([1, 2, 4])('mit %i Charakteren bleiben Zeichen für Zeichen gleich und teilen sich weiter alles', (n) => {
    for (const extra of [{}, { openRun: true }, { rest: true }] as { openRun?: true; rest?: true }[]) {
      const p = old(n); if (extra.openRun) p.openRun = run(p); if (extra.rest) { p.story.flags = { [PROLOG_REST]: 2, film_seen: 1 }; }
      const text = JSON.stringify(p), back = load(p); expect(back).toEqual(JSON.parse(text)); expect(back.version).toBe(PLAIN_SAVE); expect(contentSum(back)).toBe(formerSum(p)); expect(contentSum(JSON.parse(text))).toBe(formerSum(p)); expect('worlds' in back || 'world' in back).toBe(false);
      for (const c of back.characters) { activate(back, c.id); expect(back.resources.gold).toBe(777); expect(sharers(back, c)).toHaveLength(n - 1); } activate(back, p.activeCharacter); expect(json(back)).toEqual(JSON.parse(text));
    }
  });
  it('ein neues Spiel nimmt ihnen nichts, und zurück ist alles wieder da', () => {
    const p = old(4), was = json(p), c = fresh(p); expect(p.version).toBe(WORLDS_SAVE); expect(p.resources.gold).toBe(0); expect(p.hub.buildings.smithy).toBe(0); expect(p.story).toMatchObject({ lore: [], bosses: {}, goals: [], unlockedRegions: ['woods'], unlockedDifficulties: ['wanderer'] }); expect(sharers(p, c)).toEqual([]); expect(p.settings).toEqual(was.settings);
    const q = load(p); expect(q.activeCharacter).toBe(c.id); activate(q, was.activeCharacter); expect([q.resources, q.hub, q.story, q.characters.slice(0, 4)]).toEqual([was.resources, was.hub, was.story, was.characters]); removeCharacter(q, c.id); expect(q).toEqual(was);
  });
  it('eine verlassene Zuflucht ohne Charakter bleibt aufgehoben, das neue Spiel beginnt trotzdem von vorn', () => { const p = old(1); p.characters = []; p.activeCharacter = null; const c = fresh(p); expect(p.resources.gold).toBe(0); const q = load(p); expect(Object.values(q.worlds!).map((w) => w.resources.gold)).toEqual([777]); removeCharacter(q, c.id); expect(load(q).worlds).toEqual(q.worlds); });
  it('der erste Charakter eines leeren Kontos braucht keinen neuen Aufbau', () => { const p = newProfile(); fresh(p); expect([p.version, p.worlds, p.world, p.characters[0]!.world]).toEqual([PLAIN_SAVE, undefined, undefined, undefined]); expect(prologState(p)).toBe('new'); });
});

describe('Trennung', () => {
  const two = () => { const p = old(2), a = p.characters[0]!, c = fresh(p); return { p, a, c }; };
  it('Anfang, Ziele, Werte und Freischaltungen gelten je Welt', () => {
    const { p, a, c } = two(); expect(seasoned(p)).toBe(false); expect(prologState(p)).toBe('new'); expect(goalList(p, c).filter((g) => g.progress > 1 || g.done)).toEqual([]); completeProlog(p, c); expect(p.resources.gold).toBe(180);
    worldFor(p, a).hub.sanctuary = { potions: 1 }; expect(buildSetup(p, c).story).not.toContain('n_secrets'); const h = heroOf(p, a.id, 1), k = heroOf(p, c.id, 1); if (typeof h === 'string' || typeof k === 'string') throw new Error(); expect(h.base.regions).toEqual(['woods', 'valtheris']); expect(k.base.regions).toEqual(['woods']); expect([h.base.buildings.smithy, k.base.buildings.smithy]).toEqual([2, 0]);
    activate(p, a.id); expect(prologState(p)).toBe('none'); expect(p.resources.gold).toBe(777);
  });
  it('eine Abrechnung landet in der Welt ihres Charakters, auch wenn ein anderer aktiv ist', () => {
    const { p, a, c } = two(), other = json(p.resources), story = json(p.story), s = bookRun(p, a, { phase: 'victory', run: runState({ cleared: 9 }), loot: loot({ xp: 100, resources: { gold: 100 }, items: [item()] }), story: ['veyra_2'], party: undefined } as any);
    expect(s.victory).toBe(true); expect(p.activeCharacter).toBe(c.id); expect(p.resources).toEqual(other); expect(p.story).toEqual(story); expect(worldFor(p, a).resources.gold).toBeGreaterThan(870); expect(worldFor(p, a).story.flags.veyra_2).toBe(1); expect(a.stats.runs).toBe(4); expect(c.stats.runs).toBe(0);
  });
  it('der gewählte Charakter ändert die Kennung des Inhalts nicht, jede Welt zählt aber mit', () => {
    const { p, a, c } = two(), sum = contentSum(p), text = json(p); activate(p, a.id); expect(contentSum(p)).toBe(sum); expect(contentSum(json(p))).toBe(sum); expect(contentSum(load(text))).toBe(sum); c.playedAt = 5; expect(contentSum(p)).toBe(sum); worldFor(p, c).resources.gold = 1; expect(contentSum(p)).not.toBe(sum); expect(briefOf(p, { rev: 1, savedAt: 1, device: null }).regions).toBe(2);
    const back = json(p); worldFor(back, c).hub.buildings.smithy = 1; expect(setbacks(p, back)).toBe(0); expect(setbacks(back, p)).toBe(1); activate(back, c.id); expect(setbacks(back, p)).toBe(1);
  });
  it('Umrüsten lässt sich übertragen, wenn die Fassungen verschiedene Welten offen haben', () => { const { p, a, c } = two(), base = json(p), theirs = json(p); worldFor(theirs, a).resources.gold = 999; activate(theirs, a.id); const w = c.equipment.weapon!; delete c.equipment.weapon; c.inventory.push(w); const out = carryGear(base, p, theirs)!; expect(out.resources.gold).toBe(999); expect(out.characters.at(-1)!.equipment.weapon).toBeUndefined(); });
  it('Export und Import behalten alle Welten', () => { const { p } = two(); fresh(p, 'Dritter'); expect(importText(exportText(p)).profile).toEqual(json(p)); expect(Object.keys(p.worlds!)).toHaveLength(2); });
});

describe('Löschen', () => {
  it('die Welt geht erst mit ihrem letzten Charakter', () => {
    const p = old(2), [a, b] = p.characters as [any, any], c = fresh(p); activate(p, a.id); removeCharacter(p, a.id); expect(p.activeCharacter).toBe(b.id); expect(p.resources.gold).toBe(777); removeCharacter(p, b.id); expect(p.activeCharacter).toBe(c.id); expect(p.resources.gold).toBe(0); expect(p.worlds).toBeUndefined(); expect(p.version).toBe(PLAIN_SAVE); expect(load(p)).toEqual(json(p));
    removeCharacter(p, c.id); expect([p.activeCharacter, p.characters, p.story.flags]).toEqual([null, [], {}]);
  });
  it('ein nicht aktiver nimmt nur seine eigene Welt mit', () => { const p = old(1), c = fresh(p), d = fresh(p, 'Dritter'); p.resources.gold = 5; removeCharacter(p, c.id); expect(p.activeCharacter).toBe(d.id); expect(p.resources.gold).toBe(5); expect(Object.values(p.worlds!).map((w) => w.resources.gold)).toEqual([777]); removeCharacter(p, 'gibt es nicht'); expect(p.characters).toHaveLength(2); });
});

describe('Beschädigtes und Altes', () => {
  it('ein altes Fenster erkennt den neuen Aufbau an der Fassung in der Hülle', () => { const p = old(1); expect((open(seal(p, 1, 'x', 1)) as any).env.version).toBe(1); fresh(p); expect((open(seal(p, 1, 'x', 1)) as any).env.version).toBe(2); });
  it.each(['weg', 'constructor', '__proto__', 7])('wessen Welt fehlt (%s), der lebt in der offenen weiter', (w) => { const p = json(old(2)) as any; p.characters[0].world = w; const q = repairProfile(p).profile; expect(q.characters).toHaveLength(2); for (const c of q.characters) { activate(q, c.id); expect(q.resources.gold).toBe(777); } });
  it('unlesbare Welten kosten weder die übrigen noch den Start', () => {
    const p = old(1), c = fresh(p), raw = json(p) as any; raw.worlds.kaputt = 5; raw.worlds[Object.keys(raw.worlds)[0]!].hub = null; const q = repairProfile(raw).profile; expect(q.activeCharacter).toBe(c.id); activate(q, p.characters[0]!.id); expect(q.resources.gold).toBe(777); expect(q.hub.buildings.smithy).toBe(0);
    for (const worlds of [null, [], 'x', { '': {} }]) expect(repairProfile({ ...json(old(2)), worlds }).profile.worlds).toBeUndefined();
  });
  it('steht der aktive Charakter in einer anderen Welt als der offenen, kommt seine mit', () => { const p = old(1), a = p.characters[0]!; fresh(p); const raw = json(p); raw.activeCharacter = a.id; expect(repairProfile(raw).profile.resources.gold).toBe(777); });
});
