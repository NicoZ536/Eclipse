/**
 * Jagd: ein benannter Gegner. Er wartet am ersten Ziel, flieht bei zwei Dritteln und bei einem Drittel seines Lebens zum nächsten und stellt sich
 * im letzten Raum hinter verschlossenen Toren. Danach liegt dort seine Beute.
 */
import { gathered } from '../../sim/world/together';
import { exact } from '../../core/exact';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { compose, giveXp, healOrb, startFight, waveBudget } from '../../sim/world/api';
import { inRoom } from '../../sim/world/encounters';
import { addQuest, finishQuest, markDone, markRooms, questOf, spawnNamed, textOf } from '../../sim/world/quests';
import { beatAt, endBeat, startBeat } from '../../sim/world/quests/beats';
import { walkTo } from '../../sim/ai/nav';
import { nextRoom } from '../../sim/world/director';
import { Brains, Enemies } from '../../sim/registry';
import type { EnemyId } from '../../contracts/ids';
import { everyone } from '../events/kit';

/** Lebensanteile, bei denen er flieht */ const FLEE = [0.66, 0.33];
/** Die Beute rennt sichtbar den Weg zum nächsten Ziel entlang, ihre Spur bleibt am Boden (quests/beatmap) */
Brains.add('hunt_flee', (w, a) => { const to = a.mem.fleeTo as { x: number; z: number } | null; if (to) walkTo(w, a, to.x, to.z, 1.7); });
interface Hunt { /** Ziel, an dem er gerade wartet */ at: number; id: number; /** Zeit bis zum Verschwinden */ gone: number; share: number; /** im letzten Raum gefallen: Es bleibt nur sein Gefolge */ slain?: boolean }
const memo = (w: World): Hunt => (w.mem.hunt ??= { at: 0, id: 0, gone: 0, share: 1 });

addQuest('hunt', {
  plan(marks) { marks[marks.length - 1]!.lock = true; },
  place() {},
  setup() {},
  update(w, dt) {
    const q = questOf(w), m = memo(w), rooms = markRooms(w), r = rooms[m.at]; if (!r || q.complete || m.slain) return;
    if (m.gone > 0) { const run = w.actor(m.id), seen = run && w.players.some((p) => w.isAlive(p) && (p.x - run.x) ** 2 + (p.z - run.z) ** 2 < 17 ** 2); if ((m.gone -= dt) <= 0 || !seen) { m.gone = 0; const a = w.actor(m.id); if (a) { w.emit({ type: 'fx', fx: 'mist_step', x: a.x, z: a.z, r: 2, element: 'shadow' }); /* seine Fallen und Helfer gehen mit */ w.state.zones = w.state.zones.filter((z) => z.ownerId !== a.id); for (const o of w.state.actors.filter((o) => o.ownerId === a.id)) w.removeActor(o.id); w.removeActor(a.id); } m.id = w.state.run.bossId = 0; m.at++; } return; }
    const foe = w.actor(m.id), last = m.at === rooms.length - 1;
    if (!m.id) { if (w.players.some((p) => w.isAlive(p) && inRoom(r, p, last ? -2 : 6)) && (!last || gathered(w, r))) appear(w, m, r.id, last); return; }
    if (!foe || foe.dead) { m.id = w.state.run.bossId = 0; if (last) m.slain = true; else { m.at = rooms.length; win(w, r.id); } return; }
    if (!last && foe.hp <= foe.stats.maxHp * (FLEE[m.at]! + (foe.mem.flees ? 0.12 : 0)) /* wer als Dieb angelegt ist, rennt früher */) flee(w, m, foe);
  },
  finale: (w) => !!memo(w).slain,
  resume(w) { const m = memo(w), n = Math.min(questOf(w).done, markRooms(w).length - 1); m.at = n; m.share = n ? FLEE[n - 1] ?? 1 : 1; },
  aim(w) { const q = questOf(w), m = memo(w), r = markRooms(w)[m.at], foe = w.actor(m.id); if (foe && !m.gone) return { text: `Bezwingt: ${foe.name}`, at: { x: foe.x, z: foe.z } }; return { text: m.slain ? 'Besiegt das Gefolge' : q.done ? 'Folgt der Spur' : textOf(w)?.goal ?? 'Findet das Ziel', rooms: r ? [r.id] : [] }; },
});
function appear(w: World, m: Hunt, roomId: number, last: boolean) {
  const r = markRooms(w)[m.at]!, id = questOf(w).foe ?? 'greymaw', /** Zwischengegner mit eigenen Daten kämpfen im letzten Raum allein (45 bis 90 s, tests/ai.midboss.test.ts); eine einspringende Elite braucht ihr Gefolge */ own = !!Enemies.find(id as EnemyId)?.midboss;
  const k = last ? 0.9 : own ? 0.3 : 0.55, waves = own && last ? [[]] : [compose(w, waveBudget(w, r.depth, k), r.depth)]; if (last && !own) waves.push(compose(w, waveBudget(w, r.depth, 0.7), r.depth));
  const f = startFight(w, roomId, { kind: last ? 'arena' : 'ambush', lock: last, waves, onDone: () => { if (last) win(w, roomId); } });
  const a = spawnNamed(w, id, r.x, r.z, roomId, { share: m.share }), p = w.players.find((o) => w.isAlive(o)); a.mem.alert = true; if (p) a.facing = a.pf = exact.atan2(p.x - a.x, p.z - a.z);
  m.id = w.state.run.bossId = a.id; if (last) f.ids.push(a.id); const ground = beatAt(w, m.at); if (ground) startBeat(w, ground, a.id); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 });
}
function flee(w: World, m: Hunt, a: Actor) {
  const ground = beatAt(w, m.at); if (ground) endBeat(w, ground); m.share = FLEE[m.at]!; a.hp = Math.max(1, a.stats.maxHp * m.share); m.gone = 4; w.status(a, 'invulnerable', 4.5); a.action = null; a.mem.brain = 'hunt_flee'; const here = w.room(a.x, a.z), to = nextRoom(w, here >= 0 ? here : markRooms(w)[m.at]!.id, [markRooms(w)[m.at + 1]!.id]); a.mem.fleeTo = to ? { x: to.x, z: to.z } : null; healOrb(w, a.x, a.z, 0.25); markDone(w, m.at, { boon: 'Ihr habt die Spur' });
}
function win(w: World, roomId: number) { w.state.run.bossId = 0; const r = w.map.rooms.find((o) => o.id === roomId)!; everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, r, roomId); }
