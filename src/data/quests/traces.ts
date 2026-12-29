/**
 * Spuren suchen: drei Ziele in beliebiger Reihenfolge, nichts ist abgesperrt. Nach dem zweiten folgen Verfolger, nach dem dritten kommt der Hinterhalt,
 * und genau dort endet der Auftrag.
 */
import { healOrb, startFight } from '../../sim/world/api';
import { addQuest, finishQuest, markDone, markThing, questOf, seekAim, tell, textOf } from '../../sim/world/quests';
import { breather, crew } from './crew';
import { QUEST_USE } from '../../sim/world/quests/use';
import { roomById } from '../../sim/world/encounters';
import { fx, stalk } from '../events/kit';
import { dist } from '../../core/math';
import { isStill } from '../../sim/world/noise';
import type { World } from '../../sim/World';

/** In der Unterstadt kommt niemand, der die Helden nicht hört: Dann zeigt der Pfeil auf den nächsten Gegner statt auf die erledigte Stelle. */
function unheard(w: World): { x: number; z: number } | undefined {
  if (!isStill(w)) return; const p = w.players.find((h) => w.isAlive(h) && !h.mem.absent), left = w.state.actors.filter((a) => a.team === 'foes' && !a.dead && a.mem.roomId === w.mem.here); if (!p || !left.length || left.some((a) => a.mem.alert)) return;
  const a = left.reduce((b, o) => (dist(o.x, o.z, p.x, p.z) < dist(b.x, b.z, p.x, p.z) ? o : b)); return { x: a.x, z: a.z };
}
addQuest('traces', {
  setup() {},
  update() {},
  finale: (w) => w.mem.lastTrace !== undefined,
  aim(w) {
    const last = w.mem.lastTrace as number | undefined; if (last === undefined) return seekAim(w, w.mem.here ?? -1);
    return { text: textOf(w)?.then ?? 'Besiegt alle Gegner', at: unheard(w) ?? questOf(w).marks[last] };
  },
});
QUEST_USE.traces = {
  use(w, i, by) {
    const q = questOf(w), last = q.done + 1 >= q.need; fx(w, i, i.data.lit ? 'shrine_bless' : 'cleanse', 'spirit', 4); healOrb(w, i.x, i.z, 0.15);
    markDone(w, i.data.n, last ? {} : { boon: 'Lohn der Suche' });
    if (!last) { if (q.done === q.need - 1) { stalk(w, by, w.rng.chance(0.5) ? 'shadeling' : 'lost', 3 + (w.players.length > 2 ? w.players.length - 1 : 1), 8); tell(w, 'Ihr werdet verfolgt!', 'bad'); } return; }
    w.mem.lastTrace = i.data.n; const r = roomById(w, i.roomId)!, d = Math.max(0.5, r.depth); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.5 });
    startFight(w, r.id, { kind: 'ambush', waves: [crew(w, d, 0.9), crew(w, d, 1.1, 1)], onWave: () => breather(w, r), onDone: () => finishQuest(w, markThing(w, i.data.n) ?? r, r.id) });
  },
};
