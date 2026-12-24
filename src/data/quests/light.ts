/**
 * Licht fangen, nur in der Wüste am Leuchtturm: An drei Orten steht ein großer Spiegel. Er füllt sich, solange das Turmlicht auf ihn fällt und kein Gegner davor steht.
 * Der Strahl kommt von allein vorbei, mit der Kurbel holt man ihn her. Ist der Spiegel voll, blitzt er auf: Wer noch da ist, vergeht, und der Platz bleibt hell.
 */
import { exact as Math } from '../../core/exact';
import type { Actor, Interactable, MapRoom } from '../../contracts/sim';
import { dist } from '../../core/math';
import { Regions } from '../../sim/registry';
import type { World } from '../../sim/World';
import { giveXp, healOrb, startFight } from '../../sim/world/api';
import { cranksShut, inBeam, SHADES, SHADE_LEN, WALL_SHADE } from '../../sim/world/beam';
import { inRoom } from '../../sim/world/encounters';
import { towerOf } from '../../sim/world/gen/regions/lightsands_scenes';
import type { RoomCtx, Stage } from '../../sim/world/gen/stage';
import { addQuest, finishQuest, markDone, markRooms, markThing, questOf, seekAim, tell, textOf } from '../../sim/world/quests';
import { putMark } from '../../sim/world/quests/map';
import { banish, everyone, foesLeft, fx, stalk } from '../events/kit';
import { crew } from './crew';

/** So viele Sekunden Turmlicht füllen einen Spiegel */ export const FILL = 15;
/** Steht ein Gegner so nah vor dem Spiegel, kommt kein Licht an */ export const BLOCK = 2.3;
/** Pause der Kurbeln in diesem Auftrag, s: Er lebt davon, dass man sie dreht */ const PAUSE = 12;
/** Sind alle Angreifer besiegt und der Spiegel noch nicht voll, kommen nach so vielen Sekunden neue */ const CALM = 9;
/** Radius des Platzes, der hell bleibt */ const GLOW = 4.4;
/** So viel nimmt ein Umzug höchstens mit: Den Rest erlebt man drüben */ const KEEP = 0.8;
interface Catch { /** wie voll jeder Spiegel ist, 0 bis 1 */ full: number[]; /** Spiegel, um den gerade gekämpft wird, -1 = keiner */ at: number; foes: number[]; calm: number; /** Zone, die den Stand zeigt */ glow: number; /** Zeit bis zum nächsten Hinweis, dass jemand im Licht steht */ hint: number; lit: boolean }
const memo = (w: World): Catch => (w.mem.catch ??= { full: [0, 0, 0], at: -1, foes: [], calm: 0, glow: 0, hint: 0, lit: false });

