/**
 * Einzelne teure Bilder aus den Rohdaten von laufen.mjs (--roh): je Gebiet und Bau, wie viele Bilder je Lauf über 4, 8 und 16 ms lagen, das längste (Median der Läufe) und die teuersten mit ihren Teilen.
 *   node e2e/laufspitzen.mjs <roh.json> [weitere …] [--zeig 8] [--aus 60] [--nach 150]
 * --aus: Bilder über so vielen Millisekunden fallen heraus, in denen ALLE Teile zugleich langsam sind: Dann wirft WebKitGTK gerade seinen übersetzten Programmcode weg (opt11-p19.md), das Spiel hat daran keinen Anteil.
 * --nach: so viele Bilder danach zählen ebenso wenig, solange läuft alles ungewohnt langsam.
 */
import { readFileSync } from 'node:fs';
const a = process.argv.slice(2), take = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; }, SHOW = +take('zeig', 8), OFF = +take('aus', 60), AFTER = +take('nach', 150), runs = a.flatMap((p) => JSON.parse(readFileSync(p, 'utf8'))), groups = new Map();
for (const r of runs) { const k = `${r.gebiet} ${r.kern} ${r.bau}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
const mid = (l) => [...l].sort((x, y) => x - y)[l.length >> 1] ?? 0, /** Alle Teile auf einmal langsam */ flushed = (o) => o.ms > OFF && Object.values(o.teile).filter((v) => v > o.ms * 0.03).length >= 7 && Math.max(...Object.values(o.teile)) < o.ms * 0.4;
for (const [k, l] of groups) {
  let out = 0; const keep = l.map((r) => { let cold = -1e9; return r.bilder.map((o, i) => ({ ...o, i, lauf: r.lauf })).filter((o) => { if (flushed(o)) { out++; cold = o.i; } return o.i - cold > AFTER; }); }), over = (v) => mid(keep.map((b) => b.filter((o) => o.ms > v).length));
  console.log(`${k}: ${l.length} Läufe, ${l[0].bilder.length} Bilder | Mittel ${mid(keep.map((b) => b.reduce((s, o) => s + o.ms, 0) / b.length)).toFixed(2)} | über 4/8/16 ms: ${over(4)}/${over(8)}/${over(16)} | längstes ${mid(keep.map((b) => Math.max(...b.map((o) => o.ms)))).toFixed(1)} (${keep.map((b) => Math.max(...b.map((o) => o.ms)).toFixed(0)).join(', ')})${out ? ` | Browserpausen ausgenommen: ${out}` : ''}`);
  for (const o of keep.flat().sort((x, y) => y.ms - x.ms).slice(0, SHOW)) console.log(`   L${o.lauf} Bild ${String(o.i).padStart(4)} bei ${o.x}|${o.z}: ${o.ms.toFixed(1)} ms  ${Object.entries(o.teile).sort((x, y) => y[1] - x[1]).filter(([, v]) => v > 0.8).map(([p, v]) => `${p} ${v.toFixed(1)}`).join('  ')}`);
}
