/**
 * Bewegungsbögen: je Figur ein Bild, Zeilen = Bewegungen, Spalten = Zeitpunkte. Zum Durchsehen auf falsche Haltungen, langgezogene Teile, Flecken und schwebende Gegenstände.
 *   node tools/modelle/bewegung.mjs <ordner> <id …> [--clips idle,run,attack1,heavy,cast,downed] [--n 4] [--yaw 0.45 | --rundum 0.4,1.8,3.4,5] [--groesse 1500x1500] [--mehr "phase=2&bg=light"]
 * `--clips` nimmt auch eigene Bewegungen (`@<Fähigkeit>`, `~0` … Ruhegesten), siehe src/render/figures/dev.ts. Einzelbild groß: `--clips idle --n 1`.
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from '../../e2e/browser.mjs';

process.env.VITE_ETAPPEN = 'alle';
const args = process.argv.slice(2), flag = (name, other) => (args.includes(name) ? args[args.indexOf(name) + 1] : other), [dir, ...ids] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!dir || !ids.length) { console.error('Aufruf: node tools/modelle/bewegung.mjs <ordner> <id …>'); process.exit(1); }
const [width, height] = flag('--groesse', '1500x1500').split('x').map(Number), more = flag('--mehr', '');
const query = `sheet=${flag('--clips', 'idle,run,attack1,heavy,cast,downed')}&n=${flag('--n', '4')}&h=auto&yaw=${flag('--yaw', '0.45')}${flag('--rundum', '') && `&yaws=${flag('--rundum', '')}`}${more ? `&${more}` : ''}`;
mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const base = server.resolvedUrls.local[0], browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), todo = [...ids];
await Promise.all([1, 2, 3].map(async () => {
  for (let id; (id = todo.shift()); ) {
    const page = await browser.newPage({ viewport: { width, height } }); page.on('pageerror', (e) => console.log(id, 'Fehler', e.message.slice(0, 200))); page.on('console', (m) => { if (/fehlt|passt nicht/.test(m.text())) console.log(id, m.text().slice(0, 160)); });
    try {
      await page.goto(`${base}figures.html?id=${id}&${query}`); await page.waitForFunction(() => window.__ready, null, { timeout: 200_000 }); await page.waitForTimeout(150);
      await page.evaluate(() => { for (const n of ['bar', 'info']) document.getElementById(n)?.style.setProperty('display', 'none'); }); await page.screenshot({ path: `${dir}/${id}.png` }); console.log(`${dir}/${id}.png`);
    } catch (e) { console.log(id, 'Fehler', e.message.slice(0, 200)); }
    await page.close();
  }
}));
await browser.close(); await server.close(); process.exit(0);
