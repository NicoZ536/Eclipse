/**
 * Vollmessung „Nichts steckt ineinander“ über alle Karten: Gebiete, Zuflucht, erste Mission, Aufträge an jedem Schauplatz, Türen, früher Morgen.
 * node e2e/freiraum.mjs [--teile 4] [--liste 40]   gemessen wird am gezeichneten Modell (tests/overlap.kit.ts), Dauer rund anderthalb Minuten
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : +a[i + 1]; }, parts = Math.max(1, opt('teile', 4) || 1), dir = mkdtempSync(join(tmpdir(), 'freiraum-'));
const codes = await Promise.all(Array.from({ length: parts }, (_, k) => new Promise((done) => spawn('npx', ['vitest', 'run', 'tests/world.overlap.test.ts', '-t', 'alle Karten'], { env: { ...process.env, FREIRAUM: `${k}/${parts}`, FREIRAUM_ZIEL: join(dir, `${k}.jsonl`) }, stdio: ['ignore', 'ignore', 'inherit'] }).on('exit', done))));
const rows = Array.from({ length: parts }, (_, k) => join(dir, `${k}.jsonl`)).filter(existsSync).flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
if (codes.some(Boolean) || !rows.length) { console.error(`Messung unvollständig: ${codes.filter(Boolean).length} von ${parts} Teilen gescheitert, ${rows.length} Karten gemessen`); process.exit(1); }
const groups = {}, pairs = {}; for (const r of rows) { const g = (groups[r.group] ??= { Karten: 0, Fälle: 0, 'je Karte': 0, Requisiten: 0 }); g.Karten++; g.Fälle += r.hits.length; g.Requisiten += r.props; for (const h of r.hits) pairs[h.pair] = (pairs[h.pair] ?? 0) + 1; }
for (const g of Object.values(groups)) { g['je Karte'] = +(g.Fälle / g.Karten).toFixed(2); g.Requisiten = Math.round(g.Requisiten / g.Karten); }
console.table(groups); console.log(Object.entries(pairs).sort((x, y) => y[1] - x[1]).slice(0, 25).map(([k, n]) => `${n} × ${k}`).join('\n'));
console.log('\nGrößte:\n' + rows.flatMap((r) => r.hits.map((h) => ({ ...h, name: r.name }))).sort((x, y) => y.area - x.area).slice(0, opt('liste', 40)).map((h) => `${h.name}: ${h.at}`).join('\n'));
const total = rows.reduce((n, r) => n + r.hits.length, 0); console.log(`\n${rows.length} Karten, ${total} Fälle`); process.exit(total ? 1 : 0);
