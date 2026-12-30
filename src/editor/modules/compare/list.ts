import { diff } from '../../core/diff';

/** Zahl der Unterschiede je Abschnitt */
export function count(a: Record<string, object>, b: Record<string, object>, title: (id: string) => string): { title: string; n: number }[] { return [...new Set([...Object.keys(a), ...Object.keys(b)])].map((id) => ({ title: title(id), n: diff(a[id] ?? {}, b[id] ?? {}).length })).filter((x) => x.n > 0); }
