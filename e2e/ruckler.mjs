/**
 * Lange Aufgaben im echten Spiel: spielt als Touch-Spieler eine Expedition samt Lager, Fenstern, Boss und Heimkehr und ordnet jede Aufgabe über der Grenze ihrer Ursache zu.
 * node e2e/ruckler.mjs [--size 852x393] [--region woods] [--min 4] [--drossel 4] [--grenze 50] [--q medium] [--cls shade] [--bericht datei.json]
 * Zeichenaufrufe werden nur gezählt (spur.mjs), sonst misst man den Softwarerenderer. Zeiten sind gedrosselt; geteilt durch --drossel ergibt sich die Rechenzeit dieses Rechners.
 * Quellen: Aufgaben und Browserarbeit (Layout, Bereinigung) aus der Ablaufspur, Funktionen aus dem V8-Profil; beide laufen auf derselben Uhr. Aufgaben des Testtreibers zählen nicht.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { rmSync, writeFileSync } from 'node:fs';
import { spur } from '../src/render/dev/spur.mjs';
import { Thumbs, wait } from './solo/kit.mjs';
import { Quest, world } from './solo/play.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, [width, height] = opt('size', '852x393').split('x').map(Number), region = opt('region', 'woods'), mins = +opt('min', '4'), rate = +opt('drossel', '4'), limit = +opt('grenze', '50'), q = opt('q', 'medium'), cls = opt('cls', 'shade');
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(0); page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(spur, { draw: false }); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await page.waitForFunction(() => window.__app?.screen === 'title'); const cdp = await ctx.newCDPSession(page), all = [], legs = [];
await page.evaluate((q) => { const app = __app, r = app.render; app.updateSettings((s) => { s.quality = q; }); r.gov.frame = () => 'none'; r.resize(); const f = app.frame.bind(app); app.frame = (dt) => { __spur.frame++; __spur.label = app.screen + ' ' + (app.session?.state.run.phase ?? ''); f(dt); }; }, q);

const name = (n) => { const f = n.callFrame; return `${f.functionName || '(namenlos)'} ${f.url.split('/').pop().split('?')[0]}`.trim(); };
/** Ein Abschnitt: Spur und Profil laufen mit, danach Auswertung */
async function leg(title, fn) {
  const events = [], on = (e) => { for (const v of e.value) events.push(v); }; cdp.on('Tracing.dataCollected', on); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'disabled-by-default-v8.gc'] } }); await cdp.send('Profiler.start'); if (rate > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  let fault = ''; const t0 = Date.now(); try { await fn(); } catch (e) { fault = e.message.split('\n')[0]; } if (rate > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); const { profile } = await cdp.send('Profiler.stop'), end = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok)); await cdp.send('Tracing.end'); await end; cdp.off('Tracing.dataCollected', on);
  const main = events.find((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain')?.tid, mine = events.filter((e) => e.tid === main && e.ph === 'X'), tasks = mine.filter((e) => /RunTask|ThreadControllerImpl::RunTask/.test(e.name) && e.dur > limit * 1000), seen = [];
  const by = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id); const at = []; let t = profile.startTime; for (const d of profile.timeDeltas) at.push((t += d));
  for (const k of tasks.sort((x, y) => x.ts - y.ts)) {
    if (seen.some((s) => s.ts <= k.ts && s.ts + s.dur >= k.ts + k.dur)) continue; seen.push(k); const self = new Map(), inc = new Map(); let lo = 0, hi = at.length; while (lo < hi) { const m = (lo + hi) >> 1; if (at[m] < k.ts) lo = m + 1; else hi = m; }
    for (let i = lo; i < at.length && at[i] <= k.ts + k.dur; i++) { const d = (profile.timeDeltas[i + 1] ?? 0) / 1000, n = by.get(profile.samples[i]); self.set(name(n), (self.get(name(n)) ?? 0) + d); const u = new Set(); for (let j = n.id; j; j = up.get(j)) { const z = name(by.get(j)); if (!u.has(z)) { u.add(z); inc.set(z, (inc.get(z) ?? 0) + d); } } }
    const work = {}; for (const e of mine) if (e.ts >= k.ts && e.ts + e.dur <= k.ts + k.dur && /^(Layout|UpdateLayoutTree|PrePaint|Paint|Layerize|Commit|MinorGC|MajorGC|V8\.GC_MC|V8\.GC_SCAVENGER|v8\.compile|ParseHTML|Decode)/.test(e.name)) work[e.name] = (work[e.name] ?? 0) + e.dur / 1000;
    const top = (m, n, f = () => true) => [...m].filter(([z]) => f(z) && !/^\((idle|root)\)/.test(z)).sort((x, y) => y[1] - x[1]).slice(0, n).map(([z, v]) => `${z} ${v.toFixed(0)}`), ours = Math.max(0, ...[...inc].filter(([z]) => /App\.ts|main\.ts/.test(z)).map(([, v]) => v)), driver = !ours && Object.values(work).reduce((x, y) => x + y, 0) < k.dur / 2000;
    all.push({ leg: title, at: +((k.ts - profile.startTime) / 1e6).toFixed(2), ms: +(k.dur / 1000).toFixed(0), driver, work: Object.fromEntries(Object.entries(work).filter(([, v]) => v > 3).map(([n, v]) => [n, +v.toFixed(0)])), chain: top(inc, 22, (z) => /\.ts$/.test(z) && !/App\.ts|main\.ts/.test(z)), self: top(self, 7) });
  }
  const mineTasks = all.filter((x) => x.leg === title && !x.driver); legs.push([title, Math.round((Date.now() - t0) / 1000), mineTasks.length, fault]); console.log(`\n== ${title}: ${Math.round((Date.now() - t0) / 1000)} s, ${mineTasks.length} Aufgaben über ${limit} ms${fault ? ` (${fault})` : ''}`); for (const x of mineTasks) console.log(`   ${x.at} s: ${x.ms} ms (≈ ${(x.ms / rate).toFixed(0)}) ${JSON.stringify(x.work)}\n      ${x.chain.join(' < ')}\n      selbst: ${x.self.join(' · ')}`);
}
const t = await Thumbs.on(page), tapIf = async (s, txt) => { if (await t.find(s, txt)) await t.tap(s, txt, { ms: 6000 }).catch(() => {}); };
await leg('Lager betreten', async () => { await page.evaluate((c) => { const app = __app; app.createCharacter('Test', c); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; app.enterHub(); }, cls); await wait(8000); });
await leg('Lager: Fenster', async () => { for (const n of ['Inventar', 'Charakter', 'Karte', 'Menü']) { await t.tap('.layer-hud .hud-btn', n, { ms: 5000 }).catch(() => {}); await wait(1200); await tapIf('.window-head button', 'Schließen'); await wait(500); } });
await leg('Lager: Weg', async () => { for (const b of ['smithy', 'archive', 'market', 'portal']) { const at = await page.evaluate((b) => { const i = __app.session.state.interactables.find((x) => x.data.building === b); return { x: i.x, z: i.z }; }, b); await t.walk(at, { near: 2.2, ms: 40000 }); await wait(400); } });
await leg('Aufbruch', async () => { await page.evaluate((r) => { __app.startExpedition(r, 'wanderer'); }, region); await wait(8000); });
const quest = new Quest(t, (s) => console.log(`  · ${s}`));
for (let i = 0; i < mins; i++) { const stop = Date.now() + 60000; await leg(`Expedition ${i + 1}`, () => quest.run({ ms: 600000, stop: () => Date.now() > stop })); if ((await page.evaluate(() => __app.session?.state.run.phase ?? '')) !== 'active') break; }
await leg('Boss', async () => { await world(page, (app, s, w, me) => { const b = w.map.rooms.find((r) => r.type === 'boss'); if (!s.state.run.bossId) { me.x = me.px = b.x; me.z = me.pz = b.z + b.r * 0.6; } }); const stop = Date.now() + 90000; await quest.run({ ms: 300000, stop: () => Date.now() > stop }); });
await leg('Heimkehr', async () => { await world(page, (app, s, w) => { if (s.state.run.phase === 'active') w.endRun(true); }).catch(() => {}); await page.waitForFunction(() => __app.screen === 'result', null, { timeout: 60000 }); await wait(4000); await page.evaluate(() => __app.returnToHub()); await wait(6000); });
const late = await page.evaluate(() => { const m = {}; for (const e of __spur.list) { const k = `${e.kind} [${e.label}]`; (m[k] ??= { n: 0, kb: 0 }).n++; m[k].kb += Math.round((e.bytes ?? 0) / 1024); } return m; });
console.log('\n== Zusammen'); for (const l of legs) console.log(`   ${l.join(' | ')}`); console.log('Grafikschnittstelle:', JSON.stringify(late)); console.log('Fehler der Seite:', errors.length ? [...new Set(errors)].join(' | ') : 'keine'); if (opt('bericht', '')) writeFileSync(opt('bericht', ''), JSON.stringify(all));
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(all.some((x) => !x.driver) ? 1 : 0);
