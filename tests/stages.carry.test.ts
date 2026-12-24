/** Umzug einer Mission auf den Server: Was die nachgelieferten Etappen in die Welt bringen, geht mit (src/sim/world/carry.ts). */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import type { RunState } from '../src/contracts/sim';
import type { Handover } from '../src/contracts/social';
import { CAPTAINS } from '../src/data/hunts/captains';
import { JOBS } from '../src/data/hunts/jobs';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { Boons, InteractableHandlers, Regions } from '../src/sim/registry';
import { chipStone, heatOf, holdBeam } from '../src/sim/world/beam';
import { CARRIES } from '../src/sim/world/carry';
import { covers, isCover, setCover } from '../src/sim/world/light';
import { giveCarry } from '../src/sim/world/tunnel';
import { FAST, addCold, stageOf } from '../src/sim/world/cold';
import { SIMPLE, giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { quiet, unrest } from '../src/sim/world/quiet';
import { hero } from './ai.bot';
import { ACTOR, HERO, RUN, THINGS, WORLD } from './carry.tables';
import { setupFor, spec } from './helpers';
import { playRun } from './world.bot';

const hunted = Object.values(CAPTAINS).find((c) => c.region === 'woods')!, gather = JOBS.find((j) => j.rule === 'gather')!, swift = JOBS.find((j) => j.rule === 'swift')!;
const begin = (region: string, board: object, seed = 3) => { const w = new World(spec(region as never, seed)), a = w.addPlayer({ ...setupFor('guardian'), board } as never); for (let k = 0; k < 200; k++) w.step(); return { w, a }; };
function move(w: World, id: number, forge?: (m: any) => void, steps = 5) {
  const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, id) })) as Handover; forge?.((raw.world as any).mem);
  const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(w.actor(id)!.setup!)); takeHandover(n, b, readHandover(raw)!, { repair: repairItem, known: new Set() }); for (let k = 0; k < steps; k++) n.step(); return { n, b };
}

