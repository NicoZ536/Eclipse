/** Der Prüfbot spielt jeden Ablauf auf echten Karten: allein in zwei Gebieten, zu viert, mit Umzug und mit einem, der dazukommt. Alle 55 Paarungen von Hand: tests/quests.beats.play.ts */
import { describe, expect, it } from 'vitest';
import { CLASS_IDS } from '../src/contracts/ids';
import type { QuestKind } from '../src/contracts/sim';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { quiet } from '../src/sim/world/quiet';
import { questOf } from '../src/sim/world/quests';
import { beatAt } from '../src/sim/world/quests/beats';
import { playBeat } from './quests.beats.play';

const ALL = ['sleepers', 'runner', 'winch', 'clues', 'levers', 'falling', 'nest', 'ally', 'duel', 'lure', 'bridge'], KINDS: QuestKind[] = ['traces', 'seals', 'free', 'hunt', 'dark'];
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

describe('Jeder Ablauf ist zu schaffen', () => {
  it.each(ALL.flatMap((b, i) => [[b, KINDS[i % 5]!, i % 5], [b, KINDS[(i + 2) % 5]!, (i + 3) % 5]] as [string, QuestKind, number][]))('%s in einem Auftrag der Art %s (Gebiet %i)', (beat, kind, k) => {
    // Auch ohne Ablauf verliert der Bot in der Zitadelle etwa jeden sechsten Lauf (gemessen 13 von 16, mit Ablauf 13 und 14): Nach einer Niederlage oder nach Ablauf der 14 Minuten (Dunkle Stunde auf Gefahr 7) gilt ein zweiter Startwert. Hängenbleiben zählt immer.
    const run = (seed: number) => playBeat(beat, kind, k, { cls: CLASS_IDS[(k + ALL.indexOf(beat)) % 4]!, boost: 1.15, seed }), first = run(101); expect(first.r.stuck).toBe(''); const { r, took } = first.r.phase !== 'victory' ? run(303) : first; expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); const least = kind === 'dark' ? 1 /* nach dem ersten Riss darf er heim */ : 3; expect(questOf(r.w).done).toBeGreaterThanOrEqual(least); expect(took.length).toBeGreaterThanOrEqual(least); if (kind !== 'hunt') { expect(mean(took)).toBeGreaterThan(8); expect(mean(took)).toBeLessThan(130); }
  }, 60000);
});
describe('Gemeinsam', () => {
  it.each([['winch', 'traces', 0], ['nest', 'seals', 1], ['sleepers', 'free', 2], ['levers', 'dark', 3]] as [string, QuestKind, number][])('%s zu viert', (beat, kind, k) => { const { r } = playBeat(beat, kind, k, { party: [...CLASS_IDS] }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); }, 90000);
  it.each(['ally', 'bridge', 'clues'])('%s: Umzug auf den Server nach dem ersten Ziel', (beat) => {
    let moved = false; const { r } = playBeat(beat, 'traces', 0, { boost: 1.3, move: (w) => {
      const q = questOf(w); if (moved || !q.done || !quiet(w)) return null; moved = true; const a = w.players[0]!, h = readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, a.id) })))!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(a.setup!)); takeHandover(n, b, h, { repair: repairItem, known: new Set() });
      expect([0, 1, 2].map((i) => beatAt(n, i)!.phase)).toEqual([0, 1, 2].map((i) => (beatAt(w, i)!.phase === 'done' ? 'done' : 'wait'))); if (beat === 'ally') expect(n.state.actors.filter((o) => o.defId === 'beat_friend')).toHaveLength(1); n.addCompanion(b.id, 'c_healer', b.level); return { w: n, heroes: [b] };
    } }); expect(moved).toBe(true); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory');
  }, 60000);
  it.each(['levers', 'duel', 'lure'])('%s: Einer kommt mitten im Lauf dazu', (beat) => { let late = 0; const { r } = playBeat(beat, 'traces', 0, { move: (w) => { if (late || !questOf(w).done || !quiet(w)) return null; const b = w.join(structuredClone(w.players[0]!.setup!), w.players[0]!.id, 1); late = b.id; return { w, heroes: [w.players[0]!, b] }; } }); expect(late).toBeGreaterThan(0); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); }, 60000);
  it('gleicher Start, gleicher Verlauf', () => { const one = () => { const { r } = playBeat('runner', 'traces', 0), p = r.w.players[0]!; return JSON.stringify([r.minutes, r.xp, p.x, p.z, p.hp]); }; expect(one()).toBe(one()); }, 60000);
});
