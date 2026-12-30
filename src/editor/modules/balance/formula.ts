/**
 * Formeln für Tabellenwerte, von Hand gelesen und ohne `eval`: `120`, `*1,2`, `+15%`, `x*1,1+5`, `original`, `[hp]*0,1`, `rund(x/3)`.
 * `x` = jetziger Wert, `original` = Wert des Spiels, `n` = Nummer der Zeile in der Auswahl (ab 1), `[pfad]` = anderer Wert derselben Zeile.
 */
export interface Terms { x: number; original: number; n: number; /** Wert einer anderen Spalte; undefined = gibt es nicht */ other(path: string): number | undefined }
const FUNCS: Record<string, (...a: number[]) => number> = { rund: Math.round, ab: Math.floor, auf: Math.ceil, min: Math.min, max: Math.max, wurzel: Math.sqrt, hoch: (a, b) => a ** (b ?? 2), betrag: Math.abs };
export class FormulaFault extends Error {}
export function evaluate(text: string, t: Terms): number {
  let s = text.trim().toLowerCase().replace(/^=/, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'); if (!s) throw new FormulaFault('Hier fehlt ein Wert.');
  // Ein Rechenzeichen am Anfang bezieht sich auf den jetzigen Wert. „-5“ allein bleibt eine Zahl, abziehen geht mit „x-5“ oder „-5%“.
  const rel = /^([*/+])/.test(s) || /^-\s*[\d.,]+\s*%$/.test(s), pct = /^([+-])\s*([\d.,]+)\s*%$/.exec(s); if (pct) { const p = Number(pct[2]!.replace(',', '.')) / 100; return t.x * (pct[1] === '+' ? 1 + p : 1 - p); } if (rel) s = `x${s}`;
  let i = 0; const skip = () => { while (/\s/.test(s[i] ?? '')) i++; }, eat = (c: string) => { skip(); if (s[i] !== c) return false; i++; return true; }, bad = (m: string): never => { throw new FormulaFault(m); };
  const atom = (): number => {
    skip(); if (eat('-')) return -atom(); if (eat('(')) { const v = sum(); if (!eat(')')) bad('Hier fehlt „)“.'); return v; }
    if (eat('[')) { const end = s.indexOf(']', i); if (end < 0) bad('Hier fehlt „]“.'); const key = s.slice(i, end).trim(); i = end + 1; const v = t.other(key); return v ?? bad(`Den Wert [${key}] gibt es in dieser Zeile nicht.`); }
    const n = /^(\d+([.,]\d+)?|[.,]\d+)/.exec(s.slice(i)); if (n) { i += n[0].length; const v = Number(n[0].replace(',', '.')); return eat('%') ? v / 100 : v; }
    const w = /^[a-zäöü]+/.exec(s.slice(i))?.[0]; if (!w) return bad(s[i] ? `„${s[i]}“ verstehe ich hier nicht.` : 'Die Formel hört mittendrin auf.'); i += w.length; if (w === 'x') return t.x; if (w === 'original' || w === 'o') return t.original; if (w === 'n') return t.n;
    const f = Object.hasOwn(FUNCS, w) ? FUNCS[w]! : null; if (!f) return bad(`„${w}“ kenne ich nicht. Es gibt x, original, n und ${Object.keys(FUNCS).join(', ')}.`); if (!eat('(')) bad(`Nach „${w}“ fehlt „(“.`); const args = [sum()]; while (eat(';')) args.push(sum()); if (!eat(')')) bad('Hier fehlt „)“. Mehrere Angaben trennt „;“.'); return f(...args);
  };
  const product = (): number => { let v = atom(); for (;;) { if (eat('*')) v *= atom(); else if (eat('/')) v /= atom(); else return v; } }, sum = (): number => { let v = product(); for (;;) { if (eat('+')) v += product(); else if (eat('-')) v -= product(); else return v; } };
  const v = sum(); skip(); if (i < s.length) bad(`„${s.slice(i, i + 8)}“ verstehe ich hier nicht.`); if (!Number.isFinite(v)) bad('Das ergibt keine Zahl.'); return v;
}
/** Bringt ein Ergebnis in die Grenzen und auf sinnvolle Stellen. */
export function fitTo(v: number, b: { min: number; max: number; int: boolean }): number { const r = b.int ? Math.round(v) : Number(v.toPrecision(6)); return Math.min(b.max, Math.max(b.min, r)); }
export const show = (v: number): string => (Number.isInteger(v) ? String(v) : String(Number(v.toFixed(Math.abs(v) < 1 ? 4 : 3)))).replace('.', ',');
/** Abweichung vom Original als Text */ export const delta = (v: number, o: number): string => (o === 0 ? (v > 0 ? '+' : '') + show(v) : `${v >= o ? '+' : '−'}${show(Math.round(Math.abs(v / o - 1) * 1000) / 10)} %`);
