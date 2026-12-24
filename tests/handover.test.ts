/** Umzug einer allein begonnenen Mission auf den Server: vollständig, einmalig, fälschungssicher. */
import { describe, expect, it } from 'vitest';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import type { Actor, Interactable } from '../src/contracts/sim';
import type { Handover } from '../src/contracts/social';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { areaLevel, rollItem } from '../src/sim/loot';
import { Boons, InteractableHandlers } from '../src/sim/registry';
import { allEvents, eventDef } from '../src/sim/world/events/registry';
import { generateLevel } from '../src/sim/world/generator';
import { startRunes, tickRunes, tickSeal } from '../src/sim/world/puzzles';
import { giveHandover, lootCaps, readHandover, takeHandover, type HandoverWorld } from '../src/sim/world/handover';
import { FAST, addCold, bowls, stageOf } from '../src/sim/world/cold';
import { quiet } from '../src/sim/world/quiet';
import { hero } from './ai.bot';
import { playRun } from './world.bot';
import { setupFor, spec, world } from './helpers';

const wrap = (g: HandoverWorld): Handover => JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...g })) as Handover;
const deps = { repair: repairItem, known: new Set<string>() };
/** Was für den weiteren Lauf zählt, ohne laufende Nummern neuer Dinge */
const digest = (w: World, a: Actor) => ({
  gates: w.state.gates.map((g) => g.closed), keys: w.mem.keysLeft, secrets: w.state.run.secrets, cleared: [...w.state.run.cleared].sort((x, y) => x - y), discovered: [...w.state.run.discovered].sort((x, y) => x - y), time: w.state.run.time,
  things: w.state.interactables.filter((i) => i.kind !== 'npc' /* Inselbewohner kommen von selbst wieder */).map((i) => [i.kind, i.state === 1 ? 'läuft' : i.state, i.state === 2 ? '' : i.prompt, i.state === 2 ? 0 : i.hold, i.data.sealed ?? null, i.data.tier ?? null]), boons: w.state.run.boons[a.id], potions: a.potions, hp: Math.round((a.hp / a.stats.maxHp) * 100), max: a.stats.maxHp, power: Math.round(a.stats.power * 100), pity: w.mem.pity?.[a.id], lastKind: w.mem.lastKind,
});
/** Übergibt und baut drüben neu auf. */
function swap(w: World, a: Actor) {
  const h = readHandover(wrap(giveHandover(w, a.id)))!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(a.setup!)); b.setup!.effects = b.setup!.effects.filter((e) => !e.id.startsWith('w_')); n.updateSetup(b.id, b.setup!); takeHandover(n, b, h, deps); return { n, b, h };
}

