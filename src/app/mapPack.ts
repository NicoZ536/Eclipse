/**
 * Eine fertige Karte als ein Stück Speicher. So reicht der Hauptfaden sie vom Kartenhelfer an den Requisitenhelfer weiter, ohne sie auszupacken: Ein Speicherstück wandert, statt kopiert zu werden,
 * die Karte selbst kostete zweimal einige Millisekunden mitten im Bild (docs/befunde/karten-nachladen.md).
 * Bis auf ein verlorenes Minuszeichen an der Null (`rot: -0`) ist sie dieselbe. Gespielt wird immer mit der Karte des Kartenhelfers, hieraus entstehen nur Modelle.
 */
import type { LevelMap } from '../contracts/sim';

/** Stelle eines Felds aus Bytes im Text */ interface Cells { cells: number; n: number }
const isCells = (v: unknown): v is Cells => !!v && typeof v === 'object' && 'cells' in v;
/** Aufbau: Länge des Texts (4 Bytes), Text, dann die Felder aus Bytes hintereinander */
export function packMap(map: LevelMap): ArrayBuffer {
  const fields: Uint8Array[] = []; let size = 0;
  const text = new TextEncoder().encode(JSON.stringify(map, (_k, v: unknown) => { if (!(v instanceof Uint8Array)) return v; const at: Cells = { cells: size, n: v.length }; fields.push(v); size += v.length; return at; }));
  const all = new Uint8Array(4 + text.length + size); new DataView(all.buffer).setUint32(0, text.length); all.set(text, 4); let at = 4 + text.length; for (const f of fields) { all.set(f, at); at += f.length; } return all.buffer;
}
export function unpackMap(pack: ArrayBuffer): LevelMap {
  const n = new DataView(pack).getUint32(0), from = 4 + n;
  return JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, n)), (_k, v: unknown) => (isCells(v) ? new Uint8Array(pack, from + v.cells, v.n) : v)) as LevelMap;
}
