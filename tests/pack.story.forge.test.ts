import { afterEach, describe, expect, it } from 'vitest';
import type { CreatureCard } from '../src/pack/shape/creatures';
import { shape } from '../src/pack/shape/creatures';
import applier from '../src/pack/sim/forge/creatures';
import { checkStory } from '../src/pack/sim/story/faults';
import * as registry from '../src/sim/registry';
import { known, probe } from '../tools/einspielen/probe';
import { SHAPES, clear, handLand, pack, put, quest, region, step } from './pack.story.kit';

/** Werkbank (H3) und Geschichte (H4) zusammen: eigene Gegner, Bosse, Klassen und Gegenstände in eigenen Gebieten, Aufträgen und Läden, gleich in welcher Reihenfolge */
const { Enemies, Regions } = registry, p = pack(), forge = applier.mount({ registry });
const foe = (more: Partial<CreatureCard> = {}): CreatureCard => ({ name: 'Probe', desc: '', family: 'lost', role: 'skirmisher', figure: 'lost', hp: 100, power: 10, armor: 0, speed: 4, radius: 0.45, scale: 1, poise: 50, xp: 10, cost: 1, sense: 20, keep: 2, abilities: ['lost_claw'], mind: { k: 'first', kids: [{ k: 'do', what: 'use', id: 'lost_claw' }, { k: 'do', what: 'approach' }] }, ...more });
const beasts = (made: Record<string, CreatureCard>) => forge.set(shape.check({ made, changed: {} }), null), ids = (r: string) => Regions.get(r).enemies.map((e) => e.id as string), game = ids('woods');
const made = { x_wicht: foe({ regions: { x_hain: 2, woods: 1 } }) }, land = () => put(p, 'regions', { own: { x_hain: region() } }), text = (s: Record<string, unknown>) => checkStory(s, registry).filter((f) => f.level === 'error').map((f) => f.text).join('\n');
afterEach(() => { clear(p); beasts({}); expect(ids('woods')).toEqual(game); });

describe('Werkbank und Geschichte', () => {
  it('ein eigener Gegner kommt in ein eigenes Gebiet, ob er vorher oder nachher entsteht', () => {
    beasts(made); land(); expect(ids('x_hain')).toEqual(['lost', 'x_wicht']); clear(p); beasts({});
    land(); beasts(made); expect(ids('x_hain')).toEqual(['lost', 'x_wicht']); land(); expect(ids('x_hain')).toEqual(['lost', 'x_wicht']);
    expect(ids('woods')).toEqual([...game, 'x_wicht']); beasts({}); expect(ids('x_hain')).toEqual(['lost']);
  });
  it('eine geänderte Gegnerliste und eigene Gegner gelten zusammen', () => {
    const change = () => put(p, 'regions', { changed: { woods: { foes: [{ id: 'lost', w: 3 }] } } }); beasts(made); change(); expect(ids('woods')).toEqual(['lost', 'x_wicht']);
    beasts({}); expect(ids('woods')).toEqual(['lost']); beasts(made); expect(ids('woods')).toEqual(['lost', 'x_wicht']);
  });
  it('ein eigenes Gebiet ohne Gegnerliste rührt die seines Vorbilds nicht an', () => { put(p, 'regions', { own: { x_hain: region({ foes: [] }) } }); Regions.get('x_hain').enemies.push({ id: 'lost' as never, w: 9 }); expect(ids('woods')).toEqual(game); });
  it('Verweise auf Eigenes der Werkbank gelten, solange es da ist', () => {
    const s = { regions: SHAPES.regions.check({ own: { x_hain: region({ hand: handLand(), foes: [{ id: 'x_wicht', w: 1 }] }) } }), quests: SHAPES.quests.check({ own: { x_a: quest([step('a', 'defeat', { foe: 'x_wicht' })], { region: 'x_hain', needs: [{ k: 'class', cls: 'x_moench' }], reward: [{ k: 'item', rarity: 'rare', base: 'x_stab' }] }) } }) };
    expect(text({ ...s, creatures: { made, changed: {} }, classes: { classes: { x_moench: {} } }, gear: { items: { x_stab: {} } } })).toBe('');
    const bad = text(s); expect(bad).toMatch(/„x_wicht“/); expect(bad).toMatch(/Klasse „x_moench“/); expect(bad).toMatch(/Gegenstand „x_stab“/); expect(text({ creatures: { made, changed: {} } })).toMatch(/Gebiet „x_hain“/);
  });
  it('Einspielen und Veröffentlichen nehmen beides zusammen an', () => {
    const raw = { creatures: { made, changed: {} }, regions: { own: { x_hain: region({ hand: handLand(), foes: [{ id: 'x_wicht', w: 1 }] }) } }, quests: { own: { x_a: quest([step('a', 'defeat', { foe: 'x_wicht' })], { region: 'x_hain' }) } } }, k = known();
    const r = probe({ name: 'Probe', sections: Object.entries(raw).map(([id, d]) => { const s = k.get(id)!; return { id, title: s.shape.title, sides: s.sides, data: s.shape.check(d) }; }) } as never); expect(r.findings.filter((f) => f.level === 'error')).toEqual([]); expect(r.maps).toContain('x_hain'); expect(Enemies.find('x_wicht')).toBeUndefined();
  }, 240_000);
});
