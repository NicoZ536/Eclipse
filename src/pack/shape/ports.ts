/** Arten von Werten und welche zueinander passen. Editor und Spiel benutzen dieselbe Regel. */

/** flow = Ablauf, any = nimmt jede Art. Farbe, Auswahl und Gegenstand sind Texte mit eigener Bedeutung. */
export const PORT_TYPES = ['flow', 'number', 'bool', 'text', 'object', 'place', 'any', 'color', 'enum', 'item', 'list', 'table', 'struct'] as const;
export type PortType = (typeof PORT_TYPES)[number];

const WORDS: ReadonlySet<PortType> = new Set(['text', 'color', 'enum', 'item']);
/** Zahlen, Ja/Nein und Objekte lassen sich als Text zeigen, ein Objekt ist zugleich der Ort, an dem es steht, und eine Auswahl von Objekten ist eine Liste. */
export function fits(from: string, to: string): boolean {
  if (from === to) return true;
  if (from === 'flow' || to === 'flow') return false;
  if (from === 'any' || to === 'any') return true;
  if (to === 'text') return from !== 'place';
  if (WORDS.has(to as PortType)) return from === 'text';
  if (to === 'bool') return from === 'number' || from === 'object' || from === 'list';
  if (to === 'number') return from === 'bool';
  if (to === 'object') return from === 'list';
  if (to === 'list') return from === 'object';
  return to === 'place' && from === 'object';
}
