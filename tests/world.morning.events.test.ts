/** Die acht Ereignisse im Land im Morgen: Aufgaben, Rätsel, Entscheidungen und je genau ein Merker. Allgemeine Regeln der Angebote prüft world.events.test.ts. */
import { describe, expect, it } from 'vitest';
import { setupFor, spec } from './helpers';
import type { Actor, DialogSpec, Interactable, SimEvent } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { InteractableHandlers } from '../src/sim/registry';
import { nearestInteractable } from '../src/sim/world/interactables';
import { allEvents } from '../src/sim/world/events/registry';
import { generateLevel } from '../src/sim/world/generator';
import { playRun } from './world.bot';

const NAMES = ['sleepers', 'shutters', 'sundial', 'swing', 'beekeeper', 'rooster', 'farewell', 'lantern'], flagOf = (n: string) => `event_morning_${n}`;
interface Scene { w: World; i: Interactable; all: Actor[]; log: SimEvent[] }
const seeds = new Map<string, number>();
const seedOf = (n: string) => { for (let s = 1; !seeds.has(n) && s < 400; s++) if (generateLevel(spec('morningland', s)).interactables.some((i) => i.data.event === `morning_${n}`)) seeds.set(n, s); return seeds.get(n)!; };
function scene(n: string, players = 2, story: string[] = []): Scene {
  const w = new World(spec('morningland', seedOf(n))), i = w.state.interactables.find((o) => o.data.event === `morning_${n}`)!; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); if (n === 'lantern') w.mem.bossDown = w.state.run.bossDown = true;
  const all = (['guardian', 'arcanist', 'shade'] as const).slice(0, players).map((c) => { const a = w.addPlayer(setupFor(c, { story })), s = w.freeSpot(i.x, i.z, 0.5); a.x = a.px = s.x; a.z = a.pz = s.z; a.potions = 3; return a; }); return { w, i, all, log: [] };
}
const covers = (s: Scene) => s.w.state.interactables.filter((o) => o.data.of === s.i.data.event);
const step = (s: Scene, sec: number, each?: () => void) => { for (let t = 0; t < sec * 60; t++) { each?.(); s.w.step(); s.log.push(...s.w.drain()); } };
const ask = (s: Scene, a = s.all[0]!): DialogSpec => { InteractableHandlers.get(s.i.kind).use(s.w, s.i, a); s.log.push(...s.w.drain()); return ([...s.log].reverse().find((e) => e.type === 'dialog' && e.playerId === a.id) as { dialog: DialogSpec }).dialog; };
const choose = (s: Scene, option: string, a = s.all[0]!) => { const d = ask(s, a); expect(d.options.find((o) => o.id === option)?.disabled, option).toBeFalsy(); s.w.command(a.id, { cmd: 'dialog', dialogId: d.id, option }); s.log.push(...s.w.drain()); };
const open = (s: Scene, o: Interactable) => { InteractableHandlers.get(o.kind).use(s.w, o, s.all[0]!); };
/** Merker je Spieler, die in dieser Szene neu gesetzt wurden */
const flags = (s: Scene) => s.all.map((a) => [...(s.w.mem.story?.[a.id] as Set<string> | undefined ?? [])].filter((f) => f.startsWith('event_morning_')));
const foes = (s: Scene) => s.w.state.actors.filter((a) => a.team === 'foes' && !a.dead), smite = (s: Scene) => { for (const a of foes(s)) s.w.damage(s.all[0]!, a, { amount: 1e6, flat: true, element: 'physical', secondary: true }); }, whole = (s: Scene) => { for (const a of s.all) a.hp = a.stats.maxHp; };
const fxOf = (a: Actor, id: string) => ((a.mem.runFx ?? []) as { id: string; value: number }[]).filter((e) => e.id === id).reduce((n, e) => n + e.value, 0);
const boonsOffered = (s: Scene) => { step(s, 3); return new Set(s.log.filter((e) => e.type === 'dialog' && e.dialog.kind === 'boon').map((e) => (e as { playerId: number }).playerId)).size; };

