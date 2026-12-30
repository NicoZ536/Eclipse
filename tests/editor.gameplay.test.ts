import { describe, expect, it } from 'vitest';
import './helpers';
import { newCharacter, newProfile } from '../src/meta/profile';
import { restoreRaw } from '../src/meta/saving/envelope';
import { stampFormat } from '../src/meta/saving/format';
import { usePace } from '../src/data/pace';
import type { ProfileSave } from '../src/contracts/meta';
import { CLASS_IDS, RARITIES } from '../src/contracts/ids';
import { ITEM_BASES } from '../src/data/items';
import { type OpName, apply, look } from '../src/editor/modules/gameplay/game/ops';
import { bases, change, choices, forge, forgeSet, reroll, setList, viewItem } from '../src/editor/modules/gameplay/game/forge';
import { Live } from '../src/editor/modules/gameplay/game/live';
import { buildSetup } from '../src/meta/setup';
import { fightsOf } from '../src/sim/world/encounters';
import { run as play, world } from './helpers';
import { World } from '../src/sim/World';
import { MISSIONS, specOf } from './missions.rules';
usePace(true);

const fresh = (cls: (typeof CLASS_IDS)[number] = 'guardian') => { const p = newProfile(), c = newCharacter('Probe', cls); p.characters.push(c); p.activeCharacter = c.id; return p; };
/** Was der Editor schreibt, muss das Spiel beim Laden unverändert annehmen. */
const sound = (p: ProfileSave) => { stampFormat(p); const back = restoreRaw(structuredClone(p), p.version); expect(back.issues).toEqual([]); const strip = (x: ProfileSave) => JSON.parse(JSON.stringify({ ...x, updatedAt: 0 })); expect(strip(back.profile)).toEqual(strip(p)); };
const does = (p: ProfileSave, op: OpName, ...a: unknown[]) => apply(p, op, a), me = (p: ProfileSave) => p.characters.find((c) => c.id === p.activeCharacter)!;

describe('Eingriffe in den Wanderer', () => {
  it('hält Level, Punkte, Attribute und Talente im Einklang', () => { for (const cls of CLASS_IDS) { const p = fresh(cls); does(p, 'level', 30); expect(me(p).attributePoints).toBe(87); expect(me(p).talentPoints).toBe(29); does(p, 'spec', look(p, ['skills']).specs[0]!.id, true); does(p, 'attribute', 'vitality', me(p).attributes.vitality + 20); expect(me(p).attributePoints).toBe(67); does(p, 'level', 3); expect(me(p).talents).toEqual({}); expect(me(p).talentPoints).toBe(2); sound(p); } });
  it('lernt und vergisst Fähigkeiten, ohne einen Platz leer zu lassen', () => { const p = fresh('shade'); does(p, 'level', 30); does(p, 'learn', '*', true); const l = look(p, ['skills']).abilities; expect(l.every((a) => a.known)).toBe(true); const extra = l.filter((a) => a.kind === 'ability' && a.at === null)[0]!; does(p, 'slot', 2, extra.id); expect(me(p).loadout.abilities[2]).toBe(extra.id); does(p, 'learn', extra.id, false); expect(me(p).loadout.abilities).not.toContain(extra.id); expect(new Set(me(p).loadout.abilities).size).toBe(4); does(p, 'learn', '*', false); sound(p); });
  it('wechselt die Klasse kostenlos und in beide Richtungen', () => { const p = fresh(); does(p, 'resource', 'gold', 5); does(p, 'className', 'arcanist'); expect(me(p).classId).toBe('arcanist'); expect(p.resources.gold).toBe(5); does(p, 'className', 'guardian'); expect(me(p).classId).toBe('guardian'); sound(p); });
  it('lernt ein Talent samt Voraussetzungen und vergisst es wieder', () => { const p = fresh('arcanist'); does(p, 'level', 30); const t = look(p, ['skills']).specs.flatMap((s) => s.talents).find((x) => x.kind === 'keystone')!; does(p, 'talent', t.id, 1); expect(me(p).talents[t.id]).toBe(1); does(p, 'talent', t.id, 0); expect(me(p).talents[t.id]).toBeUndefined(); });
  it('gibt, legt an, kopiert, ändert und entfernt Gegenstände', () => {
    const p = fresh(); does(p, 'level', 30); does(p, 'give', { baseId: 'w_hammer_3', rarity: 'epic' }, 2, true); expect(me(p).equipment.weapon!.baseId).toBe('w_hammer_3'); expect(me(p).equipment.weapon!.itemLevel).toBe(30); const uid = me(p).inventory[0]!.uid; does(p, 'copy', uid); does(p, 'change', uid, { upgrade: 7, rarity: 'mythic' }); expect(me(p).inventory.find((i) => i.uid === uid)).toMatchObject({ upgrade: 7, rarity: 'mythic' }); expect(() => does(p, 'give', { baseId: 'w_staff_1' }, 1, true)).toThrow(/passt nur/); does(p, 'unequip', 'weapon'); does(p, 'outfit', 'legendary', 28); expect(Object.keys(me(p).equipment)).toHaveLength(10); expect(new Set([...me(p).inventory, ...Object.values(me(p).equipment)].map((i) => i.uid)).size).toBe(me(p).inventory.length + 10); does(p, 'drop', me(p).inventory.map((i) => i.uid)); expect(me(p).inventory).toEqual([]); sound(p);
  });
  it('setzt Zuflucht, Vorräte, Kapitel und Merker so, dass das Spiel sie anerkennt', () => {
    const p = fresh(); does(p, 'building', '*', 3); does(p, 'resource', '*', 1234); does(p, 'sanctuary', 'vow_blood', 1); does(p, 'sanctuary', 'vow_stone', 1); expect(p.hub.sanctuary).toEqual({ vow_stone: 1 }); does(p, 'region', '*', true); does(p, 'difficulty', '*', true); does(p, 'chapterStage', 'woods', 2); let c = look(p, ['story']).chapters.find((x) => x.id === 'woods')!; expect(c).toMatchObject({ stage: 2, done: false });
    does(p, 'chapterDone', 'woods', true); c = look(p, ['story']).chapters.find((x) => x.id === 'woods')!; expect(c.done).toBe(true); does(p, 'chapterDone', 'woods', false); expect(look(p, ['story']).chapters.find((x) => x.id === 'woods')).toMatchObject({ stage: 0, done: false }); for (const x of look(p, ['story']).chapters) { does(p, 'chapterDone', x.id, true); expect(look(p, ['story']).chapters.find((y) => y.id === x.id)!.done, x.id).toBe(true); } does(p, 'flag', 'meine_probe', 3); does(p, 'lore', '*', true); does(p, 'goal', '*', true); expect(() => does(p, 'flag', '__proto__', 1)).toThrow(); sound(p);
  });
  it('weist Unsinn mit verständlichem Text ab', () => { const p = fresh(); for (const [op, ...a] of [['resource', 'quatsch', 1], ['className', 'x'], ['talent', 'x', 1], ['give', { baseId: 'x' }], ['equip', 'x'], ['companion', 'x'], ['constructor']] as [OpName, ...unknown[]][]) expect(() => does(p, op, ...a), op).toThrow(/[A-ZÄÖÜ].*\S/); });
});

