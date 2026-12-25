/**
 * Weg zu einer vereisten Tür: drei Ziele, dann taut Linns Laterne die Tür im letzten Raum. Der Lauf endet hinter ihr, sobald der Wärter besiegt ist.
 * Tür, Ort und Wärter gehören sim/world/doors; hier steht nur, wann sie dran sind und was das Ziel ist.
 */
import type { Interactable } from '../../contracts/sim';
import { healOrb } from '../../sim/world/api';
import { addQuest, markDone, questOf, seekAim, textOf } from '../../sim/world/quests';
import { QUEST_USE } from '../../sim/world/quests/use';
import type { World } from '../../sim/World';
import { fx } from '../events/kit';

/** Die Tür, um die es geht */
export const doorThing = (w: World): Interactable | undefined => w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit);
/** So lange vor der Tür heißt es noch, was man gerade hört; danach zeigt der Wegweiser auf sie */
addQuest('door', {
  tail: true,
  setup(w) { const d = doorThing(w); if (d) d.prompt = ''; },
  update(w) { const q = questOf(w), d = doorThing(w); if (d && d.state === 0 && !q.complete) d.prompt = q.done >= q.need && !w.mem.thaw ? 'Vereiste Tür ansehen' : ''; },
  finale: (w) => !!w.mem.door || !!w.mem.thaw,
  aim(w) { const q = questOf(w); if (q.done < q.need) return seekAim(w, w.mem.here ?? -1); const d = doorThing(w); return { text: textOf(w)?.then ?? 'Taut die Tür auf', ...(d && d.roomId === w.mem.here ? { at: d } : { rooms: d ? [d.roomId] : [] }) }; },
});
QUEST_USE.door = {
  use(w, i) { fx(w, i, i.data.lit ? 'shrine_bless' : 'cleanse', 'spirit', 4); healOrb(w, i.x, i.z, 0.15); const q = questOf(w); markDone(w, i.data.n, q.done + 1 >= q.need ? {} : { boon: 'Der Weg wird frei' }); },
};
