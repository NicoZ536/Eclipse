/** Beute, Erfahrung, Interaktion und Ereignisse mit drei und vier Helden: jeder genau einmal, nichts hängt an einem, der fehlt. */
import { bars } from '../src/sim/world/shared';
import { rewardScale } from '../src/sim/world/api';
import { describe, expect, it } from 'vitest';
import { input, run, setupFor, spec, world } from './helpers';
import { BTN, type Actor, type DialogSpec, type Interactable, type SimEvent } from '../src/contracts/sim';
import { EXPEDITION_REGIONS, type ClassId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { Boons, InteractableHandlers } from '../src/sim/registry';
import { offerBoons } from '../src/sim/world/api';
import { startFight } from '../src/sim/world/encounters';
import { eventDef } from '../src/sim/world/events/registry';
import { generateLevel } from '../src/sim/world/generator';
import { knockDown } from '../src/sim/combat/downed';
import { rollDrops } from '../src/sim/loot';
import { lostSoul, merchant } from '../src/data/npcs/wayside';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], MET = [...merchant.talks, ...lostSoul.talks].map((t) => t.id);
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const group = (n: number, seed = 5) => { const { w, p } = world({ region: 'woods', seed, empty: true }), all = [p]; for (const c of CLASSES.slice(1, n)) all.push(w.addPlayer(setupFor(c))); return { w, all }; };
const kill = (w: World, by: Actor | null, a: Actor) => w.damage(by, a, { amount: 1e9, flat: true, element: 'physical', secondary: true });
const bleed = (w: World, a: Actor) => { knockDown(w, a); a.bleedout = 0.01; run(w, 0.05); expect(a.dead).toBe(true); };

// ------------------------------------------------------------ Ereignisse
const found = new Map<string, World['map']>();
function mapWith(id: string) {
  const known = found.get(id); if (known) return known; const regions = eventDef(id)!.regions ?? EXPEDITION_REGIONS;
  for (let n = 0; n < 200; n++) { const m = generateLevel(spec(regions[n % regions.length]!, 11 + n * 6151)); if (m.interactables.some((i) => i.data.event === id)) { found.set(id, m); return m; } }
  throw new Error(`${id} kommt in keiner Karte vor`);
}
/** Alle stehen vor dem Ereignis, die Karte ist ruhig. */
function scene(id: string, n: number) {
  const m = mapWith(id), w = new World(spec(m.regionId, m.seed), m), all = CLASSES.slice(0, n).map((c) => w.addPlayer(setupFor(c, { story: MET }))), i = w.state.interactables.find((o) => o.data.event === id && !o.data.grave)!;
  w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); for (const a of all) { const s = w.freeSpot(i.x, i.z, 0.5); put(a, s.x, s.z); Object.assign(w.lootOf(a.id).resources, { gold: 1000, essence: 20 }); a.stats.hpRegen = 0; } w.drain(); return { w, all, i };
}
const lastDialog = (ev: SimEvent[], a: Actor): DialogSpec | null => { const e = ev.filter((q) => q.type === 'dialog' && q.playerId === a.id).at(-1); return e?.type === 'dialog' ? e.dialog : null; };
const use = (w: World, i: Interactable, a: Actor) => { w.drain(); InteractableHandlers.get(i.kind).use(w, i, a); return lastDialog(w.drain(), a); };
const answer = (w: World, a: Actor, d: DialogSpec, option: string) => w.command(a.id, { cmd: 'dialog', dialogId: d.id, option });
const choose = (w: World, i: Interactable, a: Actor, option: string) => { const d = use(w, i, a)!; expect(d.options.map((o) => o.id)).toContain(option); answer(w, a, d, option); };
const ranks = (w: World, a: Actor) => (w.state.run.boons[a.id] ?? []).reduce((n, b) => n + b.rank, 0);

