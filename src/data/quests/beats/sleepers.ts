/**
 * Schläfer: Die Wächter liegen um das Ziel und schlafen. Wer langsam geht oder die Deckung hebt, kommt vorbei. Laufen, Rollen und Schläge füllen ihr Ohr;
 * ein Schritt zu viel ist noch kein Kampf. Wacht einer auf, wachen alle auf.
 */
import { exact } from '../../../core/exact';
import type { AnimClip, EnemyId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import { TAU, dist, hypot } from '../../../core/math';
import { playAnim } from '../../../sim/combat/actions';
import { bodiesNear, bodyDist } from '../../../sim/colliders';
import { isFree, solidAt } from '../../../sim/movement';
import type { World } from '../../../sim/World';
import { giveXp } from '../../../sim/world/api';
import { inRoom } from '../../../sim/world/encounters';
import { DIN, dinOf, isStill } from '../../../sim/world/noise';
import { addBeat, endBeat, targetOf, type Beat } from '../../../sim/world/quests/beats';
import { crew } from '../crew';
import { everyone, fx } from '../../events/kit';
import { crush, running, rouse, say } from './kit';

/** Schnell gehen hört man so weit, schleichen nur aus der Nähe */ const RUN = 6.5, SNEAK = 1.5, SLOW = 2.7; /** So lange muss einer Lärm hören, bis er aufwacht, s */ const WAKE = 0.9;
const sleepers = (w: World, b: Beat): Actor[] => ((b.mem.ids ?? []) as number[]).flatMap((id) => { const a = w.actor(id); return a && !a.dead ? [a] : []; });
/** Haltung der Schlafenden: Sie liegen, außer der Auftrag erzählt etwas anderes (`mode`): im Stehen eingenickt oder ins Gebet versunken */
const POSE = { stand: 'stun', pray: 'channel' } as const, pose = (b: Beat): AnimClip => POSE[b.opts.mode as keyof typeof POSE] ?? 'downed';
/** Wer liegt, braucht Platz der Länge nach: Er dreht sich so, dass weder Kopf noch Beine in Kiste oder Wand stecken */
/** An dieser Stelle: Wie viele Punkte entlang des Körpers frei sind (höchstens 6) und in welcher Drehung am meisten */
function room(w: World, b: Beat, x: number, z: number, facing: number): { free: number; rot: number } {
  const t = b.quarry ? undefined : targetOf(w, b); // Lasten haben keinen Körper, liegen soll trotzdem niemand auf ihnen
  const clear = (px: number, pz: number) => !solidAt(w.map, px, pz) && !bodiesNear(w.map, px, pz).some((o) => bodyDist(o, px, pz) < 0.3) && !(t && dist(t.x, t.z, px, pz) < 1);
  let best = { free: -1, rot: facing }; for (let k = 0; k < 8 && best.free < 6; k++) { const rot = facing + (k * TAU) / 8, free = [-2, -1.3, -0.7, 0.7, 1.3, 2].filter((d) => clear(x + exact.sin(rot) * d, z + exact.cos(rot) * d)).length; if (free > best.free) best = { free, rot }; } return best;
}
function settle(w: World, b: Beat, a: Actor) { a.facing = a.intent.face = room(w, b, a.x, a.z, a.facing).rot; }
const lull = (w: World, b: Beat, a: Actor) => { a.mem.brain = 'beat_sleep'; a.mem.alert = false; a.mem.ear01 = 0; if (pose(b) === 'downed') settle(w, b, a); playAnim(a, pose(b)); };
/** Wie weit ist dieser Held zu hören? */
const noise = (w: World, a: Actor) => isStill(w) ? (((a.mem.din as number | undefined) ?? 0) <= DIN.sneak + 0.1 ? Math.min(SNEAK, (a.mem.din as number | undefined) ?? 0) : a.mem.din) /* Unterstadt: Dort zählt wie überall der Boden, und den Ring zeichnet sim/world/noise */ : (a.action && a.action.id !== 'interact' ? Math.max(DIN.dodge, dinOf(w, a)) : hypot(a.vx, a.vz) < 0.4 ? 0 : a.guarding || hypot(a.vx, a.vz) < SLOW ? SNEAK : RUN);
function wake(w: World, b: Beat, by?: Actor) {
  const l = sleepers(w, b); b.mem.awake = true; for (const a of l) { a.mem.brain = undefined; a.mem.alert = true; playAnim(a, 'spawn', 0.7); a.mem.next = w.state.time + 0.9; if (by) a.mem.threat = { [by.id]: 5 }; }
  const first = l[0]; if (first) fx(w, first, 'howl', 'physical', 3); if (b.quarry) return; if (l.length) rouse(w, b, l.map((a) => a.id)); say(w, 'Sie sind aufgewacht!', 'bad');
}
addBeat('sleepers', {
  near: 13, call: 'Sie schlafen! Geht langsam oder mit erhobener Deckung. Lärm weckt sie.',
  start(w, b) {
    if (b.quarry) { const a = w.actor(b.quarry); b.mem.ids = [b.quarry]; if (a) { lull(w, b, a); a.mem.sleepHp = a.hp; } return; }
    const t = targetOf(w, b) ?? b.room, list = crew(w, b.room.depth, 0.95).concat(crew(w, b.room.depth, 0.45)), ids: number[] = [], base = w.rng.range(0, TAU);
    list.forEach((s, k) => { const an = base + (k / list.length) * TAU, d = 3 + (k % 3) * 1.7, spot = (turn: number, out: number) => { const x = t.x + exact.sin(an + turn) * (d + out), z = t.z + exact.cos(an + turn) * (d + out); return { x, z, free: pose(b) !== 'downed' ? 6 : room(w, b, x, z, an).free - (ids.some((id) => { const o = w.actor(id); return !!o && dist(o.x, o.z, x, z) < 1.6; }) ? 3 : 0) }; };
      let at = spot(0, 0); for (const [turn, out] of [[0.35, 0], [-0.35, 0], [0, 1.1], [0.6, 0.6], [-0.6, 0.6], [0, 2]] as const) if (at.free < 6) { const o = spot(turn, out); if (o.free > at.free && inRoom(b.room, o, -1) && isFree(w, o.x, o.z, 0.5)) at = o; }
      const { x, z } = at, a = w.spawnEnemy((b.opts.foe as EnemyId) ?? s.id, x, z, { level: w.mem.level, elite: s.elite, roomId: b.room.id }); lull(w, b, a); ids.push(a.id); });
    b.mem.ids = ids;
  },
  update(w, b, dt) {
    if (b.mem.awake) { if (!running(w, b) && !b.quarry) endBeat(w, b); return; }
    const l = sleepers(w, b); if (!l.length) { endBeat(w, b); return; } let loud = 0;
    for (const h of w.players) {
      if (!w.isAlive(h) || h.mem.absent) continue; const r = noise(w, h), stage = r > RUN ? 3 : r > SNEAK ? 2 : r > 0 ? 1 : 0, cur = h.statuses.find((s) => s.id === 'loud'), close = dist(h.x, h.z, b.room.x, b.room.z) < b.room.r + 8; loud = Math.max(loud, close ? stage : 0);
      if (isStill(w)) { /* den Zustand führt das Gebiet selbst */ } else if (!close || !stage) { if (cur) w.clearStatus(h, 'loud'); } else if (!cur || cur.stacks !== stage) { w.clearStatus(h, 'loud'); w.status(h, 'loud', 3, { stacks: stage }); }
      for (const a of l) if (dist(a.x, a.z, h.x, h.z) < r + a.radius) { a.mem.ear01 += (dt / WAKE) * (r > RUN ? 4 : r > SNEAK ? 1 : 0.45); a.mem.heard = w.state.time; if (a.mem.ear01 >= 1) return hurtOr(w, b, a, h); }
    }
    for (const a of l) { if (a.hp < a.stats.maxHp - 1 && a.hp < (a.mem.sleepHp ?? a.stats.maxHp) - 1) return hurtOr(w, b, a); if (a.anim.clip !== pose(b)) playAnim(a, pose(b)); if (w.state.time - (a.mem.heard ?? -9) > 0.6) a.mem.ear01 = Math.max(0, a.mem.ear01 - dt * 0.5); }
    b.mem.loud = Math.max(loud, ...l.map((a) => (a.mem.ear01 > 0.4 ? 2 : 0))); if ((b.mem.snore = (b.mem.snore ?? 0) - dt) <= 0) { b.mem.snore = 1.6; const a = w.rng.pick(l); fx(w, a, 'lullaby_note', 'spirit', 1); }
  },
  open: (w, b) => !b.mem.awake || !running(w, b),
  touch: 'Leise nehmen',
  aim(w, b) { return b.mem.awake ? { text: 'Besiegt die Wächter', at: b.quarry ? w.actor(b.quarry) : b.room } : { text: b.mem.loud > 1 ? 'Zu laut! Geht langsamer' : b.opts.line ?? 'Schleicht an den Schläfern vorbei', at: b.quarry ? w.actor(b.quarry) : targetOf(w, b) ?? b.room }; },
  end(w, b, quiet) {
    if (!isStill(w)) for (const h of w.players) w.clearStatus(h, 'loud'); if (b.quarry) { const a = w.actor(b.quarry); if (a?.mem.brain === 'beat_sleep') a.mem.brain = undefined; return; }
    if (!b.mem.awake && (quiet || b.mem.ids) && sleepers(w, b).length) { everyone(w, (p) => giveXp(w, p.id, 40)); say(w, 'Niemand ist aufgewacht!', 'good'); /* sie schlafen weiter, bis jemand sie stört */ }
  },
  /** Auch danach bleibt es dabei: Wer sie jetzt noch weckt, muss kämpfen. */
  after(w, b) { if (b.mem.awake || b.quarry) return; const l = sleepers(w, b), a = l.find((o) => o.hp < o.stats.maxHp - 1); if (a) wake(w, b); },
});
/** Überraschungstreffer auf die schlafende Beute sitzt besonders */
function hurtOr(w: World, b: Beat, a: Actor, by?: Actor) { if (b.quarry && !by) { crush(w, a, 0.1, 'physical', 0.1); say(w, 'Überrascht! Das hat gesessen.', 'good'); } wake(w, b, by); }
