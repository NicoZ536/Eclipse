/** Unterschiede zwischen zwei JSON-Werten: Grundlage von Rückgängig, Zustandsvergleich und sparsamer Ablage. */
export type Path = (string | number)[];
/** `set` ohne `to` heißt: Der Eintrag verschwindet; ohne `from`: Er kommt neu dazu. */
export interface Change { path: Path; from?: unknown; to?: unknown }

const plain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));
  if (plain(a) && plain(b)) { const ka = Object.keys(a).filter((k) => a[k] !== undefined), kb = Object.keys(b).filter((k) => b[k] !== undefined); return ka.length === kb.length && ka.every((k) => k in b && same(a[k], b[k])); }
  return false;
}
/** Felder werden einzeln verglichen, Listen gleicher Länge Eintrag für Eintrag; ändert sich die Länge, gilt die ganze Liste als geändert. */
export function diff(a: unknown, b: unknown, path: Path = [], out: Change[] = []): Change[] {
  if (same(a, b)) return out;
  if (plain(a) && plain(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const has = a[k] !== undefined, will = b[k] !== undefined; if (has && will) diff(a[k], b[k], [...path, k], out); else if (has) out.push({ path: [...path, k], from: a[k] }); else if (will) out.push({ path: [...path, k], to: b[k] }); } return out; }
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) { a.forEach((v, i) => diff(v, b[i], [...path, i], out)); return out; }
  out.push({ path, from: a, to: b }); return out;
}
export const invert = (l: Change[]): Change[] => l.map((c) => { const r: Change = { path: c.path }; if ('to' in c) r.from = c.to; if ('from' in c) r.to = c.from; return r; }).reverse();

/** Schlüssel, die einen Prototyp treffen könnten, kommen aus keinem ehrlichen Dokument. */ const FORBIDDEN = new Set(['__proto__', 'prototype', 'constructor']);
export function getAt(root: unknown, path: Path): unknown { let v = root; for (const k of path) { if (v === null || typeof v !== 'object' || FORBIDDEN.has(String(k))) return undefined; v = (v as Record<string | number, unknown>)[k]; } return v; }
/** Setzt oder löscht (`undefined`) einen Wert. Fehlende Zwischenstufen entstehen. Gibt die Wurzel zurück, denn ein leerer Pfad ersetzt sie. */
export function setAt<T>(root: T, path: Path, value: unknown): T {
  if (!path.length) return value as T; if (path.some((k) => FORBIDDEN.has(String(k)))) throw new Error('Unzulässiger Pfad'); let v = root as Record<string | number, unknown>;
  for (let i = 0; i < path.length - 1; i++) { const k = path[i]!; if (v[k] === null || typeof v[k] !== 'object') v[k] = typeof path[i + 1] === 'number' ? [] : {}; v = v[k] as Record<string | number, unknown>; }
  const last = path[path.length - 1]!; if (value === undefined) { if (Array.isArray(v) && typeof last === 'number') v.splice(last, 1); else delete v[last]; } else v[last] = value; return root;
}
export function patch<T>(root: T, changes: Change[]): T { for (const c of changes) root = setAt(root, c.path, 'to' in c ? structuredClone(c.to) : undefined); return root; }
export const pathText = (p: Path) => p.map((k, i) => (typeof k === 'number' ? `[${k}]` : i ? `.${k}` : k)).join('');
