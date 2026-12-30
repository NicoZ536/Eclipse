import type { Change, Path } from './diff';

/**
 * Worte für Werte im Verlauf. Dort stehen nie innere Kennungen: Entweder nennt ein Modul den deutschen Namen, oder der Wert ist selbst Klartext, oder der Schritt zeigt keinen Wert.
 * `undefined` = weiß ich nicht, `null` = gibt es, hat aber keinen vorzeigbaren Namen.
 */
export type Namer = (path: Path, value: string, data: unknown) => string | null | undefined;
/** Je Projektabschnitt eine Stelle, die seine Kennungen kennt; `*` gilt für alle übrigen (Namen aus dem Spiel) */ export const valueNames = new Map<string, Namer>();

/** Angaben, die ein Mensch selbst schreibt */ const WORDS = new Set(['name', 'label', 'title', 'text', 'phoneText', 'hint', 'about', 'author', 'version', 'note', 'items', 'sign', 'desc', 'says', 'line', 'names']);
const last = (p: Path): string => String([...p].reverse().find((k) => typeof k === 'string') ?? '');
/** Klartext oder Farbe; ein einzelnes Wort aus kleinen Buchstaben, Ziffern und Strichen könnte eine Kennung sein */
export const plain = (v: string): boolean => v === '' || /^#[0-9a-f]{3,8}$/i.test(v) || /[\s„“…äöüß·]/i.test(v) || /^[\d.,:%+\-−]+$/.test(v);
/** Name eines Werts; null = lieber nichts zeigen */
export function wordFor(section: string, path: Path, v: unknown, data: unknown): unknown {
  if (typeof v !== 'string' || !v) return v; for (const f of [valueNames.get(section), valueNames.get('*')]) { let n: string | null | undefined; try { n = f?.(path, v, data); } catch { n = undefined; } if (n !== undefined) return n; } return plain(v) || WORDS.has(last(path)) ? v : null;
}
/** Der eine geänderte Wert eines Schritts in Worten; undefined, wenn es mehrere sind oder einer keinen Namen hat. `at` hält verschiedene Angaben auseinander, wenn Schritte verschmelzen. */
export function saidChange(section: string, l: readonly Change[], before: unknown, after: unknown): { from: unknown; to: unknown; at?: string } | undefined {
  if (l.length !== 1) return undefined; const c = l[0]!, from = wordFor(section, c.path, c.from, before), to = wordFor(section, c.path, c.to, after); return from === null || to === null ? undefined : { from, to, at: c.path.join('/') };
}
