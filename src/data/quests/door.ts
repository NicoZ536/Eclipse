/**
 * Weg zu einer vereisten Tür: drei Ziele, dann ein letzter Überfall, bei dem man die Regel des Ortes schon einmal sieht (moments/doors). Danach taut Linns Laterne
 * die Tür im letzten Raum. Der Lauf endet hinter ihr, sobald der Wärter besiegt ist. Tür, Ort und Wärter gehören sim/world/doors.
 */
import type { Interactable } from '../../contracts/sim';
import { healOrb, startFight } from '../../sim/world/api';
import { addQuest, markDone, markThing, questOf, seekAim, textOf } from '../../sim/world/quests';
import { QUEST_USE } from '../../sim/world/quests/use';
import { roomById } from '../../sim/world/encounters';
import type { World } from '../../sim/World';
import { fx } from '../events/kit';
import { breather, crew } from './crew';

/** Die Tür, um die es geht */
export const doorThing = (w: World): Interactable | undefined => w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit);
/** Ziel, an dem gerade der letzte Überfall läuft. Nach einem Umzug ist er vorbei, dann geht es gleich zur Tür */
const raid = (w: World): number | undefined => w.mem.doorRaid;
addQuest('door', {
  tail: true,
  setup(w) { const d = doorThing(w); if (d) d.prompt = ''; },
  update(w) { const q = questOf(w), d = doorThing(w); if (d && d.state === 0 && !q.complete) d.prompt = q.done >= q.need && raid(w) === undefined && !w.mem.thaw ? 'Vereiste Tür ansehen' : ''; },
  finale: (w) => raid(w) !== undefined || !!w.mem.door || !!w.mem.thaw,
  aim(w) {
    const q = questOf(w), n = raid(w); if (q.done < q.need) return seekAim(w, w.mem.here ?? -1); if (n !== undefined) return { text: 'Besiegt die Angreifer', at: q.marks[n] };
    const d = doorThing(w); return { text: textOf(w)?.then ?? 'Taut die Tür auf', ...(d && d.roomId === w.mem.here ? { at: d } : { rooms: d ? [d.roomId] : [] }) };
  },
});
QUEST_USE.door = {
  use(w, i) {
    fx(w, i, i.data.lit ? 'shrine_bless' : 'cleanse', 'spirit', 4); healOrb(w, i.x, i.z, 0.15); const q = questOf(w), last = q.done + 1 >= q.need; markDone(w, i.data.n, last ? {} : { boon: 'Der Weg wird frei' }); if (!last) return;
    w.mem.doorRaid = i.data.n; const r = roomById(w, i.roomId)!, d = Math.max(0.5, r.depth); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.5 });
    startFight(w, r.id, { kind: 'ambush', waves: [crew(w, d, 0.9), crew(w, d, 1.05, 1)], onWave: () => breather(w, r), onDone: () => { w.mem.doorRaid = undefined; const at = markThing(w, i.data.n) ?? r; healOrb(w, at.x, at.z + 1.5, 0.3); } });
  },
};
