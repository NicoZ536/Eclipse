/**
 * Gefahren auf den Bootsstrecken, je Auftrag andere (docs/MISSIONEN.md): Strudel und Rücken, Schallringe, Strömungen, Wachboote mit Laternen, falsche Lichter, Kanonen.
 * Alles kündigt sich an, kostet höchstens Planken und schiebt das Boot nie vom Weg ab. Was eine Zone mit dem Boot macht, steht in sim/world/sea/legs (`seaForces`).
 */
import { exact } from '../../../core/exact';
import type { Interactable } from '../../../contracts/sim';
import { TAU, angleTo, clamp, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import type { MomentMem } from '../../../sim/world/quests/moments';
import { boatOf, float, waterOf } from '../../../sim/world/sea/boat';
import { legNo } from '../../../sim/world/sea/legs';
import { fx } from '../../events/kit';

type At = { x: number; z: number };
/** Eine Fahrt: Kurs vom Anleger zum nächsten. `at(s, off)`: s = 0..1 auf der Strecke, off = Meter nach links */
export interface Leg { n: number; b: Interactable; l: number; dir: number; t: number; /** 0..1, wie weit das Boot ist */ s: number; to: At; at(s: number, off?: number): At }
interface Hazard { say?: string; begin?(w: World, l: Leg, m: MomentMem): void; tick?(w: World, l: Leg, dt: number, m: MomentMem): void }
/** Je Auftrag eine Gefahr je Strecke, null = ruhige Fahrt */ const COURSES: Record<string, (Hazard | null)[]> = {};
const say = (w: World, text: string) => { for (const p of w.players) w.toast(p.id, text, 'info'); };
const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap) => { m[key] = (m[key] ?? first) - dt; if (m[key] > 0) return false; m[key] += gap; return true; };
const wet = (w: World, p: At, r: number) => !float(w.map, false, p.x, p.z, r).hit;
/** Freies Wasser möglichst nah bei `off` */
const free = (w: World, l: Leg, s: number, off: number, r: number): At | null => { for (const o of [0, 1.5, -1.5, 3, -3, 4.5, -4.5]) { const p = l.at(s, off + o); if (wet(w, p, r)) return p; } return null; };
/** Schlagwort `leg`: verschwindet beim Anlegen */
const TAGS = ['mark', 'sea', 'leg'];

/** Jeden Takt aus dem Höhepunkt des Auftrags (mistsea_kit `show`) */
export function sailing(quest: string, w: World, dt: number, m: MomentMem) {
  const list = COURSES[quest], b = boatOf(w); if (!list || !b) return; const c = (m.leg ??= { n: -1, t: 0, mem: { seen: [], t: 0, over: false } }) as { n: number; t: number; mem: MomentMem };
  if (b.state !== 1) { if (c.n >= 0) { c.n = -1; w.state.zones = w.state.zones.filter((z) => !z.tags.includes('leg')); w.state.interactables = w.state.interactables.filter((i) => !i.data?.patrol); } return; }
  const n = legNo(w), h = list[n]; if (n < 0 || !h) return; const [ia, ib] = w.map.sea!.quest!.legs[n]!, A = w.map.sea!.landings[ia]!, B = w.map.sea!.landings[ib]!, len = dist(A.bx, A.bz, B.bx, B.bz), dir = angleTo(A.bx, A.bz, B.bx, B.bz), sx = exact.sin(dir), cz = exact.cos(dir);
  if (c.n !== n) { c.n = n; c.t = 0; c.mem = { seen: [], t: 0, over: false }; } const l: Leg = { n, b, l: len, dir, t: c.t, s: clamp(((b.x - A.bx) * sx + (b.z - A.bz) * cz) / len, 0, 1), to: { x: B.bx, z: B.bz }, at: (s, off = 0) => ({ x: A.bx + sx * len * s + cz * off, z: A.bz + cz * len * s - sx * off }) };
  if (!c.t) { if (h.say) say(w, h.say); h.begin?.(w, l, c.mem); } c.t += dt; h.tick?.(w, l, dt, c.mem);
}

