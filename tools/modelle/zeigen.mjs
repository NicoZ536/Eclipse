/** Zeigt Vorlagen aus dem Generator: node tools/modelle/zeigen.mjs <ziel.png> <datei.glb …>. Je Zeile zwei Dateien: vorn, hinten schräg, Kopf nah, Seite (Blick der GLB nach +x). */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { ROOT } from './start.mjs';

const [target, ...files] = process.argv.slice(2);
if (!files.length) { console.error('Aufruf: node tools/modelle/zeigen.mjs <ziel.png> <datei.glb …>'); process.exit(1); }
const ANGLES = [[1.57, 0.1, 1, 0.5], [-0.8, 0.1, 1, 0.5], [1.57, 0.05, 2.3, 0.8], [3.14, 0.1, 1, 0.5]];
const page = { name: 'zeigen', configureServer: (server) => { server.middlewares.use('/zeigen', (_, answer) => { answer.setHeader('content-type', 'text/html'); answer.end('<!doctype html><script type="module" src="/tools/modelle/zeigen.ts"></script>'); }); } };
const server = await createServer({ root: ROOT, plugins: [page], server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const viewer = await browser.newPage(), cells = []; await viewer.goto(`http://127.0.0.1:${server.httpServer.address().port}/zeigen`); await viewer.waitForFunction(() => window.show, null, { timeout: 90_000 });
  for (const file of files) {
    const images = await viewer.evaluate(([data, angles]) => window.show(data, angles, 500), [readFileSync(file).toString('base64'), ANGLES]);
    images.forEach((src, i) => cells.push(`<div style="position:relative"><img style="width:100%;display:block" src="${src}">${i ? '' : `<b style="position:absolute;left:6px;top:4px;font:14px sans-serif">${basename(file, '.glb')}</b>`}</div>`));
  }
  const sheet = await browser.newPage({ viewport: { width: files.length > 1 ? 2000 : 1000, height: 200 } });
  await sheet.setContent(`<body style="margin:0;display:grid;gap:2px;background:#888;grid-template-columns:repeat(${files.length > 1 ? 8 : 4},1fr)">${cells.join('')}`); writeFileSync(target, await sheet.screenshot({ fullPage: true })); console.log(target);
} finally { await browser.close(); await server.close(); }
