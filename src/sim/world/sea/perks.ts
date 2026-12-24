/**
 * Was die Abschnitte des Nebelmeer-Kapitels bringen (data/chapters/mistsea, `perk`): Jede Belohnung gilt nur hier und nur für den, der den Schritt geschafft hat.
 * Allein das Boot gehört allen: Hat einer den neuen Kiel, fahren alle damit.
 */
import { doneFlag } from '../../../data/chapters/flags';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { LAST_CHANCES, reviveActor } from '../../combat/downed';
import { storyOf } from '../api';

/** Schritte des Kapitels, deren Merker eine Belohnung trägt */
export const SEA_PERK = { flask: 'sea_pilot', knife: 'sea_net', bell: 'sea_bells', keel: 'sea_keel', light: 'sea_beacon' } as const;
/** Heilung beim Gezeitenwechsel, Leben beim Aufstehen */ const RING = 0.12, RISE = 0.4;
export const seaPerk = (w: World, p: Actor, id: keyof typeof SEA_PERK) => storyOf(w, p.id).has(doneFlag(SEA_PERK[id]));
/** Der neue Kiel: schneller, und jeder Stoß kostet nur die Hälfte */
export const keelOf = (w: World) => (w.players.some((p) => seaPerk(w, p, 'keel')) ? { swift: 1.15, tough: 0.5 } : { swift: 1, tough: 1 });

export function updateSeaPerks(w: World, dt: number) {
  const flood = !!w.state.run.sea?.flood, turned = w.mem.perkTide !== undefined && w.mem.perkTide !== flood; w.mem.perkTide = flood;
  for (const p of w.players) {
    if (!p.setup) continue; const known = storyOf(w, p.id); if (!known.size) continue;
    if (!p.mem.seaFlask && seaPerk(w, p, 'flask')) { p.mem.seaFlask = 1; p.potions++; }
    // Ein Netz hält, solange der Zustand läuft: Mit dem Messer läuft er doppelt so schnell ab
    if (seaPerk(w, p, 'knife')) for (const s of p.statuses) if (s.id === 'root') s.t -= dt;
    if (turned && w.isAlive(p) && seaPerk(w, p, 'bell')) { p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.maxHp * RING); w.emit({ type: 'fx', fx: 'shrine_bless', x: p.x, z: p.z, r: 2, element: 'spirit' }); }
  }
}
/** Licht der drei Feuer: einmal je Lauf sofort wieder auf den Beinen. Läuft vor der Frage, ob noch jemand steht (combat/downed), sonst wäre der Lauf schon verloren. */
function seaLight(w: World) {
  if (w.state.spec.regionId !== 'mistsea') return;
  for (const p of w.players) if (p.downed && !p.dead && !p.mem.seaLight && seaPerk(w, p, 'light')) { p.mem.seaLight = 1; reviveActor(w, p, 0, RISE); w.emit({ type: 'fx', fx: 'signal_lit', x: p.x, z: p.z, r: 4, element: 'fire' }); w.toast(p.id, 'Das Licht der drei Feuer hilft dir auf. Das geht nur einmal je Lauf.', 'epic'); }
}
LAST_CHANCES.push(seaLight);
