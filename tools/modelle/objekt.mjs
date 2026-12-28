/**
 * Objekte der Welt ansehen und messen:
 *   node tools/modelle/objekt.mjs liste [art …] [--gebiet woods]                 Arten, Spielarten, Maße in Metern (x, y, z von … bis) und Dreiecke
 *   node tools/modelle/objekt.mjs bild <ziel.png> <art[/spielart] …> [--gebiet woods] [--je 460] [--nah]
 *   node tools/modelle/objekt.mjs tabelle                                       trägt alle umgerechneten Objekte in src/render/imported/table.ts ein
 * Je Objekt eine Reihe: Spielkamera mit Held daneben, vorn (+z), Seite, hinten; `--nah` ersetzt die letzten beiden durch Nahaufnahmen.
 * Läuft ein Vorschauserver, kommt seine Adresse in OBJEKT_URL; sonst startet das Werkzeug einen eigenen.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { ROOT } from './start.mjs';

const args = process.argv.slice(2), flag = (name) => args.includes(`--${name}`), value = (name, other) => { const i = args.indexOf(`--${name}`); return i < 0 ? other : args[i + 1]; };
const words = args.filter((a, i) => !a.startsWith('--') && !['--gebiet', '--je'].includes(args[i - 1] ?? '')), task = words.shift(), region = value('gebiet', 'woods'), size = Number(value('je', 460));
if (task === 'tabelle') {
  const folder = join(ROOT, 'tools/modelle/angaben'), path = join(ROOT, 'src/render/imported/table.ts');
  const ids = readdirSync(folder).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(folder, f), 'utf8'))).filter((s) => s.kind === 'prop' && existsSync(join(ROOT, 'src/render/imported/data', `${s.id.replaceAll('/', '_')}.bin`))).map((s) => s.id).sort();
  writeFileSync(path, readFileSync(path, 'utf8').replace(/const OBJECTS = '[^']*';/, `const OBJECTS = '${ids.join(' ')}';`)); console.log(`${ids.length} Objekte`); process.exit(0);
}
if (task !== 'liste' && task !== 'bild') { console.error('Aufgaben: liste, bild, tabelle'); process.exit(1); }

const GAME = 0.96, VIEWS = [{ name: 'Spiel', yaw: 0.6, tilt: GAME, hero: true }, { name: 'vorn', yaw: 0, tilt: 0.15 }, { name: 'Seite', yaw: Math.PI / 2, tilt: 0.15 }, { name: 'hinten', yaw: Math.PI, tilt: 0.15 }];
const CLOSE = [{ name: 'nah', yaw: 0.35, tilt: 0.3, zoom: 2.2, at: 0.65 }, { name: 'nah hinten', yaw: 3.6, tilt: 0.5, zoom: 2.2, at: 0.5 }];

const server = process.env.OBJEKT_URL ? null : await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server?.listen();
const url = process.env.OBJEKT_URL ?? `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.error('Seitenfehler:', e.message));
  await page.goto(`${url}/props.html`); await page.waitForFunction(() => window.__props, null, { timeout: 120_000 });
  const all = await page.evaluate((r) => window.__props.list(r), region), picks = (list) => list.flatMap((w) => { const [kind, v] = w.split('/'); const hit = all.filter((e) => e.kind === kind && (v === undefined || e.variant === Number(v))); if (!hit.length) console.error(`unbekannt: ${w}`); return hit; });
  if (task === 'liste') for (const e of words.length ? picks(words) : all) console.log(`${e.kind}/${e.variant}`.padEnd(24), `x ${e.x.join('…')}`.padEnd(18), `y ${e.y.join('…')}`.padEnd(18), `z ${e.z.join('…')}`.padEnd(18), e.triangles);
  else {
    const target = words.shift(), cells = [], views = flag('nah') ? [...VIEWS.slice(0, 2), ...CLOSE] : VIEWS;
    for (const e of picks(words)) for (const [i, view] of views.entries()) {
      const src = await page.evaluate((o) => window.__props.shoot(o), { ...view, kind: e.kind, variant: e.variant, region, w: size, h: size });
      cells.push(`<div style="position:relative"><img style="width:100%;display:block" src="${src}"><b style="position:absolute;left:6px;top:4px;font:13px sans-serif">${i ? view.name : `${e.kind}/${e.variant} · ${(e.x[1] - e.x[0]).toFixed(1)}×${(e.y[1] - e.y[0]).toFixed(1)}×${(e.z[1] - e.z[0]).toFixed(1)} m`}</b></div>`);
    }
    const twice = cells.length > views.length * 2, across = views.length * (twice ? 2 : 1), sheet = await browser.newPage({ viewport: { width: Math.min(2000, across * size), height: 200 } });
    await sheet.setContent(`<body style="margin:0;display:grid;gap:2px;background:#888;grid-template-columns:repeat(${across},1fr)">${cells.join('')}`); writeFileSync(target, await sheet.screenshot({ fullPage: true })); console.log(target);
  }
} finally { await browser.close(); await server?.close(); }
