import type { Shape } from '../section';

/**
 * Abschnitt `texts`: Wortlaute und Sprachen. Eine Zeile ist der ursprüngliche deutsche Wortlaut; je Sprache steht daneben, was stattdessen erscheint. Die Sprache `de` ändert den Wortlaut selbst.
 * Wechselnde Teile (Zahlen, Namen) heißen `{1}`, `{2}` … und dürfen im neuen Text in anderer Reihenfolge stehen oder fehlen.
 */
export interface Language { id: string; name: string; /** noch nicht freigegeben: Im Editor da, bei den Spielern nicht */ draft?: true }
export interface TextsData { langs: Language[]; /** Sprache, mit der das Spiel beginnt; leer = die des Browsers, sonst Deutsch */ start: string; rows: Record<string, Record<string, string>> }
export const TEXT_LIMITS = { langs: 20, rows: 20_000, text: 4000 } as const;
export const BASE = 'de';
const LANG = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i, fail = (t: string): never => { throw new Error(t); };
/** Prüfsummen der geschützten Namen: Diese Datei steckt auch in ausgegebenen Spielen, und dort sollen die Namen selbst nicht vorkommen. */ const PRIVATE: ReadonlySet<number> = new Set([2303577880, 286419125, 3721707739]);
const sum = (w: string): number => { let h = 2166136261; for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w.charCodeAt(i), 16777619); return h >>> 0; };
/** Texte der Andenken gehören niemandem außer dem Auftraggeber: Sie lassen sich weder ändern noch ausgeben. */
export const isPrivateText = (t: string): boolean => t.toLowerCase().split(/[^a-zäöüß]+/).some((w) => PRIVATE.has(sum(w)) || PRIVATE.has(sum(w.replace(/(es|er|s)$/, ''))));
export const shape: Shape<TextsData> = {
  id: 'texts', title: 'Texte und Sprachen', empty: () => ({ langs: [], start: '', rows: {} }),
  check(raw) {
    const r = raw as Partial<TextsData> | null; if (!r || typeof r !== 'object' || Array.isArray(r)) return fail('Die Texte sind unlesbar.'); const langs = (Array.isArray(r.langs) ? r.langs : []).map((l): Language => (typeof l?.id === 'string' && LANG.test(l.id) && l.id !== BASE ? { id: l.id.toLowerCase(), name: String(l.name ?? l.id).slice(0, 40), ...(l.draft === true ? { draft: true as const } : {}) } : fail('Eine Sprache hat keine brauchbare Kennung.')));
    if (langs.length > TEXT_LIMITS.langs || new Set(langs.map((l) => l.id)).size !== langs.length) fail('Die Liste der Sprachen ist unlesbar.'); const known = new Set([BASE, ...langs.map((l) => l.id)]), src = Object.entries(r.rows ?? {}); if (src.length > TEXT_LIMITS.rows) fail(`Höchstens ${TEXT_LIMITS.rows} Texte sind möglich.`);
    const rows: TextsData['rows'] = {}; for (const [k, v] of src) { if (k === '__proto__' || !k || k.length > TEXT_LIMITS.text || !v || typeof v !== 'object') fail('Eine Textzeile ist unlesbar.'); if (isPrivateText(k)) fail('Diese Textzeile ist geschützt und lässt sich nicht ändern.'); const row = Object.fromEntries(Object.entries(v).filter(([l, t]) => known.has(l) && typeof t === 'string' && t.length <= TEXT_LIMITS.text)); if (Object.keys(row).length) rows[k] = row; }
    return { langs, start: typeof r.start === 'string' && known.has(r.start) ? r.start : '', rows };
  },
  count: (d) => d.langs.length + Object.values(d.rows).reduce((n, r) => n + Object.keys(r).length, 0),
};

/** Was die Spieler bekommen: ohne Sprachen, die noch nicht freigegeben sind. Ohne solche dasselbe Objekt. */
export function released(d: Readonly<TextsData>): Readonly<TextsData> {
  const off = new Set(d.langs.filter((l) => l.draft).map((l) => l.id)); if (!off.size) return d; const rows: TextsData['rows'] = {}; for (const [k, r] of Object.entries(d.rows)) { const left = Object.entries(r).filter(([l]) => !off.has(l)); if (left.length) rows[k] = Object.fromEntries(left); }
  return { langs: d.langs.filter((l) => !l.draft), start: off.has(d.start) ? '' : d.start, rows };
}
/** Zum Ansehen im Editor: dieselben Texte, das Spiel beginnt in dieser Sprache */
export const shownIn = (d: Readonly<TextsData>, lang: string): TextsData => ({ langs: d.langs.map(({ id, name }) => ({ id, name })), start: lang, rows: d.rows });

