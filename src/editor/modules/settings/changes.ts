/** Unterschiede zweier Stände in Einträgen, wie ein Mensch sie zählt: ein Skript, ein Wert, ein Objekt. Jeder lässt sich einzeln übernehmen oder zurücknehmen. */
import { same } from '../../core/diff';

/** Schritt im Baum: Name eines Felds oder, mit `#`, Kennung eines Listeneintrags */ export type Way = string[];
export interface Item { way: Way; what: 'neu' | 'geändert' | 'fehlt'; label: string; /** alter und neuer Wert, kurz */ text: string }
type Plain = Record<string, unknown>;
const plain = (v: unknown): v is Plain => typeof v === 'object' && v !== null && !Array.isArray(v), listed = (v: unknown): v is Plain[] => Array.isArray(v) && v.length > 0 && v.every((x) => plain(x) && typeof x.id === 'string'), list = (v: unknown) => v === undefined || (Array.isArray(v) && !v.length) || listed(v);
/** So tief wird in Objekte hineingesehen; darunter gilt ein Eintrag als Ganzes */ const DEPTH = 3;
export const brief = (v: unknown): string => { if (v === undefined) return '–'; if (typeof v === 'number') return String(Math.round(v * 1000) / 1000).replace('.', ','); if (typeof v === 'boolean') return v ? 'ja' : 'nein'; if (typeof v === 'string') return v.length > 40 ? `„${v.slice(0, 38)}…“` : `„${v}“`; if (Array.isArray(v)) return `${v.length} Einträge`; const o = v as Plain; return typeof o?.name === 'string' ? o.name : `${Object.keys(o ?? {}).length} Angaben`; };
const nameOf = (o: Plain | undefined): string => String(o?.name ?? o?.title ?? o?.label ?? o?.kind ?? o?.id ?? '');

/** Was ist in `b` anders als in `a`? */
export function items(a: unknown, b: unknown, way: Way = [], label: string[] = [], out: Item[] = []): Item[] {
  if (same(a, b)) return out; const emit = () => { out.push({ way, what: a === undefined ? 'neu' : b === undefined ? 'fehlt' : 'geändert', label: label.join(' · ') || 'Alles', text: a === undefined ? brief(b) : b === undefined ? brief(a) : `${brief(a)} → ${brief(b)}` }); return out; };
  if ((listed(a) || listed(b)) && list(a) && list(b)) { const x = (a ?? []) as Plain[], y = (b ?? []) as Plain[], ids = [...new Set([...x, ...y].map((e) => e.id as string))]; for (const id of ids) { const p = x.find((e) => e.id === id), q = y.find((e) => e.id === id); if (!same(p, q)) out.push({ way: [...way, `#${id}`], what: !p ? 'neu' : !q ? 'fehlt' : 'geändert', label: nameOf(q ?? p) || id, text: !p ? 'kommt dazu' : !q ? 'nicht mehr da' : parts(p, q) }); } if (!out.length) emit(); /* nur die Reihenfolge */ return out; }
  if (way.length < DEPTH && (plain(a) || a === undefined) && (plain(b) || b === undefined) && (plain(a) || plain(b)) && !(way.length && (a === undefined || b === undefined) && way.length >= 1 && !nested((a ?? b) as Plain))) { for (const k of new Set([...Object.keys((a as Plain) ?? {}), ...Object.keys((b as Plain) ?? {})])) items((a as Plain)?.[k], (b as Plain)?.[k], [...way, k], [...label, k], out); return out; }
  return emit();
}
/** Enthält das Objekt selbst wieder Objekte? Dann lohnt der Blick hinein, sonst ist es ein Eintrag. */ const nested = (o: Plain) => Object.values(o).some((v) => plain(v) || listed(v));
const parts = (a: Plain, b: Plain) => { const l = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !same(a[k], b[k])); return `anders: ${l.slice(0, 4).join(', ')}${l.length > 4 ? ' …' : ''}`; };

const step = (at: unknown, k: string): unknown => (k.startsWith('#') && Array.isArray(at) ? at.find((e) => plain(e) && e.id === k.slice(1)) : plain(at) && Object.hasOwn(at, k) ? at[k] : undefined);
export const valueAt = (root: unknown, way: Way): unknown => way.reduce<unknown>(step, root);
/** Bringt den Eintrag in `target` auf den Stand von `source`. Verändert `target` und gibt es zurück. */
export function take(target: Plain, source: unknown, way: Way): Plain {
  if (!way.length) { for (const k of Object.keys(target)) delete target[k]; return Object.assign(target, structuredClone(source)); } const v = structuredClone(valueAt(source, way)); let at: unknown = target;
  way.slice(0, -1).forEach((k, i) => { let next = step(at, k); if (next === undefined) { if (v === undefined) { at = undefined; return; } next = way[i + 1]!.startsWith('#') ? [] : {}; if (plain(at)) at[k] = next; } at = next; }); const last = way[way.length - 1]!;
  if (last.startsWith('#')) { if (!Array.isArray(at)) return target; const i = at.findIndex((e) => plain(e) && e.id === last.slice(1)); if (v === undefined) { if (i >= 0) at.splice(i, 1); } else if (i >= 0) at[i] = v; else { const from = valueAt(source, way.slice(0, -1)), j = Array.isArray(from) ? from.findIndex((e) => plain(e) && e.id === last.slice(1)) : -1; at.splice(j < 0 ? at.length : Math.min(j, at.length), 0, v); } }
  else if (plain(at)) { if (v === undefined) delete at[last]; else at[last] = v; } return target;
}
