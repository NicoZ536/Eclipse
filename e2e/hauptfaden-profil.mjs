/**
 * Wertet Profile von e2e/hauptfaden.mjs --profil aus (Stichproben von JavaScriptCore).
 *   node e2e/hauptfaden-profil.mjs <datei.json> [--zeilen 40] [--in funktion] [--vergleich andere.json] [--alles]
 * Gezählt wird nur, was unter `frame` läuft; --alles nimmt jede Stichprobe (Laden). Je Funktion: eigene Zeit, Zeit samt Gerufenem, Anteil je Übersetzerstufe (LLInt und Baseline sind langsam, DFG mittel, FTL schnell, Host = eingebauter Aufruf). --in: nur unterhalb dieser Funktion, dazu wer sie ruft und die teuersten Zeilen.
 */
import { readFileSync } from 'node:fs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }; const LINES = +take('zeilen', 40), INSIDE = take('in', ''), OTHER = take('vergleich', ''), ALL = args.includes('--alles') && !!args.splice(args.indexOf('--alles'), 1);
function read(file) {
  const p = JSON.parse(readFileSync(file, 'utf8')), own = new Map(), whole = new Map(), tier = new Map(), rows = new Map(), callers = new Map(), stages = {}; let n = 0;
  const name = (x) => (x.sourceID > 4e9 || x.category === 'Host' ? `[${x.name}]` : `${x.name || '(ohne Namen)'}`);
  for (const t of p.traces) {
    let l = t.frames; if (!l.length || (!ALL && !l.some((x) => x.name === 'frame'))) continue; if (INSIDE) { const i = l.findIndex((x) => x.name === INSIDE); if (i < 0) continue; const by = l[i + 1] ? name(l[i + 1]) : '-'; callers.set(by, (callers.get(by) ?? 0) + 1); l = l.slice(0, i + 1); }
    n++; const top = l[0], k = name(top); own.set(k, (own.get(k) ?? 0) + 1); stages[top.category] = (stages[top.category] ?? 0) + 1; const s = tier.get(k) ?? {}; s[top.category] = (s[top.category] ?? 0) + 1; tier.set(k, s);
    const at = l.find((x) => x.sourceID < 4e9); if (at) { const r = `${at.name}:${at.line}:${at.column}${top === at ? '' : ' ' + k}`; rows.set(r, (rows.get(r) ?? 0) + 1); } for (const x of new Set(l.map(name))) whole.set(x, (whole.get(x) ?? 0) + 1);
  }
  return { n, own, whole, tier, rows, callers, stages };
}
const a = read(args[0]), pc = (v, n = a.n) => ((v / n) * 100).toFixed(1).padStart(5), sorted = (m) => [...m].sort((x, y) => y[1] - x[1]), b = OTHER ? read(OTHER) : null;
console.log(`${a.n} Stichproben, Stufen: ${sorted(Object.entries(a.stages)).map(([k, v]) => `${k} ${pc(v).trim()} %`).join(', ')}\n eigen  samt  Funktion`);
for (const [k, v] of sorted(a.own).slice(0, LINES)) console.log(`${pc(v)} ${pc(a.whole.get(k))}  ${k.padEnd(34)} ${sorted(Object.entries(a.tier.get(k))).slice(0, 3).map(([t, c]) => `${t} ${Math.round((c / v) * 100)}`).join(' ')}${b ? `   | ${pc(b.own.get(k) ?? 0, b.n)} ${pc(b.whole.get(k) ?? 0, b.n)}` : ''}`);
console.log('\n samt  Funktion'); for (const [k, v] of sorted(a.whole).slice(0, LINES)) console.log(`${pc(v)}  ${k}`);
if (INSIDE) { console.log('\nGerufen von'); for (const [k, v] of sorted(a.callers).slice(0, 8)) console.log(`${pc(v)}  ${k}`); console.log('\nZeilen'); for (const [k, v] of sorted(a.rows).slice(0, LINES)) console.log(`${pc(v)}  ${k}`); }