// ------------------------------------------------------------ Bausteine
/** Strudel neben dem Kurs: Er zieht das Boot zu sich und dreht es (world/sea/index) */
const pool = (w: World, l: Leg, s: number, off: number, r = 6.5) => { const p = free(w, l, s, off, 3); if (p) w.spawnZone({ look: 'whirlpool', element: 'physical', team: 'foes', ownerId: 0, x: p.x, z: p.z, shape: { k: 'circle', r }, life: 1e5, tags: ['mark', 'leg'] }); };
/** Ein Rücken taucht dort auf, wo das Boot gleich ist */
const back = (w: World, l: Leg) => { const v = clamp(Number(l.b.data.v) || 0, 2, 7), p = { x: l.b.x + exact.sin(l.b.rot) * v * 2 + w.rng.range(-1, 1), z: l.b.z + exact.cos(l.b.rot) * v * 2 + w.rng.range(-1, 1) }; if (wet(w, p, 2.6)) w.spawnZone({ look: 'sea_back', element: 'physical', team: 'foes', ownerId: 0, x: p.x, z: p.z, rot: w.rng.range(0, TAU), shape: { k: 'circle', r: 3.4 }, arm: 2.2, life: 1.4, tags: ['telegraph', 'leg'] }); };
/** Eine Kanonenkugel, `ahead` Sekunden vor dem Boot */
const shot = (w: World, l: Leg, from: At | null, ahead: number, arm = 1.7, planks = 11) => {
  const v = Number(l.b.data.v) || 0, x = l.b.x + exact.sin(l.b.rot) * v * ahead, z = l.b.z + exact.cos(l.b.rot) * v * ahead; if (from) w.emit({ type: 'fx', fx: 'broadside', x: from.x, z: from.z, r: 2, element: 'fire' });
  w.spawnZone({ look: 'cannon_fall', element: 'fire', team: 'foes', ownerId: 0, x, z, shape: { k: 'circle', r: 2.6 }, arm, life: 0.3, tags: ['telegraph', 'sea', 'leg'], mem: { planks, shove: 3 } });
};
/** Strömung: ein Streifen quer oder längs, der das Boot mitnimmt */
const stream = (w: World, l: Leg, s: number, off: number, turn: number, long: number, wide: number, v: number) => { const c = l.at(s, off), rot = l.dir + turn, sx = exact.sin(rot), cz = exact.cos(rot); w.spawnZone({ look: 'sea_stream', element: 'ice', team: 'heroes', ownerId: 0, x: c.x - sx * long * 0.5, z: c.z - cz * long * 0.5, rot, shape: { k: 'rect', l: long, w: wide }, life: 1e5, tags: TAGS, mem: { vx: sx * v, vz: cz * v } }); };

