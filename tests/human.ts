/** Vom Bot zum Menschen (docs/FORTSCHRITT.md): gemeinsame Annahmen für Laufbahn (quests.career.ts) und Auftragsmessung (missions.play.ts). */
import type { RunReport } from './world.bot';

/** Was ein Mensch zusätzlich braucht, in Minuten: je Ereignis oder Rätsel, je Segen samt Text, je Fund; dazu Suchen, Karte und Laden je Lauf und je Raum */
export const EXTRA = { event: 0.95, boon: 0.45, find: 0.09, run: 1, room: 0.12, slow: 1.08, hub: 4 };
/** Durchschnittlicher Spieler: reagiert nach einer Drittelsekunde, übersieht jede siebte Gefahr und zögert ein Drittel der Zeit. */
export const NORMAL = { react: 0.33, alert: 0.86, slack: 0.33, guile: true };
/** Minuten, die ein Mensch für diesen Lauf braucht, ohne die Pause in der Zuflucht */
export function humanMinutes(r: RunReport): { min: number; rooms: number; events: number } {
  const run = r.w.state.run, rooms = run.discovered.length, events = r.w.map.rooms.filter((x) => (x.type === 'event' || x.type === 'puzzle') && run.discovered.includes(x.id)).length;
  return { min: r.minutes * EXTRA.slow + events * EXTRA.event + r.boons * EXTRA.boon + r.items * EXTRA.find + EXTRA.run + rooms * EXTRA.room, rooms, events };
}
