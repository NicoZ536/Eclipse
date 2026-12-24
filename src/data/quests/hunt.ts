/**
 * Jagd: ein benannter Gegner. Er wartet am ersten Ziel, flieht bei zwei Dritteln und bei einem Drittel seines Lebens zum nächsten und stellt sich
 * im letzten Raum hinter verschlossenen Toren. Danach liegt dort seine Beute.
 * Ein Hauptmann mit eigenem Lager (`boss` in seinen Daten) läuft nicht davon: Dann kommen zuerst zwei Wachposten seiner Leute, und er kämpft allein im letzten Raum.
 */
import { exact as Math } from '../../core/exact';
import type { Actor, MapRoom } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { compose, giveXp, healOrb, startFight, waveBudget } from '../../sim/world/api';
import { inRoom } from '../../sim/world/encounters';
import { addQuest, finishQuest, markDone, markRooms, questOf, spawnNamed, textOf } from '../../sim/world/quests';
import { Enemies } from '../../sim/registry';
import type { EnemyId } from '../../contracts/ids';
import { everyone } from '../events/kit';

/** Lebensanteile, bei denen er flieht */ const FLEE = [0.66, 0.33];
interface Hunt { /** Ziel, an dem er gerade wartet */ at: number; id: number; /** Zeit bis zum Verschwinden */ gone: number; share: number; /** im letzten Raum gefallen: Es bleibt nur sein Gefolge */ slain?: boolean }
/** Soldaten je Wachposten */ const POST = ['sol_pike', 'sol_crossbow'] as const;
/** Wartet er in seinem Lager, statt zu fliehen? */ const chief = (w: World): boolean => !!Enemies.find(questOf(w).foe as EnemyId)?.boss;
const memo = (w: World): Hunt => (w.mem.hunt ??= { at: 0, id: 0, gone: 0, share: 1 });

addQuest('hunt', {
  plan(marks) { marks[marks.length - 1]!.lock = true; },
  place() {},
  setup() {},
  update(w, dt) {
    const q = questOf(w), m = memo(w), rooms = markRooms(w), r = rooms[m.at]; if (!r || q.complete || m.slain) return; if (chief(w)) { post(w, m, r); return; }
    if (m.gone > 0) { if ((m.gone -= dt) <= 0) { const a = w.actor(m.id); if (a) { w.emit({ type: 'fx', fx: 'mist_step', x: a.x, z: a.z, r: 2, element: 'shadow' }); /* seine Fallen und Helfer gehen mit */ w.state.zones = w.state.zones.filter((z) => z.ownerId !== a.id); for (const o of w.state.actors.filter((o) => o.ownerId === a.id)) w.removeActor(o.id); w.removeActor(a.id); } m.id = w.state.run.bossId = 0; m.at++; } return; }
    const foe = w.actor(m.id), last = m.at === rooms.length - 1;
    if (!m.id) { if (w.players.some((p) => w.isAlive(p) && inRoom(r, p, last ? -2 : 6))) appear(w, m, r.id, last); return; }
    if (!foe || foe.dead) { m.id = w.state.run.bossId = 0; if (last) m.slain = true; else { m.at = rooms.length; win(w, r.id); } return; }
    if (!last && foe.hp <= foe.stats.maxHp * FLEE[m.at]!) flee(w, m, foe);
  },
  finale: (w) => !!memo(w).slain || (chief(w) && memo(w).id < 0 && memo(w).at === markRooms(w).length - 1),
  resume(w) { const m = memo(w), n = Math.min(questOf(w).done, markRooms(w).length - 1); m.at = n; m.share = n ? FLEE[n - 1] ?? 1 : 1; },
  aim(w) {
    const q = questOf(w), m = memo(w), r = markRooms(w)[m.at], foe = w.actor(m.id); if (chief(w)) { const t = textOf(w), last = m.at === markRooms(w).length - 1; return { text: last ? t?.then ?? 'Stellt den Hauptmann' : `${t?.goal ?? 'Nehmt die Wachposten ein'} (${q.done}/${q.need - 1})`, rooms: r ? [r.id] : [] }; }
    if (foe && !m.gone) return { text: `Bezwingt: ${foe.name}`, at: { x: foe.x, z: foe.z } }; return { text: m.slain ? 'Besiegt das Gefolge' : q.done ? 'Folgt der Spur' : textOf(w)?.goal ?? 'Findet das Ziel', rooms: r ? [r.id] : [] };
  },
});
/** Wachposten, zuletzt das Lager selbst. `id` steht auf -1, solange dort gekämpft wird. */
function post(w: World, m: Hunt, r: MapRoom) {
  const last = m.at === markRooms(w).length - 1; if (m.id || !w.players.some((p) => w.isAlive(p) && inRoom(r, p, last ? -2 : 3))) return; m.id = -1; const guards = POST.map((id) => ({ id }));
  if (last) { startFight(w, r.id, { kind: 'key', lock: true, waves: [compose(w, waveBudget(w, r.depth, 0.6), r.depth), [{ id: questOf(w).foe as EnemyId }]], onDone: () => win(w, r.id) }); return; }
  startFight(w, r.id, { kind: 'ambush', waves: [compose(w, waveBudget(w, r.depth, 0.8), r.depth), [...compose(w, waveBudget(w, r.depth, 0.45), r.depth), ...guards]], onDone: () => { m.id = 0; markDone(w, m.at, { boon: 'Der Posten gehört euch' }); healOrb(w, r.x, r.z, 0.3); m.at++; } });
}
function appear(w: World, m: Hunt, roomId: number, last: boolean) {
  const r = markRooms(w)[m.at]!, id = questOf(w).foe ?? 'greymaw', /** Zwischengegner mit eigenen Daten kämpfen im letzten Raum allein (45 bis 90 s, tests/ai.midboss.test.ts); eine einspringende Elite braucht ihr Gefolge */ own = !!Enemies.find(id as EnemyId)?.midboss;
  const k = last ? 0.9 : own ? 0.3 : 0.55, waves = own && last ? [[]] : [compose(w, waveBudget(w, r.depth, k), r.depth)]; if (last && !own) waves.push(compose(w, waveBudget(w, r.depth, 0.7), r.depth));
  const f = startFight(w, roomId, { kind: last ? 'arena' : 'ambush', lock: last, waves, onDone: () => { if (last) win(w, roomId); } });
  const a = spawnNamed(w, id, r.x, r.z, roomId, { share: m.share }), p = w.players.find((o) => w.isAlive(o)); a.mem.alert = true; if (p) a.facing = a.pf = Math.atan2(p.x - a.x, p.z - a.z);
  m.id = w.state.run.bossId = a.id; if (last) f.ids.push(a.id); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 });
}
function flee(w: World, m: Hunt, a: Actor) {
  m.share = FLEE[m.at]!; a.hp = Math.max(1, a.stats.maxHp * m.share); m.gone = 0.7; w.status(a, 'invulnerable', 1); healOrb(w, a.x, a.z, 0.25); markDone(w, m.at, { boon: 'Ihr habt die Spur' });
}
function win(w: World, roomId: number) { w.state.run.bossId = 0; const r = w.map.rooms.find((o) => o.id === roomId)!; everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, r, roomId); }
