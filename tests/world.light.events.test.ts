/** Ereignisse der Wüste auf echten Karten: Jedes ist allein und zu viert zu schaffen, mit echter Regie, echtem Turmlicht und echten Gegnern. */
import { describe, expect, it } from 'vitest';
import { input, setupFor, spec } from './helpers';
import { BTN, type Actor, type DialogSpec, type Interactable, type SimEvent } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { Boons, InteractableHandlers } from '../src/sim/registry';
import { calm } from '../src/sim/world/api';
import { MIRROR_STEP, isLit, isShaded } from '../src/sim/world/beam';
import { allEvents, eventDef } from '../src/sim/world/events/registry';
import { generateLevel } from '../src/sim/world/generator';

const IDS = ['light_mirrors', 'light_caravan', 'light_well', 'light_study', 'light_moths', 'light_lampers', 'light_gorge', 'light_statue', 'light_stores', 'light_chain', 'light_pier'];
const seeds = new Map<string, number[]>();
/** Startwerte, auf deren Karte das Ereignis vorkommt */
function where(id: string, n = 1): number[] { const l = seeds.get(id) ?? []; for (let k = l.length ? l.at(-1)! : 0; l.length < n && k < 400; ) { k++; if (generateLevel(spec('lightsands', k)).interactables.some((i) => i.data.event === id)) l.push(k); } seeds.set(id, l); expect(l.length, id).toBeGreaterThanOrEqual(n); return l; }
interface Scene { w: World; i: Interactable; all: Actor[]; log: SimEvent[]; aim: Map<number, () => void> }
const CLS: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'];
function scene(id: string, n: number, k = 0): Scene {
  const w = new World(spec('lightsands', where(id, k + 1)[k]!)); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); const i = w.state.interactables.find((o) => o.data.event === id)!;
  const all = Array.from({ length: n }, (_, q) => w.addPlayer(setupFor(CLS[q]!))); for (const a of all) { a.potions = 3; put(w, a, i.x, i.z); w.lootOf(a.id).resources.sunglass = 40; } return { w, i, all, log: [], aim: new Map() };
}
function put(w: World, a: Actor, x: number, z: number) { const s = w.freeSpot(x, z, 0.5); a.x = a.px = s.x; a.z = a.pz = s.z; a.vx = a.vz = a.kx = a.kz = 0; }
/** Schritte mit unverwundbaren Helden: Geprüft wird die Aufgabe, nicht die Kampfkraft. */
function step(s: Scene, sec: number, each?: () => void) { for (let t = 0; t < sec * 60; t++) { if (t % 30 < 1) for (const a of s.all) s.w.status(a, 'invulnerable', 1); each?.(); s.w.step(); s.log.push(...s.w.drain()); } }
const dialog = (s: Scene, a: Actor): DialogSpec | undefined => { s.log.push(...s.w.drain()); return ([...s.log].reverse().find((e) => e.type === 'dialog' && e.playerId === a.id) as { dialog: DialogSpec } | undefined)?.dialog; };
function choose(s: Scene, a: Actor, option: string) { InteractableHandlers.get(s.i.kind).use(s.w, s.i, a); const d = dialog(s, a)!; expect(d.options.find((o) => o.id === option && !o.disabled), option).toBeTruthy(); s.w.command(a.id, { cmd: 'dialog', dialogId: d.id, option }); }
/** Läuft wirklich: Bewegung über die Eingabe, mit Kollision und Tempo */
const walk = (s: Scene, a: Actor, x: number, z: number, buttons = 0) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz) || 1; input(s.w, a.id, d < 0.25 ? { buttons } : { mx: dx / d, mz: dz / d, buttons }); };
const hold = (s: Scene, a: Actor, o: { x: number; z: number }) => { put(s.w, a, o.x, o.z); input(s.w, a.id, { buttons: BTN.interact }); };
const idle = (s: Scene) => { for (const a of s.all) input(s.w, a.id, {}); };
const slay = (s: Scene, few = 1) => { let n = 0; if (s.w.state.tick % 40 === 0) for (const f of s.w.state.actors) if (f.team === 'foes' && !f.dead && n++ < few * s.all.length) s.w.damage(s.all[0]!, f, { amount: f.stats.maxHp * 0.7, flat: true, element: 'physical', secondary: true }); };
const crankOf = (s: Scene) => s.w.state.interactables.find((o) => o.kind === 'crank' && o.roomId === s.i.roomId && Math.hypot(o.data.x - s.i.x, o.data.z - s.i.z) < 9 && o.data.x !== undefined)!;
/** Dreht die Kurbel, sobald sie bereit ist */
const turn = (s: Scene, a: Actor) => { const c = crankOf(s); if (c.state === 0) hold(s, a, c); else input(s.w, a.id, {}); };
const until = (s: Scene, sec: number, each: () => void) => { for (let t = 0; t < sec && s.i.state !== 2; t += 0.25) step(s, 0.25, each); idle(s); expect(s.i.state, 'gelöst').toBe(2); };
const flag = (s: Scene, id: string) => { s.log.push(...s.w.drain()); return new Set(s.log.filter((e) => e.type === 'story' && e.flag === `event_${id}`).map((e) => (e as { playerId: number }).playerId)).size; };
const chest = (s: Scene) => s.w.state.interactables.find((o) => o.kind === 'chest' && o.roomId === s.i.roomId)?.data.tier;
const boonFor = (s: Scene) => { step(s, 2.2); return s.all.filter((a) => dialog(s, a)?.kind === 'boon').length; };

