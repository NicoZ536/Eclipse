import { describe, expect, it } from 'vitest';
import { addStep, dropAll, dropLine, dropStep, freshId, plant, short, tree } from '../src/editor/modules/story/logic';
import { type StoryData, TEMPLATES, gaps, shape } from '../src/pack/shape/story';
import { safeFromFile } from '../src/editor/core/commands';

const make = (id: string): StoryData => { const d = shape.empty() as StoryData; plant(d, TEMPLATES.find((t) => t.id === id)!.make(), { talk: 'x_t', quest: 'x_q', flags: ['x_f'] }); return shape.check(d) as StoryData; };
describe('Umbauten an Gesprächen und Aufträgen', () => {
  it('Vorlagen verbinden Gespräch, Auftrag und Merker miteinander', () => { const d = make('choice'); expect(JSON.stringify(d)).not.toContain('$'); expect(d.flags).toEqual({ x_f: 'Hat ihn geschont' }); expect(gaps(d).filter((g) => g.level === 'error').map((g) => g.text)).toEqual(['Es fehlt, wen oder was man dafür anspricht.']); });
  it('der Baum zeigt jede Zeile genau einmal, auch bei Schleifen', () => { const d = make('job'), t = d.talks.x_t!; t.lines[1]!.answers[0]!.to = 'z1'; const seen: string[] = [], walk = (b: ReturnType<typeof tree>['root']) => { if (!b) return; seen.push(b.line.id); b.next.forEach(walk); }, { root, loose } = tree(t); walk(root); loose.forEach(walk); expect(seen.sort()).toEqual(t.lines.map((l) => l.id).sort()); expect(root!.next[0]!.next[0]).toBeNull(); });
  it('eine entfernte Zeile hinterlässt keine Verweise', () => { const d = make('job'), t = d.talks.x_t!; dropLine(t, 'z4'); dropLine(t, 'z2'); expect(gaps(d).map((g) => g.text).join()).not.toContain('nicht mehr'); expect(t.lines[0]!.answers[0]!.to).toBe(''); });
  it('Schritte: neue hängen sich an, entfernte schließen die Lücke', () => { const d = make('job'), q = d.quests.x_q!; const id = addStep(q); expect(q.steps[1]!.ways[0]!.to).toBe(id); dropStep(q, 's2'); expect(q.steps[0]!.ways[0]!.to).toBe(id); dropStep(q, id); expect(q.steps[0]!.ways[0]!.to).toBe('done'); });
  it('ein gelöschter Auftrag verschwindet auch aus Antworten und Anfängen', () => { const d = make('job'); dropAll(d, 'x_q'); expect(JSON.stringify(d)).not.toContain('x_q'); expect(d.talks.x_t!.first).toEqual([]); const e = make('job'); dropAll(e, 'x_t'); expect(e.quests.x_q!.steps[1]!.ways[0]!.what).toBe(''); });
  it('Kennungen und Kurztexte', () => { expect(freshId('z', [{ id: 'z9' }, { id: 'zz' }])).toBe('z10'); expect(short('  ')).toBe('leere Zeile'); expect(short('a'.repeat(50)).length).toBe(34); });
});
it('Befehle dieses Pakets aus fremden Dateien: Sie ändern nur das offene Projekt, was darüber hinausgeht, bleibt gesperrt', () => { for (const c of ['story.create', 'effects.create', 'template.place', 'skills.create']) expect(safeFromFile(c)).toBe(true); for (const c of ['editor.compare', 'help.what', 'project.save']) expect(safeFromFile(c)).toBe(false); });
