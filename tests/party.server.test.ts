/** Betrieb auf dem Spielserver: viele Welten in einem Prozess, lange Laufzeit, feindliche Eingaben. Regeln in docs/SERVER.md, 1.3 und 3. */
import { bars } from '../src/sim/world/shared';
import { describe, expect, it } from 'vitest';
import { input, run, setupFor, spec } from './helpers';
import { arenaWorld, drive, hero } from './ai.bot';
import { arena, foe } from './combat.kit';
import { BTN, type Actor, type GameCommand, type PlayerInput, type PlayerSetup } from '../src/contracts/sim';
import type { ClassId, RegionId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import * as registry from '../src/sim/registry';
import { Boons, Effects, Regions } from '../src/sim/registry';
import { grantBoon } from '../src/sim/combat/boons';
import { runEffects } from '../src/sim/combat/effects';
import { Nav, adoptNav, navOf, prepareNav } from '../src/sim/ai/nav';
import { generateLevel } from '../src/sim/world/generator';
import { stampGates, walkMask } from '../src/sim/world/gen/validate';
import { showDialog } from '../src/sim/world/dialogs';
import { LEGENDARIES } from '../src/data/legendaryIds';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'];
/** Alles Übertragbare samt Zufallsstand; `mem` bleibt außen vor. */
const print = (w: World) => JSON.stringify([w.state, w.rng.next()], (k, v) => (k === 'mem' ? undefined : v));
/** Erste nicht endliche Zahl im Zustand */
function broken(v: unknown, path = 'state'): string {
  if (typeof v === 'number') return Number.isFinite(v) ? '' : `${path} = ${v}`; if (!v || typeof v !== 'object') return '';
  for (const k in v) { if (k === 'mem') continue; const b = broken((v as Record<string, unknown>)[k], `${path}.${k}`); if (b) return b; } return '';
}
const REGIONS: RegionId[] = ['woods', 'valtheris', 'ashlands', 'sanctum'];
/** Bosskampf zu viert mit Legendären und Segen; bricht nach jedem Tick ab, damit sich Welten verschachteln lassen. */
function* battle(n: number, sec: number): Generator<World> {
  const region = REGIONS[n % 4]!, level = Regions.get(region).level, w = arenaWorld({ region, seed: 11 + n, r: 17 }), all = CLASSES.map((c) => hero(w, c, level, 1.5));
  for (const [k, h] of all.entries()) {
    w.command(h.id, { cmd: 'setup', setup: { ...h.setup!, effects: [...h.setup!.effects, ...LEGENDARIES.filter((_, i) => i % 4 === (k + n) % 4).map((l) => ({ id: l.id, value: l.value }))] } });
    for (const b of Boons.all().filter((x) => !x.classId || x.classId === h.defId)) grantBoon(w, h.id, b.id);
  }
  const enemies = Regions.get(region).enemies; w.state.run.bossId = w.spawnEnemy(Regions.get(region).boss!, 40, 31, { level, roomId: 0 }).id; for (let i = 0; i < 8; i++) w.spawnEnemy(enemies[i % enemies.length]!.id, 33 + i * 2, 28, { level, roomId: 0 });
  for (let t = 0; t < sec * 60; t++) { for (const h of all) { h.hp = Math.max(h.hp, h.downed ? 0 : h.stats.maxHp * 0.5); drive(w, h, { seed: h.id }); } w.step(); w.drain(); yield w; }
}
const finish = (g: Generator<World>) => { let w!: World; for (const x of g) w = x; return print(w); };

describe('Werte nach Segen', () => {
  it('ein Segen bringt auch bei absurden Effekten kein NaN und kein Leben null', () => {
    const w = arenaWorld({ seed: 3 }), h = w.addPlayer({ ...setupFor('guardian'), effects: ['st_hp', 'st_haste', 'st_energy', 'st_stamina', 'st_move', 'st_power', 'st_poise'].map((id) => ({ id, value: -100 })) });
    for (const b of Boons.all().slice(0, 12)) { grantBoon(w, h.id, b.id); w.step(); expect(broken(w.state), b.id).toBe(''); expect(h.stats.maxHp).toBeGreaterThan(0); expect(h.stats.attackSpeed).toBeGreaterThan(0); }
  });
});

describe('Raum abriegeln', () => {
  it('eingestempelte Tore ergeben dieselbe Fläche wie eine Neuberechnung', () => {
    for (const region of ['woods', 'citadel'] as const) {
      const m = generateLevel(spec(region, 5)), base = walkMask(m, 0.45);
      for (const r of m.rooms) { const gates = m.gates.filter((g) => bars(g, r.id)); if (gates.length) expect(stampGates(base.slice(), m, 0.45, gates)).toEqual(walkMask(m, 0.45, gates)); }
    }
  });
});

describe('Mehrere Welten in einem Prozess', () => {
  it('vier verschachtelte Welten verlaufen bitgenau wie einzeln', () => {
    const alone = [0, 1, 2, 3].map((n) => finish(battle(n, 12))), mixed = [0, 1, 2, 3].map((n) => battle(n, 12)), last: World[] = [];
    for (let open = true; open; ) { open = false; mixed.forEach((g, k) => { const r = g.next(); if (!r.done) { last[k] = r.value; open = true; } }); }
    expect(last.map(print)).toEqual(alone);
  });
  it('eine Ausnahme in einer Welt verändert keine andere', () => {
    let nested = 0; Effects.add('test_throw', { id: 'test_throw', onHit: ({ w, a, target }: any) => { if (++nested > 2) { nested = 0; throw new Error('Absicht'); } runEffects(w, a, 'onHit', { target, amount: 1, crit: false, heavy: false, element: 'fire', tags: [] }); } });
    const clean = finish(battle(1, 6)), other = battle(1, 6), { w, p } = arena('guardian', { effects: [{ id: 'test_throw', value: 1 }] }), e = foe(w, p); let thrown = 0, seen!: World;
    for (const x of other) { seen = x; input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: w.state.tick % 2 ? BTN.attack : 0 }); try { w.step(); } catch { thrown++; } w.drain(); }
    expect(thrown).toBeGreaterThan(3); expect(print(seen)).toBe(clean);
  });
  it('Kämpfe verändern keine gemeinsamen Vorlagen', () => {
    const seen = new Set<object>(), freeze = (o: any) => { if (!o || typeof o !== 'object' || seen.has(o) || ArrayBuffer.isView(o)) return; seen.add(o); if (!(o instanceof Map)) Object.freeze(o); for (const v of o instanceof Map ? o.values() : Object.values(o)) freeze(v); };
    for (const r of Object.values(registry)) if (r && typeof r === 'object' && 'all' in r) for (const d of (r as { all(): unknown[] }).all()) freeze(d); expect(seen.size).toBeGreaterThan(1000);
    for (const n of [4, 5, 6, 7]) finish(battle(n, 6));
  });
  it('vorab gerechneter Freiraum ergibt denselben Verlauf und wird nicht neu berechnet', () => {
    const map = generateLevel(spec('woods', 9)), sent = structuredClone({ map, nav: prepareNav(map) }), play = (w: World) => { const p = w.addPlayer(setupFor()), r = w.map.rooms.find((x) => x.type === 'combat')!; p.x = p.px = r.x; p.z = p.pz = r.z; p.stats.maxHp = p.hp = 1e6; run(w, 8); return print(w); };
    adoptNav(sent.map, sent.nav); const w = new World(spec('woods', 9), sent.map), before = structuredClone(sent.nav); expect(play(w)).toBe(play(new World(spec('woods', 9), map))); expect(navOf(w).ground).toBe(sent.nav); expect(sent.nav).toEqual(before); expect(new Nav(map).ground).not.toBe(sent.nav);
  });
});