/** Wirft dieser Stein seinen Schatten auf den Punkt? Etwas breiter gerechnet als im Spiel, damit der ganze Spiegel frei steht */
function hides(p: { x: number; z: number; collide: number }, t: { x: number; z: number }, q: { x: number; z: number }): boolean { const l = dist(p.x, p.z, t.x, t.z) || 1, ux = (p.x - t.x) / l, uz = (p.z - t.z) / l, dx = q.x - p.x, dz = q.z - p.z, along = dx * ux + dz * uz; return along > -0.5 && along < SHADE_LEN + 0.5 && Math.abs(dx * uz - dz * ux) < p.collide + 0.4; }
/** Platz für den Spiegel: nah an der Raummitte, wohin die Kurbel leuchtet, ohne Wand oder Stein zwischen ihm und dem Turm */
function sunSpot(s: Stage, x: RoomCtx): Stage {
  const t = towerOf(x.plan), open = (q: { x: number; z: number }) => { const a = Math.atan2(t.x - q.x, t.z - q.z); for (let k = 0; k <= WALL_SHADE + 1.5; k += 0.5) if (!x.c.open(q.x + Math.sin(a) * k, q.z + Math.cos(a) * k)) return false; if (x.room.core && hides({ x: x.room.x, z: x.room.z, collide: x.room.core }, t, q)) return false; /* das Wahrzeichen in der Mitte kommt erst danach */ return !x.c.props.some((p) => SHADES.has(p.kind) && !p.hidden && hides(p, t, q)); };
  const from = x.room.core ? x.room.core + 1.8 : 0.6; let best: Stage | null = null, near = Infinity;
  for (let d = from; d < from + 5.5; d += 0.6) for (let i = 0; i < 18; i++) { const q = x.at((i / 18) * Math.PI * 2, d); if (!open(q) || !x.c.clear(q.x, q.z, 1.5, { lane: true })) continue; const far = dist(q.x, q.z, s.x, s.z) + d * 0.6; if (far < near) { near = far; best = q; } }
  return best ?? s;
}
/** Zeichnet, wie voll der Spiegel ist: ein Lichtkreis, der mit ihm wächst. Erst ganz voll blendet er selbst. */
function shine(w: World, i: { x: number; z: number }, share: number, id: number, done = false): number {
  const r = Math.round((0.7 + (GLOW - 0.7) * share) * 10) / 10, z = w.state.zones.find((o) => o.id === id); if (z && !done) { if (z.shape.k === 'circle' && z.shape.r !== r) z.shape = { k: 'circle', r }; return id; }
  if (z) w.state.zones = w.state.zones.filter((o) => o !== z); return w.spawnZone({ look: 'lamp_light', element: 'fire', team: 'heroes', ownerId: 0, x: i.x, z: i.z, shape: { k: 'circle', r }, life: 1e6, tags: done ? ['mark', 'light'] : ['mark'] }).id;
}
/** Kurbel dieses Raums */ const crankOf = (w: World, r: MapRoom): Interactable | undefined => w.state.interactables.find((i) => i.kind === 'crank' && i.roomId === r.id);
const foeNear = (w: World, i: { x: number; z: number }): Actor | undefined => w.state.actors.find((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, i.x, i.z) < BLOCK + a.radius);

