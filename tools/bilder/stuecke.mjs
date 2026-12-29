/**
 * Bögen aller Gegenstände: als Zeichen im Gepäck oder als Bodenstück, jede Kennung genau einmal.
 *   node tools/bilder/stuecke.mjs <ordner> zeichen|boden [--platz helm,ring] [--stueck a_helm_bark,…] [--spalten 10] [--reihen 6] [--gebiet woods] [--ab 0: erster Bogen]
 * Zeichen: alle Grundformen, je Zelle groß und daneben klein wie im Gepäck am Handy (42 Punkte). Boden: alle mit eigener Gestalt, je Zelle vorn und seitlich, gezeichnet vom Material des Spiels.
 * Läuft schon ein Entwicklungsserver, nennt FIG_URL seine Adresse.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const args = process.argv.slice(2), option = (name, standard) => { const i = args.indexOf(`--${name}`); return i < 0 ? standard : args.splice(i, 2)[1]; };
const slots = option('platz', '').split(',').filter(Boolean), only = option('stueck', '').split(',').filter(Boolean), columns = option('spalten', ''), lines = option('reihen', ''), region = option('gebiet', 'sanctum'), first = +option('ab', '0'), [folder, kind = 'zeichen'] = args;
if (!folder || !['zeichen', 'boden'].includes(kind)) { console.error('Aufruf: node tools/bilder/stuecke.mjs <ordner> zeichen|boden [--platz …] [--stueck …]'); process.exit(1); }
const out = resolve(folder), ground = kind === 'boden', cols = +columns || (ground ? 6 : 9), rows = +lines || 6; mkdirSync(out, { recursive: true });
const root = fileURLToPath(new URL('../..', import.meta.url)); let url = process.env.FIG_URL, server = null;
if (!url) { server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen(); url = `http://127.0.0.1:${server.httpServer.address().port}`; }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } }); let bad = 0; page.on('pageerror', (e) => { bad++; console.error(e.stack ?? e.message); });
await page.goto(`${url}/environment.html?region=${region}&q=high`, { timeout: 120_000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 240_000 });
const all = await page.evaluate(async () => { const { ITEM_BASES } = await import('/src/data/items/index.ts'), { allShapes } = await import('/src/ui/icons/outline.ts'); await allShapes(); return ITEM_BASES.map(({ id, name, slot, look }) => ({ id, name, slot, own: !!look })); });
const list = all.filter((b) => (!slots.length || slots.includes(b.slot)) && (!only.length || only.includes(b.id)) && (!ground || b.own)), per = cols * rows;
for (let n = first, i = n * per; i < list.length; i += per, n++) {
  const part = list.slice(i, i + per), file = join(out, `${kind}_${slots.join('-') || 'alle'}_${String(n).padStart(2, '0')}.png`);
  if (ground) {
    const sizes = await page.evaluate(async ([ids, cols, rows]) => { __dev.look('g_stone', 0.75, 0, 3); return __dev.fx.ground(ids, cols, rows); }, [part.map((b) => b.id), cols, rows]);
    await page.evaluate((list) => { document.querySelectorAll('.nr').forEach((e) => e.remove()); list.forEach((t) => { const e = document.createElement('b'); e.className = 'nr'; e.textContent = t.name; e.style.cssText = `position:fixed;z-index:99;left:${t.x}px;top:${t.y}px;font:12px sans-serif;color:#fff;background:#000a;padding:0 2px`; document.body.append(e); }); }, part.map((b, k) => ({ name: b.id, x: ((k % cols) + 0.02) * (1500 / cols), y: Math.floor(k / cols) * (1000 / rows) + 2 })));
    console.log(file, part.map((b, k) => `${b.id} ${sizes[k]}`).join(', '));
  } else {
    await page.evaluate(async ([part, cols]) => {
      const { motif } = await import('/src/ui/panels/wares/draw.ts'), W = innerWidth / cols; document.getElementById('sheet')?.remove(); const e = document.createElement('div'); e.id = 'sheet'; e.style.cssText = `position:fixed;inset:0;z-index:99;background:#2a2536;display:grid;grid-template-columns:repeat(${cols},1fr);align-content:start;font:11px sans-serif;color:#ffe9c0`;
      e.innerHTML = part.map((b) => { const src = `data:image/svg+xml;utf8,${encodeURIComponent(motif(b.id) ?? '')}`; return `<div style="position:relative;height:165px;border:1px solid #5a5070"><img src="${src}" style="width:146px;height:146px;position:absolute;left:-4px;top:0"><img src="${src}" style="width:42px;height:42px;position:absolute;right:1px;top:1px"><div style="position:absolute;left:3px;bottom:1px">${b.name} <span style="opacity:.6;font-size:9px">${b.id.replace(/^[a-z]_/, '')}</span></div></div>`; }).join(''); document.body.append(e); await Promise.all([...e.querySelectorAll('img')].map((q) => q.decode().catch(() => { throw new Error('Bild fehlt'); })));
    }, [part, cols]); console.log(file);
  }
  writeFileSync(file, await page.screenshot({ timeout: 120_000 }));
}
await browser.close(); await server?.close(); process.exit(bad ? 1 : 0);
