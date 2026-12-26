/**
 * Zur Ruhe bringen (Land im Morgen): Wer hier im Schatten fällt, steht nach einem Augenblick wieder auf. Ruhe findet ein Verlorener nur im Tageslicht. Man lockt sie also auf helle Plätze und kämpft dort.
 * Ein zweites Mal steht keiner auf, damit es auch ohne Licht ein Ende hat. Das übt, was Albrecht am Ende prüft (sim/ai/bosses/house_steward): erst hell machen, dann im Licht kämpfen.
 */
import type { Actor } from '../../../contracts/sim';
import { playAnim } from '../../../sim/combat/actions';
import { fightIn, inRoom } from '../../../sim/world/encounters';
import { covers, isLit, litCover } from '../../../sim/world/light';
import { addBeat, endBeat, type Beat } from '../../../sim/world/quests/beats';
import type { World } from '../../../sim/World';
import { fx } from '../../events/kit';
import { battle, foesHere, rouse, running, say, troops } from './kit';

/** So lange liegt er, mit so viel Leben steht er auf */ const LIE = 2.4, BACK = 0.4;
/** Hat er im Licht Ruhe gefunden? */ const atRest = (w: World, a: Actor) => !!a.mem.resting || isLit(w, a.x, a.z, a.radius * 0.6);
function rise(w: World, b: Beat, a: Actor) {
  const e = w.spawnEnemy(a.defId as Parameters<World['spawnEnemy']>[0], a.x, a.z, { level: a.level, look: 'none', roomId: b.room.id }); e.name = a.name; e.mem.rose = true; e.mem.brain = 'beat_sleep'; e.mem.wakes = b.t + LIE; e.hp = Math.round(e.stats.maxHp * BACK); playAnim(e, 'downed'); w.status(e, 'invulnerable', LIE);
  const f = fightIn(w, b.room.id); if (f && !f.done) f.ids.push(e.id); else rouse(w, b, [e.id]);
}
addBeat('lull', {
  near: -2, call: 'Wer hier im Schatten fällt, steht wieder auf! Kämpft auf den hellen Plätzen, dann schlafen sie ein.',
  start(w, b) { b.mem.rest = 0; b.mem.up = 0; battle(w, b, troops(w, b, 0.7, 0.65)); },
  update(w, b) {
    if (b.quarry) return; const m = b.mem;
    for (const a of w.state.actors) {
      if (a.team !== 'foes') continue; if (!a.dead) { if (a.mem.wakes !== undefined && b.t > a.mem.wakes) { a.mem.wakes = undefined; a.mem.brain = undefined; a.mem.alert = true; a.mem.next = w.state.time + 0.8; playAnim(a, 'spawn', 0.7); fx(w, a, 'raise_up', 'shadow', 1.6); } continue; }
      if (a.mem.lulled || !inRoom(b.room, a, 5) || a.ownerId || a.mem.roomId !== b.room.id) continue; a.mem.lulled = true;
      if (atRest(w, a)) { m.rest++; if (m.rest === 1) say(w, 'Er schläft ein und bleibt liegen. Lockt auch die anderen ins Licht!', 'good'); continue; }
      if (a.mem.rose || a.elite.length) continue; m.up++; rise(w, b, a); if (m.up === 1) say(w, 'Er steht wieder auf! Im Schatten findet hier niemand Ruhe.', 'bad');
    }
    if (!running(w, b)) { b.step = Math.min(90, m.rest); endBeat(w, b); }
  },
  /** Der Begleiter kämpft auf dem nächsten hellen Platz */
  help(w, b, a) { const i = litCover(w, a, b.room.r * 2, (o) => o.roomId === b.room.id); return i && !isLit(w, a.x, a.z) ? { x: i.x, z: i.z } : null; },
  aim(w, b) {
    if (b.quarry) return null; const p = w.players.find((o) => w.isAlive(o)) ?? b.room, lit = litCover(w, p, b.room.r * 2, (o) => o.roomId === b.room.id), any = lit ?? covers(w).find((i) => i.roomId === b.room.id && i.state !== 1);
    return { text: lit ? `${b.opts.line ?? 'Lockt sie ins Licht'} · ${b.mem.rest ?? 0} schlafen` : 'Macht erst einen Platz hell', at: lit && isLit(w, p.x, p.z) ? foesHere(w, b)[0] ?? any ?? b.room : any ?? b.room };
  },
});
