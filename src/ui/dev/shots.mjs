/**
 * Entwicklerwerkzeug: viele Ansichten in vielen Größen mit einem Browserstart fotografieren.
 * Standard ist ohne 3D-Bild (Software-GL braucht dafür je Aufnahme 20–40 s statt 5 s). WORLD=1 zeichnet die Welt mit, QUALITY=high in voller Güte.
 * BG=bild.png legt ein stehendes Bild der Welt hinter die Oberfläche: Lesbarkeit prüfen ohne Wartezeit.
 * Telefongrößen tragen den sicheren Bereich ihres Geräts (Dynamic Island, Home-Leiste); SAFE=0 schaltet ihn ab, SCALE=0.85|1.3 setzt die Schriftgröße.
 * Gemeldet werden Knöpfe außerhalb des Bildes, von einem Rahmen abgeschnittene Knöpfe und Schrift unter 11,4 px in Fenstern.
 * node src/ui/dev/shots.mjs <zielordner> <szenario,szenario|alle> [größe,größe|alle] – Szenarien stehen in scenes.mjs.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
import { SAFE, SCENES, SIZES } from './scenes.mjs';
const [dir, want = 'alle', sizes = 'pc'] = process.argv.slice(2);
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const sz of sizes === 'alle' ? Object.keys(SIZES) : sizes.split(',')) {
  const [width, height, touch] = SIZES[sz];
  for (const name of want === 'alle' ? Object.keys(SCENES) : want.split(',')) {
    const t0 = Date.now(), ctx = await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: +(process.env.DPR ?? (touch ? 1.5 : 1)) }), page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    try {
      if (!process.env.WORLD) await page.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
      await page.goto(url); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
      const inset = process.env.SAFE === '0' ? null : SAFE[sz]; if (inset) await page.addStyleTag({ content: `:root{${['l', 'r', 't', 'b'].map((k, i) => `--s${k}:${inset[i]}px`).join(';')}}` });
      await page.evaluate(([q, k]) => window.__app.updateSettings((s) => { s.quality = q; if (k) s.uiScale = k; }), [process.env.QUALITY ?? 'low', +(process.env.SCALE ?? 0)]);
      await SCENES[name](page, { width, height, touch: !!touch }); if (process.env.BG) await page.addStyleTag({ content: `#game{opacity:0!important}body{background:url(data:image/png;base64,${readFileSync(process.env.BG).toString('base64')}) center/cover!important}` });
      await page.waitForTimeout(350);
      const over = await page.evaluate(() => [...document.querySelectorAll('#ui *')].filter((e) => { const r = e.getBoundingClientRect(); return e.matches('button,h1,h2,h3,p,input') && r.width && !e.closest('.scroll,.tabs,.floaters,.plates') && getComputedStyle(e).visibility !== 'hidden' && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1); }).slice(0, 4).map((e) => e.className + '|' + e.textContent.slice(0, 24)));
      // Knöpfe, die ein Vorfahr mit overflow:hidden abschneidet: im Bild leicht zu übersehen, für den Spieler unerreichbar
      const cut = await page.evaluate(() => [...document.querySelectorAll('.layer-panel button,.layer-modal button,.layer-ask button,.layer-screen button')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.tabs') || getComputedStyle(e).position === 'absolute') return false;
        for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const q = p.getBoundingClientRect(), y = s.overflowY === 'auto' || s.overflowY === 'scroll'; if (r.right > q.right + 2 || r.left < q.left - 2 || (!y && (r.bottom > q.bottom + 2 || r.top < q.top - 2))) return true; if (y) return false; } return false; }).slice(0, 4).map((e) => `${e.dataset.fk ?? e.className}|${e.textContent.slice(0, 20)}`));
      const tiny = await page.evaluate(() => [...new Map([...document.querySelectorAll('.layer-panel *,.layer-modal *,.layer-ask *,.layer-screen *')].filter((e) => !e.closest('svg,[hidden]') && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 11.4).map((e) => [e.tagName + e.className, `${parseFloat(getComputedStyle(e).fontSize).toFixed(1)} ${e.closest('[class]').className}|${e.textContent.trim().slice(0, 16)}`])).values()].slice(0, 6));
      if (tiny.length) console.log(name, sz, 'kleine Schrift:', tiny.join(' ; '));
      if (cut.length) console.log(name, sz, 'abgeschnitten:', cut.join(' ; '));
      await page.screenshot({ path: `${dir}/${name}-${sz}.png` }); console.log(`${name}-${sz} ${((Date.now() - t0) / 1000).toFixed(1)} s`); if (over.length) console.log(name, sz, 'ragt hinaus:', over.join(' ; '));
    } catch (e) { errors.push(String(e.message).slice(0, 300)); }
    if (errors.length) { bad++; console.log(name, sz, 'FEHLER', errors.slice(0, 3).join(' | ')); } await ctx.close();
  }
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
