/** Etappe 5 und 6 aus der Sicht von jemandem, der sie zum ersten Mal spielt: Regeln vor dem Schaden, Ziele mit Grund, nichts wiederholt sich endlos. */
import { CAPTAIN_IDS } from '../src/contracts/ids';
import { linkFlag } from '../src/data/hunts/captains';
import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import { ISLANDERS } from '../src/data/npcs/sea';
import { NPCS, npcById } from '../src/data/npcs';
import { gateOpen } from '../src/data/story/types';
import { storyOf } from '../src/sim/world/api';
import { Abilities, InteractableHandlers } from '../src/sim/registry';
import { FIRST_WARN, WARN } from '../src/sim/world/climb/pull';
import { boltsOf } from '../src/sim/world/climb/tasks';
import { boatOf } from '../src/sim/world/sea/boat';
import { EBB, FLOOD, updateTide } from '../src/sim/world/sea/tide';
import { fightsOf, startFight } from '../src/sim/world/encounters';
import { World } from '../src/sim/World';
import { input, setupFor, spec, world } from './helpers';
import { sailTo } from './sea.bot';

const toasts = (ev: SimEvent[]) => ev.flatMap((e) => (e.type === 'toast' ? [e.text] : []));
const steps = (w: World, sec: number, each?: () => void) => { const ev: SimEvent[] = []; for (let i = 0; i < sec * 60; i++) { each?.(); w.step(); ev.push(...w.drain()); } return ev; };

