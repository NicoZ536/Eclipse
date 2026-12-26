/**
 * Abnahmebogen: bisheriges und neues Modell je Figur, gleiche Kamera. node tools/modelle/bogen.mjs <ordner mit .bin> <ziel.png> <figuren-id …> [--bewegung]
 * Je Zeile: Stand, Angriff, Spielansicht von oben (links bisher, rechts neu). Mit `--bewegung` nur das neue Modell in Lauf, Angriffen, Treffer und Tod.
 */
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { ROOT } from './start.mjs';

const args = process.argv.slice(2), moving = args.includes('--bewegung'), [folder, target, ...ids] = args.filter((a) => a !== '--bewegung');
if (!ids.length) { console.error('Aufruf: node tools/modelle/bogen.mjs <ordner mit .bin> <ziel.png> <figuren-id …> [--bewegung]'); process.exit(1); }
/** Abfrage der Vorschauseite, Fenster, Ausschnitt (x, y, Breite, Höhe) */
const VIEWS = moving
  ? [{ q: 'sheet=run,attack1,attack2,hit,death&n=6', size: [900, 900], cut: [0, 0, 900, 900] }]
  : [{ q: 'clip=idle', size: [420, 520], cut: [0, 0, 420, 520] }, { q: 'clip=attack1&t=0.5', size: [420, 520], cut: [0, 0, 420, 520] }, { q: 'view=game&q=medium&outline=depth&clip=idle', size: [900, 1179], cut: [330, 395, 240, 297] }];
const data = join(ROOT, 'src/render/imported/data'), copies = ids.map((id) => { const to = join(data, `pruef_${id}.bin`); copyFileSync(join(resolve(folder), `${id}.bin`), to); return to; });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
async function shot(id, { q, size: [width, height], cut: [x, y, w, h] }, file) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => { bad++; console.error(`${id}: ${e.message}`); }); page.on('console', (m) => { if (/Modell/.test(m.text())) { bad++; console.error(`${id}: ${m.text().slice(0, 300)}`); } });
  await page.addInitScript((figures) => { window.__imported = { figures }; }, { [id]: file });
  await page.goto(`${url}/figures.html?id=${id}&${q}`); await page.waitForFunction(() => window.__ready, null, { timeout: 90_000 }); await page.waitForTimeout(400);
  await page.evaluate(() => { for (const n of ['bar', 'info']) document.getElementById(n)?.style.setProperty('display', 'none'); });
  const png = await page.screenshot({ clip: { x, y, width: w, height: h } }); await page.close();
  return `<img style="width:100%" src="data:image/png;base64,${png.toString('base64')}">`;
}
try {
  const cells = [];
  for (const id of ids) for (const [i, view] of VIEWS.entries()) for (const file of moving ? [`pruef_${id}`] : ['', `pruef_${id}`]) cells.push(`<div style="position:relative">${await shot(id, view, file)}${i === 0 && (moving || !file) ? `<b style="position:absolute;left:6px;top:4px;color:#ff0;font:14px sans-serif">${id}</b>` : ''}</div>`);
  const columns = moving ? Math.min(3, ids.length) : 6, page = await browser.newPage({ viewport: { width: moving ? columns * 640 : 1980, height: 400 } });
  await page.setContent(`<body style="margin:0;display:grid;gap:4px;background:#000;grid-template-columns:repeat(${columns},1fr)">${cells.join('')}`);
  mkdirSync(dirname(resolve(target)), { recursive: true }); writeFileSync(target, await page.screenshot({ fullPage: true })); console.log(target);
} finally { await browser.close(); await server.close(); for (const c of copies) rmSync(c, { force: true }); }
process.exit(bad ? 1 : 0);
