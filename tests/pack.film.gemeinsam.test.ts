/** Eigene Filme in gemeinsamen Missionen: Auslöser in den Regeln, die Welt ruht für alle, niemand hängt. */
import { afterEach, describe, expect, it } from 'vitest';
import { LANDS } from '../src/data/lands';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { type UseDoc, emptyReel, shape } from '../src/pack/shape/cutscenes';
import cutscenes from '../src/pack/sim/cutscenes';
import * as registry from '../src/sim/registry';
import { story, storyOf } from '../src/sim/world/api';
import type { World } from '../src/sim/World';
import { clear, enter, handLand, pack as storyPack, put, region, spec, strip, to } from './pack.story.kit';

const p = new Pack<SimHost>({ registry }, [cutscenes] as unknown as Applier<object, SimHost>[], (e) => { throw e; }), s = storyPack();
/** Kürzester erlaubter Film */ const reel = { ...emptyReel(), dur: 5, hold: 4, handover: 4.8, cuts: [{ id: 'x_c', dur: 5, set: 'stage', film: 'stage', cut: 'meadow', shot: 1 }], cams: { x_c: { wide: [{ t: 0, p: [0, 1, 5], l: [0, 1, 0] }], tall: [{ t: 0, p: [0, 1, 5], l: [0, 1, 0] }] } } };
const films = (l: Record<string, UseDoc>) => p.set('cutscenes', shape.check({ films: Object.fromEntries(Object.entries(l).map(([id, use]) => [id, { own: true, name: id, use, reel }])) }));
afterEach(() => { p.set('cutscenes', shape.empty()); clear(s); });
/** Welt für mehrere Geräte: Wer da ist, meldet, welchen Film er sieht. `none` = Geräte zeigen nichts */
function shared(n: number, regionId = 'woods') { const w = enter(p, spec(regionId), n); for (const q of w.players) q.mem.absent = false; strip(w); return w; }
const go = (w: World, sec: number) => { const l: string[] = []; for (let i = 0; i < sec * 60; i++) { w.step(1 / 60); for (const e of w.drain()) if (e.type === 'script' && e.what === 'film') l.push(e.name); } return l; };
const watch = (w: World, film: string, sec: number) => { for (const q of w.players) if (!q.mem.absent) q.mem.film = film; const l = go(w, sec); for (const q of w.players) q.mem.film = undefined; return l; };