describe('Gegenstände', () => {
  it('kennt alle Grundformen und fertigt jede so, dass das Spiel sie unverändert lädt', () => {
    const l = bases(); expect(l).toHaveLength(ITEM_BASES.length); const p = fresh(); for (const [i, b] of l.entries()) { const it = forge({ baseId: b.id, rarity: RARITIES[i % 6], level: Math.max(b.minLevel, 1 + (i % 50)), seed: i + 1 }); expect(it.baseId).toBe(b.id); expect(it.slot).toBe(b.slot); if (b.unique?.kind === 'legendary') expect(it.legendary?.id).toBe(b.unique.id); if (b.unique?.kind === 'set') expect(it.setId).toBe(b.unique.id); me(p).inventory = [it]; const v = viewItem(it, me(p)); expect(v.capped, `${b.id} ${it.rarity} ${JSON.stringify(it)}`).toBe(false); expect(v.lines.length).toBeGreaterThan(0); expect(v.icon).toMatch(/^<svg/); }
  });
  it('würfelt neu, ändert Level und Seltenheit in ehrlichen Grenzen und erkennt Überhöhtes', () => {
    const it = forge({ baseId: bases().find((b) => b.slot === 'chest' && !b.unique && b.tier === 2)!.id, rarity: 'rare', level: 20, seed: 3 }), up = change(it, { itemLevel: 40, rarity: 'legendary' }, 'guardian'); expect(up).toMatchObject({ itemLevel: 40, rarity: 'legendary' }); expect(viewItem(up).capped).toBe(false); expect(viewItem(reroll(up, 'all', 'guardian')).capped).toBe(false); const c = choices(up); expect(c.stats.length).toBeGreaterThan(4); expect(viewItem(change(up, { affixes: [{ stat: 'maxHp', value: 1e6 }] }, 'guardian')).capped).toBe(true);
    for (const s of setList()) expect(forgeSet(s.id, 30, 'guardian')).toHaveLength(s.pieces);
  });
});

