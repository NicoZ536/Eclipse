/** Kapitel für Anfänger: Das Spiel sagt, was als Nächstes zu tun ist, und lange Sätze stehen lange genug. */
import { describe, expect, it } from 'vitest';
import { setupFor, spec, world } from './helpers';
import { World } from '../src/sim/World';
import { CHAPTERS, questText } from '../src/data/chapters';
import { howOf, signOf } from '../src/data/chapters/kinds';
import { storyOf } from '../src/sim/world/api';
import { markDone, markRooms } from '../src/sim/world/quests';
import { questHeading, questWord } from '../src/ui/panels/chapters/run';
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
  it('sagt bei Spuren und Siegeln, worum es geht', () => { for (const c of Object.values(CHAPTERS)) for (const q of [...c!.stages.map((s) => s.story), ...c!.pool]) if (q.kind === 'traces' || q.kind === 'seals') expect(howOf(q.kind, questText(q.id)!)).toContain(q.goal); });
  it('spricht nur dann von einem Feuer, wenn eines gehalten wird', () => {
    for (const c of Object.values(CHAPTERS)) for (const q of [...c!.stages.map((s) => s.story), ...c!.pool]) if (q.kind === 'hold') { const said = `${signOf(q.kind, q).name} ${howOf(q.kind, q)}`; if (q.keep && !q.keep.fire) { expect(said, q.id).not.toMatch(/Feuer/); expect(said).toContain(q.then); } else expect(said, q.id).toMatch(/Feuer/); }
  });
  it('sagt beim Geleit, wohin es geht, dass er vorausgeht und dass der Ausgang folgt (kein Rückweg mehr, docs/MISSIONEN.md)', () => { for (const c of Object.values(CHAPTERS)) for (const q of [...c!.stages.map((s) => s.story), ...c!.pool]) if (q.kind === 'escort') { expect(howOf(q.kind, q)).toContain(q.goal); expect(howOf(q.kind, q)).toMatch(/geht voraus.*drei Orten.*zum Ausgang/); } });
  it('nennt bei der Bergung den Wagen und in der Dunklen Stunde die Risse', () => { expect(howOf('salvage', { goal: 'x' })).toMatch(/Wagen/); expect(howOf('dark', { goal: 'x' })).toMatch(/Risse/); });
});
it('lässt jede Meldung der Aufträge so lange stehen, dass man sie lesen kann', () => {
  for (const c of Object.values(CHAPTERS)) for (const q of [...c!.stages.map((s) => s.story), ...c!.pool, c!.boss]) for (const t of [...q.found, q.won]) expect(toastMs(t) / 1000, t).toBeGreaterThanOrEqual(Math.min(6, t.length / 17)); expect(toastMs('Gespeichert')).toBe(2500);
});
it('sagt auch während der Wellen, wofür man kämpft', () => {
  const q = CHAPTERS.citadel!.stages[4]!.story, w = new World({ ...spec('citadel'), quest: { id: q.id, kind: q.kind, step: 'story', stage: 4, level: 25, site: q.sites[0]!, beats: ['guard', 'guard', 'guard'] /* mit eigenem Ablauf führt der die Zeile */ } }), p = w.addPlayer(setupFor()), r = markRooms(w)[0]!; p.x = p.px = r.x; p.z = p.pz = r.z;
  for (let i = 0; i < 60; i++) w.step(1 / 30); expect(w.state.run.objective).toMatch(/^Wächter des ersten Bolzens: Welle 1 von \d$/);
});
describe('Was ein Auftrag erzählt', () => {
  const run = (id: string, region: 'ashlands' | 'citadel') => { const c = CHAPTERS[region]!, q = [...c.stages.map((s) => s.story), ...c.pool].find((t) => t.id === id)!, w = new World({ ...spec(region), quest: { id, kind: q.kind, step: 'free', stage: 0, level: 16, site: q.sites[0]! } }); w.addPlayer(setupFor()); w.drain(); return { w, q }; };
  it('steht beim Segen im Fenster, nicht als Meldung darüber', () => {
    const { w, q } = run('ash_wells', 'ashlands'); markDone(w, 0, { boon: 'Lohn der Suche' }); const e = w.drain(), d = e.find((x) => x.type === 'dialog');
    expect(d?.type === 'dialog' && d.dialog.text).toContain(q.found[0]); expect(e.some((x) => x.type === 'toast')).toBe(false);
  });
  it('kommt ohne Segen als Meldung', () => { const { w, q } = run('ash_wells', 'ashlands'); markDone(w, 0); const e = w.drain(); expect(e.some((x) => x.type === 'toast' && x.text === q.found[0])).toBe(true); });
  it('steht auch in der Abrechnung, aber nur nach einem Erfolg', () => {
    for (const c of Object.values(CHAPTERS)) for (const s of c!.stages) expect(questWord({ id: s.story.id, complete: true, next: '' })).toBe(s.story.won);
    expect(questWord({ id: 'ash_sled', complete: false, next: '' })).toBeNull(); /* beim Boss trägt schon die Überschrift den Satz, die Abrechnung zeigt ihn nicht doppelt */ for (const c of Object.values(CHAPTERS).filter((x) => x!.boss.kind === 'boss')) { const q = { id: c!.boss.id, complete: true, next: '' }; expect(questWord(q) ?? 'Geschafft!', q.id).toBe(questHeading(q, 'won')); } expect(questWord(undefined)).toBeNull();
  });
});