describe('Ereignisse im Morgen: Erreichbarkeit und Merker', () => {
  it('sind genau acht, und jedes kommt in einer Karte vor, ohne dass man etwas mitbringen muss', () => {
    const l = allEvents().filter((e) => e.id.startsWith('morning_')); expect(l.map((e) => e.id.slice(8)).sort()).toEqual([...NAMES].sort()); for (const e of l) { expect(e.regions).toEqual(['morningland']); if (e.id !== 'morning_lantern') expect(e.weight).toBeGreaterThan(0); }
    for (let s = 1; s <= 30; s++) expect(generateLevel(spec('morningland', s)).interactables.filter((i) => i.data.event === 'morning_lantern').length).toBe(1); for (const n of NAMES) expect(seedOf(n), n).toBeGreaterThan(0);
  });
  /** jeder mögliche Ausgang: Vorbereitung und Antwort */
  const ends: [string, string, (s: Scene) => void][] = [
    ['sundial', 'west', (s) => choose(s, 'west')], ['sundial', 'falsch', (s) => choose(s, 'east')], ['swing', 'tell', (s) => choose(s, 'tell')], ['swing', 'sit', (s) => choose(s, 'sit')], ['swing', 'board', (s) => choose(s, 'board')],
    ['beekeeper', 'anton', (s) => choose(s, 'anton')], ['beekeeper', 'falsch', (s) => choose(s, 'rosa')], ['beekeeper', 'honey', (s) => choose(s, 'honey')], ['rooster', 'crow', (s) => { open(s, covers(s)[0]!); choose(s, 'crow'); }], ['rooster', 'feather', (s) => choose(s, 'feather')],
    ['farewell', 'now', (s) => choose(s, 'now')], ['farewell', 'wait', (s) => { choose(s, 'wait'); open(s, covers(s)[0]!); step(s, 13, () => whole(s)); }], ['lantern', 'place', (s) => choose(s, 'place')], ['lantern', 'sit', (s) => choose(s, 'sit')],
    ['sleepers', 'guard', (s) => { choose(s, 'guard'); open(s, covers(s)[0]!); step(s, 40, () => { whole(s); smite(s); }); }],
    ['shutters', 'gelöst', (s) => { ask(s); for (const k of s.i.data.order) { open(s, covers(s).find((o) => o.data.part === k)!); step(s, 0.1); } }],
  ];
  it.each(ends)('%s (%s): genau ein Merker für jeden Spieler', (n, _end, go) => { for (const players of [1, 3]) { const s = scene(n, players); go(s); expect(flags(s)).toEqual(s.all.map(() => [flagOf(n)])); } });
});

