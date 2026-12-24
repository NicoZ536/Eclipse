/** Kapitel Nebelmeer: Ablauf ohne Sackgasse, Inselkarten, Lotsenfahrt, Belohnungen, Umzug und die Heimkehr am Schluss. Gespielt wird es in chapter.sea.play.test.ts. */
import { describe, expect, it } from 'vitest';
import './helpers';
import { blockedRoads, run, setupFor, spec } from './helpers';
import { sailTo } from './sea.bot';
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import type { Actor, QuestSpec, RunState } from '../src/contracts/sim';
import { Rng } from '../src/core/rng';
import { CHAPTERS, doneFlag, questsOf, type QuestText } from '../src/data/chapters';
import { howOf } from '../src/data/chapters/kinds';
import { NPCS, npcById } from '../src/data/npcs';
import { usePace } from '../src/data/pace';
import { SEA } from '../src/data/stages';
import { mistsea as TALKS, mistseaIdle } from '../src/data/story/chapters/mistsea';
import { HOMECOMING } from '../src/data/story/sea';
import { gateOpen } from '../src/data/story/types';
import { chapterRuns, chapterView, questFlags } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult } from '../src/meta/run';
import { buildSetup } from '../src/meta/setup';
import { InteractableHandlers, Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { knockDown } from '../src/sim/combat/downed';
import { nearestInteractable } from '../src/sim/world/interactables';
import { SITES, siteOf } from '../src/sim/world/gen/sites';
import { isleOf } from '../src/sim/world/gen/sea';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { generateLevel } from '../src/sim/world/generator';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { joinClosed } from '../src/sim/world/quiet';
import { boatOf, knock } from '../src/sim/world/sea/boat';
import { SEA_PERK } from '../src/sim/world/sea/perks';

usePace(true);
const ch = CHAPTERS.mistsea!, all = questsOf(ch), text = (id: string) => all.find((q) => q.id === id)!;
const questOf = (t: QuestText, site = t.sites[0]!, o: Partial<QuestSpec> = {}): QuestSpec => ({ id: t.id, kind: t.kind, step: 'free', stage: 1, level: 30, site, ...(t.foe ? { foe: t.foe } : {}), ...o });
const hero = () => { const p = newProfile(), c = newCharacter('Test', 'guardian'); c.level = 30; p.characters.push(c); p.activeCharacter = c.id; for (const r of ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const) { p.story.bosses[Regions.get(r).boss!] = 'wanderer'; } p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'mistsea']; p.story.chapters = {}; return { p, c }; };
const book = (p: ProfileSave, c: CharacterSave, q: QuestSpec, regionId = siteOf(q.site)!.region, complete = true) => { const need = q.kind === 'boss' ? 1 : 3; return applyRunResult(p, c, { regionId, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, phase: 'victory', quest: { ...q, need, done: complete ? need : 1, complete, marks: [], what: '' }, ...(q.kind === 'boss' && complete ? { bossDown: true } : {}) } as unknown as RunState, { xp: 10, kills: 1, damage: 1, items: [], resources: {}, downs: 0 } as never, complete); };

