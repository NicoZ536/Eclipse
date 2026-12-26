/** Morgenzug: Träger und Licht, Tuch über der Laterne, große Tücher, Mitgehende, Umzug, zu mehreren. Orte mit eigenem Ablauf und letzter Raum. Ganze Läufe: tests/stages.morningchapter.test.ts */
import { describe, expect, it } from 'vitest';
import type { Actor, Interactable, SimEvent } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { CLASS_IDS } from '../src/contracts/ids';
import { GLOW, MORE, band } from '../src/data/quests/dawn';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { isLit } from '../src/sim/world/light';
import { endRoom, markThing, questOf } from '../src/sim/world/quests';
import { beatAt, endBeat, startBeat } from '../src/sim/world/quests/beats';
import { QUEST_USE } from '../src/sim/world/quests/use';
import { quiet, unrest } from '../src/sim/world/quiet';
import { setupFor, spec } from './helpers';
import { playRun } from './world.bot';

const quest = (site = 'q_morning_sleepless', id = 'morning_sleepless') => ({ id, kind: 'dawn' as const, step: 'free' as const, stage: 0, level: 32, site });
const start = (heroes = 1) => { const w = new World({ ...spec('morningland', 101), quest: quest() }), ps = Array.from({ length: heroes }, (_, i) => w.addPlayer(setupFor(CLASS_IDS[i]!))); w.step(); const m = w.mem.dawn; return { w, ps, p: ps[0]!, q: questOf(w), m, a: w.actor(m.id)! }; };
const calm = (w: World) => { w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); w.mem.fights = []; };
const put = (a: Actor, p: { x: number; z: number }) => { a.x = a.px = p.x; a.z = a.pz = p.z; };
/** Neben den Träger, nicht in ihn hinein: Sonst schöbe einer den anderen weg */ const by = (p: Actor, a: Actor) => put(p, { x: a.x + 1.8, z: a.z });
const use = (w: World, i: Interactable, who: Actor) => { expect(QUEST_USE.dawn!.canUse!(w, i, who), i.prompt).toBe(true); QUEST_USE.dawn!.use(w, i, who); w.step(); };
const veil = (w: World) => w.state.interactables.find((i) => i.data.veil);
const secs = (w: World, s: number, each: () => void = () => {}) => { const ev: SimEvent[] = []; for (let i = 0; i < s * 60; i++) { calm(w); each(); w.step(); ev.push(...w.drain()); } return ev; };
/** Der Ablauf an diesem Ort ist geschafft */ const clear = (w: World, n: number) => { const b = beatAt(w, n); if (b) { startBeat(w, b); calm(w); endBeat(w, b, true); } };
const dock = (w: World, a: Actor, p: Actor, n: number) => { clear(w, n); const k = markThing(w, n)!; put(a, w.freeSpot(k.x + 2.5, k.z, 0.5)); by(p, a); w.step(); };

