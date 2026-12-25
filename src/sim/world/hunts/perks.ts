/** Die Stücke aus den eingeschmolzenen Gliedern (data/hunts/perks) im Lauf. Sie gelten nur auf Jagden und nur für den, der das Glied hat. */
import { CAPTAIN_IDS, type CaptainId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import { linkFlag } from '../../../data/hunts/captains';
import { HUNT_PERKS } from '../../../data/hunts/perks';
import { grantShield } from '../../combat/kit';
import type { World } from '../../World';
import { offerBoons, runEffect, storyOf } from '../api';

const SHIELD = 0.1, SHIELD_TIME = 20, MEND = 0.08;
const has = (w: World, p: Actor, id: CaptainId) => !!p.setup?.story?.includes(linkFlag(id)) && storyOf(w, p.id).has(linkFlag(id));
/** Hat jemand dieses Stück dabei? */ export const anyone = (w: World, id: CaptainId) => w.players.some((p) => has(w, p, id));

/** Beim Aufbruch, bei Nachzüglern beim Dazukommen. Nach einem Umzug ist alles schon verteilt (`huntKit` zieht mit um). */
function equip(w: World, p: Actor) {
  p.mem.huntKit = 1; for (const id of CAPTAIN_IDS) { const k = HUNT_PERKS[id]; if (!has(w, p, id)) continue; if (k.fx) runEffect(w, p, ...k.fx); if (k.rule === 'potion') p.potions++; if (k.rule === 'boon') offerBoons(w, p.id, { title: k.name, text: 'Reesa hat die Sonne herausgetrennt und einen Segen hineingestickt. Wähle ihn.' }); }
}
export function updatePerks(w: World) {
  for (const p of w.players) if (!p.mem.huntKit) equip(w, p);
  const run = w.state.run, seen = (w.mem.huntSeen ??= { rooms: run.discovered.length, done: run.cleared.length }) as { rooms: number; done: number };
  if (run.discovered.length > seen.rooms) { seen.rooms = run.discovered.length; for (const p of w.players) if (w.isAlive(p) && has(w, p, 'cap_shield')) grantShield(w, null, p, p.stats.maxHp * SHIELD, SHIELD_TIME); }
  if (run.cleared.length > seen.done) { seen.done = run.cleared.length; for (const p of w.players) if (w.isAlive(p) && has(w, p, 'cap_ferryman')) w.heal(null, p, p.stats.maxHp * MEND); }
}