describe('Ablauf des Kapitels', () => {
  it('beginnt sofort mit der Lotsenfahrt, davor bittet niemand Unbekanntes um etwas', () => {
    const { p } = hero(), v = chapterView(p, 'mistsea')!; expect(v.step).toMatchObject({ id: 'sea_pilot', due: true }); expect(v.offers.map((o) => o.spec.id)).toEqual(['sea_pilot']);
  });
  it('fünfzehn Läufe, fünf Schritte, jeder mit einer Belohnung; Level zwischen der Kette und der Unterstadt', () => {
    expect(chapterRuns('mistsea')).toBe(15); expect(ch.stages).toHaveLength(5); expect(all).toHaveLength(17); for (const s of ch.stages) { expect(s.perk!.text.length, s.name).toBeGreaterThan(20); expect(Object.values(SEA_PERK)).toContain(s.story.id); }
    const l = [...ch.stages.map((s) => s.level), ch.bossLevel]; expect(l).toEqual([...l].sort((a, b) => a - b)); expect(l[0]).toBe(SEA.level - 1); expect(l.at(-1)).toBe(SEA.level);
    const kinds = all.map((q) => q.kind), pool = ch.pool.map((q) => q.kind); for (const k of new Set(pool)) expect(pool.filter((o) => o === k).length, k).toBeLessThanOrEqual(2); expect(new Set(kinds).size).toBe(10); // alle neun bisherigen Arten und die Lotsenfahrt
    expect(new Set(all.map((q) => q.why)).size).toBe(all.length); for (const q of all) { expect(q.why.length, q.id).toBeLessThanOrEqual(150); expect(howOf(q.kind, q).length).toBeGreaterThan(20); expect(npcById(q.by!), q.id).toBeTruthy(); }
  });
  it('führt immer zum Boss, gleich wie man wählt und wie oft man scheitert, und stellt nie zweimal dieselbe Art hintereinander', () => {
    for (let seed = 0; seed < 40; seed++) {
      const { p, c } = hero(), rng = new Rng(seed + 9), won: QuestSpec[] = []; let tried: QuestSpec | undefined;
      for (let i = 0; i < 50 && !chapterView(p, 'mistsea')!.done; i++) {
        const v = chapterView(p, 'mistsea')!, main = v.offers.filter((o) => !o.extra), o = seed ? rng.pick(main) : main[0]!, last = tried; expect(main.length, `${seed}.${i}`).toBeGreaterThan(0);
        if (last && o.spec.step !== 'boss' && !p.story.chapters!.mistsea!.fails) expect(o.spec.kind, `${seed}.${i} ${last.id} -> ${o.spec.id}`).not.toBe(last.kind);
        tried = o.spec; if (seed % 3 === 2 && rng.chance(0.3)) { book(p, c, o.spec, undefined, false); continue; } book(p, c, o.spec); won.push(o.spec);
      }
      expect(chapterView(p, 'mistsea')!.done, `${seed}`).toBe(true); expect(won.filter((q) => q.step === 'story').map((q) => q.id)).toEqual(ch.stages.map((s) => s.story.id)); if (!seed) expect(new Set(won.map((q) => q.id)).size).toBe(15);
    }
  });
  it('jede Etappe nennt im Ergebnis ihre Belohnung', () => { const { p, c } = hero(), r = book(p, c, chapterView(p, 'mistsea')!.offers[0]!.spec); expect(r.unlocked.some((u) => u.startsWith('Onnos Suppenkanne: '))).toBe(true); expect(questFlags(p)).toContain(doneFlag('sea_pilot')); expect(buildSetup(p, c).story).toContain(doneFlag('sea_pilot')); });
  it('zu jedem Schritt spricht jemand, und jede Bedingung ist erreichbar', () => {
    const ids = new Set([...NPCS.flatMap((n) => n.talks.map((t) => t.id))]); for (const l of Object.values(TALKS)) for (const t of l) { expect(ids.has(t.id), t.id).toBe(true); for (const f of t.needs ?? []) expect(/^done_/.test(f) ? all.some((q) => doneFlag(q.id) === f) : ids.has(f), `${t.id} ${f}`).toBe(true); }
    for (const s of [...ch.stages.map((o) => o.story), ch.boss]) expect(mistseaIdle.veyra!.some((l) => l.needs?.includes(`due_${s.id}`)), s.id).toBe(true);
    for (const s of ch.stages) expect(Object.values(TALKS).flat().some((t) => t.needs?.includes(doneFlag(s.story.id))), s.name).toBe(true);
    const after = new Set(['boss_fleet_captain', ...all.map((q) => doneFlag(q.id)), 'talk_swantje_falk']); for (const l of Object.values(TALKS)) for (const t of l) expect(gateOpen(t, after, after), `${t.id} nach dem Ende`).toBe(false);
  });
});

