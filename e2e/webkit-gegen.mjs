/**
 * Vergleicht die Anordnung derselben Ansichten aus zwei Kernen. Die Dateien schreibt shots.mjs oder panels.mjs mit MASSE=1 neben die Bilder.
 *   MASSE=1 DPR=2 node src/ui/dev/shots.mjs <ordner/cr> alle ip      KERN=webkit MASSE=1 DPR=2 node src/ui/dev/shots.mjs <ordner/wk> alle ip
 *   node e2e/webkit-gegen.mjs <ordner/cr> <ordner/wk> [spiel in Punkten, sonst 6]
 * Genannt werden Texte mit anderer Zeilenzahl, verschobene oder anders große Kästen und Texte, die nur ein Kern zeigt. Laufende Zahlen und bewegte Anzeigen machen Rauschen, das Bild entscheidet.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';

/** In der Seite: jeder sichtbare Text mit Zeilenzahl und Lage */
export function measure() {
  const out = [], walk = document.createTreeWalker(document.querySelector('#ui') ?? document.body, NodeFilter.SHOW_TEXT), seen = new Map();
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const e = t.parentElement, text = t.data.replace(/\s+/g, ' ').trim(); if (!text || !e || e.closest('.sr,.floaters,.plates,.hud-world')) continue; if (e.checkVisibility && !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const g = document.createRange(); g.selectNodeContents(t); const l = [...g.getClientRects()].filter((r) => r.width > 0.5), b = g.getBoundingClientRect(); if (!l.length) continue; const rows = new Set(l.map((r) => Math.round(r.bottom / 3))).size, key = `${e.tagName}.${String(e.className?.baseVal ?? e.className).split(' ')[0]}|${text.slice(0, 60)}`, n = seen.get(key) ?? 0; seen.set(key, n + 1);
    out.push([`${key}#${n}`, rows, +b.x.toFixed(1), +b.y.toFixed(1), +b.width.toFixed(1), +b.height.toFixed(1)]);
  }
  return { texts: out, scroll: [...document.querySelectorAll('#ui *')].filter((e) => { const s = getComputedStyle(e); return e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(s.overflowY) && e.clientHeight; }).map((e) => [String(e.className).split(' ')[0], e.scrollHeight - e.clientHeight]) };
}

if (process.argv[1]?.endsWith('webkit-gegen.mjs')) {
  const [a, b, slack = '6'] = process.argv.slice(2); let n = 0, same = 0;
  for (const f of readdirSync(a).filter((x) => x.endsWith('.json'))) {
    if (!existsSync(`${b}/${f}`)) { console.log(`${f}: fehlt in ${b}`); continue; } const [p, q] = [a, b].map((d) => JSON.parse(readFileSync(`${d}/${f}`, 'utf8'))), at = new Map(q.texts.map((t) => [t[0], t.slice(1)])), out = [];
    for (const [k, ...x] of p.texts) { const y = at.get(k); if (!y) { out.push(`nur links: ${k}`); continue; } at.delete(k); if (x[0] !== y[0]) out.push(`Zeilen ${x[0]} → ${y[0]}: ${k}`); else if (Math.abs(x[1] - y[1]) > slack || Math.abs(x[2] - y[2]) > slack || Math.abs(x[3] - y[3]) > slack || Math.abs(x[4] - y[4]) > slack) out.push(`Lage ${x.slice(1).join(',')} → ${y.slice(1).join(',')}: ${k}`); } for (const k of at.keys()) out.push(`nur rechts: ${k}`);
    if (out.length) { n++; console.log(`${f.slice(0, -5)}\n   ${out.slice(0, 14).join('\n   ')}${out.length > 14 ? `\n   … ${out.length} insgesamt` : ''}`); } else same++;
  }
  console.log(`${same} gleich, ${n} mit Unterschied`);
}
