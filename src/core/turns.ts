/**
 * Vorarbeit im laufenden Bild (Figurennetze, Bewegungen, Bodenstücke, Landkarte): Je Bild kommt höchstens eine Stelle dran. Früher rechnete jede mit eigenem Zeitmaß, und nach
 * dem Betreten einer Karte lagen drei davon im selben Bild; zusammen verfehlte es den Takt. Wer abgewiesen wird, steht an und ist in einem der nächsten Bilder an der Reihe.
 */
export class Turns {
  private used = ''; /** ist in diesem Bild an der Reihe */ private due = ''; private line: string[] = [];
  /** Ein neues Bild beginnt */
  next() { this.used = ''; this.due = this.line.shift() ?? ''; }
  /** Darf `who` in diesem Bild arbeiten? */
  ask(who: string): boolean {
    if (this.used === who) return true; if (!this.used && (!this.due || this.due === who)) { this.used = who; return true; }
    if (!this.line.includes(who)) this.line.push(who); return false;
  }
  /** Unaufschiebbares fragt nicht; alles andere wartet dann */ claim(who: string) { this.used = who; }
}
export const turns = new Turns();