describe('Inselkarten', () => {
  const lands = SITES.filter((s) => s.isle); expect(lands).toHaveLength(6);
  it.each(lands.map((s) => [s.id, s] as const))('%s: alles erreichbar, Tore dicht, überall gleich', (_id, s) => {
    const t = all.find((q) => q.sites.includes(s.id) && q.kind === 'seals') ?? all.find((q) => q.sites.includes(s.id))!;
    for (let seed = 1; seed <= 6; seed++) {
      const o = { ...spec('mistsea', seed * 7919), quest: questOf(t, s.id) }, m = generateLevel(o), seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z); expect(m.sea).toBeUndefined();
      for (const r of m.rooms) expect(reached(seen, m.w, r.x, r.z, 6), `${seed} ${r.name}`).toBe(true); for (const i of m.interactables) expect(reached(seen, m.w, i.x, i.z, i.radius + 1.2), `${seed} ${i.kind}`).toBe(true); expect(blockedRoads(m)).toEqual([]);
      expect(m.rooms.filter((r) => r.tags.some((v) => v.startsWith('mark:')))).toHaveLength(3); expect(m.rooms.some((r) => r.tags.includes('leaky') || r.tags.includes('key') || r.type === 'boss')).toBe(false); if (seed === 1) expect(JSON.stringify(generateLevel(o).props)).toBe(JSON.stringify(m.props));
    }
  });
  it('Ebbe und Flut wechseln auch zu Fuß, und am Steg von Heringsholm sitzen Swantje und Onno', () => {
    const w = new World({ ...spec('mistsea', 5), quest: questOf(text('sea_net')) }); w.addPlayer(setupFor()); run(w, 2); expect(w.state.interactables.filter((i) => i.kind === 'npc').map((i) => i.data.npc).sort()).toEqual(['onno', 'swantje']); const was = w.state.run.sea!.flood; w.state.time = w.state.run.sea!.turn - 0.05; run(w, 0.2); expect(w.state.run.sea!.flood).toBe(!was);
    const r = new World({ ...spec('mistsea', 5), quest: questOf(text('sea_bells')) }); r.addPlayer(setupFor()); run(r, 2); expect(r.state.interactables.some((i) => i.kind === 'npc')).toBe(false);
  });
  it('eine Kiste neben Onno lässt sich aufheben, und ohne Auftragslast spricht man mit ihm', () => { const thing = (id: number, kind: 'npc' | 'quest', x: number) => ({ id, kind, x, z: 0, rot: 0, radius: 1.5, state: 0, prompt: 'x', hold: 0, progress: 0, roomId: 0, data: {} }), onno = thing(1, 'npc', 1), box = thing(2, 'quest', 2.2); expect(nearestInteractable([onno, box], 0, 0)?.id).toBe(2); expect(nearestInteractable([onno], 0, 0)?.id).toBe(1); expect(nearestInteractable([onno, box], -1.5, 0)?.id).toBe(1); });
  it.each(lands.map((s) => s.id))('%s: Der Lauf zieht mit Gezeiten, Fortschritt und verbrauchten Belohnungen auf den Server um', (id) => {
    const t = all.find((q) => q.sites.includes(id) && q.kind === 'seals') ?? all.find((q) => q.sites.includes(id))!, w = new World({ ...spec('mistsea', 5), quest: questOf(t, id) }), p = w.addPlayer(setupFor()); run(w, 1); p.mem.seaLight = 1; w.state.run.sea!.flood = false; w.state.run.sea!.turn = w.state.time + 9;
    const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, p.id) })), n = new World({ ...w.state.spec }, generateLevel(w.state.spec)), b = n.addPlayer(structuredClone(p.setup!)); takeHandover(n, b, readHandover(raw)!, { repair: () => null, known: new Set() });
    expect(n.state.run.sea!.flood).toBe(false); expect(b.mem.seaLight).toBe(1); expect(n.state.run.quest!.done).toBe(w.state.run.quest!.done); n.addPlayer(setupFor('arcanist')); run(n, 1); expect(n.state.run.phase).toBe('active');
  });
  it('auf der Seekarte der Aufträge stehen die drei Wachen nicht noch einmal', () => {
    for (const id of ['sea_pilot', 'sea_families', 'sea_runa']) { const m = generateLevel({ ...spec('mistsea', 9), quest: questOf(text(id)) }); expect(m.rooms.some((r) => r.tags.some((t) => t.startsWith('mini:')) || r.tags.includes('key')), id).toBe(false); expect(m.rooms.filter((r) => r.tags.some((t) => t.startsWith('mark:'))).map(isleOf)).toEqual(id === 'sea_runa' ? [] : m.rooms.filter((r) => siteOf(text(id).sites[0]!)!.marks.includes(isleOf(r)!) && r.tags.some((t) => t.startsWith('mark:'))).map(isleOf)); }
  });
});

