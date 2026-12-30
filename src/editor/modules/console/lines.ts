import type { ArgDef, Command, Value } from '../../core/commands';

/** Reine Textarbeit der Konsole: Eingabe zerlegen, Vorschläge finden, Ergebnisse lesbar machen. Nichts hier führt etwas aus. */

/** Ein Befehl innerhalb der Eingabe, mit seiner Lage im Text */
export interface Piece { text: string; from: number; to: number }

/** Trennt an Zeilenumbruch und Strichpunkt, aber nie innerhalb von Anführungszeichen oder Klammern. `#` und `//` am Anfang einer Zeile leiten eine Bemerkung ein. */
export function splitCommands(text: string): Piece[] {
  const out: Piece[] = [];
  let from = 0, depth = 0, quote = '';
  const cut = (to: number) => {
    const raw = text.slice(from, to), lead = raw.length - raw.trimStart().length, body = raw.trim();
    if (body && !/^(#|\/\/)/.test(body)) out.push({ text: body, from: from + lead, to: from + lead + body.length });
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth = Math.max(0, depth - 1);
    else if ((c === ';' || c === '\n') && !depth) { cut(i); from = i + 1; }
  }
  cut(text.length);
  return out;
}

/** Worauf sich die Schreibmarke gerade bezieht */
export type Spot =
  | { kind: 'command'; word: string; from: number; to: number }
  | { kind: 'arg'; id: string; index: number; word: string; from: number; to: number }
  | null;

/** Bestimmt, was an der Schreibmarke ergänzt werden kann: ein Befehlsname oder die wievielte Angabe welches Befehls. */
export function spotAt(text: string, cursor: number): Spot {
  let start = 0, depth = 0, quote = '';
  for (let i = 0; i < cursor; i++) {
    const c = text[i]!;
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if ((c === ';' || c === '\n') && depth <= 0) { start = i + 1; depth = 0; }
  }
  while (/\s/.test(text[start] ?? '') && start < cursor) start++;
  const id = /^[a-zA-ZäöüÄÖÜß?][\wäöüÄÖÜß.-]*/.exec(text.slice(start))?.[0] ?? '', end = start + id.length;
  if (cursor <= end) return { kind: 'command', word: text.slice(start, cursor), from: start, to: end };
  if (!id) return null;

  let i = end;
  while (/[ \t]/.test(text[i] ?? '')) i++;
  const bracket = text[i] === '(' && i < cursor;
  if (bracket) i++;
  let index = 0, from = i, inner = 0, open = '', filled = false;
  for (; i < cursor; i++) {
    const c = text[i]!;
    if (open) { if (c === '\\') i++; else if (c === open) open = ''; continue; }
    if (c === '"' || c === "'") { open = c; filled = true; }
    else if ('([{'.includes(c)) { inner++; filled = true; }
    else if (')]}'.includes(c)) { if (!inner && bracket) return null; inner--; }
    else if (!inner && (c === ',' || (!bracket && /\s/.test(c)))) { if (c === ',' || filled) index++; from = i + 1; filled = false; }
    else if (!/\s/.test(c)) filled = true;
    else if (!filled) from = i + 1;
  }
  if (inner > 0) return null;
  let to = cursor;
  while (to < text.length && !/[\s,);]/.test(text[to]!)) to++;
  return { kind: 'arg', id, index, word: text.slice(from, cursor).replace(/^["']/, ''), from, to };
}

/** Schreibt einen Text so, wie ihn die Befehlszeile wieder als Text liest. */
export function quote(v: string): string {
  if (/^[^\s,;()[\]{}"'#$@]+$/.test(v) && !/^([+-]?[\d.]+(e[+-]?\d+)?|true|false|null)$/i.test(v)) return v;
  return `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t')}"`;
}
export const valueText = (v: Value | undefined): string => (v === undefined ? 'null' : typeof v === 'string' ? quote(v) : JSON.stringify(v));
/** Fertige Befehlszeile; leere Angaben am Ende fallen weg. */
export function lineOf(id: string, args: readonly unknown[]): string {
  const l = [...args];
  while (l.length && (l[l.length - 1] === undefined || l[l.length - 1] === null)) l.pop();
  return `${id}(${l.map((v) => valueText(v as Value)).join(', ')})`;
}

/** Wie gut passt eine Suche? Wortanfänge zählen mehr, verstreute Buchstaben (`plte` → `player.teleport`) weniger. 0 = gar nicht */
export function match(text: string, query: string): number {
  const t = text.toLowerCase(), q = query.toLowerCase().trim();
  if (!q) return 1;
  const at = t.indexOf(q);
  if (at === 0) return 100 + q.length / t.length;
  if (at > 0) return (/[\s._-]/.test(t[at - 1]!) ? 60 : 30) + q.length / t.length;
  let i = 0, gaps = 0, last = -1;
  for (const c of q) { const n = t.indexOf(c, i); if (n < 0) return 0; if (last >= 0) gaps += n - last - 1; last = n; i = n + 1; }
  return Math.max(1, 20 - gaps);
}
/** Ähnlichste Befehle zu einem Tippfehler */
export function nearest(word: string, all: readonly string[], most = 3): string[] {
  const dist = (a: string, b: string): number => {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
      row = next;
    }
    return row[b.length]!;
  };
  const w = word.toLowerCase();
  return all.map((id) => ({ id, d: Math.min(dist(w, id.toLowerCase()), dist(w, id.slice(id.indexOf('.') + 1).toLowerCase()) + 0.5) }))
    .filter((x) => x.d <= Math.max(2, w.length * 0.4)).sort((a, b) => a.d - b.d).slice(0, most).map((x) => x.id);
}

const TYPES: Record<ArgDef['type'], string> = { number: 'Zahl', integer: 'ganze Zahl', string: 'Text', boolean: 'true oder false', json: 'JSON-Wert' };
/** `player.teleport(x, y, [wie])` */
export const signature = (c: Pick<Command, 'id' | 'args'>) => `${c.id}(${(c.args ?? []).map((a) => (a.optional ? `[${a.name}]` : a.name)).join(', ')})`;
/** Beschreibung einer Angabe: Art, Grenzen, Hinweis */
export function argText(a: ArgDef): string {
  const range = a.min !== undefined && a.max !== undefined ? `${a.min} bis ${a.max}` : a.min !== undefined ? `ab ${a.min}` : a.max !== undefined ? `bis ${a.max}` : '';
  return [TYPES[a.type], range, a.optional ? 'kann fehlen' : '', a.hint].filter(Boolean).join(' · ');
}
export const optionsOf = (a: ArgDef): readonly string[] => { try { return (typeof a.options === 'function' ? a.options() : a.options) ?? []; } catch { return []; } };

/** Macht aus einem beliebigen Ergebnis reine, begrenzte Daten: für den Baum, zum Kopieren und zum Vergleichen. Kreise, Funktionen und große Felder werden benannt statt verfolgt. */
export function toPlain(v: unknown, depth = 6, seen: unknown[] = []): unknown {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : String(v);
  if (v === undefined) return undefined;
  if (typeof v !== 'object') return typeof v === 'function' ? '(Funktion)' : String(v);
  if (seen.includes(v)) return '(schon oben enthalten)';
  if (ArrayBuffer.isView(v)) { const l = v as unknown as { length?: number; constructor: { name: string } }; return `(${l.constructor.name} mit ${l.length ?? v.byteLength} Einträgen)`; }
  const name = (v as object).constructor?.name ?? 'Object', path = [...seen, v];
  if (depth <= 0) return Array.isArray(v) ? `(Liste mit ${v.length} Einträgen)` : `(${name})`;
  const down = (x: unknown) => toPlain(x, depth - 1, path);
  // Werte aus dem Spielrahmen sind keine Instanzen der hiesigen Klassen: am Namen erkennen
  if (name === 'Error' || (typeof (v as Error).stack === 'string' && typeof (v as Error).message === 'string')) return { Fehler: (v as Error).message, Stapel: (v as Error).stack };
  if (name === 'Map') return Object.fromEntries([...(v as Map<unknown, unknown>)].slice(0, 500).map(([k, x]) => [String(k), down(x)]));
  if (name === 'Set') return [...(v as Set<unknown>)].slice(0, 500).map(down);
  if (Array.isArray(v)) { const l = v.slice(0, 500).map(down); if (v.length > 500) l.push(`… ${v.length - 500} weitere`); return l; }
  const out: Record<string, unknown> = {}; let n = 0;
  for (const k of Object.keys(v)) { if (++n > 300) { out['…'] = 'weitere Felder ausgelassen'; break; } try { out[k] = down((v as Record<string, unknown>)[k]); } catch { out[k] = '(nicht lesbar)'; } }
  return out;
}
export const copyText = (v: unknown): string => (typeof v === 'string' ? v : v === undefined ? '' : JSON.stringify(toPlain(v, 12), null, 2) ?? '');

/** Ersetzt `$1` bis `$9` und `$*` durch die Angaben, die hinter einem Kurzbefehl stehen. */
export function fillIn(template: string, args: readonly Value[]): string {
  const used = new Set<number>();
  const out = template.replace(/\$([1-9]|\*)/g, (_m, k: string) => {
    if (k === '*') return args.map(valueText).join(', ');
    used.add(Number(k));
    const v = args[Number(k) - 1];
    if (v === undefined) throw new Error(`Die ${k}. Angabe fehlt.`);
    return valueText(v);
  });
  if (args.length && !used.size && !template.includes('$*')) throw new Error('Dieser Kurzbefehl nimmt keine Angaben.');
  return out;
}
/** Wie viele Angaben braucht ein Kurzbefehl? */
export const wants = (template: string): number => Math.max(0, ...[...template.matchAll(/\$([1-9])/g)].map((m) => Number(m[1])));
