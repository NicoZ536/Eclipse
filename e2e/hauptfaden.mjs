/**
 * Arbeit des Hauptfadens in WebKit (JavaScriptCore) und Chromium (V8): derselbe Ablauf, Bild für Bild mit festem Startwert und fester Schrittweite, am gebauten Spiel. Zeichenaufrufe sind stillgelegt, denn hier zeichnet der Prozessor.
 *
 *   npx vite build --minify false --outDir <bau>        (Namen bleiben lesbar)
 *   node e2e/hauptfaden.mjs <bau> [andererBau …] [--kern webkit|chromium] [--szene hub,wald,lauf,gefecht,boss,film] [--bilder 900] [--warm 600] [--stumm zeichnen|alles] [--dichte 1] [--profil ordner] [--json datei] [--protokoll datei] [--zugriffe]
 *
 * Mehrere Bauten laufen nebeneinander in eigenen Fenstern und wechseln sich alle 15 Bilder ab; `A B A B` misst jeden doppelt und zeigt damit die Streuung, `A A` einen Stand gegen sich selbst.
 * Teile: sim (Spielkern), figuren, effekte, umgebung, bild (übrige Szene), zeichnen (Three.js samt Aufrufen), anzeige (Oberfläche), ton, rest; danach stil: Stil und Anordnung, durch eine Abfrage erzwungen. Malen und Zusammensetzen fehlen.
 * `--stumm alles` lässt auch Werte, Bindungen und Übertragungen aus: Der Unterschied zu `zeichnen` ist der Preis der Aufrufe selbst (auf dem iPhone gehen sie an einen anderen Prozess, hier nicht).
 * WebKit rundet die Uhr auf 1 ms, mit abgeschotteter Seite (COOP/COEP, sendet der Server hier) auf 0,02 ms. `faden` ist die Prozessorzeit des Hauptfadens nach dem Kernel, `nebenan` die der Übersetzer und der Müllabfuhr.
 * `--protokoll`: Meldungen von JavaScriptCore aus den gemessenen Bildern, dazu etwa JSC_reportDFGCompileTimes=1 (welche Funktion wird immer wieder neu übersetzt?) oder JSC_logGC=1 (Müllabfuhr) setzen.
 * `--zugriffe`: statt Zeiten die Schreibzugriffe der Oberfläche je Bild und die Lesezugriffe, die mitten im Bild Stil oder Umbruch erzwingen.
 * `--profil`: Stichprobenmesser von JavaScriptCore, Auswertung mit e2e/hauptfaden-profil.mjs. Die Zeiten sind dann nicht vergleichbar.
 */
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'; import { join, resolve } from 'node:path';
import { closeStage, openStage, PAGE as PAGES, processes } from './hauptfaden/buehne.mjs'; import { probe } from './hauptfaden/zugriffe.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const CORE = take('kern', 'webkit'), SCENES = take('szene', 'gefecht').split(','), FRAMES = +take('bilder', 900), WARM = +take('warm', 600), MUTE = take('stumm', 'zeichnen'), SCALE = +take('dichte', 1), PROFILE = take('profil', ''), JSON_OUT = take('json', ''), LOG = take('protokoll', ''), ACCESS = args.includes('--zugriffe') && !!args.splice(args.indexOf('--zugriffe'), 1), builds = args.map((p) => resolve(p)); if (!builds.length) builds.push(resolve('dist'));
const BLOCK = 15, sum = (l) => l.reduce((a, b) => a + b, 0), q = (l, p) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; }, f = (v, n = 2) => (v ?? 0).toFixed(n);