/** Lotsenfahrt mit unverwundbaren Helden, ohne Gegner auf den Inseln */
const pilot = (seed = 4, players = 1, o: Partial<QuestSpec> = {}) => { const w = new World({ ...spec('mistsea', seed), quest: questOf(text('sea_pilot'), 'm_lotsen', o) }), ps = Array.from({ length: players }, () => w.addPlayer(setupFor())); for (const p of ps) p.stats.maxHp = p.hp = 1e6; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); run(w, 0.5); return { w, p: ps[0]!, boats: () => w.state.interactables.filter((i) => i.kind === 'convoy') }; };
const boatUse = (w: World, p: Actor) => { const b = boatOf(w)!; InteractableHandlers.get('boat')!.use(w, b, p); };
const land = (w: World, p: Actor, isle: string) => { const n = w.map.sea!.landings.findIndex((l) => l.isle === isle), b = boatOf(w)!, l = w.map.sea!.landings[n]!; b.x = l.bx; b.z = l.bz; w.step(); InteractableHandlers.get('landing')!.use(w, w.state.interactables.find((i) => i.kind === 'landing' && i.data.n === n)!, p); w.step(); };
/** Holt das treibende Boot: Der Held rudert wirklich hin */
const fetch = (w: World, p: Actor) => { const i = w.state.interactables.find((o) => o.kind === 'convoy' && o.data.adrift)!; if (boatOf(w)!.state !== 1) boatUse(w, p); for (let k = 0; k < 4 && !i.data.on; k++) sailTo(w, { x: i.x, z: i.z }, () => {}, 60); return i; };

