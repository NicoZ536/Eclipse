import { describe, expect, it } from 'vitest';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { known, probe } from '../tools/einspielen/probe';
import { handLand, quest, region, step } from './pack.story.kit';

/** Das Einspielen prüft Projekte wie dieses: eigenes Gebiet, Auftrag, Gespräch, Kapitel und eine Blaupause, die sie nennt */
const project = (raw: Record<string, object>) => { const k = known(); return { name: 'Probe', sections: Object.entries(raw).map(([id, d]) => { const s = k.get(id)!; return { id, title: s.shape.title, sides: s.sides, data: s.shape.check(d) }; }) } as never; };
const GOOD = {
  regions: { own: { x_hain: region({ hand: handLand() }) } }, quests: { own: { x_a: quest([step('a', 'goto', { place: 'end' })], { region: 'x_hain', by: 'x_uli' }) } },
  dialogue: { people: { x_uli: { name: 'Uli', figure: 'woodcutter', talks: ['x_t'], spots: [{ region: 'x_hain', place: 'start' }] } }, talks: { x_t: { start: 'a', steps: { a: { text: 'Hallo', options: [{ label: 'Gut', to: '' }] } } } } },
  scripts: { scripts: [{ id: 's', name: 'S', on: true, scope: { region: 'x_hain' }, nodes: [{ id: 'a', type: 'start', x: 0, y: 0 }, { id: 'b', type: 'story_talk', x: 0, y: 0, values: { talk: 'x_t' } }], wires: [{ a: 'a', ap: 'out', b: 'b', bp: 'in' }], frames: [], vars: [], places: [] }] },
};
describe('Geschichte beim Einspielen', () => {
  it('ein stimmiges Projekt besteht, seine Karten entstehen, danach ist alles wie vorher', () => { const before = EXPEDITION_REGIONS.join(), r = probe(project(GOOD)); expect(r.findings.filter((f) => f.level === 'error')).toEqual([]); expect(r.maps).toEqual(['x_hain']); expect(EXPEDITION_REGIONS.join()).toBe(before); }, 180_000);
  it('fehlt etwas, wird es verweigert', () => { const r = probe(project({ quests: { own: { x_a: quest([step('a', 'talk', { npc: 'x_weg' })]) } }, scripts: { scripts: [{ ...GOOD.scripts.scripts[0]!, scope: { region: 'x_weg' } }] } })), t = r.findings.filter((f) => f.level === 'error').map((f) => f.text).join('\n'); expect(t).toMatch(/Bewohner „x_weg“/); expect(t).toMatch(/Gebiet „x_weg“/); expect(r.maps).toEqual([]); }, 60_000);
});
