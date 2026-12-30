/**
 * Zählt Werte und auffällige Schlüssel in JSON, ohne es aufzubauen. Ein Objekt mit einer Zahl als Schlüssel belegt in V8 bis zu mehrere Kilobyte:
 * Ohne diese Grenze sprengt eine gepackte Anfrage von 2 KB den Speicher des Helfers und beendet den Dienst. Ein voller Stand mit sechs Charakteren
 * hat rund 33 000 Werte und keinen solchen Schlüssel. Maskierte Schlüssel (`\\u0031`) zählen mit, weil sie Zahlen verbergen können.
 */
export function tooComplex(json: string, most: { values: number; keys: number }): boolean {
  let values = 0, keys = 0;
  for (let i = 0, n = json.length; i < n; i++) {
    const c = json.charCodeAt(i); if (c === 0x2c || c === 0x7b || c === 0x5b) { if (++values > most.values) return true; continue; } if (c !== 0x22) continue;
    let odd = i + 1 < n && json.charCodeAt(i + 1) !== 0x22; for (i++; i < n; i++) { const d = json.charCodeAt(i); if (d === 0x22) break; if (d === 0x5c) { i++; continue; } if (d < 0x30 || d > 0x39) odd = false; }
    if (!odd) continue; let j = i + 1; while (j < n && json.charCodeAt(j) <= 0x20) j++; if (json.charCodeAt(j) === 0x3a && ++keys > most.keys) return true;
  }
  return false;
}