describe('An einer Stelle', () => {
  const near = (o: object = {}): UseDoc => ({ on: 'near', region: 'woods', x: 0, z: 0, r: 3, once: true, ...o }) as UseDoc;
  const at = (w: World, n: number) => { const q = w.players[n]!; return { x: q.x, z: q.z }; };
  it('einer betritt sie, alle sehen ihn, die Welt ruht und niemand nimmt Schaden', () => {
    films({ x_f: near({ x: -500 }) }); const probe = shared(2), spot = at(probe, 1); films({ x_f: near({ ...spot, r: 0.8 }) }); const w = shared(2); to(w, spot.x + 6, spot.z, 0); to(w, spot.x + 6, spot.z + 2, 1); expect(go(w, 2)).toEqual([]);
    w.players[1]!.x = w.players[1]!.px = spot.x; w.players[1]!.z = w.players[1]!.pz = spot.z; expect(go(w, 0.2)).toEqual(['x_f']); expect(w.mem.skripte?.rest?.film).toBe('x_f');
    const hp = w.players.map((q) => q.hp), foe = w.spawnEnemy('lost', w.players[0]!.x + 1, w.players[0]!.z, { level: 30, roomId: 0 }), x = foe.x; expect(watch(w, 'x_f', 6)).toEqual([]); expect(w.players.map((q) => q.hp)).toEqual(hp); expect(foe.x).toBe(x);
    foe.dead = true; expect(go(w, 0.5)).toEqual([]); expect(w.mem.skripte?.rest).toBeUndefined(); for (const q of w.players) { expect(w.has(q, 'invulnerable')).toBe(true); expect(storyOf(w, q.id).has('film_x_f')).toBe(true); } expect(go(w, 4)).toEqual([]);
  });
  it('wer noch lädt, bekommt ihn auch; wer gar nicht kommt, hält niemanden auf', () => {
    films({ x_f: near({ r: 100 }) }); const w = shared(2), q = w.players[1]!; films({ x_f: near({ x: q.x, z: q.z, r: 100 }) }); q.mem.absent = true; expect(go(w, 10)).toEqual([]); q.mem.absent = false; expect(go(w, 1)).toEqual(['x_f']);
    films({ x_g: near({ x: q.x, z: q.z, r: 100 }) }); const v = shared(2); v.players[1]!.mem.absent = true; expect(go(v, 15)).toEqual([]); expect(go(v, 7)).toEqual(['x_g']);
  });
  it('wer mitten im Film dazukommt oder die Verbindung verliert, hält die Welt nicht fest', () => {
    films({ x_f: near({ r: 100 }) }); const v = shared(1), at0 = at(v, 0); films({ x_f: near({ ...at0, r: 100 }) }); const w = shared(3); w.players[2]!.mem.absent = true; go(w, 21); expect(w.mem.skripte?.rest).toBeTruthy(); w.players[0]!.mem.film = w.players[1]!.mem.film = 'x_f'; go(w, 2); w.players[2]!.mem.absent = false; go(w, 1); expect(w.mem.skripte?.rest).toBeTruthy();
    w.players[1]!.mem.absent = true; w.players[0]!.mem.film = undefined; go(w, 0.1); expect(w.mem.skripte?.rest).toBeUndefined();
  });
  it('allein löst ihn weiter das Bild aus, nicht die Regel', () => { films({ x_z: near({ x: -500 }) }); const mid = at(shared(1), 0); films({ x_f: near({ ...mid, r: 100 }) }); const w = enter(p, spec('woods'), 1); strip(w); expect(go(w, 3)).toEqual([]); });
  it('kennen ihn alle schon, bleibt er aus; kennt ihn einer nicht, sehen ihn alle', () => {
    films({ x_z: near({ x: -500 }) }); const mid = at(shared(1), 0); films({ x_f: near({ ...mid, r: 100 }) }); const w = shared(2); for (const q of w.players) story(w, q.id, 'film_x_f'); expect(go(w, 3)).toEqual([]); const v = shared(2); story(v, v.players[0]!.id, 'film_x_f'); expect(go(v, 3)).toEqual(['x_f']);
  });
});
describe('Nach dem Sieg', () => {
  const win: UseDoc = { on: 'win', region: 'woods', once: true };
  it('zu zweit, sobald der Boss gefallen ist, mit einer Atempause', () => { films({ x_s: win }); const w = shared(2); expect(go(w, 3)).toEqual([]); w.mem.bossDown = true; expect(go(w, 2.5)).toEqual([]); expect(go(w, 1)).toEqual(['x_s']); watch(w, 'x_s', 1); expect(go(w, 3)).toEqual([]); });
  it('allein ebenso', () => { films({ x_s: win }); const w = enter(p, spec('woods'), 1); strip(w); w.mem.bossDown = true; expect(go(w, 5)).toEqual(['x_s']); expect(w.mem.skripte?.rest).toBeUndefined(); });
  it('mit Auftrag zählt der Auftrag, nicht der Boss', () => { films({ x_s: win }); const w = shared(2); w.state.run.quest = { complete: false, marks: [] } as never; w.mem.bossDown = true; expect(go(w, 0)).toEqual([]); });
});
describe('Nach einem anderen Film', () => {
  it('folgt er dem gemeinsamen Film, genau ein Mal', () => { films({ x_s: { on: 'win', region: 'woods', once: true }, x_t: { on: 'after', film: 'x_s' } }); const w = shared(2); w.mem.bossDown = true; expect(go(w, 4.5)).toEqual(['x_s']); expect(watch(w, 'x_s', 2)).toEqual([]); expect(go(w, 0.5)).toEqual(['x_t']); expect(watch(w, 'x_t', 2)).toEqual([]); expect(go(w, 3)).toEqual([]); });
  it('zwei Filme, die einander rufen, laufen nicht endlos', () => { films({ x_a: { on: 'after', film: 'x_b' }, x_b: { on: 'after', film: 'x_a' }, x_s: { on: 'win', region: 'woods', once: true }, x_c: { on: 'after', film: 'x_s' } }); const w = shared(2); w.players[0]!.mem.film = 'x_a'; go(w, 1); w.players[0]!.mem.film = undefined; const seen: string[] = []; for (let i = 0; i < 6; i++) { const l = go(w, 1); seen.push(...l); if (l[0]) watch(w, l[0], 1); } expect(seen).toEqual(['x_b', 'x_a']); });
});
describe('Heimportal in eigenen Gebieten', () => {
  const portals = (w: World) => w.state.interactables.filter((i) => i.kind === 'exit_portal').length;
  it('Boss und Auftrag zugleich ergeben eines, nicht zwei; im Spiel bleibt alles, wie es war', () => {
    const boss = 'fallen_guardian', name = 'x_hain'; put(s, 'regions', { own: { [name]: region({ boss, hand: handLand({ boss: true }) }) }, changed: {} }); expect(LANDS.has(name)).toBe(true);
    const w = enter(s, spec(name), 1); w.mem.exit = { t: 0.5, x: 48, z: 12, roomId: 2 }; w.addInteractable({ kind: 'exit_portal', x: 50, z: 13, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId: 2, data: {} }); strip(w); for (let i = 0; i < 120; i++) w.step(1 / 60); expect(w.mem.exit).toBeUndefined(); expect(portals(w)).toBe(1);
    const v = enter(s, spec('woods'), 1); v.mem.exit = { t: 0.5, x: v.players[0]!.x, z: v.players[0]!.z, roomId: 0 }; v.addInteractable({ kind: 'exit_portal', x: v.players[0]!.x + 3, z: v.players[0]!.z, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId: 0, data: {} }); strip(v); for (let i = 0; i < 120; i++) v.step(1 / 60); expect(portals(v)).toBe(2);
  });
});
