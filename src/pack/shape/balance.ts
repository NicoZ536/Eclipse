import type { Shape } from '../section';

/** Balancing: geänderte Zahlen des Spiels. Schlüssel `<tabelle>/<kennung>/<pfad>`, etwa `Enemies/lost/hp` oder `Abilities/ih_bite/hits.0.damage`. */
export interface BalanceData { values: Record<string, number> }
const KEY = /^[A-Za-z][\w-]*\/[\w.:-]+\/[\w-]+(\.[\w-]+)*$/, FORBIDDEN = /(^|[./])(__proto__|prototype|constructor)([./]|$)/;

export const shape: Shape<BalanceData> = {
  id: 'balance', title: 'Spielwerte', empty: () => ({ values: {} }),
  check(raw) {
    const v = (raw as Partial<BalanceData> | null)?.values; if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error('Die Liste der Werte fehlt.'); const values: Record<string, number> = {};
    for (const [k, n] of Object.entries(v)) { if (!KEY.test(k) || FORBIDDEN.test(k)) throw new Error(`Unzulässiger Wert „${k}“.`); if (typeof n !== 'number' || !Number.isFinite(n)) throw new Error(`„${k}“ ist keine Zahl.`); values[k] = n; }
    return { values };
  },
  count: (d) => Object.keys(d.values).length,
};
/** Zerlegt einen Schlüssel in Tabelle, Kennung und Pfad. */
export function splitKey(key: string): { table: string; row: string; path: string } { const a = key.indexOf('/'), b = key.indexOf('/', a + 1); return { table: key.slice(0, a), row: key.slice(a + 1, b), path: key.slice(b + 1) }; }
