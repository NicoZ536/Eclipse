/**
 * Wache: Kampf um das Ziel, wie ihn jede Auftragsart von Haus aus kennt. Der Eintrag steht nur der Vollständigkeit halber hier:
 * `beatAt` liefert für `guard` null, und die Auftragsart besetzt den Raum selbst.
 */
import { addBeat, endBeat } from '../../../sim/world/quests/beats';
addBeat('guard', { start: (w, b) => endBeat(w, b, true) });