describe('Eingriffe in die laufende Welt', () => {
  const make = (id: string) => { const m = MISSIONS.find((x) => x.id === id)!, w = new World(specOf(m, 7)), p = newProfile(), c = newCharacter('Probe', 'guardian'); c.level = 20; p.characters.push(c); const a = w.addPlayer(buildSetup(p, c)); w.addCompanion(a.id, 'c_healer', 20); const live = new Live(() => w, () => a.id), step = (n: number) => { for (let i = 0; i < n; i++) { live.before(w); w.step(); live.after(w, 1 / 60); w.drain(); } }; return { w, a, live, step }; };
  it('schützt, friert ein und stellt danach alles wieder her', () => {
    const { w, a, live, step } = make('woods_stag'), foe = w.spawnEnemy('cursed_knight', a.x + 2, a.z, { level: 20 }); foe.mem.alert = true; live.cheat('god', true); const hp = a.hp; step(240); expect(a.hp).toBe(hp); w.damage(foe, a, { amount: 1e9, flat: true, element: 'physical' }); expect(a.hp).toBe(hp); live.cheat('frozen', true); step(2); const at = foe.x; step(60); expect(foe.action).toBeNull(); expect(Math.abs(foe.x - at)).toBeLessThan(0.3); live.stat('moveSpeed', 20); live.settle(); expect(a.stats.moveSpeed).toBe(20); live.cheat('mighty', true); step(1); expect(a.stats.power).toBe(1e6);
    live.normal(); expect(live.on.size + live.held.size).toBe(0); expect(a.stats.moveSpeed).toBeLessThan(10); expect(a.stats.power).toBeLessThan(1e5); expect(foe.mem.brain).toBeUndefined(); expect(w.has(a, 'invulnerable')).toBe(false); const whole = a.hp + a.shield; a.action = null; a.guarding = false; w.damage(foe, a, { amount: 60, flat: true, element: 'physical', unblockable: true }); expect(a.hp + a.shield).toBeLessThan(whole);
  });
  it('geht durch Wände und landet danach auf freiem Boden', () => { const { w, a, live } = make('woods_stag'); live.cheat('ghost', true); live.teleport(1, 1); expect(a.x).toBe(1); live.cheat('ghost', false); expect(w.map.solid[Math.floor(a.z) * w.map.w + Math.floor(a.x)]).toBe(0); });
  it('bringt den Wanderer samt Begleiter zu jedem Ziel und zurück', () => { const { w, live } = make('woods_stag'), back = live.where(); for (const t of live.targets()) { const p = live.teleport(t.x, t.z); expect(w.map.solid[Math.floor(p.z) * w.map.w + Math.floor(p.x)], t.name).toBe(0); } live.putBack(back); expect(live.where()).toEqual(back); expect(live.targets().map((t) => t.id)).toContain('boss'); });
  it('räumt einen laufenden Raum samt aller Wellen', () => { const { w, a, live, step } = make('woods_herbs'), room = w.map.rooms.find((r) => r.type === 'combat' && !r.tags.length)!; live.cheat('god', true); live.teleport(room.x, room.z); step(120); expect(fightsOf(w).length).toBeGreaterThan(0); live.teleport(room.x, room.z); live.clearRoom(); step(30); expect(w.state.run.cleared).toContain(room.id); expect(() => { a.x = room.x; a.z = room.z; live.clearRoom(); }).toThrow(/schon geräumt/); });
  it('schließt Aufträge aller Arten ab, Schritt für Schritt und auf einmal', () => { const kinds = new Set<string>(); for (const m of MISSIONS) { if (kinds.has(m.text.kind)) continue; kinds.add(m.text.kind); const a = make(m.id); a.step(5); a.live.questDone(); a.step(90); expect(a.w.state.run.quest!.complete, `${m.id} auf einmal`).toBe(true); const b = make(m.id); b.live.cheat('god', true); b.step(5); for (let i = 0; i < 12 && !b.w.state.run.quest!.complete; i++) { b.live.questStep(); b.step(20); } expect(b.w.state.run.quest!.complete, `${m.id} schrittweise`).toBe(true); a.live.finishRun(true); expect(a.w.state.run.phase).toBe('victory'); } expect(kinds.size).toBeGreaterThan(10); }, 60_000);
  it('gibt und nimmt Segen, löst Synergien aus und schaltet sie ab', () => { const { w, a, live, step } = make('woods_stag'), foe = w.spawnEnemy('colossus', a.x + 3, a.z, { level: 20 }), b = live.boons().find((x) => x.fits && x.max > 1)!; live.boon(b.id, b.max); expect(w.state.run.boons[a.id]).toEqual([{ id: b.id, rank: b.max }]); live.boon(b.id, 1); expect(w.state.run.boons[a.id]![0]!.rank).toBe(1); live.clearBoons(); expect(w.state.run.boons[a.id]).toEqual([]); for (const s of live.synergies()) { foe.hp = foe.stats.maxHp; expect(live.synergy(s.id)).toBe(foe.name); step(2); } const id = live.synergies()[0]!.id; live.mute(id, true); step(1); expect(foe.mem.syn[id]).toBe(Infinity); live.mute(id, false); expect(foe.mem.syn[id]).toBeUndefined(); expect(() => live.mute('x', true)).toThrow(); }, 20_000);
  it('meldet ohne passende Lage, was fehlt', () => { const { w } = world({ region: 'woods' }), live = new Live(() => w, () => 0); play(w, 0.1); expect(live.read()).toBeNull(); expect(() => live.teleport(1, 1)).toThrow(/nicht in der Welt/); });
});
