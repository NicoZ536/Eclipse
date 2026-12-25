/**
 * Was Gerettete ihren Helfern mitgeben (data/chapters/doors, `perk`), und das Aufwachen der Schlafenden nach dem Sieg.
 * Alles gilt nur auf dem Weg zu einer vereisten Tür und dahinter, und nur für den, der es hat: So verschiebt sich die Kurve der anderen Etappen nicht.
 */
import type { DoorId } from '../../../contracts/ids';
import type { Actor, MapRoom } from '../../../contracts/sim';
import { angleTo, dist } from '../../../core/math';
import { doneFlag } from '../../../data/chapters/flags';
import { DOORS } from '../../../data/doors';
import { reviveActor } from '../../combat/downed';
import type { World } from '../../World';
import { offerBoons } from '../api';
import { runEffect } from '../effects';

/** Bertil, Peer, Ragna, Henrike, Anselm */ export const BREAD = 0.15, SPURS = 0.07, RIVETS = 0.1, NOTES = 1.5, CALL = 0.4;
/** Führt dieser Lauf zu einer Tür, durch die man auch gehen kann? */
export const doorRun = (w: World): boolean => { const { quest, door } = w.state.spec; return quest ? quest.kind === 'door' : !!door && !door.shut; };
/** Merker stehen im Aufbau des Helden; sie ändern sich im Lauf nicht. */
const gave = (p: Actor, door: DoorId): boolean => !!p.setup?.story?.includes(doneFlag(`doors_${door}`));

/** Ausrüstung beim Aufbruch, Brot an jedem Ziel, Weckruf beim ersten Sturz. Nach einem Umzug ist beides schon verteilt (`doorKit`, `doorCall`). */
export function updatePerks(w: World) {
  if (!doorRun(w)) return; const done = w.state.run.quest?.done ?? 0;
  for (const p of w.players) {
    const m = p.mem; m.rivets ??= gave(p, 'chainforge') ? RIVETS : 0; m.bread ??= done;
    if (!m.doorKit) { m.doorKit = true; if (gave(p, 'boathouse')) runEffect(w, p, 'w_spurs', SPURS); if (gave(p, 'bath')) p.potions++; if (gave(p, 'kiln')) offerBoons(w, p.id, { title: 'Brunas Holzkohle', text: 'Bruna hat dir Glut für die Laterne mitgegeben. Wähle einen Segen für diesen Lauf.' }); }
    if (p.downed && !p.dead && !m.doorCall && gave(p, 'belfry')) { m.doorCall = true; reviveActor(w, p, 0, CALL); w.emit({ type: 'fx', fx: 'bell_strike', x: p.x, z: p.z, r: 4, element: 'physical' }); w.toast(p.id, 'Anselms Weckruf: Du stehst wieder auf!', 'epic'); }
    if (done > m.bread) { m.bread = done; if (w.isAlive(p) && gave(p, 'mill')) { w.heal(null, p, p.stats.maxHp * BREAD); w.emit({ type: 'fx', fx: 'shrine_bless', x: p.x, z: p.z, r: 1.6, element: 'spirit' }); } }
  }
}
/** Ein Wärter ist in seine eigene Falle geraten: Henrikes Notizen halten ihn länger offen. */
export function onExpose(w: World, a: Actor) { if (!w.players.some((p) => gave(p, 'archive'))) return; const left = a.statuses.find((s) => s.id === 'vulnerable'); if (left) left.t += NOTES; else w.status(a, 'vulnerable', NOTES); }
/** Dank der Schlafenden, sobald sie aufgetaut sind */
const THANKS: Record<DoorId, string> = {
  mill: 'Ist schon Frühling? Mir knurrt der Magen seit hundert Jahren!', lodge: 'Ihr habt meine Zeichen gelesen. Gut. Dann kann ich euch auch den Rest erzählen.',
  archive: 'Licht! Und jemand, der lesen kann! Kommt, ich muss euch etwas zeigen.', belfry: 'WER HAT GELÄUTET? … Verzeihung. Danke. Das war sehr schön geläutet!',
  bath: 'Ole, wach auf! Die Tür ist offen, und keiner hustet. Und ihr, zeigt mal eure Füße.', boathouse: 'Danke. … Lone sagt, ich soll noch etwas sagen. Also: vielen Dank.',
  chainforge: 'Ist Feierabend? Wirklich? Kasper, leg den Hammer weg, bevor sie es sich anders überlegen!', kiln: 'Finn, atme mal tief ein! Riechst du das? Nichts! Herrlich!',
};
/** Wer dort im Eis stand, tritt heraus und bedankt sich. Eine leere Hütte (Wiederholung) bleibt leer. */
export function awake(w: World, id: DoorId, room: MapRoom) {
  if (w.state.spec.door?.empty) return; const name = DOORS[id].sleepers[0]!.split(',')[0]!, ice = w.map.props.filter((p) => p.kind === 'frozen_traveler' && dist(p.x, p.z, room.x, room.z) < room.r + 3).sort((a, b) => dist(a.x, a.z, room.x, room.z) - dist(b.x, b.z, room.x, room.z))[0] ?? room;
  const by = w.freeSpot(ice.x + (room.x - ice.x) * 0.35, ice.z + (room.z - ice.z) * 0.35, 0.7);
  w.emit({ type: 'fx', fx: 'ice_break', x: ice.x, z: ice.z, r: 2.4, element: 'ice' }); w.emit({ type: 'fx', fx: 'thaw', x: by.x, z: by.z, r: 2.4, element: 'fire' });
  w.addInteractable({ kind: 'npc', x: by.x, z: by.z, rot: angleTo(by.x, by.z, room.x, room.z + 4), radius: 0.7, state: 0, prompt: '', hold: 0, roomId: room.id, data: { npc: `guest_${id}`, freed: true } });
  const near = w.players.find((p) => w.isAlive(p)) ?? w.players[0]; if (near) for (const p of w.players) w.toast(p.id, `${name}: „${THANKS[id]}“`, 'good');
}
