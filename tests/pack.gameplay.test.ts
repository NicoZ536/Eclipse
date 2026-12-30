import { afterEach, describe, expect, it } from 'vitest';
import { setupFor, spec } from './helpers';
import gameplay from '../src/pack/sim/gameplay';
import { type GameplayData, shape } from '../src/pack/shape/gameplay';
import * as registry from '../src/sim/registry';
import { World } from '../src/sim/World';
import { GIFT, newCharacter, newProfile } from '../src/meta/profile';
import { activate, startWorld } from '../src/meta/worlds';
import { restoreRaw } from '../src/meta/saving/envelope';
import { stampFormat } from '../src/meta/saving/format';

const on = gameplay.mount({ registry }), set = (d: Partial<GameplayData>) => on.set({ ...shape.empty(), ...d }), before = JSON.stringify(registry.Classes.all().map((c) => [c.base, c.perLevel, c.startAttributes]));
const now = () => JSON.stringify(registry.Classes.all().map((c) => [c.base, c.perLevel, c.startAttributes]));
afterEach(() => { set({}); expect(now(), 'Danach ist alles wie im Spiel').toBe(before); expect(GIFT).toEqual({ hero: null, world: null }); });

describe('Projektabschnitt „Spielbeginn und Grundwerte“', () => {
  it('ändert Grundwerte und Zuwachs und stellt sie wieder her', () => { set({ classes: { guardian: { base: { maxHp: 999 }, perLevel: { power: 5 }, startAttributes: { vitality: 40 } } } }); expect(registry.Classes.get('guardian').base.maxHp).toBe(999); expect(newCharacter('A', 'guardian').attributes.vitality).toBe(40); expect(setupFor('guardian').stats.maxHp).toBeGreaterThan(998); set({ classes: { guardian: { base: { power: 50 } } } }); expect(registry.Classes.get('guardian').base.power).toBe(50); expect(registry.Classes.get('guardian').base.maxHp).not.toBe(999); });
  it('gibt neuen Wanderern Level, Vorräte und Ausrüstung mit, die jeder Spielstand annimmt', () => {
    set({ start: { level: 8, resources: { gold: 500 }, items: [{ baseId: 'w_hammer_2', rarity: 'epic', level: 12, equip: true }, { baseId: 'w_staff_1', rarity: 'rare', level: 3, equip: true }] } }); const p = newProfile(), c = newCharacter('A', 'guardian'); startWorld(p, c); activate(p, c.id);
    expect(c).toMatchObject({ level: 8, attributePoints: 21, talentPoints: 7 }); expect(c.equipment.weapon).toMatchObject({ baseId: 'w_hammer_2', rarity: 'epic', itemLevel: 12 }); expect(c.inventory.map((i) => i.baseId)).toEqual(['w_staff_1']); expect(p.resources.gold).toBe(500); stampFormat(p); expect(restoreRaw(structuredClone(p), p.version).issues).toEqual([]);
  });
  it('beginnt jede Expedition mit Tränken, Ladung und Segen, auch für Nachzügler, aber nicht in der Zuflucht', () => {
    const boon = registry.Boons.all().find((b) => !b.classId && b.maxRank > 1)!.id; set({ run: { potions: 2, ult: 60, boons: [{ id: boon, rank: 2 }, { id: 'gibtesnicht', rank: 1 }] } }); const w = new World(spec('woods')), a = w.addPlayer(setupFor()), plain = a.setup!.potions; on.world!(w); expect(a.potions).toBe(plain + 2); expect(a.ult).toBe(60); expect(w.state.run.boons[a.id]).toEqual([{ id: boon, rank: 2 }]); const b = w.addPlayer(setupFor('shade')); expect(b.potions).toBe(plain + 2); expect(b.ult).toBe(60); on.world!(w); expect(a.potions).toBe(plain + 2);
    const hub = new World(spec('hub')), h = hub.addPlayer(setupFor()); on.world!(hub); expect(h.potions).toBe(plain); expect(h.ult).toBe(0);
  });
  it('prüft fremde Daten und zählt die Änderungen', () => {
    const good: GameplayData = { classes: { shade: { base: { moveSpeed: 7 } } }, start: { level: 5, resources: { gold: 10 } }, run: { potions: 1 } }; expect(shape.check(JSON.parse(JSON.stringify(good)))).toEqual(good); expect(shape.count(good)).toBe(4); expect(shape.count(shape.empty())).toBe(0); expect(shape.check({})).toEqual(shape.empty());
    for (const bad of [{ classes: { x: {} } }, { classes: { shade: { base: { moveSpeed: 1e9 } } } }, { classes: { shade: { base: { quatsch: 1 } } } }, { start: { level: 'x' } }, { start: { items: [{ baseId: '../x', rarity: 'rare', level: 1 }] } }, { run: { boons: 'x' } }, { classes: 3 }]) expect(() => shape.check(bad), JSON.stringify(bad)).toThrow(/[A-ZÄÖÜ]/);
  });
});