/** Lösungswege, wie ein Spieler sie geht */
const SOLVE: Record<string, (s: Scene) => void> = {
  light_mirrors(s) {
    const l = s.w.state.interactables.filter((o) => o.data.of === 'light_mirrors').sort((a, b) => a.data.k - b.data.k); expect(l).toHaveLength(3); expect(crankOf(s)).toBeTruthy();
    l.forEach((q, k) => { const to = l[k + 1] ?? s.i, want = Math.atan2(to.x - q.x, to.z - q.z); let n = 0; while (Math.cos(q.rot - want) < Math.cos(MIRROR_STEP / 2)) { InteractableHandlers.get('stand_mirror').use(s.w, q, s.all[0]!); expect(++n).toBeLessThan(16); } expect(n).toBeGreaterThan(0); });
    until(s, 30, () => turn(s, s.all[0]!)); expect(chest(s)).toBeGreaterThanOrEqual(2);
  },
  light_caravan(s) { choose(s, s.all[0]!, 'guide'); const route = s.i.data.route as number[][]; until(s, 90, () => { slay(s); const k = Math.min(3, Math.round(s.i.progress * 4)); walk(s, s.all[0]!, route[k]![0]!, route[k]![1]!); }); expect(boonFor(s)).toBe(s.all.length); },
  light_well(s) { for (const a of s.all) { a.hp = a.stats.maxHp * 0.7; a.mem.sun = 90; } choose(s, s.all[0]!, 'draw'); for (const a of s.all) { expect(a.mem.sun).toBe(0); expect(a.mem.heatRate).toBeLessThan(1); expect(a.hp).toBe(a.stats.maxHp); } expect(s.w.state.actors.filter((a) => a.defId === 'dune_walker').length).toBe(Math.min(6, 2 + s.all.length)); },
  light_study(s) {
    InteractableHandlers.get(s.i.kind).use(s.w, s.i, s.all[0]!); expect(dialog(s, s.all[0]!)!.options.filter((o) => o.id.startsWith('plan')).every((o) => o.disabled), 'im Dunkeln nicht zu lesen').toBe(true); s.w.command(s.all[0]!.id, { cmd: 'dialog', dialogId: dialog(s, s.all[0]!)!.id, option: 'close' });
    for (let t = 0; t < 40 && !isLit(s.w, s.i.x, s.i.z); t += 0.25) step(s, 0.25, () => turn(s, s.all[0]!)); step(s, 0.5); idle(s); put(s.w, s.all[0]!, s.i.x, s.i.z); choose(s, s.all.at(-1)!, 'plan0'); expect(s.i.state).toBe(2); expect(boonFor(s)).toBe(s.all.length);
  },
  light_moths(s) { choose(s, s.all[0]!, 'guard'); until(s, 40, () => { slay(s); const m = s.w.mem.events[`${s.i.id}:0`]; if (m.oil < 0.7 && s.w.state.tick % 70 > 5) hold(s, s.all[0]!, s.i); else input(s.w, s.all[0]!.id, {}); }); expect(chest(s)).toBe(2); },
  light_lampers(s) { for (const a of s.all) { const p = a.potions; choose(s, a, 'sell'); expect(a.potions).toBe(p - 1); choose(s, a, 'lens'); choose(s, a, 'scarf'); expect(a.mem.heatRate).toBeLessThan(1); } for (let t = 0; t < 40 && !isLit(s.w, s.i.x, s.i.z); t += 0.25) step(s, 0.25, () => turn(s, s.all[0]!)); for (const a of s.all) choose(s, a, 'grind'); s.log.push(...s.w.drain()); expect(s.log.filter((e) => e.type === 'toast' && e.text.includes('perfekt'))).toHaveLength(s.all.length); expect(boonFor(s)).toBe(s.all.length); },
  light_gorge(s) {
    choose(s, s.all[0]!, 'carry'); const home = s.i.data.from as [number, number]; let burnt = 0;
    until(s, 150, () => { const m = s.w.mem.events[`${s.i.id}:0`], room = s.w.map.rooms.find((r) => r.id === s.i.roomId)!, stones = s.w.map.props.filter((p) => p.kind === 'wind_stone' && Math.hypot(p.x - room.x, p.z - room.z) < room.r), b = s.w.state.run.beam!;
      for (const a of s.all) { const j = m.jars.find((q: { by?: number }) => q.by === a.id); if (!j) { const free = m.jars.find((q: { by?: number; done?: boolean; back?: number }) => !q.done && q.by === undefined && q.back === undefined); if (free) walk(s, a, free.x, free.z); else walk(s, a, home[0], home[1]); continue; }
        // Sobald der Strahl erwartet wird, hinter den nächsten Stein, sonst los
        if ((m.side > 0 && m.next < 1.1) || m.side < 0) { const q = stones.sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))[0]!, d = Math.hypot(q.x - b.x, q.z - b.z); walk(s, a, q.x + ((q.x - b.x) / d) * 2.2, q.z + ((q.z - b.z) / d) * 2.2); } else walk(s, a, s.i.x, s.i.z); } });
    burnt = s.log.filter((e) => e.type === 'fx' && e.fx === 'oil_flare').length; expect(burnt).toBeLessThan(12); expect(boonFor(s)).toBe(s.all.length);
  },
  light_statue(s) { choose(s, s.all[0]!, 'wake'); const dark = s.w.state.time + 60; /* bleibt er im Dunkeln, fällt er trotzdem, nur später */ until(s, 90, () => { const g = s.w.state.actors.find((a) => a.defId === 'tomb_guard' && !a.dead); const c = crankOf(s); if (c.state) { put(s.w, s.all[0]!, c.data.x, c.data.z); input(s.w, s.all[0]!.id, {}); } else hold(s, s.all[0]!, c); if (g?.mem.lit || !g || s.w.state.time > dark) slay(s, 2); }); expect(calm(s.w, s.i.roomId)).toBe(true); expect(chest(s)).toBeGreaterThanOrEqual(2); },
  light_stores(s) { choose(s, s.all[0]!, 'burn'); until(s, 60, () => { slay(s); turn(s, s.all[0]!); }); const k = s.w.spawnEnemy('chain_marshal', s.i.x, s.i.z, { level: 28 }); step(s, 0.6); expect(k.hp / k.stats.maxHp).toBeLessThan(0.86); expect(k.hp / k.stats.maxHp).toBeGreaterThan(0.8); },
  light_chain(s) { choose(s, s.all[0]!, 'melt'); const might = s.all[0]!.stats.power; until(s, 120, () => { slay(s, 2); turn(s, s.all[0]!); }); expect(s.all[0]!.stats.power).toBeGreaterThan(might * 1.05); },
  light_pier(s) { choose(s, s.all[0]!, 'signal'); until(s, 60, () => { slay(s); const a = s.all[Math.floor(s.w.state.time) % s.all.length]!; for (const q of s.all) { put(s.w, q, s.i.x, s.i.z); input(s.w, q.id, {}); } if (isLit(s.w, s.i.x, s.i.z) && s.w.state.tick % 2) input(s.w, a.id, { buttons: BTN.interact }); }); expect(boonFor(s)).toBe(s.all.length); },
};

