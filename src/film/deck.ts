/** Gemeinsamer Stand eines laufenden Films: Die Steuerung stellt die Uhr, Bild, Ton und Oberfläche lesen sie. */
import type { FilmCast, FilmId } from '../contracts/film';
import { scriptOf } from './late';
import type { Script } from './script';

/** Uhr nach der Tonspur: Das Bild läuft gleichmäßig und gleicht kleine Abweichungen unmerklich aus; nach einem Stocken springt es auf den Ton. */
export class FilmClock {
  t = 0; /** läuft immer weiter, auch beim Warten: für Atem, Wind und Handkamera */ live = 0; private stuck = 0; private last = NaN;
  /** `sound` = Zeit der Tonspur oder null; `limit` = Haltepunkt. Liefert den Schritt in Filmzeit. */
  step(dt: number, sound: number | null, limit = Infinity): number {
    const was = this.t; this.live += dt; let to = was + dt;
    if (sound !== null) { // steht der Ton trotz laufender Bilder, zählt er nicht mehr
      this.stuck = sound === this.last ? this.stuck + dt : 0; this.last = sound;
      if (this.stuck < 0.4) { const e = sound - to; if (e > 0.3) to = sound; else if (e > -0.6) to = Math.max(was + dt * 0.4, to + e * Math.min(1, dt * 5)); }
    }
    this.t = Math.max(was, Math.min(to, Math.max(was, limit))); return this.t - was;
  }
  /** Ton hängt so weit hinterher, dass er neu angesetzt werden muss */
  behind(sound: number | null) { return sound !== null && this.stuck < 0.4 && sound < this.t - 0.6; }
  seek(t: number) { this.t = this.live = t; this.stuck = 0; this.last = NaN; }
}
export type StageState = 'building' | 'ready' | 'failed';
export interface Deck { id: FilmId; cast: FilmCast; script: Script; clock: FilmClock; /** Zustand der Bühne, von der Bildseite gesetzt */ stage: StageState; /** getane Schritte des Vorbaus: Solange die Zahl steigt, lohnt das Warten */ steps: number; /** Beginn des Hebens in die Spielsicht; Infinity = noch nicht */ lift: number; calm: boolean; zoom: number; /** läuft (die Uhr geht) */ rolling: boolean; /** Bildseite ruft das in jedem Bild vor dem Zeichnen auf */ onFrame: (dt: number) => void; /** Bildseite ruft das direkt nach dem Zeichnen auf, solange das Bild noch lesbar ist */ onDrawn: ((picture: HTMLCanvasElement) => void) | null; /** ganz abgeschaltet: Bildschirm gehört der Spielwelt */ over: boolean }
/** Der laufende Film; null = keiner. Es gibt nie zwei. */
export const theDeck: { now: Deck | null } = { now: null };
/** Steht für ein Drehbuch, das noch lädt: Es rollt nie. */ const blank = (id: FilmId): Script => ({ id, dur: Infinity, hold: Infinity, handover: Infinity, bars: 1, cuts: [], voice: [], captions: [], cues: [], score: [], beds: [], veils: [] });
export const makeDeck = (id: FilmId, cast: FilmCast): Deck => ({ id, cast, script: scriptOf(id) ?? blank(id), clock: new FilmClock(), stage: 'building', steps: 0, lift: Infinity, calm: false, zoom: 1, rolling: false, onFrame: () => {}, onDrawn: null, over: false });
export const castKey = (id: FilmId, c: FilmCast) => JSON.stringify([id, c.hero.classId, c.hero.look, c.mate?.defId ?? null, c.mate?.look ?? null, c.more ?? null]);
