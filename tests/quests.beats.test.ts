/** Schnittstelle der Abläufe (sim/world/quests/beats): Einbau in jede Auftragsart, Sperre des Ziels, Auftragszeile, Weg nach vorn, Umzug. */
import { describe, expect, it } from 'vitest';
import type { QuestKind } from '../src/contracts/sim';
import { repairItem } from '../src/meta/saving/repair';
import { InteractableHandlers } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { unrest } from '../src/sim/world/quiet';
import { markRooms, markThing, questOf } from '../src/sim/world/quests';
import { beatThing, spots } from '../src/sim/world/quests/beatmap';
import { addBeat, beatAt, endBeat, startBeat, targetOf } from '../src/sim/world/quests/beats';
import { run, setupFor, spec } from './helpers';
import { generateLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { PLACES, kindSpec } from './quests.kinds';
import { MISSIONS, specOf } from './missions.rules';

/** Kleinster denkbarer Ablauf: ein Schalter, danach ist das Ziel frei */
addBeat('probe', {
  way: 'portcullis', place(p) { const [a] = spots(p, 1); if (a) beatThing(p, 'switch', a, { look: 'urn', prompt: 'Drücken' }); },
  start() {}, use(w, b, i) { i.state = 2; b.step = 3; endBeat(w, b); }, aim: () => ({ text: 'Drückt den Schalter' }),
});
const KINDS: QuestKind[] = ['traces', 'free', 'seals', 'escort', 'hold', 'salvage', 'dark'];
/** Diese Arten nehmen ihr Ziel aus dem Auftragstext */ const ID: Partial<Record<QuestKind, string>> = { traces: 'woods_fog', free: 'woods_cutters', seals: 'woods_thorns' };
const start = (kind: QuestKind, beats: string[], seed = 101) => { const w = new World({ ...spec('woods', seed), quest: kindSpec(kind, 'woods', 'w_hoefe', { beats, ...(ID[kind] ? { id: ID[kind] } : {}) }) }), p = w.addPlayer(setupFor('guardian')); run(w, 0.2); return { w, p, q: questOf(w) }; };
const put = (w: World, a: { x: number; z: number; px: number; pz: number }, to: { x: number; z: number }) => { const s = w.freeSpot(to.x, to.z, 0.5); a.x = a.px = s.x; a.z = a.pz = s.z; };

describe('Abläufe in jeder Auftragsart', () => {
  it.each(KINDS)('%s: Der Ablauf hält das Ziel zu, bis er vorbei ist, und besetzt den Raum allein', (kind) => {
    const { w, p } = start(kind, ['probe', 'probe', 'probe']), b = beatAt(w, 0)!, r = markRooms(w)[0]!, t = markThing(w, 0)!; expect([b.phase, t.data.wait]).toEqual(['wait', true]);
    put(w, p, r); run(w, 0.8); expect(b.phase).toBe('run'); expect(w.state.run.objective).toBe('Drückt den Schalter'); expect((w.mem.fights ?? []).some((f: { roomId: number }) => f.roomId === r.id)).toBe(false); expect(unrest(w)).toBe('locked');
    const s = w.state.interactables.find((i) => i.kind === 'beat' && i.data.role === 'switch' && i.data.beat === 0)!, h = InteractableHandlers.get('beat'); expect(h.canUse!(w, s, p)).toBe(true); expect(InteractableHandlers.get('quest').canUse!(w, t, p)).toBe(false);
    h.use(w, s, p); run(w, 0.1); expect(b.phase).toBe('done'); expect(targetOf(w, b)!.data.wait).toBeUndefined(); expect(h.canUse!(w, s, p)).toBe(false); if (kind === 'seals') expect(questOf(w).marks[0]!.done).toBe(true);
  });
  it('unbekannt, `guard` oder die letzte Stelle beim Halten: Die Auftragsart macht es selbst', () => { expect([0, 1, 2].map((n) => beatAt(start('traces', ['guard', 'gibtsnicht']).w, n))).toEqual([null, null, null]); expect(beatAt(start('hold', ['probe', 'probe', 'probe']).w, 2)).toBeNull(); });
  it('in früheren Versuchen erledigte Ziele brauchen keinen Ablauf mehr', () => { const w = new World({ ...spec('woods', 101), quest: kindSpec('traces', 'woods', 'w_hoefe', { beats: ['probe', 'probe', 'probe'], have: 1 }) }); expect([0, 1].map((n) => beatAt(w, n)!.phase)).toEqual(['done', 'wait']); });
});

describe('Ansagen', () => {
  it('jeder Ablauf sagt den Satz des Auftrags genau einmal', { timeout: 180_000 }, () => {
    const seen = new Set<string>(); for (const m of MISSIONS) {
      if (m.rank === 'boss' || !(m.text.acts ?? []).some((o) => o?.call)) continue; let w: World | undefined;
      for (const [n, o] of (m.text.acts ?? []).entries()) { const id = m.text.beats?.[n]; if (!o?.call || !id || seen.has(id)) continue; if (!w) { w = new World(specOf(m, 5)); w.addPlayer(setupFor('guardian')); run(w, 0.2); }
        const b = beatAt(w, n); if (!b) continue; seen.add(id); w.drain(); startBeat(w, b); expect(w.drain().filter((e) => e.type === 'toast' && e.text === o.call), `${m.id} ${id}`).toHaveLength(1); }
    } expect(seen.has('runner')).toBe(true); expect(seen.size).toBeGreaterThan(8);
  });
});

describe('Fußspuren', () => {
  it.each(PLACES)('%s: führen lückenlos vom Start zu jedem Ziel, nur über begehbaren Boden', (region, site) => { for (const seed of [1, 2, 3]) {
    const m = generateLevel({ ...spec(region, seed), quest: kindSpec('traces', region, site, { id: 'woods_fog' }) }), seen = flood(walkMask(m, 0.5), m.w, m.spawn.x, m.spawn.z); let at: { x: number; z: number } = m.spawn;
    for (const n of [0, 1, 2]) { const parts = m.interactables.filter((i) => i.data.role === 'path' && i.data.after === n - 1), goal = m.interactables.find((i) => i.kind === 'quest' && i.data.n === n)!; expect(parts.length, `${seed} ${n}`).toBeGreaterThan(0); for (const p of parts) for (let k = 0; k < p.data.pts.length; k += 2) { const q = { x: p.data.pts[k], z: p.data.pts[k + 1] }; expect(Math.hypot(q.x - at.x, q.z - at.z), `${seed} ${n}`).toBeLessThan(k || p !== parts[0] ? 4 : 6.5); expect(reached(seen, m.w, q.x, q.z, 0.8)).toBe(true); at = q; } expect(Math.hypot(at.x - goal.x, at.z - goal.z)).toBeLessThan(6.5); }
  } });
});

describe('Umzug', () => {
  const swap = (w: World, change: (q: { beats?: unknown }) => void = () => {}) => { const a = w.players[0]!, h = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, a.id) })); change(h.run.quest); const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(a.setup!)); takeHandover(n, b, readHandover(h)!, { repair: repairItem, known: new Set() }); return n; };
  it('Fertiges bleibt fertig, Laufendes beginnt mit seinem Stand neu, Erfundenes zählt nicht', () => {
    const { w } = start('traces', ['probe', 'probe', 'probe']), [r0, r1] = markRooms(w); w.state.run.discovered = w.map.rooms.map((r) => r.id); endBeat(w, beatAt(w, 0)!); beatAt(w, 1)!.phase = 'run'; beatAt(w, 1)!.step = 2; const n = swap(w);
    expect([0, 1, 2].map((k) => [beatAt(n, k)!.phase, beatAt(n, k)!.step])).toEqual([['done', 0], ['wait', 2], ['wait', 0]]); expect(markThing(n, 0)!.data.wait).toBeUndefined(); expect(markThing(n, 1)!.data.wait).toBe(true); expect([r0, r1]).toHaveLength(2);
    w.state.run.discovered = [w.map.rooms.find((r) => r.type === 'start')!.id]; expect([0, 1].map((k) => beatAt(swap(w), k)!.phase)).toEqual(['wait', 'wait']); for (const bad of ['x', [1e9, -4, null], [{}, 0.5]]) expect(beatAt(swap(w, (q) => { q.beats = bad; }), 0)!.phase).toBe('wait');
  });
});
