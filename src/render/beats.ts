/**
 * Bildabstände im freien Spiel, nur mit Messblatt (`?messen`): einmal roh, wie der Browser weckt, einmal von gezeichnetem zu gezeichnetem Bild.
 * Weckt er um 17 ms, läuft die Seite mit 60; weckt er um 8 ms und gezeichnet wird um 17, lässt der eigene Bildtakt (pacing.ts) Bilder aus.
 */
/** Klassen: Name und obere Grenze in ms, jeweils in der Mitte zum nächsten Vielfachen von 8,3 */
const CLASSES: readonly (readonly [string, number])[] = [['um 8', 12.5], ['um 17', 21], ['um 25', 29], ['um 33', 41.5], ['um 50', 75], ['mehr', Infinity]];

class Row {
  private counts = CLASSES.map(() => 0); private last = NaN; private sum = 0; n = 0;
  add(now: number) {
    const gap = now - this.last; this.last = now; if (!(gap >= 0)) return;
    this.counts[CLASSES.findIndex(([, end]) => gap < end)]!++; this.sum += gap; this.n++;
  }
  /** Lücke im freien Spiel: Der nächste Abstand zählt nicht */ rest() { this.last = NaN; }
  text(name: string) { return [name, ...this.counts.map((c) => (this.n ? `${((c / this.n) * 100).toFixed(c && c / this.n < 0.01 ? 1 : 0)} %` : '-')), this.n ? (this.sum / this.n).toFixed(1) : '-', this.n].join('\t'); }
}
export class Beats {
  private raw = new Row(); private drawn = new Row();
  /** Bei jedem Weckruf: Zeitstempel des Browsers, ob danach gezeichnet wird und ob gerade frei gespielt wird */
  wake(now: number, draws: boolean, free: boolean) { if (!free) { this.raw.rest(); this.drawn.rest(); return; } this.raw.add(now); if (draws) this.drawn.add(now); }
  text(): string[] {
    return ['', 'Bildabstände im freien Spiel (Anteil je Klasse in ms; ohne Laden, Fenster, Hintergrund und Probe)', ['', ...CLASSES.map(([name]) => name), 'Mittel ms', 'Anzahl'].join('\t'), this.raw.text('Weckrufe roh'), this.drawn.text('gezeichnet')];
  }
}
