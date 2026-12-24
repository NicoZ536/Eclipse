/** Heimweg nach der Jagd: Portal im Versteck, Wahl zwischen Heimkehr und Boss, Abrechnung mit und ohne Gebietssieg. */
import { describe, expect, it } from 'vitest';
import { setupFor } from './helpers';
import type { DialogSpec, RunState } from '../src/contracts/sim';
import { applyRunResult } from '../src/meta/run';
import { newCharacter, newProfile } from '../src/meta/profile';
import { InteractableHandlers } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { huntOnly, isWin, joinClosed } from '../src/sim/world/quiet';
import { huntCarry } from '../src/sim/world/hunts';
import { finaleLines } from '../src/ui/hud/logic';
import { boardLines } from '../src/ui/hud/boardlogic';

const BUILD = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, SPEC = { regionId: 'valtheris' as const, seed: 26, difficulty: 'wanderer' as const, buildings: BUILD };
const run = (w: World, s: number) => { for (let i = 0; i < s * 60; i++) w.step(); };
/** Jagd auf Baldur bis zum Kettenglied; `n` Spieler */
function hunted(n = 1, job?: string) {
  const w = new World(SPEC, generateLevel(SPEC)); w.mem.huntTest = true; const ps = Array.from({ length: n }, (_, k) => w.addPlayer({ ...setupFor('guardian'), level: 20, board: k ? {} : { hunt: 'cap_shield', ...(job ? { job } : {}) } })); for (const p of ps) p.stats.maxHp = p.hp = 1e7; run(w, 3); const h = w.mem.hunt;
  const go = (id: number) => { const r = w.map.rooms.find((q) => q.id === id)!; for (const p of ps) { const q = w.freeSpot(r.x, r.z, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; } }, slay = () => { for (const a of w.state.actors.filter((b) => b.team === 'foes' && !b.dead)) { w.clearStatus(a, 'invulnerable'); w.damage(ps[0]!, a, { amount: 1e9, flat: true, element: 'arcane' }); } };
  go(h.camp); run(w, 2); for (let k = 0; k < 30 && w.state.run.hunt!.step !== 'done'; k++) { slay(); run(w, 1); if (w.state.run.hunt!.step === 'chase') go(h.hide); } expect(w.state.run.hunt!.step).toBe('done'); run(w, 3); const gate = () => w.state.interactables.find((i) => i.kind === 'exit_portal'); return { w, ps, h, gate };
}
const answerAll = (w: World) => { for (let k = 0; k < 8; k++) { for (const d of Object.values<{ playerId: number; dialog: DialogSpec }>(w.mem.dialogs ?? {})) w.command(d.playerId, { cmd: 'dialog', dialogId: d.dialog.id, option: d.dialog.kind === 'boon' ? d.dialog.options[0]!.id : 'close' }); run(w, 0.5); } };

describe('Portal nach dem Kettenglied', () => {
  it('öffnet sich im Versteck und fragt: heim oder weiter zum Boss', () => {
    const { w, ps, h, gate } = hunted(1, 'swift_talla'), g = gate()!; expect(g.prompt).toBe('Heim mit dem Kettenglied'); expect([h.camp, h.hide]).toContain(g.roomId); answerAll(w); const p = ps[0]!, use = InteractableHandlers.get('exit_portal'); expect(use.canUse!(w, g, p)).toBe(true); w.drain(); use.use(w, g, p);
    const d = w.drain().find((e) => e.type === 'dialog') as { dialog: DialogSpec }; expect(d.dialog.options.map((o) => o.label)).toEqual(['Heim mit dem Kettenglied', 'Weiter zum Boss']); expect(d.dialog.options[0]!.desc).toMatch(/Laufschritt!“ zählt aber erst nach dem Boss/); expect(w.state.run.phase).toBe('active');
    w.command(p.id, { cmd: 'dialog', dialogId: d.dialog.id, option: 'on' }); run(w, 0.2); expect(w.state.run.phase).toBe('active'); expect(gate()).toBeTruthy(); use.use(w, g, p); w.command(p.id, { cmd: 'dialog', dialogId: d.dialog.id, option: 'home' }); expect(w.state.run.phase).toBe('victory'); expect(w.state.run.bossDown).toBeFalsy();
  });
  it('zu mehreren entscheidet, wer es benutzt, für alle; dazukommen darf man weiterhin', () => { const { w, ps, gate } = hunted(3); answerAll(w); expect(joinClosed(w)).toBe(false); const g = gate()!; w.drain(); InteractableHandlers.get('exit_portal').use(w, g, ps[2]!); const d = w.drain().find((e) => e.type === 'dialog') as { playerId: number; dialog: DialogSpec }; expect(d.playerId).toBe(ps[2]!.id); expect(d.dialog.text).toMatch(/Du entscheidest für alle/); w.command(ps[2]!.id, { cmd: 'dialog', dialogId: d.dialog.id, option: 'home' }); expect(w.state.run.phase).toBe('victory'); });
  it('ruht im Bosskampf und verschwindet, wenn der Boss gefallen ist', () => { const { w, ps, gate } = hunted(); answerAll(w); w.state.run.bossId = 999; expect(InteractableHandlers.get('exit_portal').canUse!(w, gate()!, ps[0]!)).toBe(false); delete (w.state.run as { bossId?: number }).bossId; w.state.run.bossDown = true; run(w, 0.1); expect(gate()).toBeUndefined(); });
  it('steht nach dem Umzug auf den Server wieder am selben Ort', () => {
    const { w, ps, gate } = hunted(), raw = huntCarry.give(w, ps[0]!) as Record<string, unknown>; expect(raw).toMatchObject({ done: true, gate: gate()!.roomId }); const n = new World(SPEC, generateLevel(SPEC)); n.mem.huntTest = true; const p = n.addPlayer({ ...setupFor('guardian'), level: 20, board: { hunt: 'cap_shield' } }); huntCarry.take(n, p, raw, 300); run(n, 3); expect(n.state.interactables.find((i) => i.kind === 'exit_portal')).toMatchObject({ roomId: gate()!.roomId, prompt: 'Heim mit dem Kettenglied' }); expect(n.state.interactables.some((i) => i.kind === 'hunt_track')).toBe(false);
  });
});

describe('Abrechnung der Jagd', () => {
  const state = (more: Partial<RunState>) => ({ regionId: 'valtheris', difficulty: 'veteran', time: 300, cleared: [1, 2], secrets: 0, bossDown: false, hunted: true, ...more }) as RunState, loot = () => ({ xp: 100, resources: { gold: 1000 }, items: [], kills: 5, damage: 1, healing: 0, downs: 0 });
  const book = (r: RunState, win = isWin(r)) => { const p = newProfile(), c = newCharacter('Probe', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; Object.assign(p.story.bosses, { fallen_guardian: 'wanderer' }); p.story.flags.boss_fallen_guardian = 1; return { p, s: applyRunResult(p, c, r, loot(), win) }; };
  it('heim mit dem Glied: voller Lohn, aber kein Sieg im Gebiet und keine Ziele, die einen Boss verlangen', () => { const { p, s } = book(state({})); expect(s).toMatchObject({ victory: true, hunted: true }); expect(s.kept.gold).toBeGreaterThanOrEqual(1000); expect(p.story.bosses.fallen_guardian).toBe('wanderer'); expect(p.story.flags.n_swift).toBeUndefined(); expect(p.story.flags.n_unscathed).toBeUndefined(); expect(p.story.flags.n_hunts_hard).toBe(1); });
  it('mit besiegtem Boss zählt beides', () => { const { p, s } = book(state({ bossDown: true })); expect(s.hunted).toBeUndefined(); expect(p.story.bosses.fallen_guardian).toBe('veteran'); });
  it('wer danach fällt, verliert wie bei jeder Niederlage; in einem Kapitelauftrag zählt nur der Auftrag', () => { expect(isWin({ ...state({}), phase: 'failed' })).toBe(false); expect(huntOnly(state({ quest: { complete: false } as RunState['quest'] }))).toBe(false); });
  it('Anzeige nennt die Jagd und nicht den Boss', () => { expect(finaleLines(true, false, 'Der Gefallene Wächter', true)).toEqual({ title: 'Die Jagd ist geschafft!', text: 'Ihr habt das Kettenglied. Jetzt geht es nach Hause.' }); expect(boardLines({ phase: 'active', time: 1, hunted: true, bossDown: false, hunt: { id: 'cap_shield', step: 'done', read: 2, goal: null } } as RunState)[0]!.text).toBe('Baldur: Kettenglied geholt, Heimweg offen'); });
});
