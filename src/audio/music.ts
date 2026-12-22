import type { Loop } from './track';

/** Musikdateien, die abschnittsweise dekodiert werden (track.ts), mit Schleife in Abtastwerten bei 48 kHz; null = ohne Schleife. Nicht genannte Dateien laufen über Audio-Elemente. */
export const LOOPS: Record<string, Loop> = {
  'music/title.mp3': [361392, 6293904],
  'music/hub.mp3': [2001600, 5794368],
  'music/woods.mp3': [1176608, 5259296],
  'music/valtheris.mp3': [574992, 5857200],
  'music/sanctum.mp3': [669088, 6593392],
  'music/ashlands.mp3': [2204688, 6573888],
  'music/citadel.mp3': [2548656, 6468624],
  'music/boss_hollow_stag.mp3': [1329696, 6635280],
  'music/boss_fallen_guardian.mp3': [2076816, 6203040],
  'music/boss_drowned_oracle.mp3': [341136, 6384288],
  'music/boss_ash_tyrant.mp3': [701472, 6715824],
  'music/boss_eclipse_heart.mp3': [1407792, 5862336],
  'music/victory.mp3': null,
  'music/defeat.mp3': null,
};
/** `boss` ist der Ersatz für Bosse, deren eigenes Stück fehlt oder nicht lädt. */
export const MUSIC: Record<string, string> = { ...Object.fromEntries(Object.keys(LOOPS).map((f) => [f.slice(6, -4), f])), boss: 'music/boss_fallen_guardian.mp3' };
