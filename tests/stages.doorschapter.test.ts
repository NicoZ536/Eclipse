/** Kapitel der vereisten Türen: freie Reihenfolge, Zählung, Gäste, Gespräche, Belohnungen, Umzug und Ablauf hinter der Tür. Zeiten und Härte: docs/befunde/kapitel-tueren.md */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { EXPEDITION_REGIONS, type DoorId } from '../src/contracts/ids';
import { Rng } from '../src/core/rng';
import { CHAPTERS, doneFlag, questsOf } from '../src/data/chapters';
import { DOORS } from '../src/data/doors';
import { doors as talks, doorsArrival, doorsIdle as idle } from '../src/data/story/chapters/doors';
import { gateOpen } from '../src/data/story/types';
import { atOnce, chapterRuns, chapterView, questFlags, questFor, questsIn, syncDoors } from '../src/meta/chapters';
import { doorFor } from '../src/meta/doors';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult } from '../src/meta/run';
import { contentSum } from '../src/meta/saving/compare';
import { stampFormat } from '../src/meta/saving/format';
import { repairProfile } from '../src/meta/saving/repair';
import { Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { repairItem } from '../src/meta/saving/repair';
import { siteOf } from '../src/sim/world/gen/sites';
import { arrivalLine } from '../src/sim/world/talk';
import { unrest } from '../src/sim/world/quiet';
import { doorPages } from '../src/ui/panels/chapters/doors';
import { setupFor, spec } from './helpers';

const ch = CHAPTERS.doors!, all = questsOf(ch), OLD = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown'] as const;
const hero = () => { const p = newProfile(), c = newCharacter('Test', 'shade'); c.level = 28; p.characters.push(c); p.activeCharacter = c.id; for (const r of OLD) { const b = Regions.get(r).boss!; p.story.bosses[b] = 'wanderer'; p.story.flags[`boss_${b}`] = 1; } p.story.unlockedRegions = [...OLD]; p.story.chapters = {}; return { p, c }; };
const doorOf = (id: string) => all.find((q) => q.id === id)?.door;
/** Verbucht einen Lauf so, wie ihn das Spiel abgibt: Der Merker der Tür steht schon im Stand */
const book = (p: ProfileSave, c: CharacterSave, q: QuestSpec, complete = true) => {
  const d = doorOf(q.id); if (complete && d) p.story.flags[`door_${d}`] = 1;
  return applyRunResult(p, c, { regionId: siteOf(q.site)!.region, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, doors: complete && d ? [d] : [], quest: { ...q, need: 3, done: complete ? 3 : 2, complete, marks: [], what: '' } } as unknown as RunState, { xp: 200, resources: {}, items: [], kills: 40, damage: 1, healing: 0, downs: 0 }, complete);
};
const view = (p: ProfileSave) => chapterView(p, 'doors')!;

describe('Kapitel der vereisten Türen', () => {
  it('hat acht Türen, acht freie Aufträge und 16 Läufe; jede Tür hat eigene Regel, Belohnung und Folge von Abläufen', () => {
    expect(all).toHaveLength(16); expect(chapterRuns('doors')).toBe(16); expect(new Set(all.flatMap((q) => q.door ?? []))).toEqual(new Set(Object.keys(DOORS)));
    for (const k of ['id', 'name', 'why', 'won'] as const) expect(new Set(all.map((q) => q[k])).size, k).toBe(16); const steps = all.filter((q) => q.door); expect(new Set(steps.map((q) => q.beats!.join())).size).toBe(8);
    for (const q of steps) expect(siteOf(q.sites[0]!)!.region, q.id).toBe(DOORS[q.door!].region); for (const s of ch.stages) expect(s.perk!.text.length).toBeLessThan(140);
    for (const q of ch.pool) if (q.needs) expect(ch.stages.some((s) => s.story.id === q.needs), q.id).toBe(true); expect(new Set(ch.pool.map((q) => q.kind)).size, 'jede freie Art nur einmal').toBe(8);
  });
  it('beginnt mit der Mühle, lässt dann wählen und endet immer im Jägerhaus', () => {
    const orders = new Set<string>(); for (let seed = 0; seed < 40; seed++) {
      const { p, c } = hero(), rng = new Rng(seed + 3), won: QuestSpec[] = []; for (let i = 0; i < 70 && !view(p).done; i++) {
        const v = view(p), main = v.offers.filter((o) => !o.extra), o = rng.pick(main); expect(v.offers.length, `${seed}.${i}`).toBeGreaterThanOrEqual(1); if (won.length) expect(o.spec.kind, `${seed}.${i} ${won.at(-1)!.id}`).not.toBe(won.at(-1)!.kind);
        const t = all.find((q) => q.id === o.spec.id)!; if (t.needs) expect(p.story.chapters!.doors!.steps).toContain(t.needs); if (rng.chance(0.2)) { book(p, c, o.spec, false); continue; } book(p, c, o.spec); won.push(o.spec);
      }
      const doors = won.filter((q) => q.step !== 'free').map((q) => q.id); expect(won, `${seed}`).toHaveLength(16); expect(doors[0]).toBe('doors_mill'); expect(doors.at(-1)).toBe('doors_lodge'); expect(new Set(doors).size).toBe(8); expect(new Set(won.map((q) => q.id)).size, 'nichts kommt zweimal').toBe(16); orders.add(doors.join());
      expect(questFlags(p)).toContain('chapter_doors_done');
    }
    expect(orders.size).toBeGreaterThan(10);
  });
  it('wer Freiwilliges vorzieht, muss später nichts doppelt spielen: Es wird nie mehr verlangt, als es Neues gibt', () => {
    let early = 0; for (let seed = 0; seed < 40; seed++) {
      const { p, c } = hero(), rng = new Rng(seed + 5), won: string[] = []; for (let i = 0; i < 90 && !view(p).done; i++) {
        const v = view(p), extra = v.offers.filter((o) => o.extra && !won.includes(o.spec.id)), main = v.offers.filter((o) => !o.extra && !won.includes(o.spec.id)); expect(main.length, `${seed}.${i}: nur Bekanntes`).toBeGreaterThan(0);
        const o = extra.length && rng.chance(0.6) ? rng.pick(extra) : rng.pick(main); if (o.extra) early++; if (rng.chance(0.15)) { book(p, c, o.spec, false); continue; } book(p, c, o.spec); won.push(o.spec.id); stampFormat(p); const loaded = repairProfile(JSON.parse(JSON.stringify(p))).profile; expect(contentSum({ ...loaded, version: p.version, characters: p.characters }), `${seed}.${i}: Laden ändert die Prüfsumme`).toBe(contentSum(p)); // wie im Spiel: `version` wird vor jedem Schreiben neu gestempelt; der Testheld selbst hat nie Punkte verteilt
      }
      expect(view(p).done, `${seed}`).toBe(true); expect(new Set(won).size, `${seed}`).toBe(won.length); expect(won.length).toBeLessThanOrEqual(16);
    }
    expect(early).toBeGreaterThan(60);
  });
  it('halb Geschafftes und Niederlagen gehören zu der Tür, an der man war', () => {
    const { p, c } = hero(); book(p, c, view(p).offers[0]!.spec); book(p, c, view(p).offers[0]!.spec); expect(view(p).choice).toBe(3); const [a, b] = view(p).offers; book(p, c, a!.spec, false); book(p, c, a!.spec, false);
    const v = view(p), of = (id: string) => v.offers.find((o) => o.spec.id === id)!.spec; expect(of(a!.spec.id)).toMatchObject({ have: 2, help: true }); expect(of(b!.spec.id).have).toBeUndefined(); expect(of(b!.spec.id).help).toBeUndefined();
    book(p, c, b!.spec); expect(view(p).stage).toBe(2);
  });
  it('wer als Gast eine Tür öffnet, muss sie nicht noch einmal öffnen; der Stand übersteht das Laden', () => {
    const { p, c } = hero(), bath = ch.stages.find((s) => s.story.door === 'bath')!.story; book(p, c, { id: bath.id, kind: 'door', step: 'story', stage: 3, level: 28, site: 'q_doors_bath', chapter: 'doors' });
    expect(p.story.chapters!.doors).toMatchObject({ steps: ['doors_bath'], stage: 1 }); expect(doorPages(p).find((d) => d.id === 'bath')!.state).toBe('open'); book(p, c, view(p).offers[0]!.spec); expect(view(p).step).toMatchObject({ id: 'doors_mill', due: true });
    const q = repairProfile(JSON.parse(JSON.stringify(p))).profile; expect(q.story.chapters!.doors).toEqual(p.story.chapters!.doors);
    p.story.flags.door_kiln = 1; syncDoors(p); expect(p.story.chapters!.doors!.steps).toEqual(['doors_bath', 'doors_kiln']);
  });
  it('wer das Jägerhaus nur als Gast sieht, behält sein eigenes Kapitel samt letzter Tür', () => {
    const { p, c } = hero(), gone = book(p, c, { id: 'doors_lodge', kind: 'door', step: 'boss', stage: 7, level: 29, site: 'q_doors_lodge', chapter: 'doors' }); expect(p.story.flags.door_lodge).toBeUndefined(); expect(view(p)).toMatchObject({ done: false, stage: 0 }); expect(gone.unlocked).not.toContain('Alle acht Türen geöffnet: besondere Beute');
    let last = gone; while (!view(p).done) last = book(p, c, view(p).offers.find((o) => !o.extra)!.spec); expect(last.unlocked).toContain('Alle acht Türen geöffnet: besondere Beute'); expect(p.story.flags.door_lodge).toBe(1);
  });
  it('jeder Auftrag beginnt mit einem eigenen Satz statt mit dem alten Boss des Gebiets', () => {
    expect(Object.keys(doorsArrival).sort()).toEqual(all.map((q) => q.id).sort()); for (const t of all) { const site = `q_${t.id}`, w = new World({ ...spec(siteOf(site)!.region, 7), quest: { id: t.id, kind: t.kind, step: 'free', stage: 0, level: 28, site, chapter: 'doors' } }); w.addPlayer({ ...setupFor(), story: OLD.map((r) => `boss_${Regions.get(r).boss}`) }); expect(arrivalLine(w, 'c_guardian')).toBe(doorsArrival[t.id]); }
  });
  it('für mehrere Gebiete in einem Zug gefragt kommt dasselbe heraus, und danach gilt wieder der neue Stand', () => {
    const { p, c } = hero(), regions = EXPEDITION_REGIONS, ask = () => regions.map((r) => questFor(p, r, 'wanderer')), one = ask(); expect(atOnce(ask)).toEqual(one); book(p, c, view(p).offers[0]!.spec); expect(atOnce(ask)).toEqual(ask());
  });
  it('erscheint erst mit Linns Laterne, verdrängt keine freie Expedition und gibt am Ende besondere Beute', () => {
    const { p, c } = hero(); delete p.story.bosses.frost_nurse; delete p.story.flags.boss_frost_nurse; expect(chapterView(p, 'doors')).toBeNull(); expect(questsIn(p, 'woods')).toEqual([]); p.story.bosses.frost_nurse = 'wanderer'; p.story.flags.boss_frost_nurse = 1;
    expect(questFor(p, 'woods', 'wanderer')).toBeNull(); expect(questFor(p, 'woods', 'wanderer', 'doors_mill')?.id).toBe('doors_mill'); expect(doorFor([['boss_frost_nurse']], 'woods', 4).door).toMatchObject({ shut: true });
    let last = book(p, c, view(p).offers[0]!.spec); while (!view(p).done) last = book(p, c, view(p).offers.find((o) => !o.extra)!.spec); expect(last.unlocked).toContain('Alle acht Türen geöffnet: besondere Beute'); expect(last.itemsKept.some((i) => i.rarity === 'legendary')).toBe(true);
    expect(doorFor([Object.keys(p.story.flags)], 'woods', 4).door).toMatchObject({ empty: true });
  });
  it('jedes Gespräch kommt vor, kurz genug, und Reesa kennt den nächsten Schritt', () => {
    const { p, c } = hero(), list = Object.values(talks).flat(), met = new Set<string>(), look = () => { const f = new Set([...questFlags(p), ...Object.keys(p.story.flags)]); for (const t of list) if (gateOpen(t, f, f)) met.add(t.id); return f; };
    look(); for (let i = 0; i < 30 && !view(p).done; i++) { const f = look(); if (!i || view(p).stage === 7) expect(idle.veyra!.some((l) => gateOpen(l, f, f))).toBe(true); book(p, c, view(p).offers.find((o) => !o.extra)!.spec); } look();
    expect([...met].sort()).toEqual(list.map((t) => t.id).sort()); for (const t of list) for (const s of Object.values(t.steps)) expect(s.text.length, s.text).toBeLessThanOrEqual(240);
  });
});

const q = (id: DoorId): QuestSpec => ({ id: `doors_${id}`, kind: 'door', step: id === 'lodge' ? 'boss' : 'story', stage: 0, level: 28, site: `q_doors_${id}`, chapter: 'doors' });
const start = (id: DoorId, gifts: DoorId[] = []) => { const w = new World({ ...spec(DOORS[id].region, 7), quest: q(id) }), cup = setupFor().potions, p = w.addPlayer({ ...setupFor(), story: ['boss_frost_nurse', ...gifts.map((d) => doneFlag(`doors_${d}`))] }); w.step(); return { w, p, cup }; };
describe('Hinter der Tür', () => {
  it.each(Object.keys(DOORS) as DoorId[])('%s: Die Tür geht erst nach drei Zielen auf; der Auftrag endet drinnen, und die Befreiten stehen da', (id) => {
    const { w, p } = start(id), door = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!; expect(door.prompt).toBe(''); const run = w.state.run.quest!; run.done = 3; run.marks.forEach((m) => (m.done = true)); w.step(); expect(door.prompt).not.toBe('');
    p.x = p.px = door.x + Math.sin(door.rot) * 1.6; p.z = p.pz = door.z + Math.cos(door.rot) * 1.6; p.stats.maxHp = p.hp = 1e7; w.command(p.id, { cmd: 'noop' } as never); const go = () => { for (const e of w.drain()) if (e.type === 'dialog') w.command(p.id, { cmd: 'dialog', dialogId: e.dialog.id, option: 'enter' }); };
    w.inputs.get(p.id)!.buttons = 0; for (let k = 0; k < 400 && !w.mem.door; k++) { w.inputs.get(p.id)!.buttons = k > 2 ? 512 : 0; w.step(); go(); } expect(w.mem.door?.id).toBe(id); expect(unrest(w)).not.toBeNull();
    for (let k = 0; k < 4000 && !run.complete; k++) { const b = w.state.actors.find((a) => a.boss && !a.dead); if (b && k % 60 === 0) { w.clearStatus(b, 'invulnerable'); w.damage(p, b, { amount: 1e9, flat: true, element: 'arcane' }); } w.step(); }
    expect(run.complete).toBe(true); expect(w.state.run.doors).toEqual([id]); const room = w.map.rooms.find((r) => r.tags.includes(`door:${id}`))!, inside = (i: { x: number; z: number }) => Math.hypot(i.x - room.x, i.z - room.z) < room.r; expect(w.state.interactables.filter((i) => i.kind === 'exit_portal' && inside(i))).toHaveLength(1); expect(w.state.interactables.some((i) => i.data.npc === `guest_${id}` && inside(i))).toBe(true);
  });
  it('Belohnungen der Geretteten wirken nur bei dem, der sie hat, und nur auf dem Weg zu einer Tür', () => {
    const bare = start('mill'), full = start('mill', ['bath', 'boathouse', 'chainforge', 'kiln', 'belfry', 'mill']); expect(full.p.potions).toBe(bare.p.potions + 1); expect(full.p.stats.moveSpeed / bare.p.stats.moveSpeed).toBeCloseTo(1.07, 2); expect(full.p.mem.rivets).toBeGreaterThan(0); expect(bare.p.mem.rivets).toBe(0); expect(full.w.drain().some((e) => e.type === 'dialog')).toBe(true);
    full.p.hp = 10; full.w.state.run.quest!.done = 1; full.w.step(); expect(full.p.hp).toBeGreaterThan(full.p.stats.maxHp * 0.14);
    const w = new World(spec('citadel', 5)), p = w.addPlayer({ ...setupFor(), story: [doneFlag('doors_bath'), doneFlag('doors_boathouse')] }), cup = p.potions, v = p.stats.moveSpeed; w.step(); expect(p.potions).toBe(cup); expect(p.stats.moveSpeed).toBe(v);
  });
  it('beim Umzug auf den Server gibt es Belohnungen kein zweites Mal, und geschaffte Ziele bleiben geschafft', () => {
    const { w, p } = start('bath', ['bath', 'boathouse']); w.state.run.time = w.state.time = 300; w.state.run.discovered = w.map.rooms.filter((r) => !r.tags.includes('annex')).map((r) => r.id); w.state.run.quest!.done = 3; w.state.run.quest!.marks.forEach((m) => (m.done = true)); p.mem.doorCall = true;
    const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, p.id) })), n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(p.setup!)); takeHandover(n, b, readHandover(raw)!, { repair: repairItem, known: new Set() }); for (let k = 0; k < 5; k++) n.step();
    expect(b.potions).toBe(p.potions); expect(b.stats.moveSpeed).toBeCloseTo(p.stats.moveSpeed, 5); expect(b.mem.doorCall).toBe(true); expect(n.state.run.quest!.done).toBe(3); expect(n.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!.prompt).not.toBe('');
  });
});
