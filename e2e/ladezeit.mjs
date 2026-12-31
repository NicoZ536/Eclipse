/**
 * Laden in WebKit (oder Chromium) am gebauten Spiel: Zeit bis zum Titel, in die Zuflucht und in einen Auftrag, dazu die längsten Stillstände des Hauptfadens und ob die Helfer (Karten, Requisiten) arbeiten. Zeichenaufrufe sind stillgelegt, Schattierer werden wirklich übersetzt.
 *   node e2e/ladezeit.mjs <bau> [andererBau …] [--kern webkit|chromium] [--laeufe 3] [--titel 1] [--rast 3] [--profil ordner]      (Sekunden am Titel und am Feuer, bevor es weitergeht)
 * `--profil`: Stichproben von JavaScriptCore je Weg, Auswertung mit hauptfaden-profil.mjs --alles.
 * Die Fassungen wechseln sich ab, jeder Lauf ist eine frische Seite ohne Zwischenspeicher. Angegeben: Mitte (kleinster bis größter Wert). Stillstand: Lücke zwischen zwei Weckrufen.
 */
import { mkdirSync, readdirSync, renameSync } from 'node:fs'; import { join, resolve } from 'node:path'; import { chromium } from './browser.mjs'; import { webkit } from './webkit.mjs'; import { serve } from './hauptfaden/seite.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, CORE = take('kern', 'webkit'), RUNS = +take('laeufe', 3), TITLE = +take('titel', 1), REST = +take('rast', 3), PROFILE = take('profil', ''), builds = args.length ? args.map((p) => resolve(p)) : [resolve('dist')];
if (PROFILE) { mkdirSync(PROFILE, { recursive: true }); Object.assign(process.env, { JSC_exposeProfilersOnGlobalObject: '1', JSC_samplingProfilerPath: resolve(PROFILE), JSC_sampleInterval: '500', TMPDIR: resolve(PROFILE) }); }
const watch = () => {
  const L = (window.__laden = { gaps: [], helper: [] }); let last = performance.now(); (function beat() { const t = performance.now(); if (t - last > 30) L.gaps.push([Math.round(last), Math.round(t - last)]); last = t; setTimeout(beat, 1); })();
  const Own = window.Worker; window.Worker = class extends Own { constructor(u, o) { super(u, o); const n = /\/([\w.]+?)(?:\.worker)?-[\w-]{8}\.js/.exec(String(u))?.[1] ?? 'helfer', e = { n, da: 0, fehler: '' }; L.helper.push(e); this.addEventListener('message', () => { e.da++; }); this.addEventListener('error', (x) => { e.fehler = x.message || 'Fehler'; }); } };
};
const chrome = CORE === 'chromium' ? await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }) : null, wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function page() {
  if (!chrome) return webkit({ port: 4480 + Math.floor(Math.random() * 480), width: 852, height: 393 });
  const c = await chrome.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(120000); return { go: (u) => p.goto(u), run: (code, ...a) => p.evaluate(([code, a]) => new Function('args', `return (async (...args) => { ${code} })(...args)`)(a), [code, a]), end: () => c.close() };
}
/** Wartet in der Seite selbst und nennt den Augenblick */ const when = (b, code) => b.run(`for (let i = 0; i < 20000; i++) { try { if (${code}) return performance.now(); } catch { /* noch nicht da */ } await new Promise((ok) => setTimeout(ok, 3)); } throw new Error('wartet vergeblich: ' + args[0] + ' ' + __err.join());`, code);
const IN = `__app.screen === 'game' && !__app.curtain?.up && !__app.loader.busy && (__app.session?.state.run.phase === 'hub') === `;
async function one(root) {
  const s = await serve(root, `(${watch})();`), b = await page(), o = {}, worst = async (from, to) => { const g = (await b.run('return __laden.gaps')).filter(([t, d]) => t + d > from && t < to).map((x) => x[1]); return { laengste: Math.max(0, ...g), still: g.reduce((x, d) => x + (d > 50 ? d - 50 : 0), 0) }; };
  try {
    await b.go(`http://127.0.0.1:${s.address().port}/?debug`); const t = await when(b, `window.__app?.screen === 'title'`); o.titel = { ms: t, ...(await worst(0, t)) }; await wait(TITLE * 1000);
    for (const [name, go, hub] of [['zuflucht', `__app.updateSettings((s) => { s.quality = 'medium'; }); __app.createCharacter('Torvald', 'guardian'); __app.profile.story.unlockedRegions = ['woods', 'valtheris']; __app.enterHub();`, true], ['wald', `__app.begin('woods', 'wanderer');`, false]]) { if (PROFILE) await b.run('__enableSamplingProfiler()'); const from = await b.run(`const t = performance.now(); ${go} return t`), to = await when(b, IN + hub); o[name] = { ms: to - from, ...(await worst(from, to)) }; if (PROFILE) { const old = new Set(readdirSync(PROFILE)); await b.run('__dumpAndClearSamplingProfilerSamples(); __disableSamplingProfiler()'); const n = readdirSync(PROFILE).find((x) => !old.has(x)); if (n) renameSync(join(PROFILE, n), join(PROFILE, `${root.split('/').pop()}-${name}.json`)); } if (hub) await wait(REST * 1000); }
    o.helfer = await b.run('return __laden.helper'); o.fehler = await b.run('return __err');
  } finally { await b.end(); s.close(); } return o;
}
const all = builds.map(() => []); for (let k = 0; k < RUNS; k++) for (let i = 0; i < builds.length; i++) { const at = k % 2 ? builds.length - 1 - i : i; all[at].push(await one(builds[at])); }
const span = (l) => { const s = l.map(Math.round).sort((a, b) => a - b); return `${s[s.length >> 1]} (${s[0]}–${s.at(-1)})`; };
for (const [i, l] of all.entries()) { console.log(`${builds[i].split('/').pop()} (${CORE}, ${RUNS} Läufe)`); for (const n of ['titel', 'zuflucht', 'wald']) console.log(`  ${n.padEnd(9)} ${span(l.map((o) => o[n].ms)).padEnd(20)} ms, längster Stillstand ${span(l.map((o) => o[n].laengste))}, über 50 ms hinaus zusammen ${span(l.map((o) => o[n].still))}`); console.log(`  Helfer: ${[...new Set(l.flatMap((o) => o.helfer.map((h) => `${h.n} ${h.fehler ? 'AUSGEFALLEN: ' + h.fehler : h.da ? 'arbeitet' : 'ohne Antwort'}`)))].join('; ')}`); const e = [...new Set(l.flatMap((o) => o.fehler))]; if (e.length) console.log('  Seitenfehler', e.join(' | ').slice(0, 300)); }
await chrome?.close(); process.exit(0);
