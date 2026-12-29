import { describe, expect, it } from 'vitest';
import './helpers';
import './packs.all';
import { Combat } from '../src/audio/combat';
import { AFLOAT, foeStep, treadsOf } from '../src/audio/steps';
import { Lead, bossDue, dueSoon, miniDown } from '../src/audio/lead';
import { MANIFEST } from '../src/audio/manifest';
import { bossAhead, bossSounds, planFor, strangers } from '../src/audio/preload';
import { Score } from '../src/audio/score';
import { WorldPart } from '../src/audio/world';
import { BOSS_IDS, MINI_BOSS_IDS } from '../src/contracts/ids';
import { Enemies } from '../src/sim/registry';
import { Bench } from '../tools/audio/vokabular';

/** Wer der Boss ist, sagt nicht nur der Lauf: Hauptleute, Wärter und der Bootsmann stehen einfach da. Früher klangen ihre Kämpfe darum wie gewöhnliche. */
const foe = (id: number, x: number, o: object = {}): any => ({ id, kind: 'enemy', team: 'foes', defId: 'cap_banner', x, z: 0, hp: 100, dead: false, stats: { maxHp: 100 }, boss: { id: 'cap_banner', phase: 1, transition: 0 }, midboss: null, elite: [], ...o });
const me: any = { id: 1, kind: 'player', team: 'heroes', defId: 'guardian', level: 20, setup: null, look: { weapon: 'sword_shield' }, x: 0, z: 0, hp: 100, stats: { maxHp: 100 } };
const game = (actors: any[], run: object = {}, spec: object = {}): any => ({ localId: 1, map: { rooms: [] }, state: { spec: { regionId: 'woods', ...spec }, actors: [me, ...actors], interactables: [], gates: [], pickups: [], zones: [], projectiles: [], run: { cleared: [], bossId: 0, phase: 'active', ...run } } });
const scene = (g: any, boss: any = null): any => ({ g, screen: 'game', me, boss, danger: 0, now: 0, phone: false, speaker: false, mood: {} });

describe('Wer ist der Boss?', () => {
  it('ein Hauptmann ohne bossId zählt, sobald er nah ist, verwundet ist oder auftritt; fern und entkommen nicht', () => {
    const l = new Lead(), a = foe(9, 40), g = game([a]); expect(l.pick(g, me)).toBeNull(); a.x = 25; expect(l.pick(g, me)).toBeNull(); a.hp = 60; expect(l.pick(g, me)).toBe(a); a.x = 44; expect(l.pick(g, me)).toBe(a); a.x = 50; expect(l.pick(g, me)).toBeNull(); a.x = 44; expect(l.pick(g, me)).toBeNull();
    a.hp = 100; l.note({ type: 'bossIntro', actorId: 9, bossId: 'cap_banner' } as never); expect(l.pick(g, me)).toBe(a); a.dead = true; expect(l.pick(g, me)).toBeNull();
  });
  it('nennt der Lauf einen, gilt der; stehen zwei da, bleibt es beim ersten', () => { const l = new Lead(), a = foe(9, 5), b = foe(10, 3), g = game([a, b]); a.x = 2; expect(l.pick(g, me)).toBe(a); a.x = 9; expect(l.pick(g, me)).toBe(a); g.state.run.bossId = 10; expect(l.pick(g, me)).toBe(b); });
});

describe('Der Fall eines kleinen Bosses', () => {
  const death = (o: object = {}): any => ({ type: 'death', actorId: 9, killerId: 1, kind: 'enemy', defId: 'cap_banner', x: 3, z: 0, elite: false, boss: true, ...o });
  it('für ihn gibt es kein bossDown, außer er ist das Ziel des Bossauftrags', () => {
    expect(miniDown(death(), game([]))).toBe('cap_banner'); expect(miniDown(death({ defId: 'hollow_stag' }), game([]))).toBeNull(); expect(miniDown(death({ boss: false, defId: 'lost' }), game([]))).toBeNull(); expect(miniDown(death(), game([], { bossId: 9 }, { quest: { kind: 'boss' } }))).toBeNull();
  });
  it('er hat einen Todeslaut in Dateien, und die Musik des Gebiets kommt danach mit Schlagwerk zurück', () => {
    for (const id of MINI_BOSS_IDS) expect(MANIFEST.sfx[`boss_${id}_death`]?.length, id).toBeGreaterThan(0); const x = new Bench({ ...me, statuses: [], cooldowns: {}, anim: { clip: 'idle' }, shield: 0, stamina: 100, ult: 0, action: null, mem: {}, vx: 0, vz: 0 }, []); x.emit({ type: 'bossDown', bossId: 'cap_banner' }); x.frame(2); expect(x.cues.map((c) => c.name)).toContain('boss_cap_banner_death');
    const s = new Score(() => 0.5, () => 1), at = (now: number, danger: number, boss: any = null) => s.update({ screen: 'game', region: 'woods', phase: 'active', boss, danger, now, ended: false, foe: 4 } as never); at(0, 0); expect(at(5, 1, { id: 'cap_banner', phase: 1 }).piece).toBe('boss_cap_banner'); s.miniDown('cap_banner', 6); expect(at(6.1, 0).piece).toBe(''); s.hitNow(20); at(20, 0.9); expect(at(24, 0.9).level).toBeGreaterThan(0);
  });
});

