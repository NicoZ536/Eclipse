/**
 * Licht fangen, nur in der Wüste am Leuchtturm: An drei Orten steht ein großer Spiegel, der mit Turmlicht gefüllt werden will, und jeder ist anders geschützt (`beats`).
 * - ohne Ablauf (`guard`): Der Strahl kommt von allein vorbei, mit der Kurbel holt man ihn her. Der Spiegel füllt sich, solange kein Gegner davor steht.
 * - `winch`: Die alte Kurbel hält den Strahl auf dem Spiegel. Er wird so schnell voll, wie sie läuft.
 * - `relay`: Der Spiegel steht im Schatten. Sobald das Licht über die beiden kleinen Spiegel ankommt, wird er voll.
 * - alles andere: Der Ablauf ist der Schutz. Ist er überwunden, schwenkt der Strahl von selbst herüber und füllt den Spiegel in wenigen Sekunden.
 * Ist ein Spiegel voll, blitzt er auf: Wer noch da ist, vergeht, und der Platz bleibt hell. Nach dem dritten kommt noch ein letzter Überfall.
 */
import type { Actor, Interactable, MapRoom } from '../../contracts/sim';
import { dist } from '../../core/math';
import { Regions } from '../../sim/registry';
import type { World } from '../../sim/World';
import { giveXp, healOrb, startFight } from '../../sim/world/api';
import { aimBeam, cranksShut, freeBeam, inBeam } from '../../sim/world/beam';
import { fightIn, inRoom } from '../../sim/world/encounters';
import { addQuest, finishQuest, markDone, markRooms, markThing, questOf, seekAim, tell, textOf } from '../../sim/world/quests';
import { beatAt, type Beat } from '../../sim/world/quests/beats';
import { putMark } from '../../sim/world/quests/mark';
import { banish, everyone, foesLeft, fx, stalk } from '../events/kit';
import { breather, crew } from './crew';

/** So viele Sekunden Turmlicht füllen einen Spiegel; so schnell geht es, wenn sein Schutz überwunden ist */ export const FILL = 15, POUR = 3.5;
/** Steht ein Gegner so nah vor dem Spiegel, kommt kein Licht an */ export const BLOCK = 2.3;
/** Pause der Kurbeln in diesem Auftrag, s: Er lebt davon, dass man sie dreht */ const PAUSE = 12;
/** Sind alle Angreifer besiegt und der Spiegel noch nicht voll, kommen nach so vielen Sekunden neue */ const CALM = 9;
/** Radius des Platzes, der hell bleibt */ const GLOW = 4.4;
/** So viel nimmt ein Umzug höchstens mit: Den Rest erlebt man drüben */ const KEEP = 0.8;
/** Beim Zweikampf um den Spiegel kommt der Strahl alle … s für … s herüber: Dann ist der Gegner geblendet, und alle suchen Schatten */ const SWEEP = 12, STAY = 5;
interface Catch { /** wie voll jeder Spiegel ist, 0 bis 1 */ full: number[]; /** Spiegel, um den gerade gekämpft wird, -1 = keiner */ at: number; foes: number[]; calm: number; /** Zone, die den Stand zeigt */ glow: number; /** Zeit bis zum nächsten Hinweis, dass jemand im Licht steht */ hint: number; lit: boolean; /** Zeit bis zum nächsten Schwenk beim Zweikampf */ sweep: number; /** letzter Überfall läuft */ last: boolean }
const memo = (w: World): Catch => (w.mem.catch ??= { full: [0, 0, 0], at: -1, foes: [], calm: 0, glow: 0, hint: 0, lit: false, sweep: 0, last: false });

/** Zeichnet, wie voll der Spiegel ist: ein Lichtkreis, der mit ihm wächst. Erst ganz voll blendet er selbst. */
function shine(w: World, i: { x: number; z: number }, share: number, id: number, done = false): number {
  const r = Math.round((0.7 + (GLOW - 0.7) * share) * 10) / 10, z = w.state.zones.find((o) => o.id === id); if (z && !done) { if (z.shape.k === 'circle' && z.shape.r !== r) z.shape = { k: 'circle', r }; return id; }
  if (z) w.state.zones = w.state.zones.filter((o) => o !== z); return w.spawnZone({ look: 'lamp_light', element: 'fire', team: 'heroes', ownerId: 0, x: i.x, z: i.z, shape: { k: 'circle', r }, life: 1e6, tags: done ? ['mark', 'light'] : ['mark'] }).id;
}
/** Kurbel dieses Raums */ const crankOf = (w: World, r: MapRoom): Interactable | undefined => w.state.interactables.find((i) => i.kind === 'crank' && i.roomId === r.id);
const foeNear = (w: World, i: { x: number; z: number }): Actor | undefined => w.state.actors.find((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, i.x, i.z) < BLOCK + a.radius);
/** Hält den Strahl auf dem Spiegel, solange es dafür einen Grund gibt */
const pin = (w: World, i: { x: number; z: number }, hold: number) => { const b = w.state.run.beam; if (b && (b.held < 0.5 || !inBeam(b, i.x, i.z)) && !(w.mem.pinned > w.state.time)) { w.mem.pinned = w.state.time + 1.5; aimBeam(w, i.x, i.z, { hold }); } };

