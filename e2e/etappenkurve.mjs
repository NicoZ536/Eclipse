/**
 * Fortschritt nach Kapitel 5 messen, ohne Bild: Helden entstehen in den Kapiteln (tests/meta.passage.ts) und spielen dann alle Etappen mit dem Laufbot (tests/meta.after.ts).
 * node e2e/etappenkurve.mjs <ordner> [--klassen …] [--helden 1,2] [--siege 2] [--von 1] [--bis 8] [--name lauf]
 * Der Stand nach Kapitel 5 liegt danach als <klasse>_<held>.json im Ordner und wird wiederverwendet. Je Lauf eine Zeile in <name>_<klasse>_<held>.jsonl. `--tabelle <dateien …>` fasst zusammen.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, mid = (l) => { const s = [...l].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : NaN; }, sum = (l) => l.reduce((x, y) => x + y, 0), avg = (l) => sum(l) / Math.max(1, l.length);
if (a[0] === '--tabelle') {
  const runs = a.slice(1).map((f) => ({ cls: f.match(/_([a-z]+)_\d+\.jsonl$/)?.[1] ?? f, l: readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((x) => JSON.parse(x)) })), CLS = { guardian: 'Wächter', arcanist: 'Arkanist', shade: 'Schattenläufer', soulcaller: 'Seelenrufer' };
  const row = (name, list) => { const L = list.filter((r) => r.length); if (!L.length) return; const all = L.flat(), f = (g) => mid(L.map(g)); console.log(`| ${name} | ${f((l) => l[0].level)} → ${f((l) => l.at(-1).to)} | ${f((l) => l[0].gear).toFixed(1)} → ${f((l) => l.at(-1).after ?? l.at(-1).gear).toFixed(1)} | ${f((l) => l[0].damage).toFixed(2)} / ${f((l) => l[0].toughness).toFixed(2)} | ${f((l) => l.length)} | ${avg(L.map((l) => sum(l.map((t) => t.minutes * 1.5 + 4)) / 60)).toFixed(1)} | ${avg(all.map((t) => t.minutes)).toFixed(1)} | ${Math.round(avg(all.filter((t) => t.win).map((t) => t.boss)))} | ${avg(all.map((t) => t.hurt)).toFixed(2)} | ${all.filter((t) => !t.win).length} von ${all.length} | ${(sum(all.map((t) => t.downs)) / all.length).toFixed(2)} | ${Math.round(avg(L.map((l) => sum(l.map((t) => t.income.gold ?? 0)))))} | ${Math.round(avg(L.map((l) => sum(l.map((t) => t.income.essence ?? 0)))))} | ${Math.round((sum(all.map((t) => t.better)) / sum(all.map((t) => t.finds))) * 100)} % | ${(sum(all.map((t) => t.wore)) / all.length).toFixed(1)} | ${avg(L.map((l) => sum(l.map((t) => t.lift)))).toFixed(0)} % | ${f((l) => l.at(-1).old)} |`); };
  console.log('| Etappe | Level | Gegenstandslevel | Schaden / Zähigkeit zum Gebiet | Läufe | Stunden | Botminuten je Lauf | Boss in s | Leben verloren je Minute | verloren | Stürze je Lauf | Gold | Essenz | Funde besser | neu getragen je Lauf | stärker durch Funde | alte Besondere getragen |\n|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (let s = 1; s <= 8; s++) { row(`**${s}**`, runs.map((r) => r.l.filter((t) => t.stage === s))); for (const k of Object.keys(CLS)) row(`${s} ${CLS[k]}`, runs.filter((r) => r.cls === k).map((r) => r.l.filter((t) => t.stage === s))); }
  const stuck = runs.flatMap((r) => r.l.filter((t) => t.stuck).map((t) => `${r.cls} ${t.stage} ${t.what} ${t.stuck}`)); console.log(`\nhängen geblieben: ${stuck.length ? '\n' + stuck.join('\n') : 'keiner'}`); process.exit(0);
}
const dir = a[0], name = opt('name', 'lauf'); mkdirSync(dir, { recursive: true }); process.env.VITE_ETAPPEN ??= 'alle';
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, logLevel: 'error', optimizeDeps: { noDiscovery: true } }), [{ usePace }, { passage }, { after }] = await Promise.all(['/src/data/pace.ts', '/tests/meta.passage.ts', '/tests/meta.after.ts'].map((f) => v.ssrLoadModule(f))); usePace(true);
for (const cls of opt('klassen', 'guardian,arcanist,shade,soulcaller').split(',')) for (const seed of opt('helden', '1').split(',').map(Number)) {
  const start = `${dir}/${cls}_${seed}.json`; if (!existsSync(start)) writeFileSync(start, JSON.stringify(passage({ cls, seed }).p));
  const out = `${dir}/${name}_${cls}_${seed}.jsonl`; writeFileSync(out, ''); after({ p: JSON.parse(readFileSync(start, 'utf8')), seed, wins: +opt('siege', 2), from: +opt('von', 1), upTo: +opt('bis', 8), onTrip: (t) => appendFileSync(out, JSON.stringify(t) + '\n') });
}
await v.close(); process.exit(0);
