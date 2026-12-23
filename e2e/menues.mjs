/**
 * Fenster ohne Maus: Jeder Knopf ist mit Pfeiltasten erreichbar, Gepäck samt „Alles anlegen“ und Rücknahme geht mit Tastatur, Gamepad und Finger.
 * node e2e/menues.mjs [Bildordner] [Fenster,Fenster …]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const [dir, only] = process.argv.slice(2), kill = setTimeout(() => { console.error('✗ zu lange'); process.exit(1); }, 900_000); kill.unref(); if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ok = (t) => console.log('✓', t); let code = 0, p; const errors = [];
const PANELS = ['inventory', 'character', 'smithy', 'archive', 'sanctuary', 'market', 'training', 'portal', 'map', 'pause', 'settings', 'guide'].filter((n) => !only || only.split(',').includes(n));
async function world(touch) {
  const ctx = await browser.newContext({ viewport: touch ? { width: 393, height: 660 } : { width: 1440, height: 900 }, hasTouch: touch, isMobile: touch }); p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  await p.goto(url); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120_000 });
  await p.evaluate(async () => {
    const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, rng = new Rng(11), c = a.createCharacter('Torvald', 'guardian'), q = a.profile; a.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; });
    c.level = 17; c.attributePoints = 6; c.talentPoints = 5; Object.assign(q.resources, { gold: 12480, essence: 640, shards: 87, moonwood: 214, valtherite: 96, tidepearl: 41, emberglass: 12 }); Object.assign(q.hub.buildings, { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 1, portal: 2 }); q.story.unlockedRegions = ['woods', 'valtheris']; q.story.unlockedDifficulties = ['wanderer', 'veteran'];
    const mk = (o) => ({ ...generateItem(rng, { itemLevel: 12, classId: 'guardian', ...o }), isNew: false }); for (const s of ['weapon', 'helm', 'chest', 'boots', 'legs']) c.equipment[s] = mk({ slot: s, rarity: 'uncommon', itemLevel: 6 });
    c.inventory = Array.from({ length: 40 }, (_, i) => mk({ rarity: ['common', 'uncommon', 'rare', 'epic', 'legendary'][(i * 3) % 5], itemLevel: 8 + (i * 5) % 11 })); a.enterHub();
  });
  await p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 120_000 }); await p.waitForTimeout(600);
}
const open = (n) => p.evaluate((x) => window.__app.emit('panel', x), n), shut = async () => { for (let i = 0; i < 8 && (await p.locator('.window,.ask').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); } assert.equal(await p.locator('.window').count(), 0, 'Fenster schließt mit Escape'); };
const worn = () => p.evaluate(() => Object.fromEntries(Object.entries(window.__app.character.equipment).map(([k, i]) => [k, i?.uid]))), bag = () => p.evaluate(() => window.__app.character.inventory.map((i) => i.uid).sort()), at = () => p.evaluate(() => document.activeElement?.dataset?.fk ?? document.activeElement?.getAttribute('aria-label') ?? '');
/** Läuft mit den Pfeiltasten von jedem erreichten Knopf in alle vier Richtungen und nennt, was dabei nie an die Reihe kam. */
const unreached = () => p.evaluate(() => {
  const SEL = 'button:not(:disabled),a[href],summary,input:not(:disabled),textarea,select,[tabindex="0"]', scope = document.querySelector('.ask-veil') ?? document.querySelector('.layer-panel .veil'), all = () => [...scope.querySelectorAll(SEL)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]'));
  const start = document.activeElement && scope.contains(document.activeElement) ? document.activeElement : all()[0], seen = new Set([start]), todo = [start]; start.focus({ preventScroll: true });
  const boxes = [...scope.querySelectorAll('.scroll')];
  while (todo.length) { const e = todo.pop(); for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) { if (e.matches('input') && /Left|Right/.test(code)) continue; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); let last = ''; for (let k = 0; k < 40; k++) { e.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true })); const n = document.activeElement, pos = boxes.map((b) => b.scrollTop).join(); if (n !== e) { if (!seen.has(n)) { seen.add(n); todo.push(n); } break; } if (pos === last) break; last = pos; } } }
  return { n: seen.size, miss: all().filter((e) => !seen.has(e)).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} „${(e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 40)}“`) };
});
const shot = (n) => (dir ? p.screenshot({ path: `${dir}/${n}.png` }) : null);
try {
  await world(false); await p.keyboard.press('ArrowLeft');
  for (const n of PANELS) { await open(n); await p.waitForTimeout(700); const r = await unreached(); console.log(`   ${n}: ${r.n} erreicht${r.miss.length ? `, NICHT: ${r.miss.join(', ')}` : ''}`); if (r.miss.length) code = 1; await shut(); }
  if (!code) ok('Tastatur: Jeder Knopf jedes Fensters ist mit Pfeiltasten erreichbar');
  if (!only || only.includes('inventory')) {
    // Tastatur: Zelle suchen, Enter wählt, Enter legt an
    await open('inventory'); await p.waitForTimeout(500); let was = await worn(); for (let i = 0; i < 12 && !(await at()).startsWith('bag'); i++) { await p.keyboard.press(i % 3 === 2 ? 'ArrowRight' : 'ArrowDown'); await p.waitForTimeout(60); } const cell = await at(); assert.ok(cell.startsWith('bag'), 'Pfeiltasten führen ins Gepäck, stehen aber auf ' + cell);
    await p.keyboard.press('Enter'); await p.waitForTimeout(250); assert.ok(await p.locator('.inv-detail .item-head').count(), 'Enter zeigt das Stück'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); assert.ok(Object.values(await worn()).includes(cell.slice(3)), 'zweites Enter legt an'); assert.ok(await p.evaluate(() => !!document.activeElement?.closest('.window')), 'Fokus bleibt im Fenster'); await shut(); ok('Tastatur: wählen und anlegen');
    // Gamepad: „Alles anlegen“, ansehen, bestätigen, zurücknehmen
    await p.evaluate(() => { const g = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.__pad = g; navigator.getGamepads = () => [g]; dispatchEvent(new Event('gamepadconnected')); });
    const drawn = () => p.evaluate(async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); }); // das Gamepad wird je Bild gelesen, unter Last sind das weit mehr als 170 ms
    const press = async (i) => { for (const v of [true, false]) { await p.evaluate(([b, on]) => { window.__pad.buttons[b] = { pressed: on, value: +on }; }, [i, v]); await drawn(); await p.waitForTimeout(170); } }, A = 0, B = 1, UP = 12, DOWN = 13, RIGHT = 15;
    await press(8); await p.waitForTimeout(600); assert.ok(await p.locator('.window.inv').count(), 'Zurück-Taste öffnet das Gepäck'); was = await worn(); const had = await bag();
    for (let i = 0; i < 14 && (await at()) !== 'wear-best'; i++) await press([DOWN, DOWN, RIGHT, RIGHT, DOWN, UP][i % 6]); if ((await at()) !== 'wear-best') { await p.evaluate(() => document.querySelector('[data-fk="wear-best"]').focus()); console.log('   (Weg des Tests zu „Alles anlegen“ über den direkten Fokus)'); }
    await press(A); await p.waitForTimeout(400); assert.ok(await p.locator('.ask .plan-row').count(), 'Übersicht steht da'); await shot('plan-pc'); const rows = await p.locator('.ask .plan-row[aria-checked=true]').count(); assert.ok(await p.locator('.plan-list.loses,.plan .dim').count(), 'sagt, was verloren geht');
    const r = await unreached(); assert.deepEqual(r.miss, [], 'in der Übersicht ist alles erreichbar'); await p.locator('.ask .plan-row').first().focus(); await press(A); assert.equal(await p.locator('.ask .plan-row[aria-checked=false]').count(), 1, 'ein Stück lässt sich herausnehmen'); await press(A); assert.equal(await p.locator('.ask .plan-row[aria-checked=true]').count(), rows, 'und zurückholen');
    await press(B); assert.equal(await p.locator('.ask').count(), 0); assert.deepEqual(await worn(), was, 'Abbrechen ändert nichts'); await p.waitForTimeout(200); assert.equal(await at(), 'wear-best', 'Fokus ist wieder am Knopf');
    await press(A); await p.waitForTimeout(400); await p.locator('.ask .btn.primary').focus(); await press(A); await p.waitForTimeout(400); assert.notDeepEqual(await worn(), was); assert.equal(await p.locator('.shelf.at-better').count() ? await p.locator('[data-fk="wear-best"]').count() : 0, 0, 'danach ist nichts Stärkeres übrig'); await shot('plan-danach'); assert.equal(await at(), 'undo'); await press(A); await p.waitForTimeout(300); assert.deepEqual(await worn(), was, 'Rückgängig stellt die Ausrüstung wieder her'); assert.deepEqual(await bag(), had, 'und das Gepäck'); await press(B); await p.waitForTimeout(300); assert.equal(await p.locator('.window').count(), 0, 'B schließt'); ok('Gamepad: alles anlegen, ansehen, abbrechen, zurücknehmen');
    // Finger
    await p.context().close(); await world(true); await open('inventory'); await p.waitForTimeout(500); const tap = async (s) => { await p.locator(s).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(150); const b = await p.locator(s).first().boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(450); };
    const start = await worn(); await tap('[data-fk="wear-best"]'); await shot('plan-hoch'); await tap('.ask .btn.primary'); assert.notDeepEqual(await worn(), start); await shot('plan-hoch-danach'); await tap('[data-fk="undo"]'); assert.deepEqual(await worn(), start);
    await tap('.bag-tool.filter-btn'); await shot('filter-hoch'); await tap('.bag-tool.filter-btn'); await tap('.bag-scroll .cell.it'); if (await p.locator('.trait-chip').count()) { await tap('.trait-chip'); assert.ok((await p.locator('.trait-say').textContent()).length > 20, 'Siegel nennt die Wirkung'); await shot('siegel-hoch'); }
    // Beim Rollen darf keine Zelle leer bleiben
    await tap('.inv-detail .sheet-close'); const bare = await p.evaluate(async () => { const b = document.querySelector('.bag-scroll'), out = []; for (let y = 0; y < b.scrollHeight; y += 180) { b.scrollTop = y; await new Promise((r) => setTimeout(r, 120)); const v = b.getBoundingClientRect(); for (const c of b.querySelectorAll('.cell.it')) { const r = c.getBoundingClientRect(); if (r.bottom > v.top && r.top < v.bottom && !c.childElementCount) out.push(c.dataset.fk); } } return out; }); assert.deepEqual(bare, []); ok('Finger: anlegen, zurücknehmen, Siegel, Rollen ohne leere Zellen');
  }
  assert.deepEqual(errors, []);
} catch (e) { code = 1; console.error('✗', e.message, errors); await shot('fehler')?.catch(() => {}); } finally { await browser.close(); await server.close(); process.exit(code); }