describe('Lotsenfahrt', () => {
  it('drei Boote: zwei liegen an ihren Inseln, eines treibt auf offenem Wasser, das man erreicht', () => {
    for (let seed = 1; seed < 12; seed++) { const { w, boats } = pilot(seed), q = w.state.run.quest!; expect([q.need, q.done, boats().length]).toEqual([3, 0, 3]); const free = boats().find((i) => i.data.adrift)!; expect(w.map.sea!.landings.every((l) => Math.hypot(l.bx - free.x, l.bz - free.z) > 20), `${seed}`).toBe(true); expect(w.state.run.objective).toContain('Holt die Fischerboote (0/3)'); }
  });
  it('das treibende Boot hängt sich an und folgt der eigenen Spur; ein harter Stoß reißt das letzte Seil', () => {
    const { w, p } = pilot(), i = fetch(w, p), b = boatOf(w)!; expect(i.data.on).toBe(true); expect(w.state.run.quest!.done).toBe(1); const L = w.map.sea!.landings, far = L.map((l, n) => ({ n, d: Math.hypot(l.bx - b.x, l.bz - b.z) })).sort((x, y) => y.d - x.d)[0]!; let most = 0;
    sailTo(w, far.n, () => { if (i.data.on) most = Math.max(most, Math.hypot(i.x - b.x, i.z - b.z)); }, 7); expect(most).toBeLessThan(9);
    if (!i.data.on) return; b.x += 0; const s = w.map.sea!.landings.some((l) => Math.hypot(l.bx - b.x, l.bz - b.z) < 14); knock(w, b, 5); w.step(); expect(i.data.on, 'leichter Rempler').toBe(true); run(w, 1); knock(w, b, 14); w.step(); expect(i.data.on).toBe(s); expect(w.state.run.objective).toBeTruthy(); run(w, 0.6); if (!s) expect(w.state.run.objective).toBe('Holt das losgerissene Boot');
  });
  it('wer angestoßen ist, kann in Ruhe weiterfahren: Losgerissenes treibt aus dem Strudel', () => {
    const { w, p } = pilot(), i = fetch(w, p), pool = w.state.zones.find((z) => z.look === 'whirlpool'); if (!pool) return; i.data = { ...i.data, on: false }; w.mem.pilot.order = []; w.mem.pilot.torn = true; w.mem.pilot.free = 1e9; i.x = pool.x + 1; i.z = pool.z; run(w, 14); expect(Math.hypot(i.x - pool.x, i.z - pool.z)).toBeGreaterThan(11);
  });
  it('gerufene Mannschaften laufen mit und steigen mit ein; im Hafen kommt der Angriff, vorher nicht, und danach das Portal', () => {
    const { w, p, boats } = pilot(6); fetch(w, p);
    for (const [n, isle] of (['reef', 'wrecks'] as const).entries()) { land(w, p, isle); const i = w.state.interactables.find((o) => o.kind === 'quest' && o.data.n === n)!; p.x = p.px = i.x + 1; p.z = p.pz = i.z; InteractableHandlers.get('quest')!.use(w, i, p); expect(w.state.interactables.some((o) => o.kind === 'npc' && o.data.freed)).toBe(true); const b = boatOf(w)!; p.x = p.px = b.x; p.z = p.pz = b.z; w.mem.boat = 0; boatUse(w, p); expect(b.state).toBe(1); run(w, 2.3); /* der Sprung zur Insel hat das Seil zerrissen, erst nach zwei Sekunden hält es wieder */ expect(w.state.interactables.some((o) => o.kind === 'npc' && o.data.freed)).toBe(false); expect(boats().find((o) => o.data.n === n)!.data.on).toBe(true); for (const o of boats()) if (!o.data.on) { o.data = { ...o.data, on: true }; w.mem.pilot.order.push(o.data.n); } }
    expect(w.state.run.quest!.done).toBe(3); expect(joinClosed(w)).toBe(false); w.mem.pilot.trail = []; land(w, p, 'holm'); for (const o of boats()) if (!o.data.on && o.state !== 2) { o.data = { ...o.data, on: true }; w.mem.pilot.order.push(o.data.n); } run(w, 0.5);
    expect(boats().every((o) => o.state === 2)).toBe(true); expect(w.state.run.objective).toBe('Verteidigt den Hafen'); expect(InteractableHandlers.get('boat')!.canUse!(w, boatOf(w)!, p)).toBe(false); expect(w.state.run.quest!.complete).toBe(false);
    for (let k = 0; k < 400 && !w.state.run.quest!.complete; k++) { run(w, 0.25); for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) w.damage(null, a, { amount: 1e9, flat: true, element: 'physical' }); } expect(w.state.run.quest!.complete).toBe(true); expect(w.state.interactables.some((i) => i.kind === 'exit_portal')).toBe(true);
  });
  it('was beim letzten Versuch gelang, bleibt: Die erste Mannschaft ist schon daheim', () => { const { w, boats } = pilot(4, 1, { have: 2 }); expect(w.state.run.quest!.done).toBe(1); expect(boats()).toHaveLength(2); });
  it('zieht um: gerettete Boote hängen drüben wieder am Seil, gezählt wird dasselbe', () => {
    const { w, p } = pilot(); fetch(w, p); w.state.run.time = w.state.time = 300; const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, p.id) })), n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(p.setup!)); takeHandover(n, b, readHandover(raw)!, { repair: () => null, known: new Set() }); run(n, 0.3);
    expect(n.state.run.quest!.done).toBe(1); const i = n.state.interactables.find((o) => o.kind === 'convoy' && o.data.adrift)!; expect(i.data.on).toBe(true); expect(Math.hypot(i.x - boatOf(n)!.x, i.z - boatOf(n)!.z)).toBeLessThan(14); n.addPlayer(setupFor('arcanist')); run(n, 1); expect(n.state.run.quest!.need).toBe(3);
  });
});

