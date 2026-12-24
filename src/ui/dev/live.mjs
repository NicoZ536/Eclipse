/**
 * Entwicklerwerkzeug: Bilder und Abläufe gegen den echten Dienst, bedient wie auf dem Telefon. Die Seite kommt aus dem Quellstand, Änderungen an src/ sind sofort dabei.
 *
 *   node src/ui/dev/live.mjs <ordner> <ablauf,ablauf|alle> [größe,größe] [--fertig]     Größen wie shots.mjs, ohne Angabe ip (852x393); se = 667x375
 *   node src/ui/dev/live.mjs --bauen                                                    Dienst für alle nach dist-server und dist-e2e bauen
 *
 * Abläufe sind die Dateien in live/ (konto, freunde, lauf) oder ein Pfad auf eine eigene .mjs-Datei. `--fertig`: vorhandenen Dienst benutzen, nie bauen.
 * Ohne es baut ein Lauf nur, wenn server/ oder die Simulation neuer sind als der Bau, und dann allein für sich.
 * WORLD=1 zeichnet für jede Aufnahme die Welt mit, WORLD=expedition,sieg nur für die genannten (mit vier Geräten dauert der Lauf dann mehrere Minuten) · SCALE=0.85|1.3 Schriftgröße · SAFE=0 ohne sichere Ränder · QUALITY, DPR, REDUCED=1 · GEDULD=3 dreifache Wartezeiten auf belegtem Rechner · LIMIT Sekunden je Ablauf (240, mit WORLD 900)
 * Mehrere Läufe zugleich stören sich nicht; nur der Bilderordner darf nicht derselbe sein.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SIZES } from './scenes.mjs';
import { ROOT, buildShared, openBench, openStage, serviceState } from './live/kit.mjs';

const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--'))), [folder, want, sizeList = 'ip'] = args.filter((a) => !a.startsWith('--')), here = join(import.meta.dirname, 'live');
const known = readdirSync(here).filter((f) => f.endsWith('.mjs') && f !== 'kit.mjs').map((f) => f.slice(0, -4)).sort();
const stop = (text) => { console.error(text); process.exit(2); };
if (flags.has('--bauen')) { await buildShared(); console.log('Dienst gebaut:', serviceState()); if (!folder) process.exit(0); }
if (!folder || !want) stop(`node src/ui/dev/live.mjs <ordner> <ablauf,ablauf|alle> [größe,größe] [--fertig]\nAbläufe: ${known.join(', ')}\nGrößen: ${Object.keys(SIZES).join(', ')}`);
const flows = [], sizes = sizeList.split(','); for (const s of sizes) if (!SIZES[s]) stop(`Größe „${s}“ gibt es nicht: ${Object.keys(SIZES).join(', ')}`);
for (const w of want === 'alle' ? known : want.split(',')) { const file = w.endsWith('.mjs') ? resolve(w) : join(here, `${w}.mjs`); if (!existsSync(file) || w === 'kit') stop(`Ablauf „${w}“ gibt es nicht: ${known.join(', ')}`); flows.push([w.split('/').at(-1).replace(/\.mjs$/, ''), (await import(pathToFileURL(file).href)).default]); }

let bench = null; const dir = resolve(folder), lock = join(dir, '.live'), alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } }; mkdirSync(dir, { recursive: true });
if (existsSync(lock) && alive(+readFileSync(lock, 'utf8'))) stop(`In ${dir} arbeitet gerade ein anderer Lauf. Nimm einen eigenen Ordner.`); writeFileSync(lock, String(process.pid)); process.on('exit', () => { rmSync(lock, { force: true }); if (bench) rmSync(bench.top, { recursive: true, force: true, maxRetries: 3 }); }); // auch wenn Vite oder Playwright ein Signal zuerst beantworten

const from = Date.now(), secs = (t) => `${((Date.now() - t) / 1000).toFixed(1)} s`, limit = +(process.env.LIMIT ?? (process.env.WORLD ? 900 : 240)); let bad = 0, ending = false;
const quit = async (code) => { if (ending) return; ending = true; setTimeout(() => process.exit(code), 8000).unref(); await bench?.close(); process.exit(code); };
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => void quit(130));
try { bench = await openBench({ ready: flags.has('--fertig') }); } catch (e) { console.error(e); process.exit(1); } console.log(`Werkbank steht (${secs(from)}): ${bench.url}`);
for (const size of sizes) for (const [flow, run] of flows) {
  const t0 = Date.now(), notes = new Set(); let stage = null, timer, last = 'Start';
  try {
    stage = await openStage(bench, { flow, size, dir, note: (t) => { if (!notes.has(t)) { notes.add(t); console.log('  Mangel', t); } } });
    /** Schritt melden; der letzte steht bei einem Fehlschlag dabei */ stage.ok = (text) => { last = text; console.log(`  ✓ ${text} (${secs(t0)})`); };
    /** Etwas stimmt nicht, der Ablauf geht trotzdem weiter */ stage.flaw = (text) => { const t = `${flow} ${size} · ${text}`; if (!notes.has(t)) { notes.add(t); console.log('  Mangel', t); } };
    await Promise.race([run(stage), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`Zeitlimit ${limit} s`)), limit * 1000); })]);
    if (stage.errors.length) throw new Error(`Fehler in der Seite: ${[...new Set(stage.errors)].slice(0, 4).join(' | ')}`); console.log(`${flow} ${size} bestanden, ${notes.size} Mängel (${secs(t0)})`);
  } catch (e) { bad++; console.log(`✗ ${flow} ${size} nach „${last}“ (${secs(t0)}): ${e.message}`); if (stage?.errors.length) console.log('  Seite:', [...new Set(stage.errors)].slice(0, 4).join(' | ')); await stage?.report().catch(() => {}); } finally { clearTimeout(timer); await stage?.close(); }
}
console.log(`${dir} · ${secs(from)}`); await quit(bad ? 1 : 0);