describe('Bereitliegen, bevor er kommt', () => {
  const plan = (g: any) => { const s = scene(g); return planFor(s, [new Combat().wants(s), new WorldPart().wants(s)], null, false); }, need = ['boss_cap_banner_roar', 'boss_cap_banner_death'];
  it('der Boss des Auftrags liegt von Anfang an im Vorrat, ab 45 m dekodiert bereit', () => {
    const hunt = (o: object) => game([], { quest: { id: 'hunt_banner', kind: 'captain', done: 0, need: 3, complete: false, marks: [] }, hunt: { id: 'cap_banner', step: 'tracks', read: 0, goal: { x: 100, z: 0 }, ...o } }), far = plan(hunt({}));
    expect(bossDue(hunt({}), null)).toBe('cap_banner'); for (const n of need) expect([far.names.includes(n), far.later.includes(n)], n).toEqual([false, true]); const near = plan(hunt({ step: 'camp' })); expect(near.names).toContain(need[0]); expect([...near.names, ...near.later]).toContain(need[1]); expect(bossDue(hunt({ step: 'done' }), null)).toBeNull();
  });
  it('im Bossauftrag des Gebiets ebenso, nach Entfernung zur Arena', () => { const g = game([], { quest: { id: 'woods_stag', kind: 'boss', done: 0, need: 1, complete: false, marks: [] } }); g.map.rooms = [{ id: 1, type: 'boss', x: 100, z: 0, r: 14, tags: [] }]; expect([bossAhead(scene(g)), plan(g).later.includes('boss_hollow_stag_roar')]).toEqual([null, true]); g.map.rooms[0].x = 50; expect(dueSoon(g, me)).toBe(true); expect(bossAhead(scene(g))).toBe('hollow_stag'); expect(plan(g).names).toContain('boss_hollow_stag_roar'); });
  it('auftragsfremde Gegner bringen Zeichen, Laute und Schritte mit', () => { const g = game([foe(5, 9, { defId: 'sol_pike', boss: null }), foe(6, 9, { defId: 'lost', boss: null })]); expect(strangers(g)).toEqual(['sol_pike']); for (const n of ['fw_knight', 'en_knight_attack', 'en_knight_hurt', 'mt_plate', 'knight_step']) expect(plan(g).names, n).toContain(n); });
});

describe('Schritte', () => {
  it('jeder Gegner und jeder Boss, der auf Füßen geht, hat Schritte; wer schwebt oder fliegt, steht als solcher da', () => {
    const still = Enemies.all().filter((e) => e.family !== ('dummy' as never) && e.hp > 0 && !foeStep(e.id)).map((e) => e.id as string).filter((id) => !AFLOAT.includes(id)); expect(still).toEqual([]); for (const id of AFLOAT) expect(foeStep(id), id).toBeNull();
    for (const e of Enemies.all()) for (const n of treadsOf(e.id)) expect(MANIFEST.sfx[n]?.length, `${e.id}: ${n}`).toBeGreaterThan(0);
  });
  it('die Schritte eines Bosses kommen mit ihm', () => { for (const id of BOSS_IDS) { const g = game([foe(9, 8, { defId: id, boss: { id, phase: 1, transition: 0 } })]), s = scene(g, g.state.actors[1]); for (const n of treadsOf(id)) expect(new WorldPart().wants(s), id).toContain(n); expect(bossSounds(id).length).toBeGreaterThan(8); } });
});
