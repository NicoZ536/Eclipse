/**
 * Belohnungen des Wüstenkapitels (`perk` in data/chapters/lightsands). Sie hängen allein an den Merkern der geschafften Schritte, wirken nur in der Wüste und nur bei dem, der sie hat.
 * Alles liegt in `mem` der Figur; `perkHold` fragt die Kurbel, `glare` der Schaden, `coolRate` die Hitze.
 */
import { SAND_PERK } from '../../data/stages';
import type { PropKind } from '../../contracts/ids';
import { exact } from '../../core/exact';
import { BOSS_FLAG } from '../../data/story/types';
import type { World } from '../World';
import { storyOf } from './api';
import { BACK } from './gen/canvas';

/** So viel ist in der Wüste schon geschafft: je Schritt der Geschichte eine Lampe, für Nesrin die letzte. Steht in der Reihenfolge des Kapitels. */
const LIT = ['done_sands_trail', 'done_sands_lampers', 'done_sands_mirrors', 'done_sands_marshal', 'done_sands_lamps', BOSS_FLAG.keeper];
const LAMP: PropKind = 'brass_lamp';
/** Die Leute der Wüste stellen den Helden am Start Lampen hin, nach jedem Abschnitt eine mehr. In einer Gruppe zählt, wer am weitesten ist. */
function roadLamps(w: World) {
  const room = w.map.rooms.find((r) => r.type === 'start'); if (!room || !w.state.spec.quest) return; const n = Math.max(...w.players.map((p) => LIT.filter((f) => storyOf(w, p.id).has(f)).length)), had: number = w.mem.roadLamps ?? 0;
  for (let k = had; k < n; k++) { const a = BACK + (k - (LIT.length - 1) / 2) * 0.36, d = room.r * 0.56, at = w.freeSpot(room.x + exact.sin(a) * d, room.z + exact.cos(a) * d, 0.5, room); w.addInteractable({ kind: 'beat', x: at.x, z: at.z, rot: a, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: room.id, data: { beat: -1, role: 'road', k, look: LAMP } }); }
  w.mem.roadLamps = Math.max(had, n);
}

export function sandPerks(w: World) {
  if (w.state.spec.regionId !== 'lightsands' || w.mem.sandFor === w.players.at(-1)?.id) return; w.mem.sandFor = w.players.at(-1)!.id; // nur wenn jemand Neues da ist
  roadLamps(w);
  for (const p of w.players) {
    const has = (step: string) => storyOf(w, p.id).has(`done_${step}`);
    if (has('sands_trail') && !p.mem.sandFlask) { p.mem.sandFlask = true; p.potions++; }
    if (has('sands_lampers')) p.mem.heatRate = Math.min(p.mem.heatRate ?? 1, SAND_PERK.scarf);
    if (has('sands_mirrors')) p.mem.perkHold = SAND_PERK.hold;
    if (has('sands_marshal')) p.mem.glare = SAND_PERK.glare;
    if (has('sands_lamps')) p.mem.coolRate = SAND_PERK.cool;
  }
}
