/** Zitadelle: jeder Auftrag hat seine eigenen Räume, seinen Höhepunkt und Dinge, die nicht im Weg stehen (docs/MISSIONEN.md). */
import './helpers';
import { describe, expect, it } from 'vitest';
import { bodiesOf, bodyDist } from '../src/sim/colliders';
import { CITADEL } from '../src/sim/world/gen/sections/citadel';
import { generateLevel } from '../src/sim/world/generator';
import { World } from '../src/sim/World';
import { startFight } from '../src/sim/world/api';
import { Moments } from '../src/sim/world/quests/moments';
import { hero } from './ai.bot';
import { MISSIONS, specOf } from './missions.rules';

const own = MISSIONS.filter((m) => m.site.region === 'citadel'), start = (id: string, seed = 5) => { const m = own.find((o) => o.id === id)!, w = new World(specOf(m, seed)), p = hero(w, 'guardian', m.level + 3); w.step(); w.drain(); return { w, p, q: w.state.run.quest! }; };
const said = (w: World) => w.drain().flatMap((e) => (e.type === 'toast' ? [e.text] : []));
/** Held in Raum `id`, dort tut ihm nichts weh */
const stand = (w: World, p: ReturnType<typeof hero>, roomId: number) => { const r = w.map.rooms.find((o) => o.id === roomId)!, s = w.freeSpot(r.x, r.z, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; p.stats.maxHp = p.hp = 1e7; };

it('zwanzig Aufträge, zwanzig Abschnitte, zwanzig Höhepunkte', () => { expect(own).toHaveLength(20); expect(CITADEL).toHaveLength(20); expect(own.filter((m) => !Moments.find(m.id)).map((m) => m.id)).toEqual([]); });
describe('Räume', () => {
  it('jeder Raum kommt in der ganzen Zitadelle nur einmal vor', () => { const names = own.flatMap((m) => generateLevel(specOf(m, 9)).rooms.map((r) => r.name)); expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]); });
  it.each(own.map((m) => [m.id, m] as const))('%s: gleicher Startwert, gleiche Karte; anderer Startwert, gleicher Umriss', (_id, m) => {
    const a = generateLevel(specOf(m, 3)), b = generateLevel(specOf(m, 3)), c = generateLevel(specOf(m, 4)); expect(JSON.stringify(a.props)).toBe(JSON.stringify(b.props));
    let both = 0, any = 0; for (let i = 0; i < a.solid.length; i++) { const u = !a.solid[i], v = !c.solid[i]; if (u && v) both++; if (u || v) any++; } expect(both / any).toBeGreaterThan(0.7); expect(a.props.filter((q) => !q.hidden).length).toBeGreaterThan(20);
  });
});
it('in keinem Raum stecken zwei Dinge ineinander', () => {
  const bad: string[] = []; for (const m of own) for (const seed of [7919, 15838]) {
    const map = generateLevel(specOf(m, seed)), eventful = map.rooms.filter((r) => r.type === 'boss' /* Kristalle wachsen dort absichtlich am Sockel der Riesen */ || r.tags.some((t) => t.startsWith('event:')) /* deren Szenen baut das Ereignis */), l = map.props.filter((p) => p.collide > 0 && !eventful.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < r.r * 1.5 + 2)).map((p) => ({ p, b: bodiesOf(p) }));
    l.forEach((a, i) => { for (const c of l.slice(i + 1)) if (Math.hypot(a.p.x - c.p.x, a.p.z - c.p.z) < 8 && a.b.some((u) => c.b.some((v) => [0, 0.5, 1].some((t) => bodyDist(v, u.x + u.dx * t, u.z + u.dz * t) - u.r < -0.12)))) bad.push(`${m.id}: ${a.p.kind} in ${c.p.kind}`); });
  } expect(bad).toEqual([]);
});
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
  it('was vor diesem Lauf erledigt war, löst nichts aus', () => { const m = own.find((o) => o.id === 'cit_band')!, s = specOf(m, 5), w = new World({ ...s, quest: { ...s.quest, step: 'story', have: 1 } }); hero(w, 'guardian', 25); for (let i = 0; i < 5; i++) w.step(); expect(w.state.run.quest!.done).toBe(1); expect(said(w).some((t) => /Trommler/.test(t))).toBe(false); });
});
