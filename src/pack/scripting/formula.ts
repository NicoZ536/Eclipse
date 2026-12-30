/** Kleine Rechensprache für den Baustein „Formel“: Zahlen, a bis d, + − * / ^ ( ), einige Funktionen. Selbst gelesen, nichts wird als Programm ausgeführt. */
import { cos, sin } from '../../core/exact';

const RAD = Math.PI / 180;
const CALLS: Record<string, (v: number[]) => number> = {
  wurzel: ([a = 0]) => Math.sqrt(Math.max(0, a)), betrag: ([a = 0]) => Math.abs(a), ab: ([a = 0]) => Math.floor(a), auf: ([a = 0]) => Math.ceil(a), rund: ([a = 0]) => Math.round(a),
  min: (v) => Math.min(...v), max: (v) => Math.max(...v), sin: ([a = 0]) => sin(a * RAD), cos: ([a = 0]) => cos(a * RAD), grenze: ([a = 0, lo = 0, hi = 1]) => Math.min(hi, Math.max(lo, a)),
};
export const FORMULA_CALLS = Object.keys(CALLS);
/** Rechnet aus und wirft mit verständlichem Text, wenn die Formel nicht stimmt */
export function calculate(formula: string, vars: Readonly<Record<string, number>>): number {
  const src = formula.toLowerCase().replaceAll('×', '*').replaceAll('·', '*').replaceAll('÷', '/').replaceAll('−', '-'), parts = src.match(/\d+(?:[.,]\d+)?|[a-zäöüß]+|[-+*/^();]|\S/g) ?? []; let i = 0, depth = 0;
  const bad = (t: string): never => { throw new Error(`Formel „${formula.slice(0, 40)}“: ${t}`); }, take = (s: string) => (parts[i] === s ? (i++, true) : false), finite = (v: number) => (Number.isFinite(v) ? v : 0);
  const atom = (): number => {
    if (++depth > 60) bad('zu viele Klammern.'); try {
      const p = parts[i++]; if (p === undefined) return bad('Am Ende fehlt etwas.'); if (/^\d/.test(p)) return Number(p.replace(',', '.')); if (p === '-') return -power(); if (p === '+') return power();
      if (p === '(') { const v = sum(); if (!take(')')) bad('Eine Klammer ist offen.'); return v; }
      if (Object.hasOwn(CALLS, p) && take('(')) { const args = [sum()]; while (take(';')) args.push(sum()); if (!take(')')) bad('Eine Klammer ist offen.'); return finite(CALLS[p]!(args)); }
      return Object.hasOwn(vars, p) ? vars[p]! : bad(`„${p}“ kenne ich nicht. Erlaubt sind a, b, c, d und ${FORMULA_CALLS.join(', ')}.`);
    } finally { depth--; }
  };
  const power = (): number => { const a = atom(); if (!take('^')) return a; return finite(a ** Math.min(100, Math.max(-100, Math.round(power())))); };
  const product = (): number => { let v = power(); for (;;) { if (take('*')) v *= power(); else if (take('/')) { const b = power(); v = b ? v / b : 0; } else return finite(v); } };
  const sum = (): number => { let v = product(); for (;;) { if (take('+')) v += product(); else if (take('-')) v -= product(); else return finite(v); } };
  if (!parts.length) return 0; const v = sum(); return i < parts.length ? bad(`„${parts[i]}“ steht an der falschen Stelle.`) : v;
}
