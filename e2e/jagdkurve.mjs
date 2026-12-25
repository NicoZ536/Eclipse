/**
 * Das Kapitel „Das Jagdbrett“ mit erspielten Helden messen, ohne Bild: Ein Held entsteht in den Kapiteln, spielt Frostkrone und Türen und danach alle Jagden mit dem Laufbot (tests/meta.after.ts).
 * VITE_ETAPPEN=3 node e2e/jagdkurve.mjs <ordner> [--klassen guardian,shade] [--held 1] [--neu]  — der Stand vor dem Kapitel liegt danach als <klasse>_<held>_vor3.json im Ordner und wird wiederverwendet.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0]; mkdirSync(dir, { recursive: true }); process.env.VITE_ETAPPEN ??= '3';
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, logLevel: 'error', optimizeDeps: { noDiscovery: true } }), [{ usePace }, { passage }, { after }] = await Promise.all(['/src/data/pace.ts', '/tests/meta.passage.ts', '/tests/meta.after.ts'].map((f) => v.ssrLoadModule(f))); usePace(true);
for (const cls of opt('klassen', 'guardian,arcanist,shade,soulcaller').split(',')) {
  const seed = Number(opt('held', 1)), file = `${dir}/${cls}_${seed}_vor3.json`; if (!existsSync(file) || a.includes('--neu')) { const p = passage({ cls, seed }).p; after({ p, seed, wins: 1, upTo: 2 }); writeFileSync(file, JSON.stringify(p)); }
  const l = []; after({ p: JSON.parse(readFileSync(file, 'utf8')), seed, wins: 1, from: 3, upTo: 3, onTrip: (t) => { l.push(t); console.log(`${cls.padEnd(10)} ${t.what.padEnd(34)} ${t.win ? 'ja  ' : 'NEIN'} ${t.minutes.toFixed(1).padStart(5)} min  Hauptmann ${String(Math.round(t.guard)).padStart(3)} s  Leben/min ${t.hurt.toFixed(2)}  Stürze ${t.downs}  Level ${t.from.toFixed(1)} → ${t.done.toFixed(1)} ${t.stuck}`); } });
  const m = l.reduce((n, t) => n + t.minutes, 0); console.log(`${cls}: ${l.length} Läufe, ${l.filter((t) => !t.win).length} verloren, Bot ${(m / l.length).toFixed(1)} min je Lauf, für einen Menschen etwa ${((m * 1.5 + l.length * 4) / 60).toFixed(1)} Stunden`);
}
await v.close(); process.exit(0);