// ------------------------------------------------------------ Lichter im Nebel: Strudel, Riff, Rücken
COURSES.sea_pilot = [
  null, { say: 'Vor euch dreht sich ein Strudel! Rudert mit Abstand daran vorbei.', begin: (w, l) => pool(w, l, 0.52, 4) },
  { say: 'Hier liegt ein Riff. Bleibt zwischen den Felsen, sonst reißt das Seil!' },
  { say: 'Unter euch bewegt sich etwas Großes! Wo das Wasser dunkel wird, dürft ihr nicht hinein.', tick: (w, l, dt, m) => { if (l.s > 0.12 && l.s < 0.8 && every(m, 'back', dt, 3.4, 0.2)) back(w, l); } },
];
// ------------------------------------------------------------ Glockenriff: Schallringe, hinter Felsen ist es still
/** Tempo des Schalls, m/s; Pause zwischen zwei Schlägen, s */ const SOUND = 13, TOLL = 6.5;
const toll: Hazard = {
  say: 'Der Schall der Glocke schiebt euch zurück! Hinter Felsen ist es still.',
  begin(w, l) { for (const r of waterOf(w.map).rocks) { const d = dist(r.x, r.z, l.to.x, l.to.z); if (d < 6 || d > l.l + 6) continue; const a = angleTo(l.to.x, l.to.z, r.x, r.z), p = { x: r.x + exact.sin(a) * (r.r + 2.4), z: r.z + exact.cos(a) * (r.r + 2.4) }; if (wet(w, p, 1.2) && !w.state.zones.some((q) => q.look === 'sound_lee' && dist(q.x, q.z, p.x, p.z) < 2.5)) w.spawnZone({ look: 'sound_lee', element: 'spirit', team: 'heroes', ownerId: 0, ...p, shape: { k: 'circle', r: 2.2 }, life: 1e5, tags: ['mark', 'leg'] }); } },
  tick(w, l, dt, m) {
    if (l.s < 0.92 && every(m, 'toll', dt, TOLL, 1.4)) { fx(w, l.to, 'bell_ring', 'spirit', 4); w.spawnZone({ look: 'sound_ring', element: 'spirit', team: 'foes', ownerId: 0, x: l.to.x, z: l.to.z, shape: { k: 'ring', r: 3, inner: 1.6 }, life: (l.l + 14) / SOUND, tags: TAGS, mem: { planks: 4, shove: 9, from: l.to } }); }
    for (const z of w.state.zones) if (z.look === 'sound_ring' && z.tags.includes('leg')) z.shape = { k: 'ring', r: 3 + z.t * SOUND, inner: 1.6 + z.t * SOUND };
  },
};
COURSES.sea_bells = [toll, { ...toll, say: 'Auch die zweite Glocke läutet. Wartet hinter einem Felsen, bis der Schall vorbei ist, und rudert dann weiter!' }];
// ------------------------------------------------------------ Flaschenpost: Strömungen
COURSES.sea_bottles = [
  { say: 'Seht ihr die hellen Streifen? Das ist Strömung, und diese hier schiebt euch an.', begin: (w, l) => { stream(w, l, 0.3, -2, 0, l.l * 0.34, 5, 4.5); stream(w, l, 0.7, 2, 0, l.l * 0.34, 5, 4.5); } },
  { say: 'Hier zieht die Strömung quer! Haltet dagegen.', begin: (w, l) => { [0.28, 0.52, 0.76].forEach((s, k) => stream(w, l, s, 0, (k % 2 ? 1 : -1) * TAU / 4, 22, 5, 5)); } },
  { say: 'Links zieht euch die Strömung nach vorn, rechts zurück. Sucht euch die richtige Seite!', begin: (w, l) => { stream(w, l, 0.5, 4, 0, l.l * 0.7, 5, 5.5); stream(w, l, 0.5, -4, TAU / 2, l.l * 0.7, 5, 3.6); } },
];
// ------------------------------------------------------------ Umzug mit Hühnern und Runas Wacht: Boote, die mit Laternen suchen
/** So lange im Licht, dann wird geschossen, s */ const SEEN = 0.9;
interface Patrol { id: number; lamp: number; s: number; side: number; base: At; swing: number; t: number; seen: number; pause: number }
const patrol = (s: number, side: number, swing = 7, t = 0): Omit<Patrol, 'id' | 'lamp' | 'base'> => ({ s, side, swing, t, seen: 0, pause: 0 });
const watch = (text: string | undefined, posts: ReturnType<typeof patrol>[], more?: Hazard['tick']): Hazard => ({
  say: text,
  begin(w, l, m) {
    m.posts = posts.flatMap((o) => { const at = free(w, l, o.s, o.side * 12, 2) ?? free(w, l, o.s, o.side * 8, 2); if (!at) return []; const id = w.addInteractable({ kind: 'beat', x: at.x, z: at.z, rot: angleTo(at.x, at.z, l.at(o.s).x, l.at(o.s).z), radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'boat', scale: 1.5, patrol: true } }).id, c = l.at(o.s); return [{ ...o, id, base: at, lamp: w.spawnZone({ look: 'signal_light', element: 'fire', team: 'foes', ownerId: 0, x: c.x, z: c.z, shape: { k: 'circle', r: 3.6 }, life: 1e5, tags: ['mark', 'leg'] }).id } satisfies Patrol]; });
  },
  tick(w, l, dt, m) {
    for (const p of (m.posts ?? []) as Patrol[]) {
      p.t += dt; const z = w.state.zones.find((o) => o.id === p.lamp); if (!z) continue; const c = l.at(p.s, exact.sin(p.t * 0.75) * p.swing); z.x = c.x; z.z = c.z; const i = w.state.interactables.find((o) => o.id === p.id); if (i) i.rot = angleTo(i.x, i.z, c.x, c.z);
      p.pause -= dt; p.seen = dist(z.x, z.z, l.b.x, l.b.z) < 4 ? p.seen + dt : Math.max(0, p.seen - dt); if (p.seen < SEEN || p.pause > 0) continue; p.seen = 0; p.pause = 2.2; if (!m.shot) { m.shot = true; say(w, 'Sie haben euch gesehen und schießen! Raus aus dem Licht.'); } shot(w, l, p.base, 1.2);
    } more?.(w, l, dt, m);
  },
});
COURSES.sea_families = [null, watch('Ein Wachboot sucht mit einer Laterne! Wartet, bis das Licht weg ist, und rudert dann vorbei.', [patrol(0.55, 1)]), watch('Zwei Wachboote! Schlüpft hinter dem ersten Licht vorbei und wartet auf das zweite.', [patrol(0.35, 1), patrol(0.7, -1, 7, 2.1)]), watch('Das ist die letzte Wache vor der Küste. Die Hühner müssen jetzt still sein!', [patrol(0.32, -1, 8), patrol(0.6, 1, 8, 2.1)])];
// ------------------------------------------------------------ Falsche Laternen: Sie ziehen das Boot auf die Felsen
const lures = (text: string | undefined, spots: [s: number, off: number][]): Hazard => ({ say: text, begin(w, l) { for (const [s, off] of spots) { const p = free(w, l, s, off, 1.6); if (p) w.spawnZone({ look: 'sea_lure', element: 'fire', team: 'foes', ownerId: 0, x: p.x, z: p.z, shape: { k: 'circle', r: 7 }, life: 1e5, tags: TAGS, mem: { suck: 3.4 } }); } } });
COURSES.sea_lures = [lures('Eure Hände rudern von selbst auf das Licht zu! Haltet dagegen, dort sind Felsen.', [[0.5, 6]]), lures('Zwei falsche Lichter, eins auf jeder Seite. Bleibt in der Mitte!', [[0.35, -6], [0.68, 6]]), lures('Drei Lichter, und keins davon ist ein Haus. Rudert dagegen an!', [[0.25, 6], [0.5, -6], [0.75, 6]])];
// ------------------------------------------------------------ Runas Wacht: Kanonen, dann Kanonen und Suchlichter
const cannons = (gap: number): Hazard['tick'] => (w, l, dt, m) => { if (l.s < 0.05 || l.s > 0.88 || !every(m, 'gun', dt, gap, 1)) return; const end = w.map.arena ?? l.to; m.guns = (m.guns ?? 0) + 1; shot(w, l, end, 1.7, 1.8, 10); if (m.guns % 2) shot(w, l, null, 0.4, 2.2, 10); };
COURSES.sea_runa = [{ say: 'Die „Morgenstern“ schießt! Wo die roten Kreise sind, schlägt gleich eine Kugel ein.', tick: cannons(2.8) }, watch('Runas Wachboote suchen nach euch. Kommt nicht ins Licht!', [patrol(0.36, 1), patrol(0.68, -1, 7, 2.1)], cannons(4.6))];
