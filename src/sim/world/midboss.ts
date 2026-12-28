/**
 * Zwischengegner setzen und belohnen. Ein Auftrag braucht nur `startMidboss(w, raum, 'raven_hunter', { onDone })`;
 * wer eigene Wellen führt, trägt die Kennung wie jeden Gegner in `startFight` ein oder ruft `w.spawnEnemy`. Der Lohn fällt in jedem Fall.
 */
import type { MidbossId, RegionId } from '../../contracts/ids';
import { MIDBOSS_IDS } from '../../contracts/ids';
import type { Actor, SimEvent } from '../../contracts/sim';
import type { World } from '../World';
import { raiseFallen } from '../combat/downed';
import { rollChest } from '../loot';
import { Enemies } from '../registry';
import { healOrb } from './api';
import { roomById, startFight, type Fight, type Spawn } from './encounters';
import { footing } from './footing';

/** Der Zwischengegner eines Gebiets */
export const midbossOf = (region: RegionId): MidbossId | null => MIDBOSS_IDS.find((id) => Enemies.get(id).midboss!.region === region) ?? null;
export interface MidbossOpts { /** Tore während des Kampfs schließen, Standard ja */ lock?: boolean; /** Wachen, die mit ihm auftreten */ escort?: Spawn[]; /** sobald er erscheint */ onSpawn?(w: World, a: Actor): void; /** nach seinem Fall */ onDone?(w: World): void }
/** Eröffnet den Kampf in einem Raum. Danach gilt der Raum als geräumt, Gefallene stehen in der Gruppe wieder auf. */
export function startMidboss(w: World, roomId: number, id: MidbossId, o: MidbossOpts = {}): Fight {
  return startFight(w, roomId, {
    kind: 'arena', lock: o.lock ?? true, waves: [[{ id }, ...(o.escort ?? [])]],
    onSpawn: (_w, a) => {
      if (a.defId !== id) return; const r = roomById(w, roomId)!, at = footing(w, r.x, r.z, a.radius, { roomId }); a.x = a.px = at.x; a.z = a.pz = at.z; // er erwartet die Helden in der Mitte
      o.onSpawn?.(w, a);
    },
    onDone: () => { const r = roomById(w, roomId)!; raiseFallen(w, r); healOrb(w, r.x, r.z, 0.3); o.onDone?.(w); },
  });
}
/** Lohn: für jeden Spieler der Inhalt einer prächtigen Truhe. Liegt zwischen Elite und Gebietsboss, unabhängig von der Gruppengröße. */
export function midbossReward(w: World, e: Extract<SimEvent, { type: 'death' }>) { for (const p of w.players) rollChest(w, p.id, 3, e.x, e.z); }
