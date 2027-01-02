import { Reserve } from './reserve';

/**
 * Bildtakt. Der Browser ruft im Takt der Anzeige, auf dem iPhone 120-mal je Sekunde. Reicht die Zeit dafür nicht, kommen Bilder abwechselnd nach 8 und 17 ms: Das ruckelt stärker als
 * gleichmäßige 60. Darum erkennt der Pacer den Takt der Anzeige und zeichnet, wenn sie nicht zu halten ist, nur jeden zweiten. An Schärfe und Inhalt ändert er nichts.
 * - Beurteilt werden halbe Sekunden. Einzelne Hänger zählen nicht, erst anhaltend verpasste Takte (nach ein bis zwei Sekunden).
 * - Zurück auf den vollen Takt geht es nur außerhalb des Kampfs. War der Kampf zu schwer, gleich danach: Seine Last sagt nichts über die Ruhe. Reicht es auch in Ruhe nicht,
 *   verdoppelt sich die Wartezeit mit jedem vergeblichen Versuch: kein Hin und Her.
 * - Langsamer als 60 wird nie freiwillig gezeichnet (90 Hz bleiben 90).
 * - Wird die Anzeige selbst langsamer, ist das Gerät warm oder spart Strom. Kommt der volle Takt zurück, bleibt es noch eine Minute bei 60: Mit doppelt so vielen Bildern wäre es gleich wieder warm.
 *   Ein zu schwerer Kampf sieht genauso aus: 33 ms Last wecken wie eine Anzeige mit 30 Hz. Darum zählt als Bremse nur, was auch außerhalb des Kampfs anhält.
 * - Hinter Fenstern und auf Wunsch (`saving`) genügen 60 Bilder.
 * - Telefone (`steady`) wechseln nicht zwischen Kampf und Ruhe: Reicht die Reserve (reserve.ts), bleibt es auch im schweren Gefecht bei 120. Reicht sie nicht, wird es warm oder verfehlt das Bild den Takt,
 *   läuft alles Weitere gleichmäßig mit 60. Zurück geht es nur bei der nächsten Karte, und nach einer Mission, die es nicht hielt, beginnen die nächsten gleich mit 60 (erst eine, dann zwei, vier, acht).
 * - Kommt die Grafikeinheit nicht nach, weckt Safari ohne Raster, etwa alle 17 bis 26 ms. Dazu passt in kurzer Zeit zufällig fast jede hohe Rate. Darum gilt eine Rate nur, wenn Weckrufe in ihrem Abstand
 *   wirklich vorkommen und das Raster deutlich ist. Sonst bleibt die bisherige, und solange auch deren Raster nicht zu sehen ist, wird jeder Weckruf gezeichnet.
 */
const RATES = [30, 48, 50, 60, 72, 75, 80, 90, 100, 120, 144, 165, 180, 240], /** … auf Telefonen, nie über 120 */ PHONE = [30, 60, 80, 90, 120], /** ms: gröber als 60 Hz (mit etwas Luft) wird nicht geteilt */ COARSEST = 17.2;
/** Sekunden: Messfenster, erste und längste Wartezeit bis zum nächsten Versuch, so lange muss sich der volle Takt bewähren */ const WINDOW = 0.5, WAIT = 20, WAIT_MAX = 300, PROVEN = 60, /** … und nach einem Kampf, der zu schwer war */ AFTER_FIGHT = 2, /** … und nachdem das Gerät die Anzeige gebremst hat */ AFTER_BRAKE = 60, /** So lange muss sie außerhalb des Kampfs langsam bleiben, um als gebremst zu gelten */ SURE = 5;
/** So deutlich muss ein Raster sein (Rayleigh-Test: Zufall erreicht das in einem Fenster mit rund 1:3000), so viele Weckrufe müssen im Abstand der Rate liegen, so viele Fenster in Folge eine schnellere belegen */ const CLEAR = 8, NEAR = 0.2, SHARP = 0.9, TWICE = 2;
/** Anteil verpasster Takte: ab hier ist ein Fenster schlecht bzw. sehr schlecht; so viele Punkte (1 bzw. 2) bis zum halben Takt */ const MISS = 0.06, MISS_BAD = 0.3, POINTS = 4;

