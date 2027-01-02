/**
 * Zuschneiden am Bildrand (src/render/environment/clumps.ts) in Bewegung: geht durch ein Gebiet und zeichnet jedes Bild zweimal, einmal mit ganzen und einmal mit zugeschnittenen Dingen. Beide müssen Punkt für Punkt gleich sein.
 * Abweichende Bilder liegen danach als NN-ganz.png und NN-schnitt.png im Ordner; endet mit 1, wenn es welche gibt. KERN=webkit prüft im Kern von Safari.
 *   node e2e/randschnitt.mjs <ordner außerhalb des Arbeitsbaums> <gebiet,gebiet,…> [--bilder 40] [--schritt 0.45] [--dichte 1] [--groesse 852x393] [--stufe high]
 */
import { chromium, draussen } from './browser.mjs';
import { createServer } from 'vite'; import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const count = +take('bilder', '40'), step = +take('schritt', '0.45'), dpr = +take('dichte', '1'), [width, height] = take('groesse', '852x393').split('x').map(Number), q = take('stufe', 'high'), [out, regions] = args;
if (!regions || !draussen(out)) { console.log('Ordner außerhalb des Arbeitsbaums und Gebiete angeben'); process.exit(1); } mkdirSync(out, { recursive: true });
const cacheDir = `node_modules/.vite-rand-${process.pid}`, server = await createServer({ configFile: 'vite.config.ts', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0; /** Liegen zwei Flächen in genau derselben Tiefe, gewinnt die zuerst gezeichnete, und beim Zuschneiden ändert sich die Folge: bis zu so viele Punkte je Bild zählen nicht */ const TIES = 6;
for (const region of regions.split(',')) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr }); page.setDefaultTimeout(0); page.on('pageerror', (e) => { bad++; console.log('Fehler', e.message.slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&q=${q}`); await page.waitForFunction(() => window.__dev);
  await page.evaluate(async () => {
    const { trimming } = await import('/src/render/environment/clumps.ts'), m = __dev.map, way = [m.spawn, ...m.rooms.slice(0, 6)], legs = way.slice(1).map((b, i) => ({ a: way[i], b, d: Math.hypot(b.x - way[i].x, b.z - way[i].z) })).filter((l) => l.d > 0.5), all = legs.reduce((s, l) => s + l.d, 0);
    const at = (d) => { for (const l of legs) { if (d <= l.d) return [l.a.x + ((l.b.x - l.a.x) * d) / l.d, l.a.z + ((l.b.z - l.a.z) * d) / l.d]; d -= l.d; } const e = legs.at(-1).b; return [e.x, e.z]; }, canvas = document.getElementById('game'), sheet = document.createElement('canvas'), pen = sheet.getContext('2d', { willReadFrequently: true });
    const r = __dev.render, shot = async () => { __dev.step(1, 0); const url = canvas.toDataURL('image/png'), img = new Image(); img.src = url; await img.decode(); sheet.width = img.width; sheet.height = img.height; pen.drawImage(img, 0, 0); return { url, px: pen.getImageData(0, 0, img.width, img.height).data, tris: r.gl.info.render.triangles }; };
    const /** m */ LAG = 0.16, /** so viele Punkte darf der Held ausmachen */ MOVING = 900; window.__both = async (i, n, step) => {
      // drei Strecken aus je einem Drittel der Bilder, damit Anfang, Mitte und Ende des Wegs vorkommen
      const third = Math.ceil(n / 3), d = (all * Math.floor(i / third)) / 3 + (i % third) * step + 0.2, zoom = 1 + Math.sin(i * 0.4) * 0.12; r.u.uTime.value = 50 + i / 60;
      /** `still`: nur Punkte, die in beiden ganzen Bildern gleich sind; sonst zählte der Umhang mit, der zwischen zwei Aufnahmen weiter weht */ const gap = (a, b, still = b) => { let diff = 0, most = 0; for (let k = 0; k < a.px.length; k += 4) { if (still !== b && (still.px[k] !== b.px[k] || still.px[k + 1] !== b.px[k + 1] || still.px[k + 2] !== b.px[k + 2])) continue; const e = Math.max(Math.abs(a.px[k] - b.px[k]), Math.abs(a.px[k + 1] - b.px[k + 1]), Math.abs(a.px[k + 2] - b.px[k + 2])); if (e) { diff++; most = Math.max(most, e); } } return { diff, most }; };
      // Ein Zuschnitt gilt im Spiel, bis die Kamera gut 17 cm weiter ist: darum kurz davor zuschneiden und erst am Ziel vergleichen
      trimming.off = false; __dev.look(at(d - LAG), zoom, 0, 0); __dev.step(1, 0); __dev.look(at(d), zoom, 0, 0);
      // Nach jedem Schritt kommen noch Bodenkacheln und Detailstufen nach: erst vergleichen, wenn zwei Bilder hintereinander gleich sind
      r.env.print.print(r.gl, 999); let cut = await shot(), calm = false; for (let k = 0; k < 20 && !calm; k++) { const next = await shot(); calm = gap(cut, next).diff < MOVING; cut = next; }
      let spans = 0; r.scene.traverse((o) => { for (const k of o.userData.spans?.n ?? []) if (k) spans++; }); trimming.off = true; const whole = await shot(), again = await shot(), { diff, most } = gap(cut, whole, again); return { diff, most, calm, spans, whole: diff ? whole.url : '', cut: diff ? cut.url : '' };
    };
  });
  let spans = 0, wrong = 0, worst = 0, ties = 0;
  for (let i = 0; i < count; i++) { const r = await page.evaluate(([i, n, s]) => window.__both(i, n, s), [i, count, step]); spans += r.spans; if (!r.calm) { bad++; console.log(`  ${region} Bild ${i}: kommt nicht zur Ruhe, nicht vergleichbar`); continue; } if (!r.diff) continue; if (r.diff <= TIES) { ties++; continue; } wrong++; bad++; worst = Math.max(worst, r.diff); for (const [k, u] of [['ganz', r.whole], ['schnitt', r.cut]]) writeFileSync(`${out}/${region}-${String(i).padStart(2, '0')}-${k}.png`, Buffer.from(u.slice(22), 'base64')); console.log(`  ${region} Bild ${i}: ${r.diff} Punkte anders, höchstens ${r.most} Stufen`); }
  console.log(`${region}: ${count} Bilder, je Bild ${(spans / count).toFixed(1)} Dinge zugeschnitten, ${wrong ? `${wrong} Bilder anders (bis ${worst} Punkte)` : `alle gleich${ties ? `, in ${ties} einzelne Punkte durch Gleichstand in der Tiefe` : ''}`}`); if (!spans) { bad++; console.log('  nichts zugeschnitten: So prüft der Lauf nichts'); } await page.close();
}
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
