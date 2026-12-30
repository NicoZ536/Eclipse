import type { Applier } from '../section';
import { type ScriptsData, shape } from '../shape/scripts';
import { cuesOf } from './cue/cues';

/** Ansagen der Skripte an Klang, Musik, Kamera und Film. Solange kein Skript läuft, ist nichts davon angemeldet. */
const applier: Applier<ScriptsData> = {
  shape, view: true,
  mount(host) { const cues = cuesOf(host); return { set(data) { /* Wer am Skript arbeitet, will nicht den Film von eben zu Ende sehen */ cues.stopFilm(); cues.want('scripts', data.scripts.some((s) => s.on)); } }; },
};
export default applier;