export class Pacer {
  /** Abstand der Bilder auf der Anzeige in ms, 0 = noch unbekannt */ tick = 0; /** gezeichnet wird jeder so vielte Takt */ every = 1; /** Wunsch des Spielers: nie mehr als rund 60 Bilder */ saving = false; /** Telefon: Nur dessen Raten kommen infrage */ phone = false; /** Telefon: für eine ganze Karte beim selben Takt bleiben */ steady = false; /** … und der ist jetzt rund 60 */ settled = false; private reserve = new Reserve(); /** diese Mission begann mit vollem Takt */ private tried = false; /** so viele Missionen beginnen noch mit 60, so viele waren es zuletzt */ private skip = 0; private doubt = 0; /** Das System hält die Anzeige langsamer, als sie kann */ braked = false; /** vielleicht gebremst: Sekunden, die sie ohne Kampf schon langsam ist, -1 = nein */ private suspect = -1; private fastest = Infinity;
  private last = NaN; /** mittlerer Abstand der Bilder in ms, siehe flow */ private pace = 0; /** Das Raster von `tick` ist gerade zu sehen */ private seen = false; private gaps: number[] = []; /** schnellere Rate, die sich noch bestätigen muss */ private faster = 0; private proofs = 0; private wait = 0; private debt = 0; private time = 0; private hold = 1; private marks: number[] = []; private span = 0; private slower = 0;
  private taken = 0; private missed = 0; private judged = 0; private points = 0; private cost: number[] = [];
  private trial = false; private freeAt = 0; private retryAt = 0; private pause = WAIT; private fight = false; /** so oft war der volle Takt auf dieser Karte erst im Kampf nicht zu halten */ private fights = 0;
  /**
   * Bei jedem Weckruf: Schrittweite des Bildes in Sekunden, 0 = diesen Takt auslassen.
   * cpu = Rechenzeit des letzten Bildes in ms, fight = Kampf läuft, quiet = Fenster offen oder Ladezeit: nicht beurteilen
   */
  step(now: number, cpu = 0, fight = false, quiet = false): number {
    const gap = Number.isNaN(this.last) ? 16.7 : Math.max(0, now - this.last); this.last = now; if (gap > 250) { this.rest(1); this.debt = this.wait = 0; return Math.min(0.1, gap / 1000); } // Tab im Hintergrund, Ladepause
    this.time += gap / 1000; if (this.suspect >= 0 && !fight && !this.fight && (this.suspect += gap / 1000) > SURE) { this.suspect = -1; this.braked = true; } this.learn(gap); this.wait += gap; const { tick, seen } = this, spare = quiet || this.saving || (this.steady && this.settled), every = tick && spare ? Math.max(this.every, this.most) : this.every; if (seen && every > 1 && this.wait < (every - 0.35) * tick) return 0;
    const raw = this.wait, ticks = tick ? Math.max(1, Math.round(raw / tick)) : 1; this.wait = 0; const begins = fight && !this.fight; this.fight = fight; if (begins && this.fights >= 2 && this.every === 1 && !quiet) this.lock(raw);
    if (this.hold > 0) this.hold -= raw / 1000; else if (spare) { this.clear(); this.reserve.pause(); } else if (tick) { this.judge(ticks, raw, cpu); if (this.steady && this.most > 1 && this.reserve.frame(cpu, raw, tick)) this.settled = true; }
    if (!tick || !seen) return this.flow(raw); this.pace = raw;
    this.debt += raw - ticks * tick; const fix = Math.max(-0.75 * tick, Math.abs(this.debt) > tick ? this.debt : this.debt * 0.1); this.debt -= fix; return Math.min(100, ticks * tick + fix) / 1000;
  }
  /** Ohne Raster zählt die Uhr. Die Weckrufe schwanken stärker als die Bilder auf der Anzeige: Jeder Schritt folgt dem Mittel, der Rest fließt über die nächsten Bilder nach. Ein Hänger zählt sofort ganz. */
  private flow(raw: number): number {
    const jump = !this.pace || Math.abs(raw - this.pace) > this.pace * 0.7; if (jump) this.pace ||= raw; else this.pace += (raw - this.pace) * 0.12;
    const base = jump ? raw : this.pace; this.debt += raw - base; const fix = jump ? this.debt : this.debt * 0.1; this.debt -= fix; return Math.min(100, Math.max(1, base + fix)) / 1000;
  }
  /** Messung ruhen lassen, etwa nach dem Laden */ rest(sec: number) { this.hold = Math.max(this.hold, sec); this.clear(); this.marks.length = this.gaps.length = 0; this.span = 0; }
  /** Entscheidet die Grafikzeit gerade über den Takt? Nur dann lohnt es, sie zu messen */ get asks() { return this.steady && !this.settled && !this.saving && this.most > 1; }
  /** Gemessene Grafikzeit eines Bildes in ms, siehe reserve.ts */ drawn(ms: number, fight: boolean, calls: number, least = ms, /** Zeitgeber kommen anhaltend zu spät (meter.ts): warm oder Stromsparmodus */ coarse = false) { if (!this.asks) return; if (coarse) this.settled = true; else this.reserve.drawn(ms, fight, calls, least); }
  /** Neue Karte, neue Last: wieder mit dem vollen Takt beginnen */ onLevel(mission = false) {
    if (this.tried) this.skip = this.doubt = this.settled ? Math.min(8, Math.max(1, this.doubt * 2)) : 0; this.settled = mission && this.skip > 0; if (this.settled) this.skip--; this.tried = mission && !this.settled; this.reserve.clear();
    this.every = 1; this.trial = false; this.pause = WAIT; this.fights = 0; this.freeAt = this.time; this.rest(1); }
  private clear() { this.taken = this.missed = this.judged = this.points = 0; this.cost.length = 0; }
  /**
   * Takt der Anzeige: Alle Weckrufe liegen auf seinem Raster, auch wenn Bilder ausfallen oder das Wecken schwankt. Gesucht ist die langsamste bekannte Rate, zu der sie passen.
   * Kürzer gilt nach zwei Fenstern in Folge, länger erst nach drei Sekunden (Wärme, Stromsparmodus).
   */
  private learn(gap: number) {
    const { marks, gaps } = this; marks.push((this.span += gap)); gaps.push(gap); if (this.span < WINDOW * 1000) return;
    const n = marks.length; let best = 0, top = 0, seen = false;
    if (n >= 10) for (const r of this.phone ? PHONE : RATES) {
      const T = 1000 / r; let x = 0, y = 0; for (const t of marks) { const a = (t * r * Math.PI) / 500; x += Math.cos(a); y += Math.sin(a); }
      const fit = Math.hypot(x, y) / n; if (fit <= 0.35 || fit * fit * n < CLEAR) continue; if (T === this.tick) seen = true;
      if (fit <= top * 1.33) continue; const close = (g: number) => Math.abs(g - T) < T * 0.4, often = gaps.filter(close).length;
      // Unter Last kommt der volle Takt kaum noch vor. Ist das Raster makellos, genügt einer; am Rechner auch zwei Abstände, die sich um genau einen Takt unterscheiden
      if (often >= n * NEAR || (fit > SHARP && (often || (!this.phone && gaps.some((g, i) => i && close(Math.abs(g - gaps[i - 1]!))))))) { top = fit; best = r; }
    }
    marks.length = gaps.length = 0; this.span = 0; this.seen = seen || (!!best && !this.tick); if (!best) { this.proofs = 0; return; }
    const next = 1000 / best; if (next === this.tick) { this.slower = this.proofs = 0; return; } if (this.tick && next > this.tick && ++this.slower < 6) return;
    if (this.tick && next < this.tick) { this.proofs = this.faster === best ? this.proofs + 1 : 1; this.faster = best; if (this.proofs < TWICE && next < this.fastest && (this.phone || top < SHARP)) return; /* so schnell war sie schon einmal: kein Zweifel */ } this.proofs = 0; this.seen = true;
    if (this.steady && next > this.tick && this.fastest < COARSEST * 0.6) this.settled = true; /* Das System bremst, oder die Last sieht so aus: beides kein Grund, gleich wieder hochzugehen */
    if (next > this.tick) { if (this.tick && !this.braked) this.suspect = this.fastest < COARSEST * 0.6 && (this.suspect >= 0 || best === 30 || best === 60) ? Math.max(0, this.suspect) : -1; /* nur diese Stufen kennt das System, alles andere ist Überlast */ }
    else if (next < COARSEST * 0.6) { if (this.braked) this.retryAt = Math.max(this.retryAt, this.time + AFTER_BRAKE); else if (this.suspect >= 0 && this.fight) this.retryAt = Math.max(this.retryAt, this.time + AFTER_FIGHT); this.braked = false; this.suspect = -1; }
    this.every = next < this.tick && this.time < this.retryAt ? Math.max(1, Math.floor(COARSEST / next)) : 1; /* wieder schneller, die Wartezeit gilt weiter */ this.tick = next; this.fastest = Math.min(this.fastest, next); this.slower = this.debt = 0; this.clear();
  }
  /** gröbster erlaubter Teiler */ private get most() { return !this.tick ? 1 : Math.max(1, Math.floor(COARSEST / this.tick)); }
  private judge(ticks: number, raw: number, cpu: number) {
    const late = Math.min(1, Math.max(0, ticks - this.every)); /* Es zählt, wie viele Bilder zu spät kommen, nicht wie sehr: Last verspätet viele, ein Aussetzer eines */ this.taken += this.every + late; this.missed += late; this.cost.push(cpu); if ((this.judged += raw / 1000) < WINDOW) return;
    const share = this.missed / this.taken, mean = (this.judged * 1000) / this.cost.length, load = this.cost.sort((a, b) => a - b)[this.cost.length >> 1]!; this.taken = this.missed = this.judged = this.cost.length = 0;
    const bad = share > MISS_BAD ? 2 : share > MISS ? 1 : 0; this.points = bad ? Math.min(POINTS, this.points + bad) : Math.max(0, this.points - 1); /* gedeckelt: Sonst dauerte die Erholung so lange wie der Kampf davor */
    if (this.every < this.most && this.points >= (this.trial ? 1 : POINTS)) return this.lock(mean);
    if (this.trial && this.time - this.freeAt > 5) this.trial = false; if (this.every === 1) { if (this.time - this.freeAt > PROVEN) this.pause = WAIT; return; }
    // Zurück nur, wenn der halbe Takt sicher sitzt, die eigene Rechenzeit in den vollen passt und gerade niemand kämpft
    if (!bad && !this.points && !this.fight && this.time >= this.retryAt && load < this.tick * 0.85) { this.every = 1; this.trial = true; this.freeAt = this.time; this.hold = 0.15; }
  }
  private lock(mean: number) {
    if (this.steady && this.most > 1) this.settled = true;
    let d = this.every + 1; while (d < this.most && this.tick * d < mean * 0.97) d++; this.every = Math.min(d, this.most); this.trial = false; this.points = 0; this.hold = 0.25;
    if (this.fight) { this.fights++; this.retryAt = this.time + AFTER_FIGHT; } else { this.retryAt = this.time + this.pause; this.pause = Math.min(WAIT_MAX, this.pause * 2); }
  }
}
