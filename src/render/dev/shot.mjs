/**
 * Bilder der Umgebungs-Testszene ohne Echtzeit (jedes Bild wird gerechnet, nicht abgewartet):
 * node src/render/dev/shot.mjs <zielordner> [--region woods] [--real] [--quest woods_fog (mit --real: Abschnitt des Auftrags)] [--party] [--door mill] [--seed 7] [--q low|medium|high] [--size 1280x720] [--dpr 2] [--eval "js nach dem Laden"] <ansicht>...
 * Ansicht: name[:zoom[:yaw[:bilder]]] mit name = PropKind | g_<bodenart> | s_<randfüllung> | r<raum-id> und boss (mit --real) | "x,z"; name@2 = Held 2 m dahinter. Beispiel: tree_pine:0.7 s_cliff:1:0.8 g_path
 * --walk x0,z0,x1,z1,bilder: Held läuft die Strecke mit 5,5 m/s, danach je Bild eine Aufnahme (Bildfolge walk-00.png …)
 * --party: vier Helden, je Klasse einer; Kampf zu viert messen: --real --party --q medium --eval "__dev.partyLoad('crowd', { sec: 60 })" (auch 'boss')
 * --door <ort> (mit --real): Karte mit vereister Tür; Ansichten annex (Ort), door (davor), exit (Ausgang)
 * --quest ash_sled (mit --real): Karte eines Auftrags; Ansichten r0, r1 … nach der Reihenfolge der Räume im Grundriss
 * --js "code" je Ansicht nach dem Rechnen ausführen (z. B. "__dev.emit({...}); __dev.step(4)").
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); if (i < 0) return d; return a.splice(i, 2)[1]; }, flag = (n) => { const i = a.indexOf('--' + n); if (i < 0) return false; a.splice(i, 1); return true; };
const region = take('region', 'woods'), seed = take('seed', '7'), real = flag('real'), party = flag('party'), door = take('door', ''), quest = take('quest', ''), quality = take('q', 'high'), [width, height] = take('size', '1280x720').split('x').map(Number), dpr = +take('dpr', '1'), ev = take('eval', ''), js = take('js', ''), walk = take('walk', ''), out = a.shift(); mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: `node_modules/.vite-dev-${process.pid}`, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] }), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr }), errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text().slice(0, 1500)); });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=${seed}${real ? '&real' : ''}${party ? '&party' : ''}${door ? `&door=${door}` : ''}${quest ? `&quest=${quest}` : ''}&q=${quality}`, { timeout: 120000 }); let ok = true; await page.waitForFunction(() => window.__dev, null, { timeout: 120000 }).catch(() => (ok = false));
if (ok) { console.log('Aufbau ms:', Math.round(await page.evaluate(() => __dev.buildMs))); if (ev) console.log('eval:', JSON.stringify(await page.evaluate(ev)));
  if (walk) { const [x0, z0, x1, z1, n] = walk.split(',').map(Number), len = Math.hypot(x1 - x0, z1 - z0), per = Math.max(1, Math.round((len / 5.5) * 30 / n)); await page.evaluate(([x, z]) => __dev.look([x, z], 1, 0, 12), [x0, z0]);
    for (let i = 1; i <= n; i++) { await page.evaluate(([x0, z0, x1, z1, i, n, per]) => { for (let k = 1; k <= per; k++) { const t = (i - 1 + k / per) / n; __dev.go(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); __dev.step(1, 1 / 30); } }, [x0, z0, x1, z1, i, n, per]); await page.screenshot({ path: `${out}/walk-${String(i).padStart(2, '0')}.png` }); } }
  for (const v of a) { const [n, z = '1', y = '0', f = '12'] = v.split(':'), at = n.includes(',') ? n.split(',').map(Number) : n, perf = await page.evaluate(([q, zz, yy, ff]) => ({ ...__dev.look(q, zz, yy, ff) }), [at, +z, +y, +f]); if (js) await page.evaluate(js); const file = `${out}/${region}_${v.replace(/[:,@]/g, '-')}.png`; await page.evaluate(() => __dev.step(1)); await page.screenshot({ path: file }); console.log(file, `Drawcalls ${perf.drawCalls}, Dreiecke ${perf.triangles}`); } }
const uniq = [...new Set(errors)].filter((e) => !/GPU stall|GL Driver Message/.test(e)); console.log('Fehler:', uniq.length ? uniq.join('\n') : 'keine'); await browser.close(); await server.close(); (await import('node:fs')).rmSync(`node_modules/.vite-dev-${process.pid}`, { recursive: true, force: true }); process.exit(uniq.length ? 1 : 0);