addQuest('light', {
  place(s, mark, n) {
    putMark(s, { look: 'blind_mirror', lit: true, ...mark, prompt: '' }, n);
    // Die Kurbel des Raums leuchtet genau auf den Spiegel. Steht er im Schatten, lenkt sie später sein Ablauf um
    for (const i of s.c.interactables) if (i.kind === 'crank' && i.roomId === s.roomId) { i.data.x = s.x; i.data.z = s.z; }
  },
  setup(w) { w.mem.crankPause = Math.min((w.mem.crankPause as number | undefined) ?? Infinity, PAUSE); },
  update(w, dt) {
    const q = questOf(w), m = memo(w), rooms = markRooms(w); if (q.complete) return; if (m.last) { stand(w, dt); return; }
    if (m.at < 0) {
      if (q.glow !== undefined) delete q.glow; const n = rooms.findIndex((r, k) => !q.marks[k]!.done && w.players.some((p) => w.isAlive(p) && inRoom(r, p, -2))); if (n < 0) return; const r = rooms[n]!, i = markThing(w, n)!, b = beatAt(w, n); m.at = n; m.calm = m.hint = 0; m.foes = [];
      if (!b && !w.mem.spawned[r.id]) startFight(w, r.id, { kind: 'ambush', waves: [crew(w, r.depth, 0.75), crew(w, r.depth, 0.7, q.done ? 1 : 0)], onSpawn: (_w, a) => { m.foes.push(a.id); } });
      m.glow = shine(w, i, m.full[n]!, 0); m.sweep = 2; if (!b) tell(w, 'Dreht an der Kurbel! Dann fällt das Turmlicht auf den Spiegel.', 'info');
    }
    const n = m.at, r = rooms[n]!, i = markThing(w, n)!, b = beatAt(w, n); if (!w.players.some((p) => w.isAlive(p) && inRoom(r, p, 9))) { m.at = -1; return; } // weggelaufen: Der Spiegel behält sein Licht
    if (b) guarded(w, m, n, i, b, dt); else open(w, m, n, r, i, dt);
    m.glow = shine(w, i, m.full[n]!, m.glow); const glow = Math.round(m.full[n]! * 100) / 100; if (q.glow !== glow) q.glow = glow; if (m.full[n]! >= 1) full(w, m, n, r, i);
  },
  /** Am letzten Spiegel endet der Auftrag: Von da an kommt niemand mehr dazu */ finale: (w) => memo(w).last || (memo(w).at >= 0 && questOf(w).done >= questOf(w).need - 1),
  // Umzug: der Spiegel, der am weitesten ist, und wie voll er ist; volle Spiegel leuchten drüben wieder
  note(w) { const { full: l } = memo(w), q = questOf(w), open = l.map((v, n) => (q.marks[n]?.done ? 0 : v)), n = open.indexOf(Math.max(...open)); return open[n]! > 0 ? n * 100 + Math.floor(open[n]! * 99) : 0; },
  resume(w, _hero, note) { const m = memo(w), n = Math.floor(note / 100), q = questOf(w); if (q.marks[n] && !q.marks[n]!.done) m.full[n] = Math.min(KEEP, (note % 100) / 100); q.marks.forEach((k) => { if (k.done) shine(w, k, 1, 0, true); }); },
  aim(w) {
    const m = memo(w), q = questOf(w); if (m.last) return { text: textOf(w)?.then ?? 'Besiegt die Angreifer', at: markThing(w, q.need - 1) ?? null }; if (m.at < 0) return seekAim(w, w.mem.here ?? -1);
    const r = markRooms(w)[m.at]!, i = markThing(w, m.at), c = crankOf(w, r), share = ` · Spiegel ${Math.round(m.full[m.at]! * 100)} %`; if (beatAt(w, m.at)) return { text: `Das Licht fällt auf den Spiegel${share}`, at: i };
    return c && !m.lit && !cranksShut(w) ? { text: `Dreht das Licht zum Spiegel${share}`, at: c } : { text: `${textOf(w)?.goal ?? 'Fangt das Turmlicht ein'} (${q.done}/${q.need})${share}`, at: i };
  },
});
/** Spiegel ohne eigenen Schutz: Licht herholen und den Platz davor freihalten */
function open(w: World, m: Catch, n: number, r: MapRoom, i: Interactable, dt: number) {
  const b = w.state.run.beam, /* er steht höher als alle Steine: Auch wo der Platz eng war, gibt es so keine Sackgasse */ lit = !!b && inBeam(b, i.x, i.z), shut = lit ? foeNear(w, i) : undefined; m.hint -= dt; if (lit !== m.lit) { m.lit = lit; if (lit && !shut) fx(w, i, 'rune_on', 'fire', 1.6); }
  if (shut && m.hint <= 0) { m.hint = 20; tell(w, 'Da steht jemand im Licht! Vertreibt ihn vom Spiegel.', 'bad'); } if (lit && !shut) m.full[n] = Math.min(1, m.full[n]! + dt / FILL);
  m.foes = foesLeft(w, m.foes); if (m.foes.length || fightIn(w, r.id)) { m.calm = 0; return; } if ((m.calm += dt) < CALM) return;
  m.calm = 0; const pool = Regions.get(w.state.spec.regionId).enemies.slice(0, 2); m.foes.push(...stalk(w, i, w.rng.weighted(pool.map((e) => ({ w: e.w, v: e.id }))), 1 + Math.ceil(w.players.length / 2), 8, r.id));
}
/** Spiegel mit eigenem Schutz */
function guarded(w: World, m: Catch, n: number, i: Interactable, b: Beat, dt: number) {
  if (b.phase === 'done') { pin(w, i, 6); m.full[n] = Math.min(1, m.full[n]! + dt / POUR); return; } if (b.phase !== 'run') return;
  if (b.id === 'winch' && b.mem.on) { m.full[n] = Math.max(m.full[n]!, b.mem.p ?? 0); if (!b.mem.stuck) pin(w, i, 3); return; }
  if (b.id === 'relay' && b.mem.lit) { m.full[n] = Math.min(1, m.full[n]! + dt / POUR); return; }
  if (b.id === 'duel' && (m.sweep -= dt) <= 0) { m.sweep = SWEEP; aimBeam(w, i.x, i.z, { hold: STAY }); }
}
function full(w: World, m: Catch, n: number, r: MapRoom, i: Interactable) {
  const q = questOf(w), last = q.done + 1 >= q.need; m.at = -1; m.full[n] = 1; shine(w, i, 1, m.glow, true); m.glow = 0; delete q.glow;
  fx(w, i, 'vigil_done', 'fire', 7); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.6 }); banish(w, w.state.actors.filter((a) => a.team === 'foes' && !a.dead && (a.mem.roomId === r.id || dist(a.x, a.z, i.x, i.z) < r.r)).map((a) => a.id), 'fire'); healOrb(w, i.x, i.z + 1.6, 0.3);
  // Was noch kommen sollte, bleibt im Dunkeln
  for (const f of (w.mem.fights ?? []) as { roomId: number; waves: unknown[]; wave: number; waiting: unknown[] }[]) if (f.roomId === r.id) { f.waiting.length = 0; f.waves.length = f.wave; }
  markDone(w, n, last ? {} : { boon: 'Ein Spiegel voller Licht' }); freeBeam(w); if (last) { m.last = true; w.mem.stand = 2.5; }
}
/** Kurz nach dem dritten Blitz kommen die letzten Angreifer */
function stand(w: World, dt: number) {
  if (w.mem.stand === undefined || (w.mem.stand -= dt) > 0) return; w.mem.stand = undefined; const n = questOf(w).need - 1, r = markRooms(w)[n]!, d = Math.max(0.6, r.depth), i = markThing(w, n) ?? r;
  startFight(w, r.id, { kind: 'ambush', waves: [crew(w, d, 0.85), crew(w, d, 0.8), crew(w, d, 0.95, 1)], onWave: () => breather(w, r), onDone: () => { everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, i, r.id); } });
}
