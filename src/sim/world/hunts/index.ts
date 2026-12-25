/**
 * Was das Jagdbrett in einen Lauf bringt: Aufträge der Bewohner (./jobs), die Stücke aus den Gliedern (./perks) und Karhaz' Soldaten in den Trupps der Gebiete.
 * Die Jagd selbst ist eine Auftragsart mit eigenem Abschnitt (data/quests/captain).
 */
import { HUNT, HUNTS_READY } from '../../../data/stages';
import { LAST_FLAG, pickOf } from '../../../data/hunts/quests';
import { InteractableHandlers } from '../../registry';
import type { World } from '../../World';
import type { Carry } from '../carry';
import { dropResource, giveXp, story, storyOf } from '../api';
import { endRoom } from '../quests';
import { initJobs, updateJobs } from './jobs';
import { updatePerks } from './perks';

/** Läuft gerade eine Jagd, auch die letzte mit Jorid? */
export const huntRun = (w: World): boolean => !!pickOf(w.state.spec.quest?.id);
InteractableHandlers.add('hunt_board', { use(w, i, by) { w.emit({ type: 'panel', playerId: by.id, panel: 'board' }); } });

export function updateHunts(w: World, dt: number) {
  if (!w.mem.huntReady) { if (!w.players.length || w.state.time <= 2.5) return; w.mem.huntReady = true; /* siehe encounters: compose */ if (!w.mem.soldiers && w.players.some((p) => storyOf(w, p.id).has('links_1'))) w.mem.soldiers = true; if (huntRun(w)) w.mem.soldiers = 'all'; initJobs(w); return; }
  updateJobs(w, dt); if (!huntRun(w) || !HUNTS_READY) return; updatePerks(w); if (!w.state.run.hunted && w.state.run.quest?.complete) lastNote(w);
}
/** Der letzte Zettel ist kein Hauptmann: Sein Lohn hängt an Jorid, die zum Schluss selbst im Lager steht. */
function lastNote(w: World) {
  w.state.run.hunted = true; const r = endRoom(w);
  for (const p of w.players) { const first = !storyOf(w, p.id).has(LAST_FLAG), k = first ? 2 : HUNT.again; for (const [res, n] of Object.entries(HUNT.link)) dropResource(w, p.id, res as 'gold', n * k, r.x, r.z); giveXp(w, p.id, HUNT.xp); if (first) story(w, p.id, LAST_FLAG); }
}
/** Umzug: Den Stand der Jagd trägt der Auftrag selbst (`note`). Hier gehen nur die Zähler mit und dass die Stücke schon verteilt sind. */
export const huntCarry: Carry = {
  id: 'hunt', run: ['hunt', 'tracks', 'hunted'], mem: ['hunt', 'huntReady', 'huntSeen', 'huntLevel', 'soldiers'], hero: ['huntKit'],
  give: (w, a) => (huntRun(w) ? { kit: !!a.mem.huntKit, level: w.mem.huntLevel ?? 0 } : null),
  take(w, a, raw) { if (!huntRun(w)) return; if (raw.kit === true) a.mem.huntKit = 1; /* den Rang der Gruppe rechnet die Jagd aus den Helden neu */ },
};
