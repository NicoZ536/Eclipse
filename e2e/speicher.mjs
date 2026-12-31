/**
 * Speicher im fertigen Bau: Titel, Zuflucht (alles vorgebaut), dann reihum Gebiet und Zuflucht. Je Ort nach erzwungener Müllabfuhr: Heap, Rohpuffer (Netze, Karten, Klang), Grafikspeicher und belegter Speicher
 * der Seite samt Helfern (RSS), dazu dessen Spitze seit dem vorigen Ort. Safari beendet Seiten nach dem belegten Speicher, darum zählt die Spitze.
 * npm run build && node e2e/speicher.mjs [--dist dist] [--orte woods,citadel,…] [--runden 1] [--q medium] [--rast 60: höchstens so lange am Feuer auf das Vorgebaute warten, s] [--feuer 100: danach noch so lange dort stehen, bis auch die Figuren aller Gebiete gebaut sind] [--inhalt 40: am Ende so viele Halter der größten Rohpuffer nennen, lesbar mit `vite build --minify false`; --tiefe 9: Glieder des Wegs, --abbild datei: Abbild aufheben] [--verlauf: Speicher des Prozesses alle 250 ms, dazu, wer gerade baut] [--json datei]
 * Gezeichnet und hinaufgeladen wird nicht, nur gezählt (./solo/zaehler.mjs). Safari legt Speicher anders an: Vergleichen lassen sich nur zwei Fassungen untereinander. Nur unter Linux.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { probe } from './solo/zaehler.mjs';
import { owners, snapshot } from './solo/puffer.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dist = resolve(opt('dist', 'dist')), rounds = +opt('runden', 1), rest = +opt('rast', 60), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ALL = 'woods,valtheris,sanctum,ashlands,citadel,frostcrown,lightsands,skychain,mistsea,undercity,morningland', places = opt('orte', ALL).split(',').filter((x) => x !== 'keine');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = createServer((r, s) => { const p = decodeURIComponent(r.url.split('?')[0]); try { const b = readFileSync(join(dist, p === '/' ? 'index.html' : p)); s.writeHead(200, { 'content-type': TYPES[extname(p)] ?? (p === '/' ? 'text/html' : 'application/octet-stream') }).end(b); } catch { s.writeHead(404).end(); } }); await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), rows = []; let code = 0;
const c = await browser.newContext({ viewport: { width: 852, height: 393 } }), p = await c.newPage(); p.on('pageerror', (e) => { code = 1; console.log('Fehler auf der Seite:', e.message.slice(0, 300)); }); await p.addInitScript(probe); await p.addInitScript(() => { const R = window.Worker, l = (window.__helfer = []); window.Worker = class extends R { constructor(u, o) { super(u, o); this.kurz = /charts/.test(u) ? 'Karten' : 'Dinge'; l.push(this.kurz); } terminate() { const i = l.indexOf(this.kurz); if (i >= 0) l.splice(i, 1); this.kurz = ''; super.terminate(); } }; });
await p.goto(`http://127.0.0.1:${server.address().port}/?debug`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 }); await p.mouse.click(5, 5);
const cdp = await c.newCDPSession(p), top = await browser.newBrowserCDPSession(), mb = (n) => Math.round((n / 1048576) * 10) / 10;
/* Von mehreren Seitenprozessen ist der mit der meisten Rechenzeit unserer */ const pid = (await top.send('SystemInfo.getProcessInfo')).processInfo.filter((x) => x.type === 'renderer').sort((x, y) => y.cpuTime - x.cpuTime)[0].id;
const proc = (k) => +new RegExp(`${k}:\\s+(\\d+)`).exec(readFileSync(`/proc/${pid}/status`, 'utf8'))[1] / 1024, fresh = () => writeFileSync(`/proc/${pid}/clear_refs`, '5');
async function look(name) {
  const peak = proc('VmHWM'); for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage'); await wait(150); } const h = await cdp.send('Runtime.getHeapUsage'), g = await p.evaluate(() => { const s = window.__dauer, app = window.__app; return { f: app.render.stage?.scouted?.size, b: { ...s.bytes }, z: { ...s.zahl }, ton: app.audio.bytes?.() ?? 0 }; });
  const row = { ort: name, figuren: g.f, spitze: Math.round(peak), rss: Math.round(proc('VmRSS')), heap: mb(h.usedSize), roh: mb(h.backingStorageSize ?? 0), puffer: mb(g.b.puffer), textur: mb(g.b.textur), ziel: mb(g.b.ziel), klang: mb(g.ton.total ?? g.ton), zahl: g.z }; rows.push(row);
  console.log(`${name.padEnd(22)} Spitze ${String(row.spitze).padStart(5)} · RSS ${String(row.rss).padStart(5)} · Heap ${String(row.heap).padStart(6)} · Rohpuffer ${String(row.roh).padStart(6)} · Grafik: Puffer ${String(row.puffer).padStart(5)}, Texturen ${row.textur}, Ziele ${row.ziel} · Klang ${row.klang} MB`); fresh();
}
if (a.includes('--verlauf')) { const t0 = Date.now(); setInterval(() => { const mbs = Math.round(proc('VmRSS')); void p.evaluate(() => { const x = window.__app, c = x.charts ?? {}; return `${x.screen}${x.curtain?.up ? ' Vorhang' : ''}${x.props.making ? ` Requisiten:${x.props.making}` : ''} Helfer ${window.__helfer?.join(' ') ?? ''}`; }).then((t) => console.log(`   ${String(Date.now() - t0).padStart(6)} ms ${mbs} MB  ${t}`), () => {}); }, 250).unref(); }
const arrived = (r) => p.waitForFunction((r) => { const x = window.__app; return x.screen === 'game' && !x.curtain?.up && x.session.map.regionId === r; }, r, { timeout: 120000, polling: 50 });
/** Am Feuer: bis Karten und Requisiten im Voraus stehen */
const still = async () => { const end = Date.now() + rest * 1000; for (let calm = 0; calm < 4 && Date.now() < end; ) { await wait(500); calm = (await p.evaluate(() => { const x = window.__app; return !x.props.busy && !x.lacking && !(x.scoutIn > 0); })) ? calm + 1 : 0; } };
try {
  await p.evaluate(([q, all]) => { const app = window.__app; app.updateSettings((s) => { s.quality = q; }); app.render.gov.frame = () => 'none'; app.createCharacter('Speicher', 'guardian'); const s = app.profile.story; s.flags.prolog_done = s.flags.film_seen = 1; s.unlockedRegions = all; }, [opt('q', 'medium'), ALL.split(',')]);
  await wait(3000); await look('Titel'); await p.evaluate(() => window.__app.enterHub()); await arrived('hub'); await wait(1500); await look('Zuflucht, Ankunft'); await still(); await look('Zuflucht, vorgebaut');
  if (opt('feuer', 0)) { const end = Date.now() + opt('feuer', 0) * 1000; for (let calm = 0; calm < 6 && Date.now() < end; ) { await wait(500); calm = (await p.evaluate(() => window.__app.render.stage.building)) ? 0 : calm + 1; } await wait(32_000); /* was nur kurz liegen bleibt, ist dann fort */ await look('Zuflucht, lange Rast'); }
  for (let i = 0; i < rounds; i++) for (const r of places) {
    await p.evaluate((r) => window.__app.aim?.(r), r); await still(); await p.evaluate((r) => window.__app.startExpedition(r, 'wanderer'), r); await arrived(r); await wait(1500); await look(r);
    await p.evaluate(() => { window.__app.enterHub(); }); await arrived('hub'); await still(); await look(`Zuflucht nach ${r}`);
  }
  console.log(`Höchste Spitze ${Math.max(...rows.map((r) => r.spitze))} MB, höchster Heap ${Math.max(...rows.map((r) => r.heap))}, höchste Rohpuffer ${Math.max(...rows.map((r) => r.roh))} MB`);
  if (a.includes('--inhalt')) { const shot = await snapshot(cdp), { all, rows: l } = owners(shot, +opt('tiefe', 9)); if (opt('abbild', '')) writeFileSync(opt('abbild', ''), shot.join('')); console.log(`Rohpuffer im Abbild: ${all.toFixed(0)} MB`); for (const [m, n, k] of l.slice(0, +opt('inhalt', 40))) console.log(`${m.toFixed(1).padStart(7)} MB ×${String(n).padEnd(5)} ${k}`); }
} catch (e) { code = 1; console.log('✗', e.message); }
if (opt('json', '')) writeFileSync(opt('json', ''), JSON.stringify(rows)); await browser.close(); server.close(); process.exit(code);