describe('Die Kette hinauf', () => {
  const climb = () => { const w = new World(spec('skychain', 5)), h = w.addPlayer(setupFor()); h.stats.maxHp = h.hp = 1e6; w.step(); return { w, h }; };
  const go = (w: World, h: Actor, k: number) => { const r = w.map.rooms[k]!, p = w.freeSpot(r.x, r.z, h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; w.mem.climb.at = k; w.mem.climb.phase = 'walk'; };
  it('kündigt den ersten Zug länger an als die folgenden', () => {
    const { w, h } = climb(); go(w, h, 1); const waits: number[] = []; let seen = 0;
    steps(w, 45, () => { h.hp = h.stats.maxHp; for (const a of w.state.actors) if (a.team === 'foes') a.hp = a.stats.maxHp; const p = w.state.run.climb!.pull; if (p && p.at !== seen) { seen = p.at; waits.push(p.at - w.state.time); } });
    expect(waits.length).toBeGreaterThanOrEqual(2); expect(waits[0]).toBeGreaterThan(FIRST_WARN - 0.1); expect(waits[1]).toBeLessThanOrEqual(WARN + 0.1);
  });
  it('sagt am Rastplatz, dass man heimkehren kann, wie lange eine Last bleibt und wer als Nächstes wartet', () => {
    const { w, h } = climb(); w.state.run.climb!.height = 5; w.state.run.climb!.smiths = 1; go(w, h, 6); const d = steps(w, 1).find((e) => e.type === 'dialog');
    expect(d?.type === 'dialog' && [d.dialog.text, ...d.dialog.options.map((o) => o.desc)].join(' ')).toMatch(/Arnulf.*heimkehren.*bis zum Ende/s); w.command(h.id, { cmd: 'dialog', dialogId: d?.type === 'dialog' ? d.dialog.id : '', option: 'way_0' }); steps(w, 1); expect(w.state.run.objective).toBe('Steigt weiter zu Arnulf oder kehrt heim');
  });
  it('zeigt am Rastplatz auch dem, der nicht wählt, welche Strecken zur Wahl stehen', () => {
    const { w, h } = climb(), g = w.addPlayer(setupFor('arcanist')); w.state.run.climb!.height = 5; go(w, h, 6); const ev = steps(w, 1), d = ev.find((e) => e.type === 'dialog' && e.playerId === h.id), told = ev.flatMap((e) => (e.type === 'toast' && e.playerId === g.id ? [e.text] : []));
    const names = d?.type === 'dialog' ? d.dialog.options.slice(0, 2).map((o) => o.label) : []; expect(names).toHaveLength(2); for (const n of names) expect(told.some((t) => t.startsWith(`Zur Wahl: ${n}. Lohn: `))).toBe(true); expect(ev.some((e) => e.type === 'toast' && e.playerId === h.id && /Zur Wahl/.test(e.text))).toBe(false);
  });
  it('erklärt einmal, warum ein gelöster Bolzen wieder fest ist', () => {
    const { w, h } = climb(); go(w, h, 2); w.mem.climb.task = 'bolts'; const b = boltsOf(w, 2); expect(b.length).toBe(3); const all: string[] = [];
    for (let k = 0; k < 2; k++) { const f = w.spawnEnemy('link_mender', b[k]!.x + 1.5, b[k]!.z); b[k]!.state = 2; f.mem.bolt = b[k]!.id; f.mem.fixHp = f.hp; const def = Abilities.get('mender_fix'); def.onEnd!({ w, a: f, def } as never); expect(b[k]!.state).toBe(0); all.push(...toasts(w.drain())); }
    expect(all.filter((t) => /Flickgeselle/.test(t))).toHaveLength(1);
  });
  it('schickt in der Zuflucht zu Arnulf, wenn nur Frauke besiegt ist', () => {
    const line = (extra: string[]) => { const flags = [...NPCS.flatMap((n) => n.talks.map((t) => t.id)), ...['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper'].map((b) => `boss_${b}`), 'links_11', ...CAPTAIN_IDS.map(linkFlag), ...extra], { w, p } = world({ region: 'hub', empty: true, setup: { story: flags } }); for (const f of flags) storyOf(w, p.id).add(f); steps(w, 2); return w.state.run.objective; };
    expect(line([])).toBe('Geht durch das Portal und steigt die Kette hinauf'); expect(line(['boss_chain_daughter'])).toBe('Steigt die Kette hinauf bis zu Arnulf am zweiten Amboss');
  });
});

describe('Das Nebelmeer', () => {
  const sea = () => { const w = new World(spec('mistsea', 42)), h = w.addPlayer(setupFor()); h.stats.maxHp = h.hp = 1e6; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); return { w, h }; };
  it('erklärt Ebbe und Flut je einmal und ruft danach nur noch, wen die Flut erwischt', () => {
    const { w, h } = sea(), t = toasts(steps(w, (EBB + FLOOD) * 3)).filter((x) => /Gleich kommt die/.test(x)); expect(t).toHaveLength(2); expect(t.map((x) => /Ebbe/.test(x))).toEqual([true, false]);
    const m = w.map, k = [...m.sea!.bar].findIndex((v) => v === 1), late = toasts(steps(w, EBB + FLOOD, () => { if (!w.state.run.sea!.flood) { h.x = h.px = (k % m.w) + 0.5; h.z = h.pz = Math.floor(k / m.w) + 0.5; } })).filter((x) => /Gleich kommt die Flut/.test(x)); expect(late).toHaveLength(1);
  });
  it('erklärt die Gezeiten nicht mitten in einem verschlossenen Kampf, sondern beim nächsten Mal', () => {
    const { w } = sea(), sum = w.state.run.sea!, tide = (t: string) => /Gleich kommt die/.test(t); startFight(w, w.map.rooms.find((r) => r.tags.includes('key'))!.id, { kind: 'key', lock: true, waves: [[]] }); const f = fightsOf(w)[0]!;
    const turn = () => { sum.turn = w.state.time + 5; updateTide(w, 0.01); return toasts(w.drain()).filter(tide); }; f.active = f.locked = true; f.done = false; w.mem.tideTold = false; expect(turn()).toHaveLength(0);
    f.done = true; w.mem.tideTold = false; expect(turn()).toHaveLength(1); w.mem.tideTold = false; expect(turn()).toHaveLength(0);
  });
  it('wer dem Pfeil auf See genau folgt, kommt von überall an und bleibt an keiner Landspitze hängen', () => {
    // An diesen Stellen zeigte der Pfeil früher über eine Landspitze hinweg
    for (const [seed, x, z, lit] of [[42, 109.9, 206.1, []], [42, 108.5, 194, []], [7, 222.6, 166.9, ['reef']], [99, 244.8, 159.1, ['reef']], [511, 201.5, 192.9, ['reef']]] as const) {
      const w = new World(spec('mistsea', seed)), h = w.addPlayer(setupFor()); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); steps(w, 0.2); InteractableHandlers.get('boat').use(w, boatOf(w)!, h); const b = boatOf(w)!, L = w.map.sea!.landings;
      for (const ebb of [false, true]) for (const rot of [0, 1.6, 3.1, 4.7]) {
        w.state.run.sea!.flood = !ebb; w.state.run.sea!.turn = w.state.time + 50; Object.assign(b, { x, z, rot, data: { ...b.data, v: 0 } }); w.state.run.sea!.lit = [...lit] as never; w.mem.seaAim = undefined; let there = false;
        for (let i = 0; i < 6000 && !there; i++) { b.data.hull = 100; const g = w.state.run.goal!, a = Math.atan2(g.x - b.x, g.z - b.z); input(w, h.id, { mx: Math.sin(a), mz: Math.cos(a) }); w.step(); there = i > 30 && L.some((l) => l.isle !== 'pier' && dist(l.bx, l.bz, b.x, b.z) < 3.5 && dist(l.bx, l.bz, g.x, g.z) < 1); } w.drain();
        expect(there, `${seed}, ${ebb ? 'Ebbe' : 'Flut'}: von ${x},${z} bis ${b.x.toFixed(1)},${b.z.toFixed(1)}`).toBe(true);
      }
    }
  }, 60_000);
  it('verschont das erste Kentern, solange noch niemand Runa besiegt hat', () => {
    const wreck = (story: string[]) => { const w = new World(spec('mistsea', 42)), h = w.addPlayer(setupFor('guardian', { story })); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); steps(w, 0.2); InteractableHandlers.get('boat').use(w, boatOf(w)!, h); const b = boatOf(w)!; return { w, h, b, sink: () => { b.data = { ...b.data, hull: 1 }; w.spawnZone({ look: 'sea_back', element: 'physical', team: 'foes', ownerId: 0, x: b.x, z: b.z, shape: { k: 'circle', r: 3 }, arm: 0.1, life: 1, tags: [] }); return toasts(steps(w, 1.5)); } }; };
    const first = wreck([]), sea = first.w.state.run.sea!, full = first.h.hp; expect(first.sink().some((t) => /fast gekentert/.test(t))).toBe(true); expect(first.b.state).toBe(1); expect(first.b.data.hull).toBeGreaterThan(20); expect(sea.sunk).toBe(0); expect(first.h.hp).toBe(full);
    first.sink(); expect(sea.sunk).toBe(1); expect(first.b.state).toBe(0); const old = wreck(['boss_fleet_captain']); old.sink(); expect(old.w.state.run.sea!.sunk).toBe(1);
  });
  it('nennt im Kampf den, der das Feuer bewacht', () => {
    const { w, h } = sea(), r = w.map.rooms.find((q) => w.state.interactables.some((i) => i.kind === 'signal_fire' && i.roomId === q.id && i.data.isle === 'wrecks'))!; w.mem.spawned[r.id] = false; const p = w.freeSpot(r.x, r.z, h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; const seen = new Set<string>();
    steps(w, 30, () => { h.hp = h.stats.maxHp; for (const a of w.state.actors) if (a.team === 'foes' && !a.dead && !a.midboss && !a.boss) w.damage(h, a, { amount: 1e7, flat: true, element: 'physical' }); seen.add(w.state.run.objective); });
    expect([...seen].some((t) => /^Macht den Weg zum Signalfeuer frei · Welle 1 von \d$/.test(t))).toBe(true); expect([...seen]).toContain('Bezwingt: Harm, der Bootsmann'); expect([...seen].some((t) => /Überlebt/.test(t))).toBe(false);
  });
  it('sagt beim ersten Rücken unter dem Boot, was zu tun ist, und danach nichts mehr', () => {
    const { w, h } = sea(); steps(w, 0.2); InteractableHandlers.get('boat').use(w, boatOf(w)!, h); const all: string[] = []; let backs = 0, last = 0;
    for (const isle of ['reef', 'wrecks', 'holm']) sailTo(w, w.map.sea!.landings.findIndex((l) => l.isle === isle), () => { boatOf(w)!.data.hull = 100; for (const z of w.state.zones) if (z.look === 'sea_back' && z.id > last) { last = z.id; backs++; } all.push(...toasts(w.drain())); });
    expect(backs).toBeGreaterThan(1); expect(all.filter((t) => t === 'Unter euch bewegt sich etwas Großes! Rudert schnell zur Seite.')).toHaveLength(1);
  });
  it('Swantje begrüßt im Hof niemanden, als käme er gerade aus dem Nebel', () => {
    const open = (flags: string[]) => ISLANDERS[0]!.talks.filter((t) => gateOpen(t, new Set(flags), new Set(flags))).map((t) => t.id);
    expect(open(['isle_holm'])).toEqual(['talk_swantje_falk']); expect(open(['isle_holm', 'boss_fleet_captain'])).toEqual(['talk_swantje_harbor']); expect(open(['boss_fleet_captain'])).toEqual(['talk_swantje_harbor']);
    const a = npcById('swantje')!.talks.find((t) => t.id === 'talk_swantje_harbor')!.steps.meet!; expect(a.text).toContain('Ich bin Swantje Falk'); /* wer sie schon kennt, dem stellt sie sich nicht noch einmal vor */ expect(a.alt!.map(([f]) => f)).toEqual(['done_sea_keel', 'talk_swantje_falk']); for (const [, text] of a.alt!) expect(text).not.toContain('Ich bin Swantje');
  });
});
