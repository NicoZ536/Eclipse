import { describe, expect, it } from 'vitest';
import { setupFor, world } from './helpers';
import { BTN, type Actor, type MapRoom } from '../src/contracts/sim';
import { CLASS_IDS, type RegionId } from '../src/contracts/ids';
import { fightsOf, startFight } from '../src/sim/world/encounters';
import { offerBoons, startTrial } from '../src/sim/world/api';
import { CHOOSE, MEET } from '../src/sim/world/together';
import { knockDown } from '../src/sim/combat/downed';
import { emptyInput, type World } from '../src/sim/World';
import { chooseLine, meetAt, meetLine } from '../src/ui/hud/logic';

const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; };
const run = (w: World, sec: number) => { for (let i = 0; i < Math.round(sec * 60); i++) w.step(); };
/** Gruppe am Start, alle Räume still außer dem genannten */
function crew(n: number, kind: (r: MapRoom) => boolean, region: RegionId = 'valtheris') {
  const { w, p } = world({ region, empty: false }), all = [p, ...CLASS_IDS.slice(1, n).map((c, i) => w.addPlayer(setupFor(c, { name: ['Mira', 'Nyx', 'Elo'][i]! })))], room = w.map.rooms.find(kind)!; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, r !== room]));
  for (const a of all) a.stats.maxHp = a.hp = 1e6; w.step(); w.drain(); return { w, all, room, begun: () => !!w.state.run.bossId || fightsOf(w).some((f) => f.roomId === room.id) };
}
const KEY = (r: MapRoom) => r.type === 'elite', BOSS = (r: MapRoom) => r.type === 'boss';
const enter = (w: World, a: Actor, r: MapRoom, k = 0) => { const f = w.freeSpot(r.x + k * 1.2, r.z, a.radius); put(a, f.x, f.z); };

describe.each([2, 3, 4])('Gemeinsam weiter zu %i', (n) => {
  it.each([['Schlüsselkampf', KEY], ['Boss', BOSS]] as const)('%s beginnt erst, wenn alle da sind', (_what, kind) => {
    const { w, all, room, begun } = crew(n, kind); for (const a of all.slice(0, -1)) enter(w, a, room, all.indexOf(a)); run(w, 5); expect(begun()).toBe(false);
    const q = w.state.run.wait!; expect(q.here).toHaveLength(n - 1); expect(q.missing).toEqual([all.at(-1)!.id]); expect(q.left).toBe(MEET - 4); expect(w.state.actors.some((a) => a.team === 'foes' && !a.dead)).toBe(false);
    enter(w, all.at(-1)!, room, n); run(w, 0.1); expect(begun()).toBe(true); expect(w.state.run.wait).toBe(null);
  });
  it('nach der Frist geht es weiter, und Nachzügler werden geholt', () => { const { w, all, room, begun } = crew(n, KEY); enter(w, all[0]!, room); run(w, MEET - 1); expect(begun()).toBe(false); run(w, 1.5); expect(begun()).toBe(true); for (const a of all) expect(Math.hypot(a.x - room.x, a.z - room.z)).toBeLessThan(room.r); });
  it('Getrennte, Gefallene und Tote zählen nicht mit', () => {
    for (const out of [(w: World, a: Actor) => { a.mem.absent = true; void w; }, (w: World, a: Actor) => knockDown(w, a), (_w: World, a: Actor) => { a.dead = true; }]) { const { w, all, room, begun } = crew(n, KEY); for (const a of all.slice(1)) out(w, a); enter(w, all[0]!, room); run(w, 0.1); expect(begun()).toBe(true); expect(w.state.run.wait ?? null).toBe(null); }
  });
  it('die Heimkehr wartet ebenso, bricht ab, wenn alle weggehen, und endet spätestens mit der Frist', () => {
    const { w, all } = crew(n, () => false), a = all[0]!, at = w.freeSpot(w.map.rooms[1]!.x, w.map.rooms[1]!.z, 1), i = w.addInteractable({ kind: 'exit_portal', x: at.x, z: at.z, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId: 1, data: {} });
    const use = () => { put(a, i.x, i.z); w.inputs.set(a.id, { ...emptyInput(), buttons: BTN.interact }); run(w, 1.3); w.inputs.set(a.id, emptyInput()); w.step(); }, far = all.slice(1).map((h) => ({ x: h.x, z: h.z })); if (Math.hypot(far[0]!.x - i.x, far[0]!.z - i.z) < 12) throw new Error('Portal zu nah am Start');
    use(); expect(w.state.run.phase).toBe('active'); expect(w.state.run.wait!.missing).toHaveLength(n - 1); put(a, far[0]!.x + 1, far[0]!.z); run(w, 0.2); expect(w.state.run.wait).toBe(null); run(w, MEET + 2); expect(w.state.run.phase).toBe('active');
    use(); for (const h of all.slice(1)) put(h, i.x + 2, i.z); run(w, 0.1); expect(w.state.run.phase).toBe('victory');
    const o = crew(n, () => false), j = o.w.addInteractable({ kind: 'exit_portal', x: at.x, z: at.z, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId: 1, data: {} }); put(o.all[0]!, j.x, j.z); o.w.inputs.set(o.all[0]!.id, { ...emptyInput(), buttons: BTN.interact }); run(o.w, MEET + 2); expect(o.w.state.run.phase).toBe('victory');
  });
  it('eine selbst gewählte Prüfung wartet auch, aber nie länger als die Frist', () => { const { w, all, room } = crew(n, KEY); w.mem.spawned[room.id] = true; enter(w, all[0]!, room); startTrial(w, room.id, { waves: 1, onDone() {} }); run(w, 1); expect(fightsOf(w)).toHaveLength(0); expect(w.state.run.wait!.here).toEqual([all[0]!.id]); run(w, MEET); expect(fightsOf(w)).toHaveLength(1); });
});

