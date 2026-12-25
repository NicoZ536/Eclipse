/**
 * Sieht man die Detailstufen? Zeichnet jede Szene am selben Standort und im selben Augenblick in voller Feinheit und so, wie das Spiel sie wählt, und vergleicht Punkt für Punkt.
 * node src/render/dev/stufen.mjs <ordner> [--region woods] [--geraet handy|quer|pc] [--q medium|high] [--orte r1,r3,boss] [--zoom 0.7,1,1.4] [--kater] [--beute] [--fahrt] [--raster mitte,fern,grenze,grenze] [--bilder] [--ohne-figuren]
 * Gezählt wird, was um mehr als `TON` (Stufen von 255) abweicht, und davon, was auch einen Bildpunkt (des Bildschirms) weiter kein Gegenstück hat: nur das könnte man sehen.
 * `wechsel`: derselbe Vergleich gegen dieselbe Form mit der feinsten Dreiecksliste, also genau das, was beim Umschalten springt.
 * `--fahrt`: acht Folgebilder einer Zoomfahrt (1,3 bis 1); ändert sich von Bild zu Bild mit Stufen mehr als in voller Feinheit, springt etwas.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { asPhone, VIEWS } from './geraet.mjs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = (n) => { const i = a.indexOf('--' + n); if (i >= 0) a.splice(i, 1); return i >= 0; };
const region = take('region', 'woods'), device = take('geraet', 'handy'), size = VIEWS[device], q = take('q', size.q), places = take('orte', ''), zooms = take('zoom', '0.7,1,1.4').split(',').map(Number), raster = take('raster', ''), drive = flag('fahrt'), loot = flag('beute'), cats = flag('kater'), pictures = flag('bilder'), figures = !flag('ohne-figuren'), out = a[0]; if (out) mkdirSync(out, { recursive: true });
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen(); let bad = 0;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: size.dpr }); page.setDefaultTimeout(0);
page.on('pageerror', (e) => { bad++; console.log('Fehler', e.message); }); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) { bad++; console.log('Fehler', m.text().slice(0, 600)); } }); if (device !== 'pc') await asPhone(page);
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&q=${q}${raster ? `&raster=${raster}` : ''}`); await page.waitForFunction(() => window.__dev);
await page.evaluate((figures) => {
  const TON = 40, cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }), game = document.getElementById('game'), D = window.__dev;
  // Der Weg zur Szene wird nur gerechnet, nicht gezeichnet
  window.__dry = (fn) => { const { post } = D.render; post.render = () => {}; try { fn(); } finally { delete post.render; } };
  // Uhr angehalten: Nur die Feinheit unterscheidet die Bilder. Zwei Bilder, damit Figuren ihr Netz gewechselt haben
  const shot = (mode) => { D.stages(mode, figures); /* Figuren wechseln dabei sofort statt überzublenden */ D.figure.blend.time = 1e-9; D.step(3, 1e-6); cv.width = game.width; cv.height = game.height; cx.drawImage(game, 0, 0); const i = D.render.perf; return { px: cx.getImageData(0, 0, cv.width, cv.height), url: cv.toDataURL('image/png'), tris: i.triangles, calls: i.drawCalls }; };
  const compare = (A, B, near = true) => { const w = A.px.width, h = A.px.height, a = A.px.data, b = B.px.data, r = Math.max(1, Math.ceil(D.render.perf.pixelRatio)), n = w * h; let diff = 0, far = 0, sum = 0; const lum = (d, i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    const apart = (P, Q, x, y) => { const v = lum(P, (y * w + x) * 4); let lo = 999, hi = -1; for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++) for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) { const u = lum(Q, (j * w + i) * 4); if (u < lo) lo = u; if (u > hi) hi = u; } return v < lo - TON || v > hi + TON; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); sum += d; if (d > TON) { diff++; if (near && (apart(a, b, x, y) || apart(b, a, x, y))) far++; } } return { mittel: +(sum / n).toFixed(3), anders: +((diff / n) * 100).toFixed(3), sichtbar: +((far / n) * 100).toFixed(4) }; };
  window.__shot = shot; window.__compare = compare;
  window.__test = () => { const full = shot('voll'), auto = shot('auto'), again = shot('auto'), list = shot('listen'); D.stages('auto'); return { probe: compare(auto, again).mittel, gegenVoll: compare(full, auto), wechsel: compare(list, auto), dreiecke: [full.tris, auto.tris], aufrufe: auto.calls, bilder: [full.url, auto.url] }; };
}, figures);
const spots = places ? places.split(',') : cats || loot || drive ? [] : await page.evaluate(() => { const m = __dev.map; return ['r1', 'r' + m.rooms[m.rooms.length >> 1].id, ...(m.arena ? ['boss'] : [])]; });
const say = (name, o) => { console.log(`${region} ${device} ${name}`.padEnd(30), `gegen voll: ${o.gegenVoll.anders} % anders, ${o.gegenVoll.sichtbar} % sichtbar, Mittel ${o.gegenVoll.mittel} · Wechsel: ${o.wechsel.anders} / ${o.wechsel.sichtbar} % · Dreiecke ${o.dreiecke.join(' → ')} · Aufrufe ${o.aufrufe}${o.probe ? ` · PROBE ${o.probe}` : ''}`); if (pictures && out) o.bilder.forEach((u, i) => writeFileSync(`${out}/${region}-${device}-${name.replaceAll(' ', '-')}-${i ? 'stufe' : 'voll'}.png`, Buffer.from(u.slice(22), 'base64'))); };
for (const spot of spots) for (const zoom of zooms) say(`${spot} ${zoom}`, await page.evaluate(([at, z]) => { __dry(() => __dev.look(at, z, 0, 14)); return __test(); }, [spot, zoom]));
if (drive) { const o = await page.evaluate(() => { const run = (mode) => { __dry(() => __dev.look('r1', 1.3, 0, 14)); let last = null; const out = []; for (let i = 0; i <= 8; i++) { __dev.render.rig.zoom = __dev.render.rig.vzoom = 1.3 - i * 0.04; const b = __shot(mode); if (last) out.push(__compare(last, b, false).anders); last = b; } return out; }; return [run('voll'), run('auto')]; }); console.log(`${region} ${device} Fahrt, Anteil geänderter Punkte je Bild\n  voll  ${o[0].join(' ')}\n  Stufen ${o[1].join(' ')}`); }
if (loot) { await page.evaluate(async () => { __dry(() => __dev.look('r1', 1, 0, 10)); await __dev.loot(); __dry(() => { for (let i = 0; i < 400; i++) __dev.step(1, 1 / 60); }); }); for (const zoom of zooms) say(`beute ${zoom}`, await page.evaluate((z) => { __dry(() => { __dev.render.rig.zoom = z; __dev.step(60, 1 / 60); }); return __test(); }, zoom)); }
if (cats) say('kater', await page.evaluate(() => { __dry(() => __dev.pet()); return __test(); }));
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
