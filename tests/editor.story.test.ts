import { afterEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import '../src/data/npcs';
import { bucket, close, dab, free, LAND_TEMPLATES, landOf, line, open, resize } from '../src/editor/modules/story/ground';
import { MOLDS as QUESTS } from '../src/editor/modules/story/quests';
import { MOLDS as TALKS } from '../src/editor/modules/story/talks';
import { talkFaults } from '../src/pack/shape/dialogue';
import { questFaults } from '../src/pack/shape/quests';
import { landFaults } from '../src/pack/sim/story/faults';
import { clear, enter, pack, put, quest, region, run, SHAPES, spec, to } from './pack.story.kit';

const p = pack(); afterEach(() => clear(p));
const make = (id: (typeof LAND_TEMPLATES)[number]['id'], boss = false) => landOf(id, { boss, ground: 0, path: 1, rim: 2 });
const checked = (hand: object, o: object = {}) => SHAPES.regions.check({ own: { x_a: region({ hand, ...o }) } }).own.x_a!;

describe('Vorlagen für Gelände', () => {
  for (const t of LAND_TEMPLATES) for (const boss of t.id === 'empty' || t.id === 'village' ? [false] : [false, true]) it(`${t.name}${boss ? ' mit Boss' : ''}: ohne Mängel, alles erreichbar, sofort spielbar`, () => {
    const hand = close(make(t.id, boss)), more = { boss: boss ? 'hollow_stag' : '', safe: t.id === 'village' }; expect(landFaults(checked(hand, more))).toEqual([]);
    put(p, 'regions', { own: { x_a: region({ hand, ...more }) } }); const w = enter(p, spec('x_a')); run(w, 0.5); expect(w.players[0]!.dead).toBe(false); expect(w.map.rooms.length).toBe(hand.rooms.length); if (t.id === 'village') { run(w, 1); expect(w.state.actors.filter((a) => a.team === 'foes')).toEqual([]); }
  });
});

describe('Zeichnen', () => {
  it('der Rand bleibt zu, auch wenn man darüber hinausmalt', () => { const d = make('empty'); line(d, { x: -5, z: 10 }, { x: 90, z: 10 }, 3, { ground: 0 }); for (let z = 0; z < d.h; z++) { expect(d.cells[z * d.w]! >> 4).toBeGreaterThan(0); expect(d.cells[z * d.w + d.w - 1]! >> 4).toBeGreaterThan(0); } expect(free(d, 32, 10)).toBe(true); });
  it('Pinsel und Fülleimer ändern nur, was sie treffen', () => { const d = make('empty'), n = d.cells.slice(); dab(d, 32, 24, 3, { fill: 1 }); expect(d.cells.filter((v, i) => v !== n[i]).length).toBeGreaterThan(20); expect(free(d, 32, 24)).toBe(false); const m = d.cells.slice(); bucket(d, 32, 24, 'clear'); expect(free(d, 32, 24)).toBe(true); expect(d.cells.every((v, i) => v === m[i] || m[i]! >> 4 === 1)).toBe(true); });
  it('Größe ändern behält, was hineinpasst; Schließen und Öffnen ist verlustfrei', () => { const d = make('fork'), big = resize(d, 140, 100), small = resize(d, 60, 60); expect(big.rooms).toHaveLength(d.rooms.length); expect(small.rooms.every((r) => r.x < 60 && r.z < 60)).toBe(true); expect(small.rooms.length).toBeLessThan(d.rooms.length); expect(open(close(big)).cells).toEqual(big.cells); checked(close(small)); });
});

describe('Vorlagen für Aufträge und Gespräche', () => {
  for (const m of QUESTS) it(`Auftrag „${m.name}“ ist gültig und beginnt`, () => {
    const raw = quest([], { ...m.make() }), q = SHAPES.quests.check({ own: { x_q: raw } }).own.x_q!; expect(questFaults(q).filter((f) => f.level === 'error')).toEqual([]);
    put(p, 'quests', { own: { x_q: raw } }); const w = enter(p, spec('woods', 5, { id: 'x_q', kind: 'own', chapter: 'woods', step: 'free', level: 1, site: '' } as never)); run(w, 0.5); expect((w.mem.packQuest as { at: string }).at).toBe(q.steps[0]!.id); const mark = w.state.run.quest!.marks[0]!; expect(w.freeSpot(mark.x, mark.z, 0.5)).toBeTruthy(); to(w, mark.x, mark.z); run(w, 0.5);
  });
  for (const m of TALKS) it(`Gespräch „${m.name}“ ist gültig und ohne Sackgasse`, () => { const t = SHAPES.dialogue.check({ talks: { x_t: m.make() } }).talks.x_t!; expect(talkFaults(t)).toEqual([]); });
});
