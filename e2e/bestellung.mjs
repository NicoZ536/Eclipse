/** Schmiede im Kapiteltempo: ein fehlendes Set-Teil bestellen, am Rechner und auf dem Telefon hoch und quer. node e2e/bestellung.mjs [Bildordner] */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const dir = process.argv[2]; if (dir) mkdirSync(dir, { recursive: true }); setTimeout(() => { console.error('✗ zu lange'); process.exit(1); }, 900_000).unref();
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/?kapitel`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let code = 0;
for (const [name, width, height, touch] of [['pc', 1440, 900, false], ['hoch', 393, 852, true], ['quer', 852, 393, true]]) try {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2 }), p = await ctx.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(url); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120_000 });
  await p.evaluate(async () => {
    const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, rng = new Rng(11), c = a.createCharacter('Torvald', 'guardian'), q = a.profile; a.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; });
    c.level = 17; Object.assign(q.resources, { gold: 12480, essence: 640, shards: 87, moonwood: 614, valtherite: 496, tidepearl: 441, emberglass: 212 }); Object.assign(q.hub.buildings, { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 1, portal: 2 }); q.story.unlockedRegions = ['woods', 'valtheris', 'sanctum'];
    c.inventory = [generateItem(rng, { itemLevel: 17, classId: 'guardian', set: 'ash_chain', slot: 'gloves' }), generateItem(rng, { itemLevel: 9, classId: 'guardian', set: 'last_oath', slot: 'helm' })]; a.enterHub();
  });
  await p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 120_000 }); await p.waitForTimeout(600); await p.evaluate(() => window.__app.emit('panel', 'smithy', 'craft')); await p.waitForTimeout(900);
  if (!(await p.locator('[data-fk="set-ash_chain-legs"]').count())) await p.getByText('Herstellen').first().click(); const piece = p.locator('[data-fk="set-ash_chain-legs"]'); await piece.scrollIntoViewIfNeeded(); await piece.click(); assert.equal(await piece.getAttribute('aria-checked'), 'true'); await p.waitForTimeout(900); if (dir) await p.screenshot({ path: `${dir}/bestellung-${name}.png` });
  const act = p.locator('[data-fk="act"]'); assert.equal((await act.textContent()).trim(), 'Fertigen lassen'); assert.equal(await act.isEnabled(), true); await act.click(); await p.waitForTimeout(900);
  const got = await p.evaluate(() => window.__app.character.inventory.filter((i) => i.setId === 'ash_chain').map((i) => i.slot)); assert.deepEqual(got.sort(), ['gloves', 'legs']); assert.deepEqual(errors, []); if (dir) await p.screenshot({ path: `${dir}/bestellt-${name}.png` }); console.log('✓', name); await ctx.close();
} catch (e) { code = 1; console.error('✗', name, e.message); }
await browser.close(); await server.close(); process.exit(code);
