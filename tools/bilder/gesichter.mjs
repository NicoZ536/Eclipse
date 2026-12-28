/**
 * Bogen lebendiger Gesichter in der Nahstufe: je Figur sechs Zeilen (Ruhe, Lider halb, Lider zu, Seitenblick, Lächeln, Sprechen) aus fünf Winkeln.
 * node tools/bilder/gesichter.mjs <ordner> <id …> [--hoehe 0.26] [--winkel -0.9,-0.45,0,0.45,0.9] [--clip idle]     (Entwicklungsserver muss laufen, FIG_URL=http://127.0.0.1:5173)
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '../../e2e/browser.mjs';

const args = process.argv.slice(2), option = (name, fallback) => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const height = option('hoehe', '0.26'), yaws = option('winkel', '-0.9,-0.45,0,0.45,0.9'), clip = option('clip', 'idle'), [folder, ...ids] = args, SIZE = 360, columns = yaws.split(',').length;
const MIENS = [{}, { lids: 0.5 }, { lids: 1 }, { look: [1, 0.5] }, { smile: 1 }, { smile: 0.2, talk: 1, look: [-1, -0.4], brows: 1 }];
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of ids) {
  const page = await browser.newPage({ viewport: { width: columns * SIZE, height: SIZE } }), rows = [];
  page.on('pageerror', (e) => console.log(id, e.message.slice(0, 200)));
  for (const mien of MIENS) {
    await page.goto(`${process.env.FIG_URL ?? 'http://127.0.0.1:5173'}/figures.html?id=${id}&nah=1&q=high&clip=${clip}&t=2&el=0.05&h=${height}&focus=x_gaze&yaws=${yaws}&mien=${encodeURIComponent(JSON.stringify(mien))}`);
    await page.waitForFunction(() => window.__ready, null, { timeout: 90000 }); await page.waitForTimeout(200); rows.push((await page.screenshot()).toString('base64'));
  }
  await page.setViewportSize({ width: columns * SIZE, height: SIZE * rows.length }); await page.setContent(`<body style="margin:0">${rows.map((r) => `<img style="display:block" src="data:image/png;base64,${r}">`).join('')}`); await page.screenshot({ path: `${folder}/${id}.png` }); await page.close(); console.log(`${folder}/${id}.png`);
}
await browser.close();