addQuest('light', {
  place(s, mark, n, _text, x) {
    const q = x ? sunSpot(s, x) : s; putMark(q, { look: 'blind_mirror', lit: true, ...mark, prompt: '' }, n);
    // Die Kurbel des Raums leuchtet genau auf den Spiegel
    for (const i of q.c.interactables) if (i.kind === 'crank' && x && i.roomId === x.room.id) { i.data.x = q.x; i.data.z = q.z; }
  },
  setup(w) { w.mem.crankPause = Math.min((w.mem.crankPause as number | undefined) ?? Infinity, PAUSE); },
  update(w, dt) {
    const q = questOf(w), m = memo(w), rooms = markRooms(w); if (q.complete) return; if (q.glow !== undefined && m.at < 0) delete q.glow;
    if (m.at < 0) {
      const n = rooms.findIndex((r, k) => !q.marks[k]!.done && w.players.some((p) => w.isAlive(p) && inRoom(r, p, -2))); if (n < 0) return; const r = rooms[n]!, i = markThing(w, n)!; m.at = n; m.calm = m.hint = 0; m.foes = [];
      if (!w.mem.spawned[r.id]) startFight(w, r.id, { kind: 'ambush', waves: [crew(w, r.depth, 0.75), crew(w, r.depth, 0.7, q.done ? 1 : 0)], onSpawn: (_w, a) => { m.foes.push(a.id); } });
      m.glow = shine(w, i, m.full[n]!, 0); if (!q.done) tell(w, 'Dreht an der Kurbel! Dann fällt das Turmlicht auf den Spiegel.', 'info');
    }
    const n = m.at, r = rooms[n]!, i = markThing(w, n)!; if (!w.players.some((p) => w.isAlive(p) && inRoom(r, p, 9))) { m.at = -1; return; } // weggelaufen: Der Spiegel behält sein Licht
    const b = w.state.run.beam, /* er steht höher als alle Steine: Auch wo der Platz eng war, gibt es so keine Sackgasse */ lit = !!b && inBeam(b, i.x, i.z), shut = lit ? foeNear(w, i) : undefined; m.hint -= dt; if (lit !== m.lit) { m.lit = lit; if (lit && !shut) fx(w, i, 'rune_on', 'fire', 1.6); }
    if (shut && m.hint <= 0) { m.hint = 20; tell(w, 'Da steht jemand im Licht! Vertreibt ihn vom Spiegel.', 'bad'); }
    if (lit && !shut) m.full[n] = Math.min(1, m.full[n]! + dt / FILL); m.glow = shine(w, i, m.full[n]!, m.glow); const glow = Math.round(m.full[n]! * 100) / 100; if (q.glow !== glow) q.glow = glow;
    if (m.full[n]! >= 1) { full(w, m, n, r, i); return; }
    m.foes = foesLeft(w, m.foes); const fight = (w.mem.fights as { roomId: number; done: boolean }[] | undefined)?.some((f) => f.roomId === r.id && !f.done); if (m.foes.length || fight) { m.calm = 0; return; } if ((m.calm += dt) < CALM) return;
    m.calm = 0; const pool = Regions.get(w.state.spec.regionId).enemies.slice(0, 2); m.foes.push(...stalk(w, i, w.rng.weighted(pool.map((e) => ({ w: e.w, v: e.id }))), 1 + Math.ceil(w.players.length / 2), 8, r.id));
  },
  /** Am letzten Spiegel endet der Auftrag: Von da an kommt niemand mehr dazu */ finale: (w) => memo(w).at >= 0 && questOf(w).done >= questOf(w).need - 1,
  // Umzug: der Spiegel, der am weitesten ist, und wie voll er ist; volle Spiegel leuchten drüben wieder
  note(w) { const { full: l } = memo(w), q = questOf(w), open = l.map((v, n) => (q.marks[n]?.done ? 0 : v)), n = open.indexOf(Math.max(...open)); return open[n]! > 0 ? n * 100 + Math.floor(open[n]! * 99) : 0; },
  resume(w, _hero, note) { const m = memo(w), n = Math.floor(note / 100), q = questOf(w); if (q.marks[n] && !q.marks[n]!.done) m.full[n] = Math.min(KEEP, (note % 100) / 100); q.marks.forEach((k, j) => { if (k.done) shine(w, k, 1, 0, true); }); },
  aim(w) {
    const m = memo(w); if (m.at < 0) return seekAim(w, w.mem.here ?? -1); const q = questOf(w), r = markRooms(w)[m.at]!, i = markThing(w, m.at), c = crankOf(w, r), share = ` · Spiegel ${Math.round(m.full[m.at]! * 100)} %`;
    return c && !m.lit && !cranksShut(w) ? { text: `Dreht das Licht zum Spiegel${share}`, at: c } : { text: `${textOf(w)?.goal ?? 'Fangt das Turmlicht ein'} (${q.done}/${q.need})${share}`, at: i };
  },
});
function full(w: World, m: Catch, n: number, r: MapRoom, i: Interactable) {
  const q = questOf(w), last = q.done + 1 >= q.need; m.at = -1; m.full[n] = 1; shine(w, i, 1, m.glow, true); m.glow = 0; delete q.glow;
  fx(w, i, 'vigil_done', 'fire', 7); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.6 }); banish(w, w.state.actors.filter((a) => a.team === 'foes' && !a.dead && (a.mem.roomId === r.id || dist(a.x, a.z, i.x, i.z) < r.r)).map((a) => a.id), 'fire'); healOrb(w, i.x, i.z + 1.6, 0.3);
  // Was noch kommen sollte, bleibt im Dunkeln
  for (const f of (w.mem.fights ?? []) as { roomId: number; waves: unknown[]; wave: number; waiting: unknown[] }[]) if (f.roomId === r.id) { f.waiting.length = 0; f.waves.length = f.wave; }
  if (!last) { markDone(w, n, { boon: 'Ein Spiegel voller Licht' }); return; } markDone(w, n, { quiet: true }); everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, i, r.id);
}
