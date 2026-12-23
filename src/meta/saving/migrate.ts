import { SAVE_VERSION } from '../../contracts/meta';

type Raw = Record<string, any>;
export type Migration = (raw: Raw) => Raw;
/**
 * Schritt n hebt Version n auf n + 1. Regeln: vorhandene Schritte nie ändern, nur neue anhängen und SAVE_VERSION erhöhen.
 * Fehlende oder ungültige Einzelfelder ergänzt danach `repairProfile`; hier gehören nur Bedeutungsänderungen hinein.
 */
export const MIGRATIONS: Record<number, Migration> = {
  // 0: Vorabstände ohne Versionsangabe; Ressourcen lagen noch je Charakter.
  0: (raw) => {
    const characters = Array.isArray(raw.characters) ? raw.characters : [], resources: Raw = { ...(raw.resources ?? {}) };
    for (const c of characters) if (c && typeof c.resources === 'object') { for (const k in c.resources) if (Number.isFinite(c.resources[k])) resources[k] = (resources[k] ?? 0) + c.resources[k]; delete c.resources; }
    return { ...raw, characters, resources };
  },
  // 1: eine Welt für alle. Ohne Vermerk bleiben alle Charaktere gemeinsam in der ersten, umzuschreiben gibt es nichts (worlds.ts).
  1: (raw) => raw,
  // 2: neue Einzelstücke und Sets. Alte Gegenstände bleiben, wie sie sind (format.ts).
  2: (raw) => raw,
};
/** Führt alle nötigen Schritte der Reihe nach aus. Arbeitet auf einer Kopie. */
export function migrate(raw: unknown, from: number, to = SAVE_VERSION, chain: Record<number, Migration> = MIGRATIONS): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw; let cur = structuredClone(raw) as Raw;
  for (let v = Math.max(0, Math.floor(from)); v < to; v++) { const step = chain[v]; if (!step) throw new Error(`Keine Umwandlung von Spielstandversion ${v}`); cur = step(cur); }
  cur.version = to; return cur;
}
