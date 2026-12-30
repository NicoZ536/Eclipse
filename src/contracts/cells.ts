/** Gelände als Text (gezeichnete Karten des Inhaltspakets): `<Wert>:<Länge>` zur Basis 36, mit Komma getrennt. Wert = Boden + 16 × Füllung. */
export function packCells(cells: ArrayLike<number>): string { const out: string[] = []; for (let i = 0; i < cells.length; ) { const v = cells[i]!; let n = 1; while (i + n < cells.length && cells[i + n] === v) n++; out.push(n > 1 ? `${v.toString(36)}:${n.toString(36)}` : v.toString(36)); i += n; } return out.join(); }
/** Fehlt etwas, bleibt es fester Fels */
export function readCells(text: string, size: number): Uint8Array {
  const out = new Uint8Array(size).fill(SOLID_CLIFF); let at = 0; for (const run of text ? text.split(',') : []) { const [v, n] = run.split(':'), value = parseInt(v!, 36), many = n === undefined ? 1 : parseInt(n, 36); if (!(value >= 0 && value < 128) || !(many > 0)) throw new Error('Das gezeichnete Gelände ist beschädigt.'); out.fill(value, at, Math.min(size, at + many)); at += many; if (at >= size) break; } return out;
}
/** Boden 2 (Stein) unter Fels */ export const SOLID_CLIFF = 2 + 16 * 2;