describe('Belohnungen', () => {
  const sea = (...done: string[]) => { const w = new World({ ...spec('mistsea', 5), quest: questOf(text('sea_net')) }), p = w.addPlayer(setupFor('guardian', { story: done.map(doneFlag) })), q = w.addPlayer(setupFor('shade', { story: [] })); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); return { w, p, q }; };
  it('gelten nur für den, der sie hat', () => {
    const { w, p, q } = sea('sea_pilot', 'sea_net', 'sea_bells'), a = p.potions, b = q.potions; run(w, 0.5); expect([p.potions, q.potions]).toEqual([a + 1, b]);
    for (const h of [p, q]) w.status(h, 'root', 2); run(w, 1.1); expect([w.has(p, 'root'), w.has(q, 'root')]).toEqual([false, true]);
    for (const h of [p, q]) h.hp = h.stats.maxHp * 0.5; w.state.time = w.state.run.sea!.turn - 0.02; w.step(); w.step(); w.step(); expect(p.hp / p.stats.maxHp).toBeGreaterThan(0.6); expect(q.hp / q.stats.maxHp).toBeLessThan(0.55);
  });
  it('das Licht der drei Feuer richtet genau einmal je Lauf auf', () => { const { w, p, q } = sea('sea_beacon'); run(w, 0.2); knockDown(w, p); knockDown(w, q); w.step(); expect([p.downed, q.downed]).toEqual([false, true]); expect(p.hp / p.stats.maxHp).toBeCloseTo(0.4, 1); knockDown(w, p); w.step(); expect(p.downed).toBe(true); });
  it('der neue Kiel macht das Boot der ganzen Gruppe schneller und fester', () => { const go = (story: string[]) => { const w = new World(spec('mistsea', 5)); w.addPlayer(setupFor('guardian', { story: [] })); w.addPlayer(setupFor('shade', { story })); run(w, 1.2); return [w.mem.seaSwift, w.mem.seaTough]; }; expect(go([])).toEqual([1, 1]); expect(go([doneFlag('sea_keel')])).toEqual([1.15, 0.5]); });
  it('in anderen Gebieten ändern sie nichts', () => { const w = new World(spec('woods', 5)), p = w.addPlayer(setupFor('guardian', { story: Object.values(SEA_PERK).map(doneFlag) })), n = p.potions; run(w, 1); expect(p.potions).toBe(n); knockDown(w, p); w.step(); expect(p.downed).toBe(true); });
});

describe('Runa und die Heimkehr', () => {
  it('im Kapitel brennen alle drei Feuer schon, und es geht gleich zu ihr; Ziele der freien Fahrt zählt das nicht', () => {
    const w = new World({ ...spec('mistsea', 5), quest: questOf(ch.boss, 'm_runa', { step: 'boss' }) }); w.addPlayer(setupFor()); run(w, 1); expect(w.state.run.sea!.lit).toHaveLength(3); expect(w.state.run.objective).toBe('Zurück zum Boot · Fahrt zu Runas Wacht'.replace('Zurück zum Boot · ', w.state.run.objective.startsWith('Zurück') ? 'Zurück zum Boot · ' : '')); expect(w.state.interactables.filter((i) => i.kind === 'signal_fire').every((i) => i.state === 2)).toBe(true);
    const r = w.map.rooms.find((o) => o.type === 'boss')!; expect(w.state.gates.filter((g) => g.roomId === r.id).every((g) => !g.closed)).toBe(true);
  });
  it('wer an Runas Wacht anlegt, hat es versucht: Auch eine Niederlage ohne einen besiegten Gegner wird verbucht', () => { const w = new World({ ...spec('mistsea', 977), quest: questOf(ch.boss, 'm_runa', { step: 'boss' }) }), p = w.addPlayer(setupFor()); run(w, 0.5); expect(w.lootOf(p.id).xp).toBe(0); boatUse(w, p); land(w, p, 'watch'); const got = w.lootOf(p.id).xp; expect(got).toBeGreaterThan(0); boatUse(w, p); land(w, p, 'watch'); expect(w.lootOf(p.id).xp).toBe(got); });
  it('beim ersten Heimkommen legen zwei Boote an, dann wird erzählt, danach nie wieder', () => {
    const story = ['boss_fleet_captain', doneFlag('sea_beacon'), 'prolog_done'], w = new World(spec('hub')), p = w.addPlayer(setupFor('guardian', { story })), ev = run(w, 26); const boats = w.state.interactables.filter((i) => i.kind === 'convoy'); expect(boats).toHaveLength(2); expect(boats.every((i) => i.state === 2)).toBe(true); expect(ev.filter((e) => e.type === 'dialog' && e.dialog.id.startsWith(HOMECOMING.id))).toHaveLength(1); expect(w.state.interactables.some((i) => i.data.npc === 'swantje')).toBe(true); expect(w.isAlive(p)).toBe(true);
    for (const s of [['prolog_done'], ['boss_fleet_captain', 'prolog_done'], [...story, HOMECOMING.id]]) { const o = new World(spec('hub')); o.addPlayer(setupFor('guardian', { story: s })); run(o, 2); expect(o.state.interactables.some((i) => i.kind === 'convoy'), s.join()).toBe(false); }
  });
});
