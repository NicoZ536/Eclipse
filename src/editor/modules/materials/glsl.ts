/** Shadertext lesen und ordnen. Reine Textarbeit, ohne das Spiel. */

/** Bricht dicht geschriebenen GLSL-Text in lesbare Zeilen um: eine Anweisung je Zeile, eingerückt nach Klammern. Am Programm ändert sich nichts. */
export function tidyGlsl(text: string): string {
  const out: string[] = []; let depth = 0, line = '', round = 0, comment = false, joined = false;
  const push = () => { const t = line.trim(); line = ''; if (!t) return; out.push('  '.repeat(depth) + t); };
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    if (joined || /^\s*#/.test(raw)) { push(); out.push(raw.trimEnd()); joined = raw.endsWith('\\'); continue; } if (!raw.trim()) { push(); if (out.length && out[out.length - 1] !== '') out.push(''); continue; }
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i]!, two = raw.slice(i, i + 2); if (comment) { line += c; if (two === '*/') { line += '/'; i++; comment = false; } continue; }
      if (two === '/*') { comment = true; line += two; i++; continue; } if (two === '//') { line += raw.slice(i); break; }
      if (c === '(') round++; else if (c === ')') round--;
      if (c === '{' && !round) { line += c; push(); depth++; continue; }
      if (c === '}' && !round) { push(); depth = Math.max(0, depth - 1); let tail = '}'; const rest = /^\s*(;|else\b)/.exec(raw.slice(i + 1)); if (rest?.[1] === ';') { tail += ';'; i += rest[0].length; } line = tail; if (rest?.[1] !== 'else') push(); else { line += ' '; i += rest[0].length - 4; } continue; }
      if (c === ';' && !round) { line += c; const note = /^\s*(\/\*(?:(?!\*\/).)*\*\/|\/\/.*)\s*$/.exec(raw.slice(i + 1)); if (note) { line += ` ${note[1]}`; i = raw.length; } push(); continue; }
      line += c === '\t' ? ' ' : c;
    }
    push();
  }
  push(); while (out[out.length - 1] === '') out.pop(); return out.join('\n');
}
/** So dicht geschrieben, dass sich das Umbrechen lohnt? */ export const dense = (text: string) => text.split('\n').some((l) => l.length > 160 && !/^\s*#/.test(l));

export type TokenKind = 'comment' | 'pre' | 'type' | 'word' | 'number' | 'uniform' | 'call' | 'plain';
const TYPES = /^(?:void|bool|int|uint|float|double|[biu]?vec[234]|mat[234](?:x[234])?|sampler\w+|isampler\w+|usampler\w+)$/, WORDS = /^(?:if|else|for|while|do|return|discard|break|continue|switch|case|default|const|in|out|inout|uniform|attribute|varying|flat|smooth|highp|mediump|lowp|precision|struct|layout|true|false)$/;
/** Zerlegt eine Zeile für die Einfärbung. `inside`: Die Zeile beginnt in einem Kommentar. */
export function tokens(line: string, inside = false): { list: { kind: TokenKind; text: string }[]; inside: boolean } {
  const list: { kind: TokenKind; text: string }[] = [], add = (kind: TokenKind, text: string) => { const l = list[list.length - 1]; if (l?.kind === kind) l.text += text; else if (text) list.push({ kind, text }); }; let i = 0, open = inside;
  if (!open && /^\s*#/.test(line)) return { list: [{ kind: 'pre', text: line }], inside: false };
  while (i < line.length) {
    if (open) { const e = line.indexOf('*/', i); if (e < 0) { add('comment', line.slice(i)); return { list, inside: true }; } add('comment', line.slice(i, e + 2)); i = e + 2; open = false; continue; }
    const rest = line.slice(i); if (rest.startsWith('//')) { add('comment', rest); break; } if (rest.startsWith('/*')) { open = true; add('comment', '/*'); i += 2; continue; }
    const m = /^[A-Za-z_]\w*/.exec(rest); if (m) { const w = m[0]; add(TYPES.test(w) ? 'type' : WORDS.test(w) ? 'word' : /^u[A-Z]/.test(w) ? 'uniform' : /^\s*\(/.test(rest.slice(w.length)) ? 'call' : 'plain', w); i += w.length; continue; }
    const n = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?[uf]?/i.exec(rest); if (n) { add('number', n[0]); i += n[0].length; continue; } add('plain', rest[0]!); i++;
  }
  return { list, inside: open };
}
/** Fügt Anweisungen am Ende des Hauptprogramms ein; null, wenn es keines gibt */
export function appendToMain(text: string, code: string): string | null {
  const m = /\bvoid\s+main\s*\(\s*(?:void)?\s*\)\s*\{/.exec(text); if (!m) return null; let depth = 1, i = m.index + m[0].length; for (; i < text.length && depth; i++) { const two = text.slice(i, i + 2); if (two === '//') { i = text.indexOf('\n', i); if (i < 0) return null; } else if (two === '/*') { i = text.indexOf('*/', i) + 1; if (i <= 0) return null; } else if (text[i] === '{') depth++; else if (text[i] === '}') depth--; }
  if (depth) return null; const at = i - 1; return `${text.slice(0, at).trimEnd()}\n${code.split('\n').map((l) => `  ${l}`).join('\n')}\n${text.slice(at)}`;
}
/** Kleine Vorlagen, die auf jedes Material passen */
export const SNIPPETS: readonly { label: string; hint: string; code: string; needs?: RegExp }[] = [
  { label: 'Farbkanäle tauschen', hint: 'Rot, Grün und Blau wandern eins weiter', code: 'gl_FragColor.rgb = gl_FragColor.brg;' },
  { label: 'Im Takt aufleuchten', hint: 'Heller und dunkler mit der Uhr des Spiels', code: 'gl_FragColor.rgb *= 1.0 + 0.5 * sin(uTime * 3.0);', needs: /\bfloat\s[^;]*\buTime\b/ },
  { label: 'Waagerechte Streifen', hint: 'Jede vierte Bildzeile dunkler', code: 'gl_FragColor.rgb *= mod(gl_FragCoord.y, 8.0) < 4.0 ? 1.0 : 0.7;' },
  { label: 'Farbstufen', hint: 'Wenige feste Töne statt Verläufen', code: 'gl_FragColor.rgb = floor(gl_FragColor.rgb * 6.0 + 0.5) / 6.0;' },
];
/** Zeilen, in denen sich zwei Texte unterscheiden, für die Anzeige „geändert“ */
export function changedLines(now: string, was: string): Set<number> {
  const a = now.split('\n'), b = was.split('\n'); let s = 0, e = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++; while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++; const out = new Set<number>(), old = new Set(b.slice(s, b.length - e)); for (let i = s; i < a.length - e; i++) if (!old.has(a[i]!)) out.add(i + 1); if (!out.size && a.length !== b.length) out.add(Math.min(s + 1, a.length)); return out;
}