// ---------------------------------------------------------------- Übersetzen
const HOLE = /\{(\d{1,2})\}/g, NUMBER = /[+\-−]?\d[\d.,:]*\d|\d/g;
/** Alle Zahlen eines Textes als Platzhalter, so wie der Katalog sie führt */
export const templateOf = (s: string): string => { let n = 0; return s.trim().replace(NUMBER, () => `{${++n}}`); };
/**
 * Übersetzer für eine Sprache. Feste Texte findet er mit einem Griff, Texte mit wechselnden Teilen über ihr längstes festes Wort; erst dann wird verglichen.
 * Ein Platzhalter nimmt höchstens 200 Zeichen, und je Text werden höchstens 60 Vorlagen geprüft: Eine fremde Tabelle hält damit nichts an.
 */
export function translator(d: Readonly<TextsData>, lang: string): (text: string) => string | null {
  const exact = new Map<string, string>(), index = new Map<string, { fixed: readonly string[]; to: string }[]>();
  for (const [key, row] of Object.entries(d.rows)) {
    const from = key.replaceAll('\u00ad', ''), to = row[lang] ?? (lang === BASE ? undefined : row[BASE]); if (to === undefined || to === from) continue; if (!from.includes('{1}')) { exact.set(from.trim(), to); continue; }
    const order: number[] = [], fixed: string[] = []; from.trim().split(HOLE).forEach((p, i) => { if (i % 2) order.push(Number(p)); else fixed.push(p); }); if (order.length > 9) continue; const word = longest(from.replace(HOLE, ' ')); if (!word) continue;
    const l = index.get(word) ?? []; l.push({ fixed, to: to.replace(HOLE, (_, n: string) => { const at = order.indexOf(Number(n)); return at < 0 ? '' : `\u0001${at}\u0002`; }) }); index.set(word, l);
  }
  if (!exact.size && !index.size) return () => null;
  return (text) => {
    /* Lange Wörter tragen im Spiel unsichtbare Trennstellen; im Katalog stehen sie ohne */ const raw = text.trim(); if (!raw || raw.length > TEXT_LIMITS.text) return null; const t = raw.includes('\u00ad') ? raw.replaceAll('\u00ad', '') : raw; if (t !== raw) text = text.replace(raw, () => t);
    const hit = exact.get(t); if (hit !== undefined) return text.replace(t, () => hit); if (!index.size || t.length > 1200) return null; let tries = 0;
    for (const w of new Set(t.split(/[^\p{L}]+/u))) for (const v of index.get(w) ?? []) { if (++tries > 60) return null; const m = partsOf(v.fixed, t); if (m) return text.replace(t, () => v.to.replace(/\u0001(\d)\u0002/g, (_, i: string) => { const got = m[Number(i)] ?? ''; return exact.get(got) ?? got; })); }
    return null;
  };
}
/** Die wechselnden Teile eines Textes, wenn seine festen Stücke der Reihe nach vorkommen. Geht ohne Zurückspringen: Ein Ausdruck mit neun Lücken ließe sich mit einer Tabelle so füttern, dass der Browser steht. */
function partsOf(fixed: readonly string[], t: string): string[] | null {
  const last = fixed.length - 1, tail = fixed[last]!, end = t.length - tail.length, out: string[] = []; if (!t.startsWith(fixed[0]!) || !t.endsWith(tail)) return null; let at = fixed[0]!.length;
  for (let i = 1; i <= last; i++) { const to = i === last ? end : fixed[i] ? t.indexOf(fixed[i]!, at + 1) : at + 1; if (to < at + 1 || to > end || to - at > 200) return null; out.push(t.slice(at, to)); at = to + fixed[i]!.length; } return out;
}
const longest = (s: string): string => s.split(/[^\p{L}]+/u).reduce((a, b) => (b.length > a.length ? b : a), '');
/** Fehlen in der Übersetzung wechselnde Teile oder kommen fremde dazu? */
export function holesFault(from: string, to: string): string | null { const of = (s: string) => new Set([...s.matchAll(HOLE)].map((m) => m[1]!)), a = of(from), b = of(to), extra = [...b].filter((x) => !a.has(x)), gone = [...a].filter((x) => !b.has(x)); return extra.length ? `{${extra[0]}} gibt es im Original nicht` : gone.length ? `{${gone.join('}, {')}} fehlt` : null; }