describe('Lange Laufzeit', () => {
  it('Kommen und Gehen in der Zuflucht hinterlässt nichts', () => {
    const w = new World(spec('hub', 3)), join = () => { const p = w.addPlayer(setupFor(CLASSES[w.players.length % 4])); showDialog(w, p.id, { id: 'x', kind: 'talk', title: '', text: '', options: [] }, 'story_line', {}, true); w.command(p.id, { cmd: 'ping', x: 5, z: 5 }); return p; }, count = () => [...Object.values(w.state.run.loot), ...Object.values(w.state.run.boons)].length + ['dialogLines', 'pings', 'story', 'storyBefore', 'dialogs'].reduce((n, k) => n + Object.keys(w.mem[k] ?? {}).length, 0);
    for (let i = 0; i < 4; i++) join(); run(w, 1); const first = count(); expect(first).toBeGreaterThan(8);
    for (let i = 0; i < 40; i++) { w.playerLeft(w.players[0]!.id); join(); run(w, 0.6); } expect(count()).toBe(first); expect(w.inputs.size).toBe(4); expect(w.state.actors.filter((a) => a.kind === 'player')).toHaveLength(4);
  });
  it('Puppen und Gegner vergessen verschwundene Geister, ohne die Zielwahl zu ändern', () => {
    const w = new World(spec('hub', 3)), p = w.addPlayer(setupFor('soulcaller')); run(w, 0.1); const d = w.state.actors.find((a) => a.kind === 'enemy')!, e = w.spawnEnemy('lost', p.x + 30, p.z);
    for (let i = 0; i < 100; i++) { d.mem.threat = { ...d.mem.threat, [90000 + i]: 50 }; } d.mem.threat[p.id] = 5; e.mem.threat = { 90000: 1e-18, 90001: 0.5, [p.id]: 1e-18 }; run(w, 10.1); expect(Object.keys(d.mem.threat)).toEqual([`${p.id}`]); expect(Object.keys(e.mem.threat).sort()).toEqual([`${p.id}`, '90001'].sort());
  });
});