describe('Übergabe im echten Lauf', () => {
  for (const [k, region] of EXPEDITION_REGIONS.entries()) it(`${region}: dreimal übergeben, zu Ende gespielt, nichts doppelt`, { timeout: 240_000 }, () => {
    const at = region === 'skychain' ? [1, 3, 4] /* am fünften Glied liegt der Rastplatz, dort kehrt der Bot heim */ : region === 'mistsea' ? [1, 2, 3] : [1, 3, 6]; let moves = 0, opened = 0, late = 0; const rate: Record<string, number> = {}, most = (id: string, v: number) => { rate[id] = Math.max(rate[id] ?? 0, +v.toFixed(2)); };
    const r = playRun({ region, seed: 11 + k, boost: 2.2, maxMin: 30, full: region !== 'mistsea' /* der Rundgang des Bots kennt keine Inseln */, watch: (w, _me, ev) => { opened += ev.filter((e) => e.type === 'fx' && e.fx === 'chest_open').length; const c = w.state.run.cleared.length, caps = lootCaps(w, w.state.run.time, c); for (const p of w.players) { const l = w.lootOf(p.id); most('xp', l.xp / caps.xp); most('gold', (l.resources.gold ?? 0) / caps.gold); most('items', l.items.length / caps.items); most('kills', l.kills / caps.kills); most('boons', (w.state.run.boons[p.id] ?? []).reduce((s, b) => s + b.rank, 0) / caps.boons); for (const [id, v] of Object.entries(l.resources)) if (id !== 'gold') most('other', v / caps.other); } }, move: (w, me) => {
      if (moves >= at.length || w.state.run.cleared.length < at[moves]! || !quiet(w) || (late = (late + 1) % 90)) return null;
      moves++; const { n, b, h } = swap(w, me), was = { ...digest(w, me), cleared: [...h.run.cleared].sort((x, y) => x - y) }, now = digest(n, b), extra = w.state.pickups.length; expect(h.run.cleared).toEqual(expect.arrayContaining(w.state.run.cleared)); expect({ ...now, potions: 0 }).toEqual({ ...was, potions: 0 }); expect(n.lootOf(b.id).xp).toBe(w.lootOf(me.id).xp); expect(n.lootOf(b.id).items.length).toBeGreaterThanOrEqual(w.lootOf(me.id).items.length); if (!extra) expect(n.lootOf(b.id).resources).toEqual(w.lootOf(me.id).resources);
      if (moves < at.length) { n.addCompanion(b.id, 'c_healer', b.level); return { w: n, heroes: [b] }; }
      const mate = n.join(structuredClone(hero(new World(spec(region)), 'guardian', b.level, 2.2).setup!), b.id, 1); return { w: n, heroes: [b, mate] };
    } });
    console.log(region, r.phase, r.minutes, 'moves', moves, 'xp', r.xp, 'items', r.items, JSON.stringify(rate), r.stuck);
    expect(moves).toBe(3); expect(r.phase).toBe('victory'); const w = r.w, chests = w.state.interactables.filter((i) => i.kind === 'chest'); expect(opened).toBeLessThanOrEqual(chests.filter((c) => c.state === 2).length + 2);
    expect(new Set(w.state.run.cleared).size).toBe(w.state.run.cleared.length); expect(w.mem.keysLeft).toBe(0); if (!w.state.run.climb && !w.state.run.sea) expect(r.fights.filter((f) => f.kind === 'elite').length).toBe(w.map.rooms.filter((x) => x.type === 'elite').length); for (const p of w.players) { const u = w.lootOf(p.id).items.map((i) => i.uid); expect(new Set(u).size).toBe(u.length); } expect(Math.max(...Object.values(rate))).toBeLessThan(0.75);
  });
});