describe('Ereignisse der Wüste', () => {
  it('sind elf, gehören nur dorthin und kommen auf den Karten vor', () => { expect(allEvents().filter((e) => e.id.startsWith('light_')).map((e) => e.id)).toEqual(IDS); for (const id of IDS) { expect(eventDef(id)!.regions).toEqual(['lightsands']); expect(where(id).length).toBeGreaterThan(0); } expect(Boons.all().length).toBeGreaterThan(10); }, 120000);
  for (const id of IDS) for (const n of [1, 4]) for (const k of [0, 1]) it(`${id} zu ${n} auf Karte ${k + 1}`, () => { const s = scene(id, n, k); SOLVE[id]!(s); expect(flag(s, id), 'Merker für alle').toBe(n); expect(s.all.every((a) => !a.dead)).toBe(true); }, 120000);
  it('Spiegelreihe: Die Spiegel sind gezählt, und jeder zeigt nach dem Drehen auch ohne Turmlicht seine Bahn; steht er richtig, reicht sie bis zum nächsten', () => {
    const s = scene('light_mirrors', 1), b = s.w.state.run.beam!, l = s.w.state.interactables.filter((o) => o.data.of === 'light_mirrors').sort((x, y) => x.data.k - y.data.k); expect(l.map((o) => o.prompt)).toEqual(['Ersten Spiegel drehen', 'Zweiten Spiegel drehen', 'Dritten Spiegel drehen']);
    const dark = () => { b.a += Math.PI; b.w = 0; }, lanes = () => s.log.filter((e) => e.type === 'fx' && e.fx === 'light_lane') as { x: number; z: number; r: number; x2: number; z2: number }[]; dark(); step(s, 1); expect(lanes()).toHaveLength(0);
    const [one, two] = [l[0]!, l[1]!], want = Math.atan2(two.x - one.x, two.z - one.z); one.rot = want - MIRROR_STEP * 2; step(s, 0.1); s.log.length = 0; const use = () => InteractableHandlers.get('stand_mirror').use(s.w, one, s.all[0]!);
    use(); step(s, 0.1); const off = lanes()[0]!; expect(Math.hypot(off.x2 - two.x, off.z2 - two.z)).toBeGreaterThan(1); s.log.length = 0; use(); step(s, 0.1); const on = lanes()[0]!; expect(Math.hypot(on.x2 - two.x, on.z2 - two.z)).toBeLessThan(0.6); expect(s.log.some((e) => e.type === 'fx' && e.fx === 'rune_on')).toBe(true); step(s, 4); s.log.length = 0; step(s, 1); expect(lanes()).toHaveLength(0);
  });
  it('keine Kurbel lenkt das Turmlicht in den Schatten, auch nicht in den des Standbilds', () => {
    for (const id of ['light_statue', 'light_stores', 'light_chain']) { const seeds = where(id, 10), dark = seeds.filter((seed) => { const w = new World(spec('lightsands', seed)), i = w.state.interactables.find((o) => o.data.event === id)!; return w.state.interactables.some((c) => c.kind === 'crank' && c.roomId === i.roomId && c.data.x !== undefined && isShaded(w, c.data.x, c.data.z)); }); expect(dark, id).toEqual([]); }
  }, 120000);
  it('laufen mit gleichem Startwert gleich ab', () => { const go = () => { const s = scene('light_caravan', 2); choose(s, s.all[0]!, 'guide'); const r = s.i.data.route as number[][]; step(s, 6, () => walk(s, s.all[0]!, r[0]![0]!, r[0]![1]!)); return JSON.stringify([s.i, s.w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp])]); }; expect(go()).toBe(go()); });
  it('scheitern ohne Schaden: ein verpasstes Lichtzeichen und eine leere Laterne lassen sich wiederholen', () => {
    const p = scene('light_pier', 1); choose(p, p.all[0]!, 'signal'); step(p, 45); expect(p.i.state).toBe(0); expect(p.i.prompt).toContain('Lampe'); choose(p, p.all[0]!, 'signal'); expect(p.i.state).toBe(1);
    const m = scene('light_moths', 1); choose(m, m.all[0]!, 'guard'); m.w.mem.events[`${m.i.id}:0`].oil = 0.001; step(m, 1); expect(m.i.state).toBe(0); expect(m.w.state.actors.some((a) => a.defId === 'lamp_moth' && !a.dead)).toBe(false); choose(m, m.all[0]!, 'guard'); expect(m.i.state).toBe(1);
  });
  it('das Standbild erwacht, wenn der Strahl es beim Schleichen streift; ohne Licht geht die Truhe leise auf', () => {
    const s = scene('light_statue', 1), b = s.w.state.run.beam!; const dark = () => { for (let t = 0; t < 40; t++) { step(s, 1); const d = Math.atan2(s.i.x - b.x, s.i.z - b.z) - b.a; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 0.5) return; } }; dark(); choose(s, s.all[0]!, 'sneak'); const c = crankOf(s); step(s, 9, () => { hold(s, s.all[0]!, c); if (c.state) idle(s); }); expect(s.i.data.awake).toBe(true); expect(s.w.state.actors.some((a) => a.defId === 'tomb_guard')).toBe(true);
    const t = scene('light_statue', 1); t.w.state.run.beam!.a += Math.PI; t.w.state.run.beam!.w = 0; t.w.mem.beam.turn = 0; t.w.mem.beam.arc = null; choose(t, t.all[0]!, 'sneak'); step(t, 7, () => hold(t, t.all[0]!, t.i)); expect(t.i.state).toBe(2); expect(t.i.data.awake).toBeUndefined(); expect(chest(t)).toBe(2);
  });
});