/** Prozessorzeit (ms) der Fäden: der Hauptfaden des Seitenprozesses und alles daneben */
const threads = (pid) => { const o = { faden: 0, nebenan: 0 }; try { for (const t of readdirSync(`/proc/${pid}/task`)) { const v = +readFileSync(`/proc/${pid}/task/${t}/schedstat`, 'utf8').split(' ')[0] / 1e6, name = readFileSync(`/proc/${pid}/task/${t}/comm`, 'utf8'); if (+t === pid) o.faden += v; else if (/JIT|Heap|Compiler|ThreadPool|GC/i.test(name)) o.nebenan += v; } } catch { /* beendet */ } return o; };
const all = {}, PAGE = PAGES[CORE];
for (const scene of SCENES) {
  const pages = await Promise.all(builds.map((root, k) => openStage(root, scene, k, { core: CORE, profile: PROFILE, mute: MUTE, scale: SCALE })));
  try {
    for (const b of pages) { Object.assign(b, { ms: [], stil: [], teile: {}, cpu: { faden: 0, nebenan: 0 } }); if (b.pid.length !== 1 || builds.length > 1) { /* Seitenprozess finden: der, der beim Rechnen Zeit verbraucht */ const c = processes(PAGE), a = c.map((p) => threads(p).faden); await b.run('const t = Date.now(); while (Date.now() - t < 300);'); const d = c.map((p, i) => threads(p).faden - a[i]); b.pid = [c[d.indexOf(Math.max(...d))]]; } }
    const early = await Promise.all(pages.map((b) => b.run('return __haupt.run(args[0])', WARM))); for (const b of pages) await b.run('__haupt.parts()'); for (const b of pages) await b.run('return __haupt.run(120)');
    if (ACCESS) { for (const [i, b] of pages.entries()) { await b.run(`(${probe})()`); await b.run('return __haupt.run(args[0])', FRAMES); const r = await b.run('return __zugriffe.report()'), rows = (l, n) => l.sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => `  ${f(v / r.frames, 3).padStart(8)}  ${k}`).join('\n'), all = (l) => f(l.reduce((s, x) => s + x[1], 0) / r.frames); console.log(`== ${scene} (${CORE}) ${builds[i]}\nGeschrieben je Bild: ${all(r.writes)}\n${rows(r.writes, 40)}\nErzwungen je Bild (gelesen nach Schreiben): ${all(r.forced)}\n${rows(r.forced, 25)}\nGelesen ohne neue Arbeit: ${all(r.clean)}\n${rows(r.clean, 12)}`); } continue; }
    if (PROFILE) { mkdirSync(PROFILE, { recursive: true }); for (const b of pages) await b.run('__enableSamplingProfiler()'); }
    const said = pages.map((b) => b.log?.().length ?? 0); for (let k = 0; k < FRAMES / BLOCK; k++) for (const b of k % 2 ? [...pages].reverse() : pages) { const t0 = threads(b.pid[0]), r = await b.run('return __haupt.run(args[0])', BLOCK), t1 = threads(b.pid[0]); b.ms.push(...r.ms); b.stil.push(...r.stil); for (const p in r.teile) b.teile[p] = (b.teile[p] ?? 0) + r.teile[p]; for (const p in b.cpu) b.cpu[p] += t1[p] - t0[p]; Object.assign(b, { hash: r.hash, akteure: r.akteure, film: r.film }); }
    if (LOG && CORE === 'webkit') writeFileSync(LOG, pages.map((b, i) => `### ${scene} ${builds[i]}\n${b.log().slice(said[i])}`).join('\n'), { flag: 'a' });
    if (PROFILE) for (const [i, b] of pages.entries()) { const old = new Set(readdirSync(PROFILE)); await b.run('__dumpAndClearSamplingProfilerSamples()'); const n = readdirSync(PROFILE).find((x) => !old.has(x)); if (n) renameSync(join(PROFILE, n), join(PROFILE, `${scene}-${i}.json`)); }
    const out = pages.map((b, i) => ({ bau: builds[i].split('/').pop(), mittel: sum(b.ms) / FRAMES, mitte: q(b.ms, 0.5), p95: q(b.ms, 0.95), p99: q(b.ms, 0.99), max: q(b.ms, 1), stil: sum(b.stil) / FRAMES, faden: b.cpu.faden / FRAMES, nebenan: b.cpu.nebenan / FRAMES, anfang: { mittel: sum(early[i].ms) / WARM, p99: q(early[i].ms, 0.99), max: q(early[i].ms, 1), ueber8: early[i].ms.filter((v) => v > 8).length }, teile: Object.fromEntries(Object.entries(b.teile).map(([k, v]) => [k, v / FRAMES]).sort((x, y) => y[1] - x[1])), hash: b.hash, akteure: b.akteure }));
    all[scene] = out; console.log(`== ${scene} (${CORE}, stumm: ${MUTE})`); for (const [i, o] of out.entries()) console.log(`${o.bau.padEnd(10)} Mittel ${f(o.mittel)} Mitte ${f(o.mitte)} p95 ${f(o.p95)} p99 ${f(o.p99)} max ${f(o.max)} | stil ${f(o.stil)} | faden ${f(o.faden)} nebenan ${f(o.nebenan)} | Anfang ${f(o.anfang.mittel)} p99 ${f(o.anfang.p99)} max ${f(o.anfang.max)} >8: ${o.anfang.ueber8} | Welt ${f(o.hash, 1)} (${o.akteure})${pages[i].film ? ` Film ${f(pages[i].film, 1)} s` : ''}\n           ${Object.entries(o.teile).map(([k, v]) => `${k} ${f(v)}`).join('  ')}`);
    const errors = await Promise.all(pages.map((b) => b.run('return [...new Set(__err)].slice(0, 4)'))); if (errors.flat().length) console.log('Seitenfehler', JSON.stringify(errors));
  } finally { for (const b of pages) { await b.end(); b.server.close(); } }
}
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(all, null, 1)); await closeStage(); process.exit(0);