describe('Ereignisse und Rätsel', () => {
  /** Welt mit diesem Ereignis; alle Räume gelten als besucht und geräumt */
  const withEvent = (id: string) => { for (const region of EXPEDITION_REGIONS) for (let seed = 1; seed < 26; seed++) { const w = new World(spec(region, seed)), i = w.state.interactables.find((x) => x.data.event === id && !x.data.grave); if (!i) continue; const a = w.addPlayer(setupFor('guardian')); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); w.state.run.discovered = w.map.rooms.map((r) => r.id); w.state.run.cleared = w.map.rooms.filter((r) => r.type !== 'boss').map((r) => r.id); w.state.run.time = w.state.time = 600; return { w, a, i }; } throw new Error(`${id} kommt nicht vor`); };
  const ask = (w: World, a: Actor, i: Interactable) => { a.x = a.px = i.x; a.z = a.pz = i.z; eventDef(i.data.event)!.use(w, i, a); }, choose = (w: World, a: Actor, i: Interactable, option: string) => eventDef(i.data.event)!.choose!(w, a.id, option, i), same = (n: World, i: Interactable) => n.state.interactables.find((x) => x.id === i.id)!;
  const own = (w: World, i: Interactable, a: Actor, k = a.id) => w.mem.events?.[`${i.id}:${k}`];
  it('kennt jedes Ereignis und seine Merker', () => {
    // Ereignisse, die nichts behalten müssen: Der Zustand allein sagt alles, oder sie beginnen bewusst neu (siehe docs/ZUSAMMENSPIEL.md).
    const bare = allEvents().filter((e) => !e.keep).map((e) => e.id).sort(), alone = (id: string) => id.startsWith('prolog_'); expect(bare.filter((id) => !alone(id))).toEqual(['caged_messenger', 'empty_mirror', 'will_o_wisp']);
    // Die erste Mission spielt jeder allein, sie zieht nie um (tests/prolog.app.test.ts); ihre Dinge kommen in keiner anderen Karte vor.
    expect(bare.filter(alone)).toEqual(['prolog_cache', 'prolog_chest', 'prolog_fire', 'prolog_lever', 'prolog_shrine', 'prolog_well']); for (const region of EXPEDITION_REGIONS) for (let seed = 1; seed < 6; seed++) expect(new World(spec(region, seed)).state.interactables.some((i) => alone(String(i.data.event ?? '')))).toBe(false);
  });
  it('vereiste Tür: dieselbe Karte, befreit bleibt befreit; drinnen und beim Auftauen zieht niemand um', () => {
    const sp = { ...spec('woods', 5), door: { id: 'mill' as const } }, w = new World(sp, generateLevel(sp)), a = w.addPlayer(setupFor('guardian', { story: ['boss_frost_nurse'] })), door = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!; for (const r of w.map.rooms) w.mem.spawned[r.id] = true; w.state.run.discovered = w.map.rooms.map((r) => r.id); a.x = a.px = door.x + Math.sin(door.rot) * 1.5; a.z = a.pz = door.z + Math.cos(door.rot) * 1.5;
    expect(quiet(w)).toBe(true); expect(readHandover(wrap(giveHandover(w, a.id)))!.spec.door).toEqual({ id: 'mill' }); w.mem.thaw = { t: 1, i: door.id }; expect(quiet(w)).toBe(false); w.mem.thaw = undefined; w.mem.door = { id: 'mill' }; expect(quiet(w)).toBe(false); w.mem.door = null;
    door.state = 2; door.prompt = ''; w.state.run.doors = ['mill']; w.state.run.doorsClean = 1; w.state.run.tricked = 3; const { n } = swap(w, a), there = n.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!; expect([there.state, there.prompt]).toEqual([2, '']); expect(n.state.run).toMatchObject({ doors: ['mill'], doorsClean: 1, tricked: 3 });
    const bad = wrap(giveHandover(w, a.id)); (bad.spec as { door: unknown }).door = { id: 'kiln' }; expect(readHandover(bad)!.spec.door, 'Tür eines anderen Gebiets').toBeUndefined();
  });
  it('Frostkrone: Feuer brennen weiter, Kälte, Feuerzähler und der Friede mit dem Rudel gehen mit', () => {
    const { w, a, i } = withEvent('frost_hound'), lit = bowls(w).slice(0, 2); expect(lit).toHaveLength(2); for (const b of lit) InteractableHandlers.get('firebowl').use!(w, b, a); a.potions = 2; ask(w, a, i); choose(w, a, i, 'feed'); addCold(w, a, 47); a.mem.coldRate = FAST; w.state.run.frozen = true;
    const { n, b } = swap(w, a); expect(bowls(n).map((o) => [o.state, o.prompt])).toEqual(bowls(w).map((o) => [o.state, o.prompt])); expect(stageOf(b)).toBe(stageOf(a)); expect(b.mem.coldRate).toBe(FAST); expect(n.state.run.fires).toBe(2); expect(n.state.run.frozen).toBe(true); expect(n.mem.houndFriend).toBe(true); expect(same(n, i).state).toBe(2);
    // Erfundenes zählt nicht: kein Friede ohne den Leithund, keine tausend Feuer
    const h = readHandover(wrap(giveHandover(w, a.id)))! as any; h.world.mem.cold = { cold: 1e9, warm: -4, fires: 1e6, hounds: true }; h.world.things = h.world.things.filter((t: any) => w.state.interactables[t.n]?.data.event !== 'frost_hound'); const f = new World({ ...w.state.spec }, w.map), c = f.addPlayer(structuredClone(a.setup!)); takeHandover(f, c, h, deps); expect(f.mem.houndFriend).toBeFalsy(); expect(f.state.run.fires).toBeLessThan(200); expect(stageOf(c)).toBe(5);
  });
  it('Im Eis: Das Feuer taut den Mann drüben weiter auf', () => { const { w, a, i } = withEvent('frost_prisoner'); ask(w, a, i); choose(w, a, i, 'thaw'); for (let k = 0; k < 300; k++) { eventDef('frost_prisoner')!.tick!(w, i, 1 / 60); } const heat = own(w, i, a, 0)!.heat; expect(heat).toBeCloseTo(5, 1); const { n } = swap(w, a), j = same(n, i); expect(j.state).toBe(1); expect(j.prompt).toBe(''); expect(own(n, j, a, 0)!.heat).toBeCloseTo(heat); eventDef('frost_prisoner')!.tick!(n, j, 1); expect(own(n, j, a, 0)!.heat).toBeGreaterThan(heat); });
  it('Frostkrone: Feuer brennen weiter, Kälte, Feuerzähler und der Friede mit dem Rudel gehen mit', () => {
    const { w, a, i } = withEvent('frost_hound'), lit = bowls(w).slice(0, 2); expect(lit).toHaveLength(2); for (const b of lit) InteractableHandlers.get('firebowl').use!(w, b, a); a.potions = 2; ask(w, a, i); choose(w, a, i, 'feed'); addCold(w, a, 47); a.mem.coldRate = FAST; w.state.run.frozen = true;
    const { n, b } = swap(w, a); expect(bowls(n).map((o) => [o.state, o.prompt])).toEqual(bowls(w).map((o) => [o.state, o.prompt])); expect(stageOf(b)).toBe(stageOf(a)); expect(b.mem.coldRate).toBe(FAST); expect(n.state.run.fires).toBe(2); expect(n.state.run.frozen).toBe(true); expect(n.mem.houndFriend).toBe(true); expect(same(n, i).state).toBe(2);
    // Erfundenes zählt nicht: kein Friede ohne den Leithund, keine tausend Feuer
    const h = readHandover(wrap(giveHandover(w, a.id)))! as any; h.world.mem.cold = { cold: 1e9, warm: -4, fires: 1e6, hounds: true }; h.world.things = h.world.things.filter((t: any) => w.state.interactables[t.n]?.data.event !== 'frost_hound'); const f = new World({ ...w.state.spec }, w.map), c = f.addPlayer(structuredClone(a.setup!)); takeHandover(f, c, h, deps); expect(f.mem.houndFriend).toBeFalsy(); expect(f.state.run.fires).toBeLessThan(200); expect(stageOf(c)).toBe(5);
  });
  it('Im Eis: Das Feuer taut den Mann drüben weiter auf', () => { const { w, a, i } = withEvent('frost_prisoner'); ask(w, a, i); choose(w, a, i, 'thaw'); for (let k = 0; k < 300; k++) { eventDef('frost_prisoner')!.tick!(w, i, 1 / 60); } const heat = own(w, i, a, 0)!.heat; expect(heat).toBeCloseTo(5, 1); const { n } = swap(w, a), j = same(n, i); expect(j.state).toBe(1); expect(j.prompt).toBe(''); expect(own(n, j, a, 0)!.heat).toBeCloseTo(heat); eventDef('frost_prisoner')!.tick!(n, j, 1); expect(own(n, j, a, 0)!.heat).toBeGreaterThan(heat); });
  it('Schwurstein: Schwur, Zählstand und Frist gehen mit; der Lohn kommt genau einmal', () => {
    const { w, a, i } = withEvent('oathstone'); w.state.run.cleared = w.state.run.cleared.slice(0, 1); ask(w, a, i); choose(w, a, i, 'haste'); expect(own(w, i, a)).toMatchObject({ oath: 'haste' }); const { n, b } = swap(w, a), j = same(n, i); expect(own(n, j, b)).toEqual(own(w, i, a)); expect(j.state).toBe(0);
    ask(n, b, j); expect(n.drain().some((e) => e.type === 'dialog')).toBe(false); n.state.time = own(n, j, b).until + 1; eventDef('oathstone')!.tick!(n, j, 0.1); expect(b.mem.runFx).toEqual([{ id: 'w_brittle', value: 0.08 }]); expect(j.state).toBe(2);
  });
  it('Verlorene Seele folgt drüben weiter und bringt ihren Lohn', () => {
    const { w, a, i } = withEvent('lost_soul'); i.data.follow = 0; own(w, i, a) ?? 0; (w.mem.events ??= {})[`${i.id}:${a.id}`] = { met: true }; ask(w, a, i); choose(w, a, i, 'guide'); expect(i.state).toBe(1); for (let k = 0; k < 60; k++) w.step(); const { n, b } = swap(w, a), j = same(n, i), g = n.state.interactables.find((x) => x.data.grave && x.data.event === 'lost_soul')!;
    expect(j).toMatchObject({ state: 1, prompt: '', data: { follow: b.id } }); expect(g.state).toBe(1); expect(own(n, j, b, 0)).toMatchObject({ d0: own(w, i, a, 0).d0, ambush: own(w, i, a, 0).ambush }); b.x = b.px = g.x; b.z = b.pz = g.z; j.x = g.x; j.z = g.z; const xp = n.lootOf(b.id).xp; eventDef('lost_soul')!.tick!(n, j, 0.1); expect(j.state).toBe(2); expect(n.lootOf(b.id).xp).toBeGreaterThan(xp);
  });
  it('Blutprüfung zwischen zwei Runden, Kettenglied und Riss mitten in der Arbeit gehen weiter', () => {
    { const { w, a, i } = withEvent('blood_altar'); i.state = 1; i.prompt = 'Lohn holen oder weiterkämpfen'; i.data.round = 2; const { n } = swap(w, a); expect(same(n, i)).toMatchObject({ state: 1, prompt: 'Lohn holen oder weiterkämpfen', data: { round: 2 } }); }
    { const { w, a, i } = withEvent('glowing_link'); ask(w, a, i); choose(w, a, i, 'pull'); i.progress = 0.4; eventDef('glowing_link')!.tick!(w, i, 0.1); const { n } = swap(w, a); expect(same(n, i)).toMatchObject({ state: 1, prompt: 'Kette ziehen', hold: 8, progress: 0.4 }); }
    { const { w, a, i } = withEvent('open_rift'); i.progress = 0.3; a.x = i.x; a.z = i.z; eventDef('open_rift')!.tick!(w, i, 0.1); own(w, i, a, 0).called = 24; const { n, b } = swap(w, a), j = same(n, i); expect(j.state).toBe(1); expect(own(n, j, b, 0)).toMatchObject({ p: 0.3, called: 24 }); for (let k = 0; k < 30; k++) n.step(); expect(Number.isFinite(j.progress)).toBe(true); }
  });
  it('Händler, Waage, Würfel, Obelisk: Verkauftes bleibt verkauft, Entschiedenes entschieden', () => {
    for (const [id, m] of [['faceless_merchant', { met: true, stock: ['years', 'home', 'eye', 'clock'], sold: ['eye'] }], ['bone_dice', { n: 2, soul: true }], ['whisper_obelisk', { n: 3, order: [2, 0, 1] }], ['tide_basin', { depth: 2 }], ['honest_stall', { bought: ['salve', 'patch'] }], ['memorial_fire', { burned: true }]] as const) { const { w, a, i } = withEvent(id); (w.mem.events ??= {})[`${i.id}:${a.id}`] = structuredClone(m); const { n, b } = swap(w, a); expect(own(n, same(n, i), b), id).toEqual(m); }
  });
  it('Siegel, Geheimwand, Runen: Tor offen, Platten verbraucht, Truhe entriegelt, Reihenfolge gemerkt', () => {
    let seals = 0, walls = 0, levers = 0; for (const region of EXPEDITION_REGIONS) for (let seed = 1; seed < 9; seed++) {
      const w = new World(spec(region, seed)), a = w.addPlayer(setupFor('shade')); w.state.run.discovered = w.map.rooms.map((r) => r.id); w.state.run.time = w.state.time = 300; const list = w.state.interactables;
      for (const i of list) { if (i.kind === 'secret_wall') { InteractableHandlers.get('secret_wall').use(w, i, a); walls++; } else if (i.kind === 'sealed_gate') { const [p, q] = list.filter((x) => x.kind === 'rune_plate' && x.data.group === i.data.group), c = w.addCompanion(a.id, 'c_healer', 1); a.x = p!.x; a.z = p!.z; c.x = q!.x; c.z = q!.z; tickSeal(w, i, 1.3); w.removeActor(c.id); seals++; } else if (i.kind === 'lever' && !i.data.event) { startRunes(w, i); for (let k = 0; k < 400 && w.mem.runes[i.data.group].phase === 'show'; k++) tickRunes(w, i, 0.1); if (seed % 2) { a.x = 1e3; for (const k of w.mem.runes[i.data.group].order) { tickRunes(w, i, 0.1); const p = list.find((x) => x.kind === 'rune_plate' && x.data.group === i.data.group && x.data.rune === k)!; a.x = p.x; a.z = p.z; tickRunes(w, i, 0.1); } } else { w.mem.runes[i.data.group].fails = 1; w.mem.runes[i.data.group].phase = 'done'; i.state = 0; i.prompt = 'Runen erneut wecken'; for (const p of list) if (p.kind === 'rune_plate' && p.data.group === i.data.group) p.state = 0; } levers++; } }
      const { n, b } = swap(w, a), was = digest(w, a), now = digest(n, b); expect(now.gates).toEqual(was.gates); expect(now.things).toEqual(was.things); expect(now.secrets).toBe(was.secrets); for (const g in w.mem.runes) expect(n.mem.runes[g].order).toEqual(w.mem.runes[g].order);
    } expect(Math.min(seals, walls, levers)).toBeGreaterThan(0);
  });
});

