import { TICK } from '../../contracts/sim';

/** Größte Schrittweite, die das Spiel in einem Aufruf annimmt */ const CHUNK = 0.1;
export const SCALE_MAX = 8;

/** Uhr des Spiels im Editor: anhalten, Einzelschritt, Zeitfaktor. Sie steht zwischen Anzeigetakt und `App.frame`. */
export class Clock {
  paused = false; scale = 1; /** noch auszuführende Einzelschritte */ private owed = 0;
  /** Hält an und führt genau `n` Schritte der Simulation (je 1/60 s) aus. */
  step(n = 1) { this.paused = true; this.owed += Math.max(0, Math.floor(n)); }
  /** Zerlegt ein Bild in Teilschritte. Der letzte wird gezeichnet; ein leeres Bild (Pause) zeichnet mit Schrittweite 0. */
  plan(dt: number): number[] {
    if (this.paused) { if (!this.owed) return [0]; this.owed--; /* ein Hauch mehr, damit Rundung keinen Schritt verschluckt */ return [TICK + 1e-7]; }
    let left = dt * Math.min(SCALE_MAX, Math.max(0, this.scale)); const out: number[] = []; while (left > CHUNK) { out.push(CHUNK); left -= CHUNK; } out.push(left); return out;
  }
}
