/**
 * Hinter einem Fenster, das den Bildschirm eines Telefons ganz deckt, ruht das Zeichnen der Welt (Renderer.cover). Geprüft wird je Fenster: Es deckt wirklich (die Leinwand rot gefärbt darf nirgends durchscheinen),
 * es wird höchstens noch einmal je Sekunde gezeichnet, und nach dem Schließen läuft das Bild sofort weiter. node e2e/verdeckt.mjs [Fenster,Fenster …]
 */
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
const kill = setTimeout(() => { console.error('✗ zu lange'); process.exit(1); }, 400_000); kill.unref(); const only = process.argv[2]?.split(',');
const PANELS = ['inventory', 'character', 'map', 'settings', 'pause', 'guide', 'friends', 'smithy', 'archive', 'sanctuary', 'market', 'training', 'board', 'harbor', 'altar', 'portal'].filter((n) => !only || only.includes(n));
const cacheDir = `node_modules/.vite-cover-${process.pid}`, server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let code = 0; const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => { window.__draws = 0; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => { window.__draws++; }; });
  await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120_000 });
  await p.evaluate(() => { const a = window.__app; a.createCharacter('Torvald', 'guardian'); a.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_turn', 'tip_keep']; }); Object.assign(a.profile.hub.buildings, { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 1, portal: 2 }); a.enterHub(); });
  await p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 120_000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const r = window.__app.render, f = r.post.render.bind(r.post); window.__frames = 0; r.post.render = (...a) => { window.__frames++; return f(...a); }; const n = window.__app.frame.bind(window.__app); void n; });
  const count = (ms) => p.evaluate((ms) => new Promise((ok) => { const n = window.__frames; let k = 0; const go = () => { k++; requestAnimationFrame(go); }; requestAnimationFrame(go); setTimeout(() => ok([window.__frames - n, k]), ms); }), ms);
  const [free, beats] = await count(1000); assert.ok(free > 3, `Welt läuft (${free} von ${beats})`); let covered = 0;
  for (const n of PANELS) {
    await p.evaluate((x) => window.__app.emit('panel', x), n); await p.waitForFunction(() => document.querySelector('.layer-panel .veil'), null, { timeout: 60_000 }).catch(() => {}); if (!(await p.locator('.layer-panel .veil').count())) { console.log('–', n, 'öffnet hier nicht'); continue; } await p.waitForTimeout(1200);
    const on = await p.evaluate(() => window.__app.render.covered), [k] = await count(2000);
    if (on) { covered++; assert.ok(k <= 3, `${n}: ${k} Bilder in 2 s`); // die Leinwand grell färben: Nichts davon darf zu sehen sein
      const shot = async (c) => { await p.evaluate((c) => { const g = document.getElementById('game'); let q = document.getElementById('probe'); if (!q) { q = document.createElement('div'); q.id = 'probe'; g.after(q); q.style.cssText = 'position:fixed;inset:0;pointer-events:none'; } q.style.background = c; }, c); return p.screenshot({ animations: 'disabled', caret: 'hide' }); }, a = await shot('#f00'), b = await shot('#0f0'); await p.evaluate(() => document.getElementById('probe').remove());
      const same = a.equals(b); if (!same) { code = 1; console.log('✗', n, 'lässt die Welt durchscheinen'); }
    }
    await p.evaluate(() => { for (let i = 0; i < 6 && document.querySelector('.layer-panel .veil'); i++) document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }); for (let i = 0; i < 8 && (await p.locator('.layer-panel .veil').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(120); }
    assert.equal(await p.evaluate(() => window.__app.render.covered), false, `${n}: nach dem Schließen wieder offen`); const [back] = await count(700); assert.ok(back > 2, `${n}: danach läuft das Bild (${back})`); console.log('✓', n, on ? `deckt, ${k} Bilder in 2 s` : `deckt nicht ganz, ${k} Bilder in 2 s`);
  }
  assert.ok(only || covered >= 8, `nur ${covered} Fenster decken`); assert.deepEqual(errors, []);
} catch (e) { code = 1; console.error('✗', e.message, errors.slice(0, 3)); }
await browser.close(); await server.close(); (await import('node:fs')).rmSync(cacheDir, { recursive: true, force: true }); process.exit(code);