// ------------------------------------------------------------ Unerwartete Eingaben
const JUNK: any[] = [NaN, Infinity, -Infinity, 1e308, -1e308, -1, 0.5, 2 ** 40, undefined, null, '', '5', 'a'.repeat(1e5), '__proto__', 'constructor', 'toString', {}, [], true, 10n, Symbol('x'), () => 1];
describe('Unerwartete Eingaben', () => {
  const sound = (w: World, what: string) => { const b = broken(w.state); if (b) throw new Error(`${what}: ${b}`); };
  const text = (v: unknown) => (typeof v === 'string' ? v.slice(0, 20) : typeof v === 'object' && v ? JSON.stringify(v).slice(0, 60) : String(v));
  function four() { const { w, p } = arena('guardian'); for (const c of CLASSES.slice(1)) w.addPlayer(setupFor(c)); for (let i = 0; i < 4; i++) foe(w, p, 2 + i, i - 1); return { w, all: w.players }; }

  it('PlayerInput: jedes Feld mit jedem Unsinn, dazu fremde, eigene und gefallene Ziele', () => {
    const { w, all } = four(), good: PlayerInput = { seq: 1, mx: 0.5, mz: 0.5, aimX: all[0]!.x + 3, aimZ: all[0]!.z, buttons: 0, targetId: 0 }, keys = Object.keys(BTN) as (keyof typeof BTN)[]; let k = 0;
    const send = (i: any, what: string) => { for (const h of all) { h.energy = 1e3; h.stats.maxEnergy = 1e3; h.stamina = h.stats.maxStamina; h.ult = 100; h.cooldowns = {}; h.hp = h.stats.maxHp; w.inputs.set(h.id, i && typeof i === 'object' && !Array.isArray(i) ? { buttons: BTN[keys[k++ % keys.length]!], ...i } : i); } for (let t = 0; t < 3; t++) w.step(); w.drain(); sound(w, what); };
    for (const v of JUNK) { send(v, `Eingabe ${text(v)}`); for (const f of ['mx', 'mz', 'aimX', 'aimZ', 'buttons', 'targetId', 'seq']) for (let n = 0; n < 4; n++) { const { buttons: _b, ...rest } = good; send({ ...rest, [f]: v }, `${f} ${text(v)}`); } }
    all[3]!.dead = true; for (const id of [all[0]!.id, all[3]!.id, 987654, w.state.actors.at(-1)!.id]) for (let n = 0; n < 26; n++) { const { buttons: _b, ...rest } = good; send({ ...rest, targetId: id }, `Ziel ${id}`); }
    w.inputs.clear(); run(w, 0.1); sound(w, 'ohne Eingabe');
  });
  it('gültige Eingaben und Charaktere bleiben dieselben Objekte', () => {
    const { w, all } = four(), i: PlayerInput = { seq: 7, mx: 0.2, mz: -1.4, aimX: 3, aimZ: 90, buttons: 0x1fff, targetId: 12 }; w.inputs.set(all[0]!.id, i); w.step(); expect(w.inputs.get(all[0]!.id)).toBe(i);
    for (const c of CLASSES) { const s = setupFor(c); w.updateSetup(all[1]!.id, s); expect(all[1]!.setup).toBe(s); expect(w.addPlayer(s).setup).toBe(s); }
  });
  it('GameCommand: unbekannte Befehle, falsche Typen, Namen aus dem Prototyp', () => {
    const { w, all } = four(), p = all[0]!; showDialog(w, p.id, { id: 'frage', kind: 'choice', title: 'a', text: 'b', options: [{ id: 'ja', label: 'Ja' }] }, 'story_line', {}, true); const send = (c: any) => { w.command(p.id, c as GameCommand); w.command(987654, c); w.command(c, { cmd: 'abandon' }); };
    for (const v of JUNK) { send(v); send({ cmd: v }); for (const cmd of ['dialog', 'ping', 'setup']) { send({ cmd }); send({ cmd, dialogId: v, option: v, x: v, z: v, setup: v }); send({ cmd, dialogId: 'frage', option: v, x: 1, z: v }); send({ cmd, dialogId: v, option: 'ja' }); } }
    expect(w.state.run.phase).toBe('active'); expect(w.mem.dialogs[`${p.id}:frage`]).toBeDefined(); w.command(p.id, { cmd: 'dialog', dialogId: 'frage', option: 'ja' }); expect(w.mem.dialogs[`${p.id}:frage`]).toBeUndefined(); run(w, 0.1); sound(w, 'Befehle');
  });
  it('PlayerSetup: jedes Feld mit jedem Unsinn, beim Beitritt und mitten im Kampf', () => {
    const { w, all } = four(), base = setupFor('arcanist'), h = all[1]!, keys = Object.keys(base) as (keyof PlayerSetup)[]; adoptNav(w.map, prepareNav(w.map)); // spart je neuer Welt den Aufbau
    const mash = (what: string) => { h.hp = h.stats.maxHp; h.energy = h.stats.maxEnergy; h.ult = 100; h.cooldowns = {}; for (const b of [BTN.a1, BTN.a3, BTN.ult, BTN.special, BTN.heavy, BTN.attack]) { h.action = null; input(w, h.id, { mx: 1, buttons: b, aimX: h.x + 2, aimZ: h.z }); w.step(); input(w, h.id, {}); w.step(); } w.drain(); sound(w, what); };
    const send = (s: any, what: string) => { w.command(h.id, { cmd: 'setup', setup: s }); mash(what); const fresh = new World(spec(), w.map), a = fresh.addPlayer(s); fresh.step(); sound(fresh, `Beitritt ${what}`); expect(a.hp, what).toBeGreaterThan(0); };
    for (const v of JUNK) {
      send(v, `Charakter ${text(v)}`); for (const k of keys) send({ ...base, [k]: v }, `${k} ${text(v)}`); for (const k in base.stats) send({ ...base, stats: { ...base.stats, [k]: v } }, `stats.${k} ${text(v)}`);
      send({ ...base, abilities: [v, v, v, v] }, `Fähigkeiten ${text(v)}`); send({ ...base, effects: [v, { id: v, value: v }, { id: 'st_hp', value: v }, { id: 'st_haste', value: v }] }, `Effekte ${text(v)}`); send({ ...base, look: { weapon: v, armorTier: v, weaponTier: v, tint: v }, story: [v] }, `Aussehen ${text(v)}`);
    }
    for (const id of ['e_claw', 'cg_challenge', 'dodge', 'gibtsnicht']) send({ ...base, abilities: [id, id, id, id], ultimate: id, special: id }, `Fähigkeit ${id}`);
  });
  it('jeder Effekt mit extremen Werten lässt alle Zahlen endlich', () => {
    const { w, all } = four(), h = all[1]!, e = w.state.actors.find((a) => a.kind === 'enemy')!; for (const value of [-1e4, -100, 1e4]) for (const id of [...Effects.ids()].filter((x) => x !== 'test_throw')) { w.updateSetup(h.id, { ...setupFor('arcanist'), effects: [{ id, value }] }); h.dead = h.downed = false; h.hp = h.stats.maxHp; h.action = null; h.cooldowns = {}; w.damage(h, e, { amount: 1, element: 'fire' }); w.damage(e, h, { amount: 1, element: 'fire' }); input(w, h.id, { mx: 1, buttons: w.state.tick % 4 < 2 ? BTN.attack : BTN.dodge }); w.step(); w.step(); w.drain(); sound(w, `${id} ${value}`); }
  });
  it('Aufrufe für Gegangene und unbekannte Begleiter schaden nicht', () => {
    const { w, all } = four(), [a, b, c, d] = all as [Actor, Actor, Actor, Actor]; w.playerLeft(b.id); w.playerLeft(b.id); w.updateSetup(b.id, setupFor()); w.command(b.id, { cmd: 'abandon' }); expect(w.state.run.phase).toBe('active'); w.reopenDialogs(b.id); w.inputs.set(b.id, { seq: 0, mx: 1, mz: 0, aimX: 0, aimZ: 0, buttons: 1, targetId: 0 });
    w.playerLeft(c.id); const mate = w.playerLeft(d.id, '__proto__' as never); expect(mate?.kind).toBe('companion'); run(w, 10.1); sound(w, 'Gegangene'); expect(w.players).toEqual([a]); expect(w.inputs.size).toBe(1);
  });
});
