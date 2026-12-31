/**
 * Zeichenzustände: Was muss Safari auf dem iPhone nach dem Ladebild noch bauen? Zählt jede Verbindung aus Programm, Netzaufbau, Mischart und Bildziel und führt den begrenzten Vorrat von ANGLE mit (solo/zustaende.mjs).
 *   node e2e/zustaende.mjs [--weg gebiet|anfang] [--ort woods] [--verlust] [--film k_woods] [--fenster] [--q medium] [--liste] [--json datei]
 * --weg gebiet: Zuflucht, dann Aufbruch ins Gebiet. --weg anfang: neues Spiel wie beim ersten Start, Anfangsfilm (übersprungen), dann die erste Mission im Wald.
 * --verlust: nach der Ankunft gibt die Seite den Grafikkontext ab und holt ihn zurück, wie iOS bei Speichernot. --film: danach läuft dieser Film und es geht zurück ins Spiel. --fenster: dazwischen jedes Fenster einmal.
 * Danach zeigen alle Gegner, der Boss und alle Klassen, was sie können (solo/alles.mjs). --liste: jeder Zustand mit Netz, der zuletzt am längsten Unbenutzte zuerst.
 * Endet mit 1, wenn nach dem Ladebild etwas neu entsteht. Zeichenaufrufe werden gezählt, nicht ausgeführt.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
import { rmSync, writeFileSync } from 'node:fs';
import { allesZeigen } from './solo/alles.mjs';
import { probe } from './solo/zaehler.mjs';
import { zustaende } from './solo/zustaende.mjs';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, has = (n) => a.includes('--' + n), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const place = opt('ort', 'woods'), way = opt('weg', 'gebiet'), root = opt('baum', process.cwd()), cacheDir = `node_modules/.vite-zustaende-${process.pid}`, server = await createServer({ root, configFile: false, optimizeDeps: { entries: ['index.html'] }, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-compositing'] }), page = await (await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true })).newPage(), errors = []; page.setDefaultTimeout(120000);
page.on('pageerror', (e) => { errors.push(e.message); console.log('Fehler', e.message); }); const ev = (f, x) => page.evaluate(f, x), until = (f, x) => page.waitForFunction(f, x, { polling: 100 });
const PANELS = ['inventory', 'character', 'map', 'smithy', 'archive', 'sanctuary', 'market', 'training', 'board', 'portal', 'pause', 'settings', 'guide', 'friends'];
/** nach dem Ladebild gebaut */ const late = [];
/** Was seit dem letzten Aufruf geschah */
let from = 0; const news = async (title) => { const r = await ev((from) => { const S = window.__dauer, v = S.lager, r = { fresh: S.zustand.slice(from), size: v.groesse, most: v.hoechstens, swept: v.geraeumt.splice(0), again: v.neu.splice(0), next: S.zustand.length, used: v.gebraucht() }; v.hoechstens = v.groesse; return r; }, from); from = r.next;
  const line = (x) => `\n      ${x.name} [${x.wer}]${x.to?.startsWith('ohne') ? ' Schatten' : ''}${x.neu ? ` · ${x.neu}` : ''}`; console.log(`${title}: erstmals ${r.fresh.length}, wieder gebaut ${r.again.length}, geräumt ${r.swept.length}×, Vorrat ${r.size} (höchstens ${r.most} von 96), gebraucht ${r.used}${r.fresh.length ? ` · ${Object.entries(Object.groupBy(r.fresh, (x) => x.wo)).map(([k, l]) => `${k}: ${l.length} (${(l[0].t / 1000).toFixed(1)} bis ${(l.at(-1).t / 1000).toFixed(1)} s)`).join(', ')}` : ''}`); const open = r.fresh.filter((x) => x.wo === 'game'); if (/Ankunft|Zuflucht/.test(title) && open.length) { console.log(`  nach dem Aufblenden: ${open.map(line).join('')}`); if (title === 'Ankunft') late.push(...open.map(line)); } return { ...r, list: [...r.fresh, ...r.again].map(line) }; };
