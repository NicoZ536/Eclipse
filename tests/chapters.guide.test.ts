/** Kapitel für Anfänger: Das Spiel sagt, was als Nächstes zu tun ist, und lange Sätze stehen lange genug. */
import { describe, expect, it } from 'vitest';
import { world } from './helpers';
import { CHAPTERS, questText } from '../src/data/chapters';
import { howOf } from '../src/data/chapters/kinds';
import { storyOf } from '../src/sim/world/api';
import { toastMs } from '../src/ui/core/format';

/** Ziel in der Zuflucht, wenn Reesa nichts Neues mehr zu sagen hat */
function goal(flags: string[]): string {
  const { w, p } = world({ region: 'hub', empty: true, setup: { story: flags } }), known = storyOf(w, p.id); // alle Gespräche mit Reesa gelten als geführt
  for (const id of ['talk_veyra_start', ...['fog', 'lost_cutters', 'cutters', 'glade', 'hunter', 'hedge', 'thorns', 'stag'].map((s) => `talk_woods_${s}`)]) known.add(id); for (let i = 0; i < 90; i++) w.step(1 / 30); return w.state.run.objective;
}
describe('Wegweiser in der Zuflucht', () => {
  it('nennt den Auftrag, der am Portal ansteht, sonst dass einer zu wählen ist', () => {
    const c = CHAPTERS.woods!; for (const q of [...c.stages.map((s) => s.story), c.boss]) expect(goal(['chapter_woods', `due_${q.id}`])).toBe(`Wählt am Portal „${q.name}“`);
    expect(goal(['chapter_woods', 'open_woods_fog'])).toBe('Wählt am Portal einen Auftrag aus');
  });
  it('bleibt ohne Kapitel beim Gebiet', () => { expect(goal([])).toBe('Geht durch das Portal in die Verlorenen Wälder'); });
});
describe('Auftragstext am Portal', () => {
  it('sagt bei Spuren und Siegeln, worum es geht', () => { for (const c of Object.values(CHAPTERS)) for (const q of [...c!.stages.map((s) => s.story), ...c!.pool]) if (q.kind === 'traces' || q.kind === 'seals') expect(howOf(q.kind, questText(q.id)!.goal)).toContain(q.goal); });
  it('nennt bei der Bergung den Karren und in der Dunklen Stunde die Risse', () => { expect(howOf('salvage', 'x')).toMatch(/Karren/); expect(howOf('dark', 'x')).toMatch(/Risse/); });
});
it('lässt jede Meldung der Aufträge so lange stehen, dass man sie lesen kann', () => {
  for (const c of Object.values(CHAPTERS)) for (const q of [...c!.stages.map((s) => s.story), ...c!.pool, c!.boss]) for (const t of [...q.found, q.won]) expect(toastMs(t) / 1000, t).toBeGreaterThanOrEqual(Math.min(6, t.length / 17)); expect(toastMs('Gespeichert')).toBe(2500);
});
