/** Heimweg nach der Jagd: Portal im Versteck und die Abrechnung, auch die alter Läufe, in denen die Jagd noch Teil einer Expedition war. */
import { describe, expect, it } from 'vitest';
import { finish, follow, hunt, quick, roomsOf, rout } from './hunts.kit';
import type { RunState } from '../src/contracts/sim';
import { applyRunResult } from '../src/meta/run';
import { newCharacter, newProfile } from '../src/meta/profile';
import { InteractableHandlers } from '../src/sim/registry';
import { huntOnly, isWin, joinClosed } from '../src/sim/world/quiet';
import { finaleLines } from '../src/ui/hud/logic';
import { boardLines } from '../src/ui/hud/boardlogic';

describe('Nach dem Kettenglied', () => {
  it('ist der Auftrag erfüllt, und der Heimweg öffnet sich im Versteck; dazukommen kann niemand mehr', () => {
    const { w, ps } = hunt('cap_shield', [{}, {}]), a = rout(w, ps); expect(joinClosed(w)).toBe(false); follow(w, ps, a); finish(w, ps); expect(w.state.run.quest!.complete).toBe(true); expect(joinClosed(w)).toBe(true); expect(isWin(w.state.run)).toBe(true); quick(w, 8);
    const g = w.state.interactables.find((i) => i.kind === 'exit_portal')!; expect(g.roomId).toBe(roomsOf(w)[2]!.id); InteractableHandlers.get('exit_portal').use(w, g, ps[1]!); quick(w, 50); /* beide haben noch einen Segen offen, darauf wartet die Heimkehr höchstens 45 s */ expect(w.state.run.phase).toBe('victory'); expect(w.state.run.bossDown).toBeFalsy();
  });
  it('nach dem Umzug in Versteck und Glied geht nichts verloren: eine fertige Jagd zahlt nicht zweimal', () => { const { w, ps } = hunt('cap_shield'), a = rout(w, ps); follow(w, ps, a); finish(w, ps); w.drain(); quick(w, 5); expect(w.drain().some((e) => e.type === 'story' && e.flag.startsWith('links_'))).toBe(false); });
});

describe('Abrechnung der Jagd', () => {
  const state = (more: Partial<RunState>) => ({ regionId: 'valtheris', difficulty: 'veteran', time: 300, cleared: [1, 2], secrets: 0, bossDown: false, hunted: true, ...more }) as RunState, loot = () => ({ xp: 100, resources: { gold: 1000 }, items: [], kills: 5, damage: 1, healing: 0, downs: 0 });
  const book = (r: RunState, win = isWin(r)) => { const p = newProfile(), c = newCharacter('Probe', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; Object.assign(p.story.bosses, { fallen_guardian: 'wanderer' }); p.story.flags.boss_fallen_guardian = 1; return { p, s: applyRunResult(p, c, r, loot(), win) }; };
  it('heim mit dem Glied: voller Lohn, aber kein Sieg im Gebiet und keine Ziele, die einen Boss verlangen', () => { const { p, s } = book(state({})); expect(s).toMatchObject({ victory: true, hunted: true }); expect(s.kept.gold).toBeGreaterThanOrEqual(1000); expect(p.story.bosses.fallen_guardian).toBe('wanderer'); expect(p.story.flags.n_swift).toBeUndefined(); expect(p.story.flags.n_unscathed).toBeUndefined(); expect(p.story.flags.n_hunts_hard).toBe(1); });
  it('mit besiegtem Boss zählt beides', () => { const { p, s } = book(state({ bossDown: true })); expect(s.hunted).toBeUndefined(); expect(p.story.bosses.fallen_guardian).toBe('veteran'); });
  it('wer danach fällt, verliert wie bei jeder Niederlage; in einem Kapitelauftrag zählt nur der Auftrag', () => { expect(isWin({ ...state({}), phase: 'failed' })).toBe(false); expect(huntOnly(state({ quest: { complete: false } as RunState['quest'] }))).toBe(false); });
  it('Anzeige nennt die Jagd und nicht den Boss', () => { expect(finaleLines(true, false, 'Der Gefallene Wächter', true)).toEqual({ title: 'Die Jagd ist geschafft!', text: 'Ihr habt das Kettenglied. Jetzt geht es nach Hause.' }); expect(boardLines({ phase: 'active', time: 1, hunted: true, bossDown: false, hunt: { id: 'cap_shield', step: 'done', read: 2, goal: null } } as RunState)[0]!.text).toBe('Baldur: Kettenglied geholt, Heimweg offen'); });
});