describe('Ereignisse im Morgen: Ablauf', () => {
  it('Schlafende: erst mit Licht läuft die Zeit, Gegner an den Matten halten sie an', () => {
    const s = scene('sleepers'); choose(s, 'guard'); step(s, 3, () => whole(s)); expect(s.i.progress).toBe(0); expect(foes(s).length).toBe(0); open(s, covers(s)[0]!); step(s, 1, () => whole(s)); const came = foes(s); expect(came.length).toBe(3);
    const at = s.i.progress; step(s, 2, () => { whole(s); for (const f of came) { f.x = f.px = s.i.x + 1; f.z = f.pz = s.i.z; f.hp = f.stats.maxHp; } }); expect(s.i.progress - at).toBeLessThan(0.01); step(s, 30, () => { whole(s); smite(s); }); expect(s.i.state).toBe(2); expect(s.w.state.run.rested).toBeGreaterThanOrEqual(5); expect(boonsOffered(s)).toBe(2);
  });
  it('Vier Läden: Der Zettel nennt die Reihenfolge, ein falscher Laden schließt alle, danach ist es weiter lösbar', () => {
    const s = scene('shutters', 1), l = covers(s), order = s.i.data.order as number[], by = (k: number) => l.find((o) => o.data.part === k)!; expect(l.length).toBe(4); expect(new Set(l.map((o) => o.prompt)).size).toBe(4); const d = ask(s); expect(d.text.split(/\s+/).length).toBeLessThanOrEqual(50); const words = ['Küche', 'Kammer', 'Stube', 'Stall'], pos = order.map((k) => d.text.indexOf(words[k]!)); expect(pos.every((p, i) => p > 0 && (!i || p > pos[i - 1]!))).toBe(true);
    open(s, by(order[0]!)); step(s, 0.1); expect(by(order[0]!).state).toBe(1); open(s, by(order[2]!)); step(s, 0.1); expect(l.map((o) => o.state)).toEqual([0, 0, 0, 0]); expect(l.every((o) => /^Laden de[rs] /.test(o.prompt))).toBe(true); expect(foes(s).length).toBe(2); expect(s.w.state.run.opened).toBe(0); smite(s);
    for (const k of order) { open(s, by(k)); step(s, 0.1); } expect(s.i.state).toBe(2); expect(s.w.state.interactables.filter((o) => o.kind === 'chest' && o.roomId === s.i.roomId).length).toBe(1); expect(l.every((o) => o.state === 1)).toBe(true);
  });
  it('Sonnenuhr: nur Westen stimmt, Fehlversuche rufen höchstens zweimal Gegner', () => { const s = scene('sundial', 1); choose(s, 'east'); expect(foes(s).length).toBe(2); smite(s); choose(s, 'east'); expect(foes(s).length).toBe(2); smite(s); choose(s, 'east'); expect(foes(s).length).toBe(0); choose(s, 'west'); expect(s.i.state).toBe(2); expect(s.w.state.interactables.some((o) => o.kind === 'chest' && o.roomId === s.i.roomId)).toBe(true); });
  it('Schaukel: sitzen darf jeder einmal, das Brett kostet einen Kampf', () => { const s = scene('swing'); choose(s, 'sit', s.all[0]); expect(fxOf(s.all[0]!, 'w_swift')).toBeCloseTo(0.1); expect(s.i.state).toBe(0); choose(s, 'sit', s.all[1]); expect(s.i.state).toBe(2); const t = scene('swing'); choose(t, 'board'); expect(foes(t).map((a) => a.defId)).toEqual(['scarecrow']); });
  it('Imker: Der richtige Name bringt Trank und Segen, der falsche kostet Leben, tötet aber nie', () => { const s = scene('beekeeper'); s.all[0]!.hp = 5; choose(s, 'rosa'); expect(s.all[0]!.hp).toBeGreaterThanOrEqual(1); expect(s.i.state).toBe(0); choose(s, 'anton'); expect(s.all.map((a) => a.potions)).toEqual([4, 4]); expect(boonsOffered(s)).toBe(2); });
  it('Hahn: kräht erst, wenn er die Sonne sieht', () => { const s = scene('rooster'); expect(ask(s).options.find((o) => o.id === 'crow')!.disabled).toBe(true); open(s, covers(s)[0]!); choose(s, 'crow'); for (const a of s.all) expect(fxOf(a, 'w_haste')).toBeCloseTo(0.08); expect(foes(s).length).toBe(4); });
  it('Abschied: Wer weggeht, hält die Zeit an; bleiben bringt einen Segen mit einem Rang mehr', () => { const s = scene('farewell'); choose(s, 'wait'); open(s, covers(s)[0]!); step(s, 2); const at = s.i.progress; expect(at).toBeGreaterThan(0.1); const [x, z] = [s.all[1]!.x, s.all[1]!.z], r = s.w.map.rooms.find((o) => o.id === s.i.roomId)!, far = { x: r.x * 2 - s.i.x, z: r.z * 2 - s.i.z }; step(s, 1, () => { s.all[1]!.x = far.x; s.all[1]!.z = far.z; }); expect(s.i.progress - at).toBeLessThan(0.02); s.all[1]!.x = x; s.all[1]!.z = z; step(s, 12); expect(s.i.state).toBe(2); expect(boonsOffered(s)).toBe(2); });
  it('Laterne: erscheint erst nach dem Sieg, nimmt nichts weg und passt auch ohne Frostkrone', () => {
    const s = scene('lantern'); s.w.mem.bossDown = false; step(s, 0.1); expect(s.i.prompt).toBe(''); expect(nearestInteractable([s.i], s.i.x, s.i.z)).toBeNull(); expect(InteractableHandlers.get('event').canUse!(s.w, s.i, s.all[0]!)).toBe(false); s.w.mem.bossDown = true; step(s, 0.1); expect(s.i.prompt.length).toBeGreaterThan(5); expect(InteractableHandlers.get('event').canUse!(s.w, s.i, s.all[0]!)).toBe(true);
    expect(JSON.stringify(ask(s))).not.toContain('Brannoc'); choose(s, 'sit'); expect(s.i.state).toBe(0); const gear = JSON.stringify(s.all.map((a) => a.setup)); choose(s, 'place'); expect(s.i.state).toBe(2); expect(JSON.stringify(s.all.map((a) => a.setup))).toBe(gear); expect(JSON.stringify(ask(scene('lantern', 1, ['boss_frost_nurse'])))).toContain('Brannoc');
  });
});

describe('Ganze Läufe im Land im Morgen', () => {
  it.each([[17, 'shade', false], [34, 'arcanist', true], [51, 'soulcaller', false], [68, 'guardian', true], [85, 'shade', true], [102, 'guardian', false]] as const)('Startwert %i (%s): kein Festhängen, beide Tore, Webhaus und Boss', (seed, cls, full) => {
    const r = playRun({ region: 'morningland', seed, cls, full, boost: 2.4, back: seed === 17 }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(r.fights.filter((f) => f.kind === 'elite').length).toBe(2); expect(r.fights.some((f) => f.room === 'Mechthilds Webhaus')).toBe(true); expect(r.minutes).toBeLessThan(18);
  }, 90000);
});