describe('Umzug der Etappen', () => {
  it('eine beendete Jagd bleibt beendet, eine begonnene geht an denselben Orten weiter', () => {
    const { w, a } = begin('woods', { hunt: hunted.id }); expect(w.state.run.hunt?.step).toBe('tracks'); w.state.run.time = w.state.time = 400; const lies = (o: World) => o.state.interactables.filter((i) => i.kind === 'hunt_track').map((i) => [Math.round(i.x), Math.round(i.z), i.state]), trail = w.state.interactables.find((i) => i.kind === 'hunt_track')!; InteractableHandlers.get('hunt_track')!.use(w, trail, a); expect(w.state.run.hunt).toMatchObject({ step: 'tracks', read: 1 }); for (let k = 0; k < 40; k++) w.step();
    const h = move(w, a.id).n; expect(h.state.run).toMatchObject({ tracks: 1, hunt: { step: 'tracks', read: 1, goal: w.state.run.hunt!.goal } }); expect(lies(h)).toEqual(lies(w)); expect([h.mem.hunt.camp, h.mem.hunt.hide]).toEqual([w.mem.hunt.camp, w.mem.hunt.hide]);
    Object.assign(w.state.run.hunt!, { step: 'done', read: 2 }); w.state.run.hunted = true; w.state.run.tracks = 2; const { n } = move(w, a.id); expect(n.state.run).toMatchObject({ hunted: true, tracks: 2, hunt: { step: 'done' } }); expect(n.state.interactables.some((i) => i.kind === 'hunt_track')).toBe(false);
  });
  it('ohne Wahl am Brett gibt es keine erfundene Jagd und keine erfundenen Türen', () => {
    const { w, a } = begin('woods', {}); w.state.run.time = w.state.time = 400; const { n } = move(w, a.id, (m) => { m.stages = { hunt: { done: true, tracks: 9, at: { trail: [1, 2], camp: 1, hide: 2 } }, doors: { open: ['kiln', 'x', null], clean: 9, tricked: 9 }, jobs: { list: [null, 7, { rule: 'gather', have: 99 }] }, sea: 7, climb: [], light: null }; }); expect(n.state.run.hunted).toBeUndefined(); expect(n.state.run.tracks).toBeUndefined(); expect(n.state.run.doors).toBeUndefined(); expect(n.state.run.jobs).toBeUndefined();
  });
  it('Aufträge behalten Stand und Frist', () => {
    const g = begin(gather.region ?? 'woods', { job: gather.id }), j = g.w.state.run.jobs![0]!, lying = g.w.state.interactables.filter((i) => i.kind === 'hunt_find').length; for (const i of g.w.state.interactables.filter((q) => q.kind === 'hunt_find').slice(0, 2)) InteractableHandlers.get('hunt_find')!.use(g.w, i, g.a); expect(j.have).toBe(2); const r = move(g.w, g.a.id).n, where = (o: World) => o.state.interactables.filter((i) => i.kind === 'hunt_find').map((i) => [i.x, i.z, i.state]); expect(r.state.run.jobs![0]).toMatchObject({ have: 2, state: 'open' }); expect(where(r)).toEqual(where(g.w)); expect(where(r).filter((x) => x[2] === 0)).toHaveLength(lying - 2);
    const s = begin(swift.region ?? 'woods', { job: swift.id }); s.w.state.run.jobs![0]!.left = 33; expect(Math.round(move(s.w, s.a.id).n.state.run.jobs![0]!.left!)).toBe(33); s.w.state.run.jobs![0]!.state = 'failed'; expect(move(s.w, s.a.id).n.state.run.jobs![0]!.state).toBe('failed');
  });
  it('eine geöffnete Tür bleibt offen; drinnen und auf der Verfolgung kommt niemand dazu', () => {
    let seed = 1, w!: World, a!: ReturnType<typeof begin>['a']; for (; seed < 40; seed++) { ({ w, a } = begin('woods', {}, seed)); if (w.state.interactables.some((i) => i.kind === 'ice_door' && !i.data.exit)) break; }
    const door = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!; door.state = 2; w.state.run.discovered = w.map.rooms.map((r) => r.id); w.state.run.doors = [door.data.door]; w.state.run.doorsClean = 1; w.state.run.tricked = 3; const { n } = move(w, a.id), d = n.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!;
    expect(d.state).toBe(2); expect(n.state.run).toMatchObject({ doors: [door.data.door], doorsClean: 1, tricked: 3 }); expect(quiet(n)).toBe(true); n.mem.door = {}; expect(unrest(n)).toBe('locked'); n.mem.door = null; n.state.run.hunt = { id: hunted.id, step: 'chase', read: 2, goal: null }; expect(unrest(n)).toBe('boss');
  });
  it('Wüste: Strahl, Spiegel, angeschlagene Steine, Hitze und Kurbeln', () => {
    const { w, a } = begin('lightsands', {}); w.state.run.discovered = w.map.rooms.map((r) => r.id); w.state.run.time = w.state.time = 300; a.mem.sun = 60; a.mem.heatRate = 0.6; w.state.run.cranks = 2; w.state.run.scorched = true; const get = (o: World, kind: string) => o.state.interactables.filter((i) => i.kind === kind), stones = get(w, 'wind_stone'), mirrors = get(w, 'stand_mirror'); expect(Math.min(stones.length, mirrors.length)).toBeGreaterThan(0);
    chipStone(w, stones[0]!); if (stones[1]) while (!chipStone(w, stones[1])); InteractableHandlers.get('stand_mirror')!.use(w, mirrors[0]!, a); for (const back of [1, 2]) { holdBeam(w, 4); void back; } const { n, b } = move(w, a.id, undefined, 0);
    expect(heatOf(b)).toBe(60); expect(b.mem.heatRate).toBe(0.6); expect(n.state.run).toMatchObject({ cranks: 2, scorched: true }); expect(n.state.run.beam!.a).toBeCloseTo(w.state.run.beam!.a, 2); expect(n.state.run.beam!.held).toBeCloseTo(4, 1); expect(get(n, 'wind_stone').map((i) => [i.state, i.data.hits])).toEqual(stones.map((i) => [i.state, i.data.hits])); expect(get(n, 'stand_mirror').map((i) => +i.rot.toFixed(2))).toEqual(mirrors.map((i) => +i.rot.toFixed(2)));
    for (let k = 0; k < 600; k++) { w.step(); n.step(); } expect(Math.abs(n.state.run.beam!.a - w.state.run.beam!.a)).toBeLessThan(0.03); // schwenkt drüben genauso weiter
  });
  it('Frostkrone: Schalen brennen weiter, Kälte, Feuerzähler, Mantel und der Friede mit dem Rudel gehen mit', () => {
    const { w, a } = begin('frostcrown', {}, 5), bowls = (o: World) => o.state.interactables.filter((i) => i.kind === 'firebowl').map((i) => [i.state, i.prompt]); w.state.run.discovered = w.map.rooms.map((r) => r.id); w.state.run.time = w.state.time = 300;
    for (const i of w.state.interactables.filter((q) => q.kind === 'firebowl').slice(0, 2)) InteractableHandlers.get('firebowl')!.use(w, i, a); a.statuses = []; a.mem.cold = 0; addCold(w, a, 47); a.mem.coldRate = FAST; w.state.run.frozen = true; const { n, b } = move(w, a.id, undefined, 0);
    expect(bowls(n)).toEqual(bowls(w)); expect(bowls(n).filter(([s]) => s === 1)).toHaveLength(2); expect(stageOf(b)).toBe(2); expect(b.mem.coldRate).toBe(FAST); expect(n.state.run).toMatchObject({ fires: 2, frozen: true });
    const bad = move(w, a.id, (m) => { m.stages.cold = { cold: 1e9, warm: -4, fires: 1e6, hounds: true }; }, 0); expect(stageOf(bad.b)).toBe(5); expect(bad.n.mem.houndFriend).toBeFalsy(); expect(bad.n.state.run.fires).toBeLessThan(200);
  });
  it('Unterstadt: Glocken, Filzsohlen und „wurde gehört“; im zweiten Gebiet hinter einem Gang auch Level und Mitgebrachtes', () => {
    const { w, a } = begin('undercity', {}); w.state.run.time = w.state.time = 300; w.state.run.bells = 4; w.state.run.heard = true; const { n } = move(w, a.id); expect(n.state.run).toMatchObject({ bells: 4, heard: true }); expect(move(w, a.id, (m) => { m.stages.noise = { bells: 1e6, soles: true }; }).n.state.run.bells).toBeLessThan(200); expect(move(w, a.id, (m) => { m.stages.noise = { soles: true }; }).b.mem.softSoles).toBeUndefined();
    const t = new World({ ...spec('valtheris', 3), tunnel: { from: 'woods' } }), p = t.addPlayer(setupFor('guardian', { story: ['boss_fleet_captain', 'meal_soup'] })), boons = Boons.all().filter((b) => !b.classId).slice(0, 6).map((b) => ({ id: b.id, rank: 1 })); giveCarry(t, p, { hp: 1, potions: 5, boons, fx: [{ id: 'w_vigor', value: 0.08 }], soles: 0.5 }); for (let k = 0; k < 30; k++) t.step(); expect(p.mem.runFx, 'die Mahlzeit gilt nur einmal').toEqual([{ id: 'w_vigor', value: 0.08 }]);
    const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(t, p.id) })) as Handover; expect(readHandover(raw)!.spec.tunnel).toBe('woods'); const { n: o, b } = move(t, p.id); expect(o.mem.level).toBe(t.mem.level); expect(o.state.run.boons[b.id]).toEqual(boons); expect(b.mem.softSoles).toBe(0.5); expect(b.potions).toBe(5); expect(b.stats.maxHp).toBeCloseTo(p.stats.maxHp, 3);
  });
  it('Land im Morgen: Sonne, offene Plätze, Gezähltes und die Morgenaufgabe gehen mit', () => {
    const go = (o: World) => ({ sun: o.state.run.sun, opened: o.state.run.opened, rested: o.state.run.rested, early: o.state.run.early }), lit = (o: World) => o.state.zones.filter((z) => z.tags.includes('daylight')).map((z) => [z.look, Math.round(z.x), Math.round(z.z), Math.round(JSON.stringify(z.shape).length)]);
    for (const early of [false, true]) {
      const w = new World({ ...spec(early ? 'woods' : 'morningland', 3), ...(early ? { early: true as const } : null) }), a = w.addPlayer(setupFor('guardian')); for (let k = 0; k < 30; k++) w.step(); w.state.run.discovered = w.map.rooms.map((r) => r.id); w.state.run.time = w.state.time = 300; const all = covers(w); expect(all.length).toBeGreaterThan(4);
      for (const i of all.slice(0, 4)) InteractableHandlers.get(i.kind)!.use(w, i, a); setCover(w, all[0]!, false); w.state.run.rested = 7; w.lootOf(a.id).kills = 9; for (let k = 0; k < 60; k++) w.step(); const { n } = move(w, a.id, undefined, 16); expect(n.state.interactables.filter(isCover).map((i) => i.state)).toEqual(w.state.interactables.filter(isCover).map((i) => i.state)); expect(go(n)).toEqual(go(w)); expect(n.state.run.opened).toBe(4); expect(lit(n)).toEqual(lit(w)); expect(!!n.state.run.early).toBe(early); if (early) expect(n.mem.level).toBe(w.mem.level);
      const bad = move(w, a.id, (m) => { m.stages.morning = { sun: 9, opened: 1e6, rested: 1e6, bright: true }; m.stages.early = { done: 1e6 }; }, 0).n.state.run; expect(bad.sun).toBeLessThanOrEqual(1); expect(bad.opened).toBeLessThan(200); expect(bad.rested).toBeLessThan(400); if (bad.early) expect(bad.early.done).toBeLessThanOrEqual(bad.early.need);
    }
  });
});

