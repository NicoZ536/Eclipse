/** Zitadelle: jeder Auftrag hat seine eigenen Räume, seinen Höhepunkt und Dinge, die nicht im Weg stehen (docs/MISSIONEN.md). */
import './helpers';
import { describe, expect, it } from 'vitest';
import { CITADEL } from '../src/sim/world/gen/sections/citadel';
import { generateLevel } from '../src/sim/world/generator';
import { World } from '../src/sim/World';
import { startFight } from '../src/sim/world/api';
import { Moments } from '../src/sim/world/quests/moments';
import { QUEST_USE } from '../src/sim/world/quests/use';
import { hero } from './ai.bot';
import { MISSIONS, specOf } from './missions.rules';
import { clashes, tell, thingsOf } from './overlap.kit';
import { questCases } from './overlap.maps';

const here = MISSIONS.filter((m) => m.site.region === 'citadel'), /** die Aufträge des Kapitels; Jagden spielen auch hier, gehören aber zum Brett */ own = here.filter((m) => m.chapter === 'citadel'), start = (id: string, seed = 5) => { const m = own.find((o) => o.id === id)!, w = new World(specOf(m, seed)), p = hero(w, 'guardian', m.level + 3); w.step(); w.drain(); return { w, p, q: w.state.run.quest! }; };
const said = (w: World) => w.drain().flatMap((e) => (e.type === 'toast' ? [e.text] : []));
/** Held in Raum `id`, dort tut ihm nichts weh */
const stand = (w: World, p: ReturnType<typeof hero>, roomId: number) => { const r = w.map.rooms.find((o) => o.id === roomId)!, s = w.freeSpot(r.x, r.z, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; p.stats.maxHp = p.hp = 1e7; };

it('achtundzwanzig Aufträge, ebenso viele Abschnitte und Höhepunkte', () => { expect(own).toHaveLength(28); expect(CITADEL).toHaveLength(28); expect(own.filter((m) => !Moments.find(m.id)).map((m) => m.id)).toEqual([]); });
describe('Räume', () => {
  it('jeder Raum kommt in der ganzen Zitadelle nur einmal vor', () => { const names = here.flatMap((m) => generateLevel(specOf(m, 9)).rooms.map((r) => r.name)); expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]); });
  it.each(own.map((m) => [m.id, m] as const))('%s: gleicher Startwert, gleiche Karte; anderer Startwert, gleicher Umriss', (_id, m) => {
    const a = generateLevel(specOf(m, 3)), b = generateLevel(specOf(m, 3)), c = generateLevel(specOf(m, 4)); expect(JSON.stringify(a.props)).toBe(JSON.stringify(b.props));
    let both = 0, any = 0; for (let i = 0; i < a.solid.length; i++) { const u = !a.solid[i], v = !c.solid[i]; if (u && v) both++; if (u || v) any++; } expect(both / any).toBeGreaterThan(0.7); expect(a.props.filter((q) => !q.hidden).length).toBeGreaterThan(20);
  });
});
it('in keinem Raum steckt etwas ineinander, gemessen am gezeichneten Modell', () => {
  const bad: string[] = []; for (const c of questCases().filter((o) => o.group === 'auftrag citadel' && /@q_cit_/.test(o.name))) { const map = generateLevel(c.spec); for (const q of clashes(thingsOf(map).things)) bad.push(`${c.name}: ${tell(map, q)}`); } expect(bad).toEqual([]);
}, 120000);
describe('Höhepunkte', () => {
  it.each(own.map((m) => [m.id] as const))('%s: läuft durch, auch wenn alle Ziele auf einmal erledigt sind', (id) => {
    const { w, p, q } = start(id); for (let n = 0; n < q.marks.length; n++) { q.marks[n]!.done = true; q.done = n + 1; stand(w, p, w.map.rooms.find((r) => r.tags.includes(`mark:${n}`))!.id); for (let i = 0; i < 90; i++) w.step(); }
    const end = w.map.rooms.find((r) => r.tags.includes('end') || r.type === 'boss')!; stand(w, p, end.id); for (let i = 0; i < 240; i++) w.step(); expect(w.state.run.phase).toBe('active');
  });
  it('die große Uhr hält die Gegner bei jedem Schlag an', () => {
    const { w, p, q } = start('cit_clocks'), end = w.map.rooms.find((r) => r.tags.includes('end'))!; stand(w, p, end.id); for (const k of q.marks) k.done = true; q.done = 3;
    startFight(w, end.id, { kind: 'ambush', waves: [Array.from({ length: 4 }, () => ({ id: 'lost' as const }))], onDone: () => {} }); let most = 0;
    for (let i = 0; i < 420; i++) { w.step(); const l = w.state.actors.filter((a) => a.team === 'foes' && !a.dead); most = Math.max(most, l.filter((a) => w.has(a, 'stun')).length); } expect(most).toBe(4);
  });
  it('mit jedem Musikanten klingt es voller', () => { const { w, q } = start('cit_band'), lines: string[] = []; for (let n = 0; n < 3; n++) { q.marks[n]!.done = true; q.done = n + 1; for (let i = 0; i < 3; i++) w.step(); lines.push(...said(w)); } for (const t of [/Trommler/, /Flöte/, /tanzen/]) expect(lines.some((l) => t.test(l)), String(t)).toBe(true); });
  it('die falsche Talla reißt sich los, sobald der Puppenspieler auf der Bühne schwächelt', () => {
    const { w, p, q } = start('cit_puppets'), room = w.map.rooms.find((r) => r.tags.includes('mark:2'))!; q.marks[0]!.done = q.marks[1]!.done = true; q.done = 2; w.mem.hunt = { at: 2, id: 0, gone: 0, share: 1 }; stand(w, p, room.id); for (let i = 0; i < 60; i++) w.step();
    const foe = w.actor(w.state.run.bossId!)!; expect(foe.name).toBe('Der Puppenspieler'); expect(w.state.actors.some((a) => a.name === 'Die falsche Talla')).toBe(false); foe.hp = foe.stats.maxHp * 0.15; for (let i = 0; i < 10; i++) w.step(); expect(w.state.actors.filter((a) => a.name === 'Die falsche Talla' && a.team === 'heroes')).toHaveLength(1); expect(said(w).some((t) => /reißt sich von ihren Fäden los/.test(t))).toBe(true);
  });
  it('der Eisblock der Novizen rutscht hin und her und wirft um, wer im Weg steht', () => {
    const { w, p, q } = start('cit_novices'), end = w.map.rooms.find((r) => r.tags.includes('end'))!; for (const k of q.marks) k.done = true; q.done = 3; stand(w, p, end.id); startFight(w, end.id, { kind: 'ambush', waves: [Array.from({ length: 6 }, () => ({ id: 'lost' as const }))], onDone: () => {} });
    const xs: number[] = []; for (let i = 0; i < 600; i++) { w.step(); const b = w.state.interactables.find((o) => o.data.role === 'ice'); if (b) xs.push(b.x - end.x); for (const a of w.state.actors) if (a.team === 'foes') a.hp = a.stats.maxHp; } expect(Math.min(...xs)).toBeLessThan(-9); expect(Math.max(...xs)).toBeGreaterThan(9); for (const x of xs) expect(Math.abs(x)).toBeLessThan(11);
  });
  it('das Brot ist nach vier Angriffen fertig, und die Braut heißt auch so', () => {
    const bread = start('cit_bread'), room = bread.w.map.rooms.find((r) => r.tags.includes('mark:2'))!; bread.q.marks[0]!.done = bread.q.marks[1]!.done = true; bread.q.done = 2; stand(bread.w, bread.p, room.id); for (let i = 0; i < 30; i++) bread.w.step(); const oven = bread.w.state.interactables.find((i) => i.kind === 'quest' && i.data.n === 2)!; expect(oven.prompt).toBe('Ofen anheizen'); expect(QUEST_USE.hold!.canUse!(bread.w, oven, bread.p)).toBe(true); QUEST_USE.hold!.use(bread.w, oven, bread.p); for (let i = 0; i < 20; i++) bread.w.step(); expect(bread.w.state.run.objective).toMatch(/Welle 1 von 4 · Ofen/);
    const bride = start('cit_bride'); for (let i = 0; i < 5; i++) bride.w.step(); expect(bride.w.state.actors.some((a) => a.name === 'Die Braut' && a.npc === 'lost_soul')).toBe(true);
  });
  it('was vor diesem Lauf erledigt war, löst nichts aus', () => { const m = own.find((o) => o.id === 'cit_band')!, s = specOf(m, 5), w = new World({ ...s, quest: { ...s.quest, step: 'story', have: 1 } }); hero(w, 'guardian', 25); for (let i = 0; i < 5; i++) w.step(); expect(w.state.run.quest!.done).toBe(1); expect(said(w).some((t) => /Trommler/.test(t))).toBe(false); });
});
