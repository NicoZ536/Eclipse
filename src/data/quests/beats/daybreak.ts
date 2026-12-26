/**
 * Hell machen (Land im Morgen): Der Platz gehört euch erst, wenn dort alle Tücher und Läden zugleich offen sind. Tuchträger laufen von hellem Platz zu hellem Platz und hängen ihn wieder zu;
 * wer sie dabei trifft, unterbricht sie. Ist einmal alles hell, sinken die Verlorenen im Raum zusammen. Dieselbe Regel entscheidet den Kampf gegen Albrecht (sim/ai/bosses/house_steward).
 */
import { exact } from '../../../core/exact';
import type { Actor, Interactable, Zone } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import { shroud } from '../../../sim/ai/morningKit';
import { walkTo } from '../../../sim/ai/nav';
import { Brains, InteractableHandlers } from '../../../sim/registry';
import { freeCompanion } from '../../../sim/world/orders';
import { covers } from '../../../sim/world/light';
import { addBeat, endBeat, type Beat } from '../../../sim/world/quests/beats';
import type { World } from '../../../sim/World';
import { fx } from '../../events/kit';
import { battle, crush, foesHere, running, say, troops } from './kit';

/** So lange braucht ein Tuchträger, so lange ein Begleiter, s */ const HANG = 2.6, HELP = 1.4; /** erster Tuchträger, Abstand danach, wie viele höchstens */ const FIRST = 9, NEXT = 11, MOST = 5;
/** Schaden, sobald alles hell ist, Anteil am Leben */ const DAWN = 0.4;
const step = (i: Interactable) => (i.kind === 'sun_cloth' ? i : { x: i.x + exact.sin(i.rot) * 1.3, z: i.z + exact.cos(i.rot) * 1.3 });
export const placesIn = (w: World, b: Beat): Interactable[] => covers(w).filter((i) => i.roomId === b.room.id);
const closest = (l: Interactable[], a: { x: number; z: number }): Interactable | undefined => [...l].sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z) || p.id - q.id)[0];

/** Er kämpft nicht, solange es noch etwas zuzuhängen gibt. Ein Treffer bringt ihn aus dem Takt. */
Brains.add('beat_draper', (w, a, dt) => {
  const m = a.mem, i = closest(covers(w).filter((o) => o.state === 1 && o.roomId === m.roomId), a); m.alert = true; if (a.action) { m.hang = 0; return; } if (!i) { m.brain = undefined; return; }
  const at = step(i); if (a.hp < (m.wasHp ?? a.hp)) { m.hang = 0; w.status(a, 'slow', 1); } m.wasHp = a.hp; if (dist(a.x, a.z, at.x, at.z) > 1.5) { m.hang = 0; a.intent.face = null; if (!walkTo(w, a, at.x, at.z, 0.95)) m.brain = undefined; return; }
  a.intent.mx = a.intent.mz = 0; a.intent.face = exact.atan2(i.x - a.x, i.z - a.z) || a.facing;
  if (!m.hang) { m.hang = 1e-3; w.spawnZone({ look: 'shade_falling', element: 'shadow', team: 'foes', ownerId: a.id, x: i.x, z: i.z, rot: i.rot, shape: { k: 'circle', r: 2.2 }, arm: 0, life: HANG, tags: ['mark'], mem: { onTick: (v: World, z: Zone) => { const o = v.actor(a.id); if (!o || o.dead || !o.mem.hang || i.state !== 1) z.mem.done = true; } } }); }
  if ((m.hang += dt) < HANG) return; m.hang = 0; shroud(w, a, i);
});
function draper(w: World, b: Beat) {
  const p = w.freeSpot(b.room.x + exact.sin(b.t * 2.3) * b.room.r * 0.8, b.room.z + exact.cos(b.t * 2.3) * b.room.r * 0.8, 0.5), a = w.spawnEnemy('veil_walker', p.x, p.z, { level: w.mem.level, look: 'emerge', roomId: b.room.id }); a.name = 'Der Tuchträger'; a.mem.brain = 'beat_draper'; a.mem.alert = true; b.mem.ids.push(a.id); b.mem.n++;
  if (b.mem.n === 1) say(w, 'Ein Tuchträger! Er hängt die hellen Plätze wieder zu. Trefft ihn, dann muss er von vorn anfangen.', 'bad');
}
addBeat('daybreak', {
  near: -2, call: 'Macht hier alles hell, und zwar zugleich! Dann haben die Verlorenen keinen Schatten mehr.',
  start(w, b) { b.mem.ids = []; b.mem.n = 0; b.mem.next = FIRST; battle(w, b, troops(w, b, 0.8, 0.7)); },
  update(w, b, dt) {
    if (b.quarry) return; const m = b.mem, all = placesIn(w, b), dark = all.filter((i) => i.state !== 1);
    if (!m.day && !dark.length && b.t > 1.5) { // einmal ringsum hell: Das ist der Morgen dieses Platzes
      m.day = true; b.step = 1; w.emit({ type: 'shake', x: b.room.x, z: b.room.z, power: 0.6 }); fx(w, b.room, 'steward_kneels', 'fire', b.room.r); say(w, 'Alles ist hell! Die Verlorenen sinken in die Knie.', 'good');
      for (const e of foesHere(w, b)) { e.mem.brain = e.mem.brain === 'beat_draper' ? undefined : e.mem.brain; crush(w, e, DAWN, 'fire', 0.1); w.status(e, 'stun', e.elite.length ? 1.6 : 3.4); w.status(e, 'vulnerable', 6); }
    }
    if (m.day) { if (!running(w, b) && !(m.ids as number[]).some((id) => alive(w, id))) endBeat(w, b); return; }
    if (b.t > m.next && all.length > dark.length) { m.next = b.t + NEXT; if (m.n < MOST + w.players.length && !(m.ids as number[]).some((id) => alive(w, id))) draper(w, b); }
    // Allein hilft der Begleiter beim Öffnen
    const c = w.players.length < 2 ? freeCompanion(w) : undefined, i = c && dark.find((o) => dist(o.x, o.z, c.x, c.z) < 2); if (!i) { m.help = 0; return; } m.help = (m.help ?? 0) + dt; if (m.help > HELP) { m.help = 0; InteractableHandlers.get(i.kind).use(w, i, c!); }
  },
  /** Er nimmt sich den Platz vor, der den Helden am fernsten liegt */
  help(w, b, a) { const p = w.players.find((o) => w.isAlive(o)) ?? a, l = placesIn(w, b).filter((i) => i.state !== 1).sort((x, y) => dist(y.x, y.z, p.x, p.z) - dist(x.x, x.z, p.x, p.z)), i = l[0]; return i && !b.mem.day && b.t > 5 ? step(i) : null; },
  aim(w, b) {
    if (b.quarry) return null; const all = placesIn(w, b), dark = all.filter((i) => i.state !== 1), p = w.players.find((o) => w.isAlive(o)) ?? b.room; if (b.mem.day || !dark.length) return { text: 'Besiegt die Übrigen', at: foesHere(w, b)[0] ?? b.room };
    return { text: `${b.opts.line ?? 'Macht alles hell'} (${all.length - dark.length}/${all.length})`, at: closest(dark, p) ?? b.room };
  },
});
const alive = (w: World, id: number): Actor | null => { const a = w.actor(id); return a && !a.dead ? a : null; };