describe('Beute in der Gruppe', () => {
  it('was einem Gegangenen gehörte, verschwindet mit ihm; die Beute der anderen bleibt liegen', () => {
    const { w, all } = group(4), gone = all[1]!; for (let k = 0; k < 5; k++) rollDrops(w, 'hollow_stag', gone.x + 25, gone.z, 'boss'); const own = (a: Actor) => w.state.pickups.filter((o) => o.ownerId === a.id).length, before = all.map(own); expect(before.every((n) => n > 5)).toBe(true);
    w.playerLeft(gone.id); run(w, 0.1); expect(all.map(own)).toEqual(before.map((n, k) => (k === 1 ? 0 : n)));
  });
  it('nach dem Sieg erhält jeder genau das Seine, auch Verblutete und Getrennte', () => {
    const { w, all } = group(4); all[1]!.mem.absent = true; bleed(w, all[2]!); knockDown(w, all[3]!); all.forEach((h, k) => { for (let n = 0; n <= k; n++) w.spawnPickup({ kind: 'resource', resource: 'gold', amount: 10, ownerId: h.id, x: h.x + 30, z: h.z }); });
    w.endRun(true); run(w, 0.1); expect(all.map((h) => w.lootOf(h.id).resources.gold)).toEqual([10, 20, 30, 40]); expect(w.state.pickups).toHaveLength(0);
  });
  it('tötet etwas im Namen eines Gegangenen, bekommen die anderen ihren Lohn, sein Eintrag bleibt stehen', () => {
    const { w, all } = group(4), gone = all[3]!, at = { x: all[0]!.x + 4, z: all[0]!.z }, e = w.spawnEnemy('lost', at.x, at.z), f = w.spawnEnemy('lost', at.x + 3, at.z), ghost = w.spawnSummon('spirit_guard', gone, at.x, at.z);
    w.spawnZone({ look: 'fire', element: 'fire', team: 'heroes', ownerId: gone.id, x: f.x, z: f.z, shape: { k: 'circle', r: 2 }, life: 1, mem: { spec: { amount: 1e9, flat: true, element: 'fire' }, every: 0.2 } } as never);
    w.playerLeft(gone.id); const loot = JSON.stringify(w.lootOf(gone.id)); kill(w, ghost, e); run(w, 0.5); expect([e.dead, f.dead]).toEqual([true, true]); expect(JSON.stringify(w.state.run.loot[gone.id])).toBe(loot); const xp = all.slice(0, 3).map((h) => w.lootOf(h.id).xp); expect(xp[0]).toBeGreaterThan(0); expect(new Set(xp).size).toBe(1);
  });
});

describe('Gleichzeitige Griffe', () => {
  it.each(['chest', 'shrine', 'campfire', 'resource'] as const)('vier greifen im selben Augenblick zu (%s): ein Ergebnis', (kind) => {
    for (let seed = 1; seed < 12; seed++) {
      const { w, all } = group(4, seed), i = w.state.interactables.find((o) => o.kind === kind && !!o.prompt && !o.data.sealed && !o.data.event); if (!i) continue;
      for (const h of all) { put(h, i.x + 0.3, i.z + 0.3); input(w, h.id, { buttons: BTN.interact }); } const ev = run(w, 2); expect(ev.filter((e) => e.type === 'interact' && e.interactableId === i.id)).toHaveLength(1); expect(i.state).toBe(2); return;
    }
    throw new Error(`${kind} fehlt`);
  });
  it('vier Antworten auf dasselbe Angebot: der Preis trifft nur einen, der Lohn jeden einmal', () => {
    const { w, all, i } = scene('caged_messenger', 4), potions = all.map((h) => h.potions), ds = all.map((h) => use(w, i, h)!); all.forEach((h, k) => { answer(w, h, ds[k]!, 'bribe'); answer(w, h, ds[k]!, 'bribe'); });
    expect(all.filter((h) => w.lootOf(h.id).resources.gold! < 1000)).toHaveLength(1); expect(all.map((h) => h.potions)).toEqual(potions.map((n) => n + 1));
  });
  it('die Kette beginnt bei null, auch wenn gerade ein anderer danach greift', () => {
    const { w, all, i } = scene('glowing_link', 3), d = use(w, i, all[0]!)!; input(w, all[1]!.id, { buttons: BTN.interact }); for (let k = 0; k < 60 && i.progress < 0.7; k++) w.step(); expect(i.progress).toBeGreaterThanOrEqual(0.7); answer(w, all[0]!, d, 'pull'); w.step(); expect(i.progress).toBeLessThan(0.05);
  });
});

describe('Segen', () => {
  it.each(['wählt', 'schweigt'])('zwei Angebote mit demselben Segen, wer %s, geht nicht leer aus', (how) => {
    const { w, all } = group(3), a = all[0]!; offerBoons(w, a.id); offerBoons(w, a.id); const [open, next] = [w.mem.dialogLines[a.id].open, w.mem.dialogLines[a.id].queue[0]], id = open.spec.options[0].id as string;
    next.data.list = [id]; next.spec.options = [open.spec.options[0]]; w.state.run.boons[a.id] = [{ id, rank: Boons.get(id).maxRank - 1 }].filter((b) => b.rank > 0); w.drain();
    answer(w, a, open.spec, id); const had = ranks(w, a); let ev = run(w, 0.1); answer(w, a, lastDialog(ev, a)!, how === 'wählt' ? id : 'close'); ev = [...w.drain(), ...run(w, 0.1)]; const again = lastDialog(ev, a)!; expect(again?.kind).toBe('boon'); expect(again.options.map((o) => o.id)).not.toContain(id); answer(w, a, again, again.options[0]!.id); expect(ranks(w, a)).toBe(had + 1); expect(run(w, 0.2).some((e) => e.type === 'dialog')).toBe(false);
  });
});

