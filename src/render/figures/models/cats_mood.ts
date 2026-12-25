/** Was ein Kater gerade tut und fühlt. Eigene kleine Datei, damit die Welt es setzen kann, ohne Modell und Bewegung mitzuladen. */
import type { Actor } from '../../../contracts/sim';

export type CatPose = 'sit' | 'loaf' | 'sphinx' | 'stand' | 'side' | 'curl' | 'belly' | 'stretch' | 'arch' | 'crouch' | 'long';
export type CatAct = '' | 'wash' | 'mate' | 'bib' | 'scratch' | 'yawn' | 'knead' | 'rub' | 'sniff' | 'shake' | 'blink' | 'meow' | 'flank' | 'bat';
/** Zustand eines Katers, von außen gesetzt; alle Übergänge glättet `catFrame` selbst */
export interface CatMood {
  pose: CatPose; act: CatAct; /** gestreichelt, 0..1 */ pet: number; /** Blickziel: Drehung nach links (+) und Neigung nach oben (+), im Raum des Tiers */ yaw: number; pitch: number; /** 1: schaut fest dorthin, 0: lässt den Blick schweifen */ gaze: number; /** schläfrig 0..1, 1 = schläft */ drowsy: number; /** Freund sitzt links (+1) oder rechts (−1); Schwanz und Rücken liegen auf der anderen Seite */ mate: 1 | -1; /** sieht jemanden 0..1: Beim Laufen steht der Schwanz dann gerade nach oben */ glad: number; /** Dauer des Rufs in s: So lange ist das Maul offen */ cry: number; /** Zufallsgrund, damit beide nie im Gleichtakt sind */ seed: number;
}
const moods = new WeakMap<Actor, CatMood>();
export const moodOf = (a: Actor): CatMood => { let m = moods.get(a); if (!m) moods.set(a, (m = { pose: 'sit', act: '', pet: 0, yaw: 0, pitch: 0, gaze: 0, drowsy: 0, mate: 1, glad: 0, cry: 0.8, seed: 0 })); return m; };
