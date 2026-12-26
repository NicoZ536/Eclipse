/**
 * Bisheriges und neues Modell nebeneinander, gleiche Kamera: node tools/modelle/vergleich.mjs [ordner mit .bin] [--nur name,…]
 * Schreibt je Modell `<name>_<ansicht>.png`: links bisher, rechts neu. Die Dateien liegen dafür kurz als `pruef_*.bin` neben den echten Modellen.
 */
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), at = args.indexOf('--nur'), only = at < 0 ? null : args.splice(at, 2)[1].split(','), folder = resolve(args[0] ?? join(ROOT, 'test-results/modelle')), data = join(ROOT, 'src/render/imported/data');
const PROBES = await withTools(async (load) => (await load('proben.ts')).PROBES), names = Object.keys(PROBES).filter((n) => (!only || only.includes(n)) && existsSync(join(folder, `${n}.bin`)));
mkdirSync(data, { recursive: true });
const copies = names.map((n) => { const to = join(data, `pruef_${n}.bin`); copyFileSync(join(folder, `${n}.bin`), to); return to; });
mkdirSync(folder, { recursive: true });
/** Ansicht → Abfrage der Vorschauseite, Bildgröße, Pixeldichte, Ausschnitt um die Mitte */
const TELEPHONE = { size: [852, 393], dpr: 3, cut: [150, 130] };
const FIGURES = {
  nah: { q: 'view=close&t=0.5&net=full', size: [620, 760], dpr: 1 }, hinten: { q: 'view=back&t=0.5&net=full', size: [620, 760], dpr: 1 }, mittel: { q: 'view=close&t=0.5&net=near&q=medium', size: [620, 760], dpr: 1 },
  bogen: { q: 'sheet=run,attack1,attack2,hit&n=6&view=close&net=full', size: [1100, 1000], dpr: 1 },
  spiel_stand: { q: 'view=game&t=0.5&q=medium&outline=depth', ...TELEPHONE }, spiel_lauf: { q: 'view=game&clip=run&t=0.62&q=medium&outline=depth', ...TELEPHONE }, spiel_angriff: { q: 'view=game&clip=attack1&t=0.36&q=medium&outline=depth', ...TELEPHONE },
};
/** Gegenstände hält der Wächter; `wield` nennt Waffe und Platz */
const items = (wield) => ({ hand_nah: { q: `id=guardian&${wield}&view=side&yaw=0.9&t=0.5&h=2.6&net=full`, size: [620, 620], dpr: 1 }, hand_schlag: { q: `id=guardian&${wield}&sheet=attack1,run&n=5&view=close&net=full`, size: [1000, 560], dpr: 1 }, hand_spiel: { q: `id=guardian&${wield}&view=game&t=0.5&q=medium&outline=depth`, ...TELEPHONE } });
/** Requisiten stehen im Raster der Umgebungsseite, der Held links daneben */
const PROPS = { ort_nah: { zoom: 0.4, ...TELEPHONE, cut: [520, 340] }, ort_spiel: { zoom: 1, ...TELEPHONE, cut: [300, 200] } };
/** offene Umgebungsseiten je Modell und Fassung: Ihr Aufbau dauert am längsten */ const places = new Map();
const viewsOf = (name) => { const { kind } = PROBES[name].settings; return kind === 'figure' ? FIGURES : kind === 'item' ? items(PROBES[name].wield) : PROPS; };
const TABLE = { figure: 'figures', item: 'items', prop: 'props' };
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
async function shot(name, view, file) {
  const { id, kind } = PROBES[name].settings, { q, size: [width, height], dpr, cut, zoom } = viewsOf(name)[view], known = places.get(name + file), page = known ?? await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr });
  if (!known) {
  page.on('pageerror', (e) => { bad++; console.error(`${name} ${view}: ${e.message}`); }); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' && /Modell/.test(m.text())) { bad++; console.error(`${name} ${view}: ${m.text().slice(0, 600)}`); } });
  await page.addInitScript((extra) => { window.__imported = extra; }, { [TABLE[kind]]: { [id]: file } });
  }
  if (kind === 'prop') {
    if (!known) { places.set(name + file, page); await page.goto(`${url}/environment.html?region=woods&q=medium`); } await page.waitForFunction(() => window.__dev, null, { timeout: 180_000 });
    const perf = await page.evaluate(([what, z]) => { const p = window.__dev.look([window.__dev.index[what].x - 2, window.__dev.index[what].z + 2], z, 0, 10); return [p.drawCalls, p.triangles]; }, [id.split('/')[0], zoom]); console.log(`${name} ${view} ${file ? 'neu' : 'alt'}: Bild mit ${perf[0]} Aufrufen, ${perf[1]} Dreiecken`);
  } else {
    await page.goto(`${url}/figures.html?${kind === 'figure' ? `id=${id}&` : ''}dpr=${dpr}&${q}`); await page.waitForFunction(() => window.__ready, null, { timeout: 90_000 });
    await page.evaluate(() => { for (const n of ['bar', 'info']) document.getElementById(n).style.display = 'none'; });
  }
  const clip = cut ? { x: width / 2 - cut[0] / 2, y: height / 2 - cut[1] / 2, width: cut[0], height: cut[1] } : undefined, png = await page.screenshot(clip ? { clip } : {}), info = await page.evaluate(() => window.__info ?? null); if (kind !== 'prop') await page.close();
  return { png, info };
}
async function pair(name, view) {
  const [old, fresh] = await Promise.all([shot(name, view, ''), shot(name, view, `pruef_${name}`)]), page = await browser.newPage({ viewport: { width: 200, height: 200 } });
  await page.setContent(`<body style="margin:0;display:inline-flex;gap:6px;background:#fff">${[old, fresh].map((s) => `<img src="data:image/png;base64,${s.png.toString('base64')}"${viewsOf(name)[view].cut ? ' style="image-rendering:pixelated"' : ''}>`).join('')}</body>`);
  writeFileSync(join(folder, `${name}_${view}.png`), await page.locator('body').screenshot()); await page.close();
  if (old.info) console.log(`${name} ${view}: Aufrufe ${old.info.calls} → ${fresh.info.calls}, Dreiecke der Figur ${JSON.stringify(old.info.tris[0])} → ${JSON.stringify(fresh.info.tris[0])}`);
}
try { for (const name of names) for (let i = 0, views = Object.keys(viewsOf(name)); i < views.length; i += 2) if (viewsOf(name) === PROPS) await pair(name, views[i]).then(() => pair(name, views[i + 1])); else await Promise.all(views.slice(i, i + 2).map((v) => pair(name, v))); }
finally { await browser.close(); await server.close(); for (const c of copies) rmSync(c, { force: true }); }
process.exit(bad ? 1 : 0);