/** Zieht je Gebiet einen halb gespielten Lauf um, mit Jagd und Auftrag, wo es sie gibt. Neue Gebiete kommen von selbst dazu. */
describe('Halb gespielter Lauf', () => {
  const own = (key: 'run' | 'mem' | 'hero') => new Set(CARRIES.flatMap((c) => [...(c[key] ?? [])] as string[])), flat = (v: unknown): unknown => JSON.parse(JSON.stringify(v ?? null, (_k, x) => (x instanceof Set ? [...x].sort() : typeof x === 'number' ? Math.round(x * 10) / 10 : x)));
  const board = (region: string) => ({ hunt: Object.values(CAPTAINS).find((c) => c.region === region)?.id, job: (JOBS.find((j) => j.rule === 'gather' && (!j.region || j.region === region)))?.id });
  for (const [k, region] of EXPEDITION_REGIONS.entries()) it(region, { timeout: 200_000 }, () => {
    let seen = 0; const setup = { ...hero(new World(spec(region)), 'guardian', Regions.get(region).level, 2.2).setup!, board: board(region) };
    for (let seed = 11 + k; !seen && seed < 60; seed += 10) playRun({ region, seed, setups: [setup as never], maxMin: 30, full: true, move: (w, a) => {
      if (seen || !quiet(w) || (w.state.run.climb ? w.state.run.climb.height < 3 : w.state.run.cleared.length < 3)) return null; seen++; const { n, b } = move(w, a.id, undefined, 1), r = w.state.run, q = n.state.run;
      // ---- Karte: Räume, Tore, jedes Ding
      const things = (o: World) => o.state.interactables.filter((i) => !(i.data.npc && !i.data.event) && i.kind !== 'exit_portal').map((i) => flat([i.kind, i.state, i.x, i.z, i.rot, i.state === 2 ? '' : i.prompt, i.state === 2 ? 0 : i.data])).map((x) => JSON.stringify(x)).sort(); // Inselbewohner setzt die Regie neu
      expect([...q.discovered].sort((x, y) => x - y)).toEqual([...r.discovered].sort((x, y) => x - y)); expect(q.cleared).toEqual(expect.arrayContaining(r.cleared)); expect(n.state.gates.map((g) => g.closed)).toEqual(w.state.gates.map((g) => g.closed)); expect(clean(things(n))).toEqual(clean(things(w)));
      // ---- Gegner: gleich stark, und kein geräumter Raum füllt sich wieder
      expect(n.mem.level).toBe(w.mem.level); expect(n.mem.reward).toBeCloseTo(w.mem.reward, 5); for (const id of r.cleared) expect(n.mem.spawned[id], `Raum ${id}`).toBe(true); expect(n.state.actors.filter((x) => x.team === 'foes' && r.cleared.includes(n.room(x.x, x.z)))).toEqual([]);
      // ---- Aufgabe und Fortschritt: jedes Feld gleich oder mit Grund ausgenommen
      for (const key of new Set([...Object.keys(r), ...Object.keys(q)]) as Set<keyof RunState>) { const why = RUN[key]; expect(why, `run.${key} fehlt in tests/carry.tables.ts`).toBeTruthy(); if (why === 'carry') { expect(own('run').has(key), `run.${key} gehört in einen Carry`).toBe(true); expect(flat(q[key]), `run.${key}`).toEqual(flat(r[key])); } }
      const lost = [...Object.keys(w.mem).filter((key) => !key.startsWith('bot') && !own('mem').has(key) && !WORLD[key]).map((key) => `w.mem.${key}`), ...Object.keys(a.mem).filter((key) => !own('hero').has(key) && !ACTOR[key] && !HERO.test(key)).map((key) => `Figur: mem.${key}`)]; expect(lost, 'weder in carry.ts noch in tests/carry.tables.ts').toEqual([]);
      /* Nach dem Umzug lief schon ein Schritt: Kälte und Sonne sind um dessen Bruchteil weiter */ for (const key of ['cold', 'sun'] as const) if (own('hero').has(key) && typeof a.mem[key] === 'number') expect(Math.abs((b.mem[key] ?? 0) - Math.round(a.mem[key])), `mem.${key}`).toBeLessThan(0.05);
      for (const key of own('hero')) if (key !== 'cold' && key !== 'sun') expect(flat(Math.round((b.mem[key] ?? 0) * 100)), `mem.${key}`).toEqual(flat(Math.round((a.mem[key] ?? 0) * 100)));
      w.state.run.phase = 'failed'; return null;
    } }); expect(seen, 'kein ruhiger Moment gefunden').toBe(1);
  });
  /** `on`, `v`: Taktwerte ohne Bedeutung für den Lauf */
  const clean = (l: string[]) => l.map((x) => x.replace(/,"v":[\d.]+/g, ''));
  it('jede Art von Ding ist versorgt, und jeder Eintrag hat einen eigenen Namen', () => {
    const kept = new Set(CARRIES.flatMap((c) => Object.keys(c.things ?? {}))), more = CARRIES.flatMap((c) => Object.keys(c.more ?? {})); for (const [kind, why] of Object.entries(THINGS)) { expect(SIMPLE.includes(kind), kind).toBe(why === 'simple'); expect(kept.has(kind), kind).toBe(why === 'carry'); }
    for (const kind of more) expect(kept.has(kind), kind).toBe(true); expect(new Set(CARRIES.map((c) => c.id)).size).toBe(CARRIES.length); for (const key of ['run', 'mem', 'hero'] as const) { const l = CARRIES.flatMap((c) => [...(c[key] ?? [])] as string[]); expect(new Set(l).size, key).toBe(l.length); }
  });
  it('jeder Merker der Regeln steht in carry.ts oder mit Grund in tests/carry.tables.ts', () => {
    const files = [...walk('src/sim'), ...walk('src/data')], mem = own('mem'), mine = own('hero'), miss: string[] = [];
    for (const f of files) { const text = readFileSync(f, 'utf8'); for (const [, key] of text.matchAll(/\bw2?\.mem\.([a-zA-Z_]+)/g)) if (!mem.has(key!) && !WORLD[key!]) miss.push(`${f}: w.mem.${key}`); if (!/src\/(sim\/world|data\/events)\//.test(f)) continue; for (const [, who, key] of text.matchAll(/([\w)]+)\.mem\.([a-zA-Z_]+)\s*(?:\?\?=|=[^=>]|\+\+)/g)) if (who !== 'w' && who !== 'w2' && !mine.has(key!) && !ACTOR[key!]) miss.push(`${f}: ${who}.mem.${key}`); }
    expect([...new Set(miss)]).toEqual([]); for (const [key, why] of Object.entries(RUN)) if (why === 'carry') expect(own('run').has(key), `run.${key}`).toBe(true); for (const key of own('run')) expect(RUN[key as keyof RunState]).toBe('carry');
  });
});
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.ts') ? [`${dir}/${e.name}`] : []));