const arrived = () => until(() => window.__app.screen === 'game' && !!window.__app.session && !window.__app.curtain?.up && !window.__app.loader.busy), settled = async () => { await until(() => { const s = window.__app.render.stage; return !s.queue && !s.uploads.list.length; }); await wait(800); };
try {
  await page.addInitScript(probe); await page.addInitScript(zustaende); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug`); await until(() => window.__app?.screen === 'title'); await page.mouse.click(5, 5); await ev((q) => { const app = window.__app; app.updateSettings((s) => { s.quality = q; }); app.render.gov.frame = () => 'none'; app.render.pace = () => 1 / 60; }, opt('q', 'medium')); await wait(1500); await news('Titel');
  if (way === 'anfang') {
    await ev(() => { window.__app.createCharacter('Nyxa', 'shade'); window.__app.setOut(); }); await until(() => window.__app.prolog?.filming && window.__app.screen === 'film'); await wait(12000); await news('Anfangsfilm'); await page.keyboard.down('Space'); await until(() => !window.__app.prolog.filming); await page.keyboard.up('Space'); await arrived();
  } else {
    await ev((r) => { const app = window.__app; app.createCharacter('Nyxa', 'shade'); const p = app.profile; p.story.flags.prolog_done = p.story.flags.film_seen = 1; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; if (!p.story.unlockedRegions.includes(r)) p.story.unlockedRegions.push(r); p.characters[0].level = 16; app.enterHub(); }, place); await arrived(); await settled(); await news('Zuflucht');
    if (has('fenster')) { for (const p of PANELS) { await ev((p) => window.__app.emit('panel', p), p); await wait(260); await page.keyboard.press('Escape'); await wait(200); await ev(() => document.querySelector('.window-head button[aria-label="Schließen"]')?.click()); await wait(100); } late.push(...(await news('Fenster')).list); }
    await ev((r) => { const x = window.__app.startExpedition(r, 'veteran'); if (!x.ok) window.__app.startExpedition(r, 'wanderer'); }, place); await arrived();
  }
  await settled(); await news('Ankunft');
  const film = opt('film', ''); if (film) { await ev((id) => { const p = window.__app.prolog; p.interlude(id, p.cast); }, film); await wait(6000); await news(`Film ${film}`); await ev(() => { window.__app.prolog.stop(); if (window.__app.screen === 'film') window.__app.turn('game'); }); await ev(async () => { for (let i = 0; i < 20; i++) await new Promise((ok) => requestAnimationFrame(ok)); while (window.__app.render.mend) await new Promise((ok) => requestAnimationFrame(ok)); }); await wait(800); await news('zurück im Spiel, Vorrat aufgefrischt'); }
  if (has('verlust')) {
    await ev(async () => { const c = window.__app.render.gl.getContext(), x = c.getExtension('WEBGL_lose_context'); c.canvas.addEventListener('webglcontextrestored', () => window.__dauer.lager.leeren(), { once: true, capture: true }); x.loseContext(); await new Promise((r) => setTimeout(r, 300)); x.restoreContext(); }); await until(() => !window.__app.render.lost && !window.__app.system.lost); await wait(600); await page.keyboard.press('Escape'); await until(() => !window.__app.paused && !window.__app.render.covered); const rest = await ev(async () => { const r = window.__app.render; let n = 0; while (r.mend) { n++; await new Promise((ok) => requestAnimationFrame(ok)); } return n; }); console.log(`  Rest im laufenden Spiel nachgeholt: ${rest} Bilder`); await wait(800); await news('Kontext zurück');
  }
  console.log('  Lage', JSON.stringify(await ev(() => { const { app = window.__app } = {}; return { screen: app.screen, paused: app.paused, held: app.held, lost: app.system.lost, covered: app.render.covered, calls: app.render.perf.drawCalls }; }))); const n = await ev(allesZeigen), r = await news(`Alles gezeigt (${n} Angriffe)`); late.push(...r.list); if (late.length) console.log(`  nach dem Ladebild gebaut: ${late.length}${[...new Set(late)].join('')}`);
  const all = await ev(() => window.__dauer.lager.liste()); if (has('liste')) for (const x of all) console.log(`${x.name.slice(0, 60)} | ${x.wer} | ${x.mix} | ${x.to} | ${x.net}`); if (opt('json', '')) writeFileSync(opt('json', ''), JSON.stringify(all, null, 1));
} catch (e) { errors.push(String(e.stack)); console.log(e.stack); }
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(errors.length || late.length ? 1 : 0);