describe('Gefälschte Übergaben', () => {
  const map = generateLevel(spec('woods', 5));
  const fresh = () => { const { w, p } = world({ seed: 5 }); return { w, h: wrap(giveHandover(w, p.id)) as any }; }, take = (h: any, steps = 20) => { const r = readHandover(h); if (!r) return null; const n = new World(spec(r.spec.regionId, r.spec.seed), r.spec.seed === 5 && r.spec.regionId === 'woods' ? map : undefined), b = n.addPlayer(setupFor('guardian')); takeHandover(n, b, r, deps); for (let k = 0; k < steps; k++) n.step(); return { n, b, l: n.lootOf(b.id) }; };
  const { w: forge, p: smith } = world(), item = (o: object = {}) => { return { ...rollItem(forge, smith, { min: 'rare' }), ...o }; };
  it('weist Köpfe ohne Sinn ab', () => { const { h } = fresh(); for (const bad of [null, 7, [], {}, { ...h, v: 2 }, { ...h, ticket: '' }, { ...h, ticket: 'a b' }, { ...h, rev: -1 }, { ...h, rev: 'x' }, { ...h, spec: { ...h.spec, regionId: 'hub' } }, { ...h, spec: { ...h.spec, seed: 1.5 } }, { ...h, spec: { ...h.spec, difficulty: '__proto__' } }, { ...h, openRun: null }]) expect(readHandover(bad)).toBeNull(); });
  it('deckelt Beute, Segen und Laufeffekte nach Zeit und Räumen', () => {
    const { w, h } = fresh(); Object.assign(h.loot, { xp: 1e12, kills: 1e9, damage: Infinity, resources: { gold: 1e9, voidcore: 1e9, moonwood: NaN, __proto__: { gold: 9 } }, items: Array.from({ length: 900 }, (_, k) => item({ uid: `u${k}` })) }); h.run.boons = Boons.all().map((b) => ({ id: b.id, rank: 99 })); h.hero = { x: 5, z: 5, f: 1, hp: 1e9, energy: 1e9, ult: 1e9, potions: 1e9 }; h.world.mem.fx = Array.from({ length: 500 }, () => ({ id: 'w_might', value: 5 })).concat({ id: 'g_block', value: 9 } as never);
    const r = take(h)!, caps = lootCaps(w, 0, 0); expect(r.l.xp).toBeLessThanOrEqual(caps.xp); expect(r.l.resources.gold).toBeLessThanOrEqual(caps.gold); expect(r.l.resources.voidcore).toBeLessThanOrEqual(caps.other); expect(r.l.resources.moonwood).toBeUndefined(); expect(r.l.items.length).toBeLessThanOrEqual(caps.items); expect(r.l.damage).toBe(0); expect(r.n.state.run.boons[r.b.id]!.reduce((s, b) => s + b.rank, 0)).toBeLessThanOrEqual(caps.boons);
    expect(r.b.hp).toBeLessThanOrEqual(r.b.stats.maxHp); expect(r.b.potions).toBeLessThan(20); expect(r.b.mem.runFx.reduce((s: number, e: { value: number }) => s + e.value, 0)).toBeLessThanOrEqual(0.8001); expect(r.b.mem.runFx.every((e: { id: string }) => e.id === 'w_might')).toBe(true);
  });
  it('nimmt nur Gegenstände, die hier fallen können, und keinen zweimal', () => {
    const { h } = fresh(), top = areaLevel(world({ seed: 5 }).w); h.loot.items = [item({ uid: 'a', itemLevel: 1 }), item({ uid: 'a', itemLevel: 1 }), item({ uid: 'b', itemLevel: top + 1 }), item({ uid: 'c', itemLevel: 1, upgrade: 10 }), item({ uid: 'd', itemLevel: 1, slot: 'nichts' }), item({ uid: 'e', itemLevel: 1 }), null, 'x']; h.loot.claimed = ['zz'];
    const r = readHandover(h)!, n = new World(spec('woods', 5)), b = n.addPlayer(setupFor('guardian')); takeHandover(n, b, r, { repair: repairItem, known: new Set(['e']) }); expect(n.lootOf(b.id).items.map((i) => i.uid)).toEqual(['a', 'e']); expect(n.lootOf(b.id).claimed).toEqual(['e']);
  });
  it('öffnet weder Bosstor noch Räume, die niemand erreicht haben kann', () => {
    const { h } = fresh(), w = world({ seed: 5 }).w, boss = w.map.rooms.find((r) => r.type === 'boss')!, keys = w.map.rooms.filter((r) => r.tags.includes('key')).map((r) => r.id), shut = w.state.gates.map((g) => g.closed); h.run.cleared = [...keys, boss.id]; h.run.discovered = [boss.id, ...keys, 999, 'x']; h.run.bossDown = true; h.world.gates = shut.map(() => false); h.hero.x = boss.x; h.hero.z = boss.z; h.world.things = [{ chest: 4, s: 0, x: boss.x, z: boss.z, room: boss.id }, { chest: 3, s: 0, x: 5, z: 5, room: 0 }, { n: -1, s: 2 }, { n: 1e9, s: 2 }, { n: 0, s: 7, d: { gate: 0, tier: 4 } }, null];
    const r = take(h)!; expect(r.n.state.gates.map((g) => g.closed)).toEqual(shut); expect(r.n.state.run.bossDown).toBeFalsy(); expect(r.n.state.run.bossId).toBe(0); expect(r.n.state.interactables.length).toBe(w.state.interactables.length); expect(r.n.room(r.b.x, r.b.z)).toBe(w.map.rooms.find((x) => x.type === 'start')!.id);
  });
  it('übersteht jeden Unsinn in jedem Feld, ohne die Welt zu beschädigen', { timeout: 60_000 }, () => {
    const junk = [null, undefined, NaN, Infinity, -1, 1e308, 'x', '__proto__', [], {}, [[]], [null], { length: 1e9 }, true], { h } = fresh(); h.world.mem.events = { 3: { all: { p: 0.5 }, own: {} } }; h.world.things = [{ n: 1, s: 2 }]; h.loot.items = [item({ uid: 'a', itemLevel: 1 })];
    const visit = (o: any, path: string[]) => { for (const k of Object.keys(o)) { for (const j of junk) { const c = structuredClone(h); let t = c; for (const q of path) t = t[q]; t[k] = j; const r = take(c, 0); if (!r) continue; for (const v of [r.b.x, r.b.z, r.b.hp, r.b.energy, r.b.ult, r.b.stats.maxHp, r.b.stats.power, r.l.xp, r.n.state.run.time, r.n.state.mood.eclipse]) expect(Number.isFinite(v), `${[...path, k].join('.')} = ${String(j)}`).toBe(true); expect(r.b.hp).toBeGreaterThan(0); } if (path.length < 3 && o[k] && typeof o[k] === 'object') visit(o[k], [...path, k]); } };
    visit({ run: h.run, hero: h.hero, loot: h.loot, world: { things: h.world.things, mem: h.world.mem } }, []); expect(({} as any).gold).toBeUndefined();
  });
});
