/**
 * Flut (Versunkenes Heiligtum): Alle paar Sekunden steigt das Wasser im ganzen Raum. Trocken bleibt man nur auf den hellen Podesten; Gegner, die unten stehen, reißt es mit.
 * So entscheidet nicht nur das Zuschlagen, sondern wer wo steht. Bei der Jagd stellt der Ablauf keine Wellen, nur das Wasser.
 */
import { exact as Math } from '../../../core/exact';
import { dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { giveOrder, clearOrder } from '../../../sim/ai/orders';
import { startFight } from '../../../sim/world/api';
import { GROUND, sdCircle } from '../../../sim/world/gen/canvas';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, thingsOf, type Beat } from '../../../sim/world/quests/beats';
import { fx } from '../../events/kit';
import { breather, crew } from '../crew';

/** Zeit zwischen zwei Fluten, Warnung davor, s */ const EVERY = 13, WARN = 3.4; /** Radius eines Podests */ const DRY = 2.3;
/** Schaden als Anteil des höchsten Lebens: Helden, Gegner, Beute einer Jagd */ const HERO = 0.16, FOE = 0.32, PREY = 0.05;

addBeat('flood', {
  call: 'Das Wasser steigt gleich! Stellt euch auf die hellen Podeste.',
  place(p) { for (const [k, at] of spots(p, 3, { from: 0.4, to: 0.6, clear: DRY, gap: 7, mark: 5 }).entries()) { p.s.c.paint(sdCircle(at.x, at.z, DRY), at, DRY + 1, GROUND.tile); beatThing(p, 'dry', at, { look: 'plinth', k, radius: DRY }); } },
  start(w, b) {
    b.mem.next = 4; if (b.quarry) return; const r = b.room;
    startFight(w, r.id, { kind: 'ambush', waves: [crew(w, r.depth, 0.8), crew(w, r.depth, 0.8, r.depth > 0.4 ? 1 : 0)], onWave: () => breather(w, r), onDone: () => endBeat(w, b) });
  },
  update(w, b, dt) {
    const m = b.mem; if ((m.next -= dt) <= 0) { m.next = EVERY; rise(w, b); }
    if (m.hit !== undefined && (m.hit -= dt) <= 0) { m.hit = undefined; flood(w, b); }
  },
  aim: (w, b) => (b.quarry ? null : { text: b.opts.line ?? (b.mem.hit !== undefined ? 'Schnell auf ein Podest, das Wasser steigt!' : 'Besiegt die Gegner und achtet auf das Wasser'), at: b.mem.hit !== undefined ? nearest(w, b) : b.room }),
  end(w, b) { clearOrder(w); w.state.zones = w.state.zones.filter((z) => z.mem.flood !== b.n); },
});
const nearest = (w: World, b: Beat) => { const p = w.players.find((o) => w.isAlive(o)) ?? b.room; return thingsOf(w, b, 'dry').sort((s, t) => dist(s.x, s.z, p.x, p.z) - dist(t.x, t.z, p.x, p.z))[0] ?? b.room; };
function rise(w: World, b: Beat) {
  const dry = thingsOf(w, b, 'dry'), r = b.room; b.mem.hit = WARN;
  for (const i of dry) w.spawnZone({ look: 'safe_bubble', element: 'spirit', team: 'heroes', ownerId: 0, x: i.x, z: i.z, shape: { k: 'circle', r: DRY }, arm: 0, life: WARN + 0.6, tags: ['bubble'], mem: { flood: b.n } });
  w.spawnZone({ look: 'drowning_flood', element: 'ice', team: 'foes', ownerId: 0, x: r.x, z: r.z, shape: { k: 'circle', r: r.r + 3 }, arm: WARN, life: 0.8, tags: ['global', 'flood'], mem: { flood: b.n } });
  const by = w.players.find((p) => w.isAlive(p)); if (by && dry.length) giveOrder(w, { kind: 'safe', points: dry.map((i) => ({ x: i.x, z: i.z, r: DRY })), r: DRY, dur: WARN + 0.2, by: by.id });
}
function flood(w: World, b: Beat) {
  const dry = thingsOf(w, b, 'dry'), r = b.room, up = (a: { x: number; z: number }) => dry.some((i) => dist(i.x, i.z, a.x, a.z) <= DRY + 0.3); fx(w, r, 'flood_burst', 'ice', r.r); w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.8 });
  for (const a of w.query(r.x, r.z, r.r + 3)) {
    if (a.dead || a.downed || up(a) || (a.kind !== 'player' && a.kind !== 'companion' && a.team !== 'foes')) continue; const out = Math.atan2(a.x - r.x, a.z - r.z), k = a.team === 'foes' ? (a.id === b.quarry || a.boss ? PREY : FOE) : HERO;
    w.damage(null, a, { amount: a.stats.maxHp * k, flat: true, element: 'ice', canCrit: false, secondary: true, status: [{ id: 'wet', dur: 6 }] }); if (!a.dead) w.push(a, out, a.id === b.quarry ? 0.6 : 2);
  }
}