describe('Ereignisse, wenn jemand fehlt', () => {
  it('Lohn geht auch an Verblutete, die in der Gruppe zurückkehren', () => {
    const { w, all, i } = scene('caged_messenger', 4), lost = all[3]!; bleed(w, lost); const potions = lost.potions, xp = w.lootOf(lost.id).xp; choose(w, i, all[0]!, 'bribe'); expect(lost.potions).toBe(potions + 1); expect(w.lootOf(lost.id).xp - xp).toBe(Math.round(30 * rewardScale(w))); expect([lost.dead, lost.hp]).toEqual([true, 0]);
  });
  it('was jedem einzeln zusteht, wartet auf Getrennte und Verblutete, nicht auf Gegangene', () => {
    const { w, all, i } = scene('soul_scales', 4); all[2]!.mem.absent = true; bleed(w, all[3]!); choose(w, i, all[0]!, 'life'); choose(w, i, all[1]!, 'life'); expect(i.state).toBe(0);
    const gone = scene('soul_scales', 4); gone.w.playerLeft(gone.all[3]!.id); for (const h of gone.all.slice(0, 3)) choose(gone.w, gone.i, h, 'life'); expect(gone.i.state).toBe(2);
    all[2]!.mem.absent = false; choose(w, i, all[2]!, 'life'); expect(i.state).toBe(0);
  });
  it('die Seele folgt keinem, dessen Verbindung fehlt', () => {
    const { w, all, i } = scene('lost_soul', 3); choose(w, i, all[0]!, 'guide'); run(w, 0.1); expect(i.data.follow).toBe(all[0]!.id); all[0]!.mem.absent = true; run(w, 0.1); expect(i.data.follow).toBe(all[1]!.id); all[1]!.mem.absent = all[2]!.mem.absent = true; run(w, 0.1); expect(i.state).toBe(1);
  });
  it('kehrt mitten in der Wache einer zurück, der fern vom Feuer steht, bricht sie nicht', () => {
    const { w, all, i } = scene('memorial_fire', 4), late = all[3]!, home = w.map.spawn; put(late, home.x, home.z); late.mem.absent = true; for (const h of all) h.hp = h.stats.maxHp = 1e6; choose(w, i, all[0]!, 'vigil'); run(w, 3); expect(i.state).toBe(1); late.mem.absent = false; run(w, 1); expect(i.state).toBe(1);
    for (const h of all.slice(0, 3)) h.action = null; for (let k = 0; k < 14 && i.state === 1; k++) { for (const h of all.slice(0, 3)) h.statuses = []; run(w, 1); } expect(i.state).toBe(2); for (const h of all) expect(w.mem.story[h.id].has('event_vigil')).toBe(true);
  });
  it('wer die Wache begonnen hat, muss bleiben', () => { const { w, all, i } = scene('memorial_fire', 3); choose(w, i, all[0]!, 'vigil'); run(w, 1); expect(i.state).toBe(1); put(all[2]!, w.map.spawn.x, w.map.spawn.z); run(w, 0.1); expect(i.state).toBe(0); });
});

describe('Kämpfe enden sicher', () => {
  it.each([3, 4])('zu %i: volle Welt, Tote, Getrennte und einer geht – die Tore öffnen sich, der Lohn kommt einmal', (n) => {
    const { w, all } = group(n), r = w.map.rooms.find((q) => q.tags.includes('key'))!; for (const h of all) { put(h, r.x, r.z); h.hp = h.stats.maxHp = 1e9; } for (let k = 0; k < 18; k++) w.spawnEnemy('lost', w.map.spawn.x, w.map.spawn.z); let done = 0;
    const f = startFight(w, r.id, { kind: 'key', lock: true, waves: [1, 2].map(() => Array.from({ length: 12 }, () => ({ id: 'lost' as const }))), onDone: () => { done++; } }); run(w, 0.2); expect(f.locked).toBe(true); all[1]!.mem.absent = true; bleed(w, all[2]!); if (n > 3) w.playerLeft(all[3]!.id);
    for (let k = 0; k < 200 && !f.done; k++) { for (const id of f.ids) { const a = w.actor(id); if (a && !a.dead) kill(w, all[0]!, a); } run(w, 0.1); } run(w, 0.5); expect(done).toBe(1); expect(w.state.gates.some((g) => bars(g, r.id) && g.closed)).toBe(false);
  });
});
