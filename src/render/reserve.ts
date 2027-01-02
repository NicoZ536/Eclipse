import { rough } from './meter';

/**
 * Hat das Telefon Luft für 120 Bilder? Geurteilt wird nach gemessenen Zeiten, nicht danach, ob gerade gekämpft wird.
 * - Zu wenig Reserve: Über acht Sekunden braucht das mittlere Bild mehr als die halbe Taktzeit zum Rechnen oder mehr als drei Viertel beim Zeichnen. Beim Zeichnen gilt mehr, weil Safari nur meldet, wann alles
 *   fertig ist: Die Umwege über den Grafikprozess stecken darin.
 *   Grobe Messungen (meter.ts) zählen nur, wenn ihre Ober- oder Untergrenze die Frage schon entscheidet.
 * - Es wird warm: Dieselbe Art Szene (Kampf oder Ruhe, ähnlich viele Zeichenaufrufe) braucht Minuten später deutlich länger zum Zeichnen als am Anfang.
 */
/** Anteile am Takt */ const CPU = 0.5, GPU = 0.75; /** Sekunden, über die geurteilt wird */ const SPAN = 8;
/** Wärme: so viele Messungen (eine je Sekunde) am Anfang und zuletzt, so viele Sekunden dazwischen, um so viel länger und mindestens so viele ms */ const PROBES = 15, APART = 120, WARMER = 1.3, LEAST = 0.8;
const median = (l: readonly number[]) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;
interface Scene { first: number[]; /** Zeitpunkt der letzten Messung des Anfangs */ at: number; now: number[] }

export class Reserve {
  private time = 0; private span = 0; private cpu: number[] = []; private gpu: { ms: number; least: number }[] = []; private scenes = new Map<string, Scene>(); private warm = false;
  /** Neue Karte: andere Szenen, neuer Vergleich */ clear() { this.pause(); this.scenes.clear(); this.warm = false; }
  /** Fenster, Laden: Das angefangene Fenster zählt nicht */ pause() { this.span = 0; this.cpu.length = this.gpu.length = 0; }
  /** Gemessene Zeit in ms, bis die Grafikeinheit ein Bild fertig hatte; `least`: So lange war sie es sicher nicht */
  drawn(ms: number, fight: boolean, calls: number, least = ms) {
    this.gpu.push({ ms, least }); if (rough(ms, least)) return; const key = `${fight}${Math.round(Math.log2(Math.max(1, calls)) * 2)}`, s = this.scenes.get(key) ?? { first: [], at: 0, now: [] }; this.scenes.set(key, s); if (s.first.length < PROBES) { s.first.push(ms); s.at = this.time; return; }
    if (this.time - s.at < APART) return; s.now.push(ms); if (s.now.length > PROBES) s.now.shift(); if (s.now.length < PROBES) return; const was = median(s.first), is = median(s.now); if (is > was * WARMER && is - was > LEAST) this.warm = true;
  }
  /** Ein Bild: Rechenzeit und Abstand in ms, Takt der Anzeige. Ergebnis: warum es nicht reicht, sonst null */
  frame(cpu: number, gap: number, tick: number): 'warm' | 'knapp' | null {
    this.time += gap / 1000; if (this.warm) return 'warm'; this.cpu.push(cpu); if ((this.span += gap / 1000) < SPAN) return null;
    const limit = tick * GPU, clear = this.gpu.filter((g) => !rough(g.ms, g.least) || g.ms <= limit || g.least > limit).map((g) => g.ms), short = median(this.cpu) > tick * CPU || (clear.length >= SPAN / 2 && median(clear) > limit); this.pause(); return short ? 'knapp' : null;
  }
}