// ---------------------------------------------------------------- Tabelle (CSV, wie sie jede Tabellenkalkulation öffnet)
const cell = (s: string) => (/[";\n\r]|^[=+\-@\t]/.test(s) ? `"${(/^[=+\-@\t]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` : s);
/** Trennt mit Semikolon und beginnt mit der Kennung für UTF-8, damit Umlaute überall stimmen. Zeilen, die wie eine Formel beginnen, bekommen ein Hochkomma. */
export function toTable(d: Readonly<TextsData>, keys: readonly string[]): string { const l = d.langs.map((x) => x.id); return `\uFEFF${[['Original', BASE, ...l], ...keys.map((k) => [k, d.rows[k]?.[BASE] ?? '', ...l.map((x) => d.rows[k]?.[x] ?? '')])].map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`; }
export function readTable(raw: string): string[][] {
  const s = raw.replace(/^\uFEFF/, ''), head = s.slice(0, s.search(/\r?\n|$/)), sep = [';', '\t', ','].reduce((a, b) => (head.split(b).length > head.split(a).length ? b : a)), out: string[][] = []; let row: string[] = [], at = '', quoted = false;
  for (let i = 0; i < s.length; i++) { const c = s[i]!; if (quoted) { if (c === '"') { if (s[i + 1] === '"') { at += '"'; i++; } else quoted = false; } else at += c; } else if (c === '"' && !at) quoted = true; else if (c === sep) { row.push(at); at = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(at); at = ''; if (row.some(Boolean)) out.push(row); row = []; } else at += c; }
  if (quoted) throw new Error('In der Tabelle wird ein Anführungszeichen nicht geschlossen.'); row.push(at); if (row.some(Boolean)) out.push(row); return out.map((r) => r.map((c) => (/^'[=+\-@\t]/.test(c) ? c.slice(1) : c)));
}
/** Liest eine Tabelle ein. `known`: Wortlaute, die es gibt; andere bleiben draußen und werden genannt. Leere Felder ändern nichts. */
export function fromTable(d: TextsData, raw: string, known: (key: string) => boolean): { changed: number; added: string[]; unknown: string[]; faults: string[] } {
  const [head, ...lines] = readTable(raw), first = head?.[0]?.trim().toLowerCase(); if (!head || first !== 'original') throw new Error('Die erste Spalte der Tabelle muss „Original“ heißen. Gib am besten erst eine Tabelle aus und fülle sie.');
  const cols = head.slice(1).map((h) => h.trim().toLowerCase()), out = { changed: 0, added: [] as string[], unknown: [] as string[], faults: [] as string[] }; for (const c of cols) if (c && c !== BASE && !d.langs.some((l) => l.id === c)) { if (!LANG.test(c)) throw new Error(`„${c.slice(0, 30)}“ ist keine Kennung einer Sprache (etwa en, fr, es).`); d.langs.push({ id: c, name: languageName(c), draft: true }); out.added.push(c); }
  for (const r of lines) { const key = r[0]!; if (!known(key) || isPrivateText(key)) { if (key) out.unknown.push(key); continue; } cols.forEach((c, i) => { const t = r[i + 1] ?? ''; if (!c || !t || t.length > TEXT_LIMITS.text || d.rows[key]?.[c] === t) return; const f = holesFault(key, t); if (f) out.faults.push(`„${key.slice(0, 40)}“ (${c}): ${f}`); (d.rows[key] ??= {})[c] = t; out.changed++; }); }
  return out;
}
export const LANGUAGES: readonly Language[] = [['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano'], ['pl', 'Polski'], ['pt', 'Português'], ['nl', 'Nederlands'], ['tr', 'Türkçe'], ['cs', 'Čeština'], ['da', 'Dansk'], ['sv', 'Svenska'], ['ja', '日本語'], ['zh', '中文'], ['ko', '한국어'], ['uk', 'Українська']].map(([id, name]) => ({ id: id!, name: name! }));
export const languageName = (id: string): string => LANGUAGES.find((l) => l.id === id)?.name ?? id;