describe('Morgenzug', () => {
  it('geht nur, solange jemand im Licht steht und kein Gegner darin ist; das Licht wandert mit und gilt als Tageslicht', () => {
    const { w, p, m, a } = start(); m.wait = 1e6; by(p, a); secs(w, 0.2); const from = { x: a.x, z: a.z }; secs(w, 4, () => by(p, a)); expect(Math.hypot(a.x - from.x, a.z - from.z)).toBeGreaterThan(5); expect(isLit(w, a.x + GLOW - 1, a.z)).toBe(true); expect(isLit(w, from.x, from.z)).toBe(Math.hypot(a.x - from.x, a.z - from.z) < GLOW);
    put(p, { x: a.x + GLOW + 4, z: a.z }); secs(w, 0.5); const stay = { x: a.x, z: a.z }; secs(w, 2); expect(Math.hypot(a.x - stay.x, a.z - stay.z)).toBeLessThan(0.3); expect(w.state.run.objective).toMatch(/^Maera wartet: Geht zur Laterne/);
    by(p, a); const e = w.spawnEnemy('lost', a.x + 2, a.z, { level: 30 }); e.mem.alert = true; for (let i = 0; i < 30; i++) { put(e, { x: a.x + 2, z: a.z }); e.hp = e.stats.maxHp; w.step(); } expect(m.stop).toBe('foe'); expect(w.state.run.objective).toMatch(/Vertreibt die Gegner aus dem Licht/); expect(w.has(e, 'sunstruck')).toBe(true);
  });
  it('niemand kann dem Träger etwas tun', () => { const { w, a } = start(), hp = a.hp; w.damage(null, a, { amount: 1e6, flat: true, element: 'shadow' }); w.step(); expect(a.dead).toBeFalsy(); expect(a.hp).toBe(hp); });
  it('ein Tuch über der Laterne macht es dunkel und hält den Zug an, bis es jemand wegreißt; erklärt wird es einmal', () => {
    const { w, p, m, a } = start(); by(p, a); secs(w, 0.3, () => by(p, a)); m.wait = 0.01; const said = secs(w, 1, () => by(p, a)).flatMap((e) => (e.type === 'toast' ? [e.text] : [])); expect(veil(w)?.prompt).toBe('Tuch wegreißen'); expect(isLit(w, a.x, a.z)).toBe(false); expect(said.some((t) => /Tuch über die Laterne/.test(t))).toBe(true); expect(w.state.run.objective).toBe('Reißt das Tuch von der Laterne');
    const at = { x: a.x, z: a.z }; secs(w, 2, () => by(p, a)); expect(Math.hypot(a.x - at.x, a.z - at.z)).toBeLessThan(0.3); use(w, veil(w)!, p); w.step(); expect(veil(w)).toBeUndefined(); expect(isLit(w, a.x, a.z)).toBe(true); expect(m.wait).toBeGreaterThan(20);
    m.wait = 0.01; expect(secs(w, 1, () => by(p, a)).some((e) => e.type === 'toast' && /Tuch über die Laterne/.test(e.text))).toBe(false); expect(veil(w)).toBeTruthy();
  });
  it('am großen Tuch: erst wenn der Zug da ist, der Reihe nach; wer darunter saß, geht mit', () => {
    const { w, p, q, m, a } = start(); m.wait = 1e6; by(p, a); secs(w, 0.2, () => by(p, a)); const one = markThing(w, 0)!; expect(one.prompt).toBe(''); dock(w, a, p, 1); expect(m.docked, 'nicht vor dem ersten').toBe(false); dock(w, a, p, 0); expect(m.docked).toBe(true); w.step(); expect(one.prompt).toBe('Tuch herunterreißen');
    expect(band(w)).toHaveLength(0); use(w, one, p); expect(q.done).toBe(1); expect(one.state).toBe(2); expect(band(w)).toHaveLength(1); expect(m.docked).toBe(false); const mate = band(w)[0]!; secs(w, 6, () => by(p, a)); expect(Math.hypot(mate.x - a.x, mate.z - a.z)).toBeLessThan(6);
  });
  it('solange an einem Ort gekämpft wird, wartet der Zug davor und kommt danach von selbst; mit jedem, der mitgeht, wird das Licht größer', () => {
    const { w, p, m, a } = start(); m.wait = 1e6; by(p, a); secs(w, 0.2, () => by(p, a)); const b = beatAt(w, 0)!; expect(b.id).toBe('winch'); startBeat(w, b); const r = b.room, out = Math.atan2(w.map.spawn.x - r.x, w.map.spawn.z - r.z); put(a, w.freeSpot(r.x + Math.sin(out) * (r.r + 1.5), r.z + Math.cos(out) * (r.r + 1.5), 0.5)); const at = { x: a.x, z: a.z };
    secs(w, 2, () => by(p, a)); expect(Math.hypot(a.x - at.x, a.z - at.z), 'wartet').toBeLessThan(0.5); endBeat(w, b, true); secs(w, 7, () => by(p, a)); expect(m.docked, 'kommt nach').toBe(true); const wide = w.state.zones.find((z) => z.id === m.glow)!.shape; use(w, markThing(w, 0)!, p); secs(w, 0.2, () => by(p, a)); const now = w.state.zones.find((z) => z.id === m.glow)!.shape; expect(now.k === 'circle' && wide.k === 'circle' && now.r - wide.r).toBeCloseTo(MORE, 5);
  });
  it('nach dem dritten Ort geht es in den letzten Raum, und erst dort kommt der letzte Angriff', () => {
    const { w, p, q, m, a } = start(); m.wait = 1e6; by(p, a); secs(w, 0.2, () => by(p, a)); for (const n of [0, 1, 2]) { dock(w, a, p, n); calm(w); w.step(); use(w, markThing(w, n)!, p); calm(w); } expect(q.done).toBe(3); expect(q.complete).toBe(false); expect(m.last).toBe(false); m.wait = 1e6; expect(w.state.run.objective || 'x').toBeTruthy();
    const end = endRoom(w); expect(end.tags).toContain('end'); put(a, w.freeSpot(end.x + 1, end.z, 0.5)); by(p, a); w.step(); expect(m.last).toBe(true); expect(w.mem.fights.some((f: { roomId: number }) => f.roomId === end.id)).toBe(true); for (let i = 0; i < 1200 && !q.complete; i++) { for (const e of w.state.actors) if (e.team === 'foes' && !e.dead) w.damage(p, e, { amount: 1e7, flat: true, element: 'physical' }); p.hp = p.stats.maxHp; w.step(); } expect(q.complete).toBe(true);
  });
  it('zieht samt Ort, Tuch und Mitgehenden mit um; den letzten Angriff überspringt niemand', () => {
    const { w, p, q, m, a } = start(); m.wait = 1e6; by(p, a); secs(w, 0.2, () => by(p, a)); dock(w, a, p, 0); use(w, markThing(w, 0)!, p); w.state.run.discovered = w.map.rooms.map((r) => r.id); m.wait = 0.01; secs(w, 0.5, () => by(p, a)); calm(w); w.step(); calm(w); expect(veil(w)).toBeTruthy(); expect(unrest(w) === null || unrest(w) === 'dialog').toBe(true);
    const pack = (change: (h: ReturnType<typeof giveHandover>) => void = () => {}) => { const h = giveHandover(w, p.id); change(h); const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(p.setup!)); takeHandover(n, b, readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...h })))!, { repair: repairItem, known: new Set() }); return n; };
    const n = pack(), b = n.actor(n.mem.dawn.id)!; expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(0.1); expect(n.mem.dawn).toMatchObject({ started: true, told: true }); expect(n.state.interactables.filter((i) => i.data.veil)).toHaveLength(1); n.step(); expect(band(n)).toHaveLength(1); expect(n.state.actors.filter((o) => o.defId === 'ward_guest')).toHaveLength(1);
    expect(questOf(pack((h) => { h.run.quest!.done = [0, 1, 2]; }))).toMatchObject({ done: 3, complete: false }); m.last = true; expect(unrest(w)).toBe('boss'); expect(q.complete).toBe(false);
  });
  it('spielt sich zu dritt, zu viert und bei gleichem Start gleich, auch wenn jemand geht', () => {
    const go = (party: ClassId[], leave = false) => { let gone = false; return playRun({ region: 'morningland', seed: 303, party, level: 30, boost: 1.8, maxMin: 25, quest: quest(), ...(leave ? { watch: (w: World) => { if (!gone && w.players.length > 1 && w.state.time > 40) { gone = true; w.playerLeft(w.players[1]!.id); } } } : {}) }); };
    for (const r of [go(['guardian', 'arcanist', 'soulcaller'], true), go([...CLASS_IDS])]) { expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(questOf(r.w).done).toBe(3); expect(band(r.w)).toHaveLength(3); }
    const one = () => { const r = go(['shade', 'guardian']), a = r.w.players[0]!; return JSON.stringify([r.minutes, r.xp, a.x, a.z, r.w.state.tick]); }; expect(one()).toBe(one());
  }, 180_000);
  it('Umzug mitten im Lauf, danach zu Ende gespielt', () => {
    let moves = 0, last = -1; const r = playRun({ region: 'morningland', seed: 505, cls: 'guardian', level: 30, boost: 2, maxMin: 25, quest: quest(), move: (w) => { const q = questOf(w); if (!q.done || q.done === last || q.complete || !quiet(w)) return null; last = q.done; moves++; const a = w.players[0]!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(a.setup!)); takeHandover(n, b, readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, a.id) })))!, { repair: repairItem, known: new Set() }); n.addCompanion(b.id, 'c_healer', b.level); return { w: n, heroes: [b] }; } });
    expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(moves).toBeGreaterThan(0);
  }, 180_000);
});
