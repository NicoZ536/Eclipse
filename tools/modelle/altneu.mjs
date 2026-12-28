/**
 * Zwei Stände einer Figur in Bewegung untereinander: oben alt, unten neu, gleiche Zeitpunkte, gleiche Kamera. Je Figur ein Bild.
 *   node tools/modelle/altneu.mjs <zielordner> <id …> --neu <ordner> [--alt <ordner>] [--clips idle,run,…] [--n 5] [--yaw 0.45] [--groesse 1500x430] [--zoom 0.893] [--el 0.1] [--mehr "weapon=hammer"] [--name zusatz]
 * Die Ordner enthalten `data` (und `close`) wie src/render/imported; dieser Ordner ist auch der Standard für `--alt`. Dateien des Spiels bleiben unberührt.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { chromium } from '../../e2e/browser.mjs';

process.env.VITE_ETAPPEN = 'alle';
const args = process.argv.slice(2), option = (name, other) => { const i = args.indexOf(`--${name}`); return i < 0 ? other : args.splice(i, 2)[1]; };
const home = 'src/render/imported', old = resolve(option('alt', home)), fresh = resolve(option('neu', home)), clips = option('clips', 'idle,run,attack1,attack2,attack3,heavy,dodge,hit,death').split(','), n = option('n', '5'), yaw = option('yaw', '0.45'), zoom = option('zoom', '0.893'), el = option('el', '0.1'), more = option('mehr', ''), extra = option('name', ''), [width, height] = option('groesse', '1500x430').split('x').map(Number), [dir, ...ids] = args;
if (!dir || !ids.length) { console.error('Aufruf: node tools/modelle/altneu.mjs <zielordner> <id …> --neu <ordner>'); process.exit(1); }
mkdirSync(dir, { recursive: true });
const used = new Set();
/** Ein Server je Stand: Dateien aus dem Ordner gehen vor, alles Übrige kommt aus dem Spiel */
const serve = async (folder) => {
  const swap = { name: 'stand', configureServer: (s) => { s.middlewares.use((req, res, next) => { const hit = /\/(data|close)\/([\w-]+\.bin)(\?(?!.*\b(import|url)\b).*)?$/.exec(req.url ?? ''), path = hit && `${folder}/${hit[1]}/${hit[2]}`; if (!path || !existsSync(path)) return next(); used.add(path); res.setHeader('Content-Type', 'application/octet-stream'); res.end(readFileSync(path)); }); } };
  const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error', plugins: [swap] }); await server.listen(); return server;
};
const servers = await Promise.all([old, fresh].map(serve)), bases = servers.map((s) => s.resolvedUrls.local[0]);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** Alle Bewegungen eines Stands auf einer Seite; jede Zeile ist `height` hoch */
async function sheet(id, base) {
  const tall = height * clips.length, page = await browser.newPage({ viewport: { width, height: tall } }); page.on('pageerror', (e) => console.log(id, 'Fehler', e.message.slice(0, 200))); page.on('console', (m) => { if (/fehlt|passt nicht|Modelldatei/.test(m.text())) console.log(id, m.text().slice(0, 200)); });
  await page.goto(`${base}figures.html?id=${id}&sheet=${clips.join(',')}&n=${n}&h=auto&seed=7&el=${el}&yaw=${yaw}&zoom=${zoom}${more ? `&${more}` : ''}`); await page.waitForFunction(() => window.__ready, null, { timeout: 200_000 }); await page.waitForTimeout(120);
  await page.evaluate(() => { for (const x of ['bar', 'info']) document.getElementById(x)?.style.setProperty('display', 'none'); }); const png = await page.screenshot(); await page.close(); return `data:image/png;base64,${png.toString('base64')}`;
}
const todo = [...ids];
await Promise.all([1, 2].map(async () => { for (let id; (id = todo.shift()); ) {
  const [a, b] = await Promise.all(bases.map((base) => sheet(id, base))), page = await browser.newPage({ viewport: { width, height: 100 } });
  const strip = (src, i, clip, word) => `<div style="position:relative;height:${height}px;margin-bottom:${word === 'neu' ? 8 : 1}px;background:url(${src}) 0 ${-i * height}px"><span style="position:absolute;left:6px;top:6px;background:#fffc;padding:0 4px">${id} ${clip} · ${word}</span></div>`;
  await page.setContent(`<body style="margin:0;background:#fff;font:14px sans-serif">${clips.map((clip, i) => strip(a, i, clip, 'alt') + strip(b, i, clip, 'neu')).join('')}</body>`);
  const path = `${dir}/${id}${extra && `_${extra}`}.png`; await page.screenshot({ path, fullPage: true }); await page.close(); console.log(path);
} }));
if (fresh !== resolve(home) && !ids.every((id) => [...used].some((p) => p === `${fresh}/data/${id}.bin`))) console.error('ACHTUNG: Die neue Datei wurde nicht geladen');
await browser.close(); await Promise.all(servers.map((s) => s.close())); process.exit(0);