describe('Aufeinander warten', () => {
  it('solange jemand wählt, beginnt nichts; danach sofort, spätestens nach 45 s', () => {
    for (const late of [false, true]) {
      const { w, all: [a, b], room, begun } = crew(2, KEY); offerBoons(w, b!.id); enter(w, a!, room); enter(w, b!, room, 1); run(w, 10); expect(begun()).toBe(false); expect(w.state.run.choosing).toEqual([{ id: b!.id, boon: true }]); expect(w.state.run.wait ?? null).toBe(null);
      if (late) { run(w, CHOOSE - 9); expect(begun()).toBe(true); } else { w.command(b!.id, { cmd: 'dialog', dialogId: Object.keys(w.mem.dialogs)[0]!.split(':')[1]!, option: 'close' }); run(w, 0.1); expect(begun()).toBe(true); expect(w.state.run.choosing).toBe(null); }
    }
  });
  it('schlafende Wachen bleiben liegen, bis die Wahl steht, außer man greift sie an', () => {
    const { w, all: [a, b], room } = crew(2, KEY); w.mem.spawned[room.id] = true; startFight(w, room.id, { kind: 'guard', waves: [[{ id: 'lost' }, { id: 'lost' }]] }); const f = fightsOf(w)[0]!; offerBoons(w, b!.id); w.step(); enter(w, a!, room); run(w, 6); expect(f.active).toBe(false);
    w.damage(a!, w.actor(f.ids[0]!)!, { amount: 1, flat: true, element: 'physical' }); run(w, 0.2); expect(f.active).toBe(true);
  });
  it('wer wählt, wird nicht getroffen; wer dabei etwas tut, schon', () => {
    const { w, all: [a, b] } = crew(2, () => false), hit = () => { const hp = b!.hp; w.damage(null, b!, { amount: 50, flat: true, element: 'physical' }); return hp - b!.hp; }; expect(hit()).toBeGreaterThan(0); offerBoons(w, b!.id); run(w, 1); expect(hit()).toBe(0);
    w.inputs.set(b!.id, { ...emptyInput(), mx: 1 }); run(w, 1); expect(hit()).toBeGreaterThan(0); expect(w.has(a!, 'invulnerable')).toBe(false);
  });
});

describe('Was nicht warten darf', () => {
  it('allein mit Begleiter beginnt alles wie immer, ohne neue Felder', () => { const { w, all, room, begun } = crew(1, KEY); w.addCompanion(all[0]!.id, 'c_guardian', 1); offerBoons(w, all[0]!.id); enter(w, all[0]!, room); run(w, 0.1); expect(begun()).toBe(true); expect('wait' in w.state.run || 'choosing' in w.state.run).toBe(false); });
  it('auf der Verfolgung und in Aufträgen gegen die Uhr', () => { for (const set of [(w: World) => { w.state.run.hunt = { id: 'cap_houndmaster', step: 'chase', read: 0, goal: null }; }, (w: World) => { w.state.run.quest = { id: 'x', kind: 'dark', complete: false, done: 0, need: 3, marks: [] } as never; }]) { const { w, all, room } = crew(2, KEY); enter(w, all[0]!, room); set(w); const was = w.mem.spawned[room.id]; try { w.step(); } catch { /* der Auftrag selbst ist hier nicht aufgebaut */ } expect(was).toBe(false); expect(w.mem.spawned[room.id]).toBe(true); } });
});

it('sagt jedem, auf wen gewartet wird und wohin es geht', () => {
  const name = (id: number) => ['', 'Astra', 'Mira', 'Nyx'][id]!, run = { wait: { x: 5, z: 6, here: [1], missing: [2], left: 18 }, choosing: [{ id: 2, boon: true }] }; expect(meetLine(run, 1, name)).toBe('1/2 da · Warte auf Mira · 18 s'); expect(meetLine(run, 2, name)).toBe('Astra wartet auf dich · 18 s'); expect(meetAt(run, 1)).toBe(null); expect(meetAt(run, 2)).toBe(run.wait);
  expect(meetLine({ wait: { ...run.wait, here: [1, 3] } }, 2, name)).toBe('Astra und Nyx warten auf dich · 18 s'); expect(meetLine({}, 1, name)).toBe(''); expect(chooseLine(run, 1, name)).toBe('Mira wählt noch einen Segen'); expect(chooseLine(run, 2, name)).toBe(''); expect(chooseLine({ choosing: [{ id: 2, boon: true }, { id: 3, boon: true }] }, 1, name)).toBe('Mira und Nyx wählen noch einen Segen'); expect(chooseLine({ choosing: [{ id: 3, boon: false }] }, 1, name)).toBe('Nyx liest noch');
});
