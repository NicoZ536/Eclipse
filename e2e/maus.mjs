/**
 * Spielen am PC: eigener Mauszeiger je Lage, Blocken mit der rechten Maustaste, Tasten in der Leiste, Umstellung alter Belegungen.
 * node e2e/maus.mjs [--bilder ordner]
 */
import assert from 'node:assert/strict';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
const i = process.argv.indexOf('--bilder'), dir = i < 0 ? null : process.argv[i + 1];
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message)); const ok = (t) => console.log('✓ ' + t), wait = (ms) => p.waitForTimeout(ms);
const cursor = (sel) => p.evaluate((s) => { const e = s === 'point' ? null : document.querySelector(s); return e ? getComputedStyle(e).cursor : ''; }, sel), at = (x, y) => p.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, [x, y]);
const until = (f, a) => p.waitForFunction(f, a, { timeout: 90_000 });
let code = 0; try {
  await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await until(() => window.__app?.screen === 'title'); await wait(800);
  await p.mouse.move(640, 300); assert.match(await cursor('#game'), /zeiger/); assert.match(await cursor('#ui button:not(:disabled)'), /waehlen/); ok('Hauptmenü: Dolch, auf Knöpfen golden');
  await p.evaluate(() => { const a = window.__app; a.updateSettings((s) => { s.quality = 'low'; }); a.createCharacter('Torvald', 'guardian'); a.enterHub(); }); await until(() => window.__app.session?.map.regionId === 'hub' && document.querySelector('#ui.in-game')); await wait(500);
  assert.match(await cursor('#game'), /zeiger/); ok('Zuflucht: Dolch');
  // Vertretung nach einem Tastendruck: Bild, Lage der Spitze, sichtbar ja/nein
  const stand = () => p.evaluate(() => { const e = document.querySelector('#zeiger'), r = e.getBoundingClientRect(); return { on: !e.hidden, image: e.style.backgroundImage, x: r.x, y: r.y }; });
  assert.equal((await stand()).on, false); await p.keyboard.press('KeyW'); let s = await stand(); assert.equal(s.on, true); assert.match(s.image, /zeiger/); assert.deepEqual([s.x, s.y], [638, 298]); if (dir) await p.screenshot({ path: `${dir}/taste.png` });
  await wait(1500); assert.equal((await stand()).on, true); await p.mouse.move(700, 320); assert.equal((await stand()).on, false); ok('Taste gedrückt: Zeiger bleibt an seiner Stelle sichtbar, bis die Maus sich bewegt');
  await p.evaluate(() => { const a = window.__app; a.profile.story.unlockedRegions = ['woods']; a.startExpedition('woods', 'wanderer'); }); await until(() => window.__app.session?.map.regionId === 'woods' && document.querySelector('#ui.in-game:not(.busy) .medal.act')); await wait(4000);
  await p.mouse.move(760, 300); await until(() => document.querySelector('#ui').classList.contains('mouse')); assert.match(await at(760, 300), /zielen|erfasst/); ok('Kampfgebiet: Zielzeiger auf der Spielfläche');
  await p.keyboard.down('KeyD'); await wait(300); await p.keyboard.up('KeyD'); s = await stand(); assert.equal(s.on, true); assert.match(s.image, /zielen|erfasst/); assert.deepEqual([s.x, s.y], [744, 284]); if (dir) await p.screenshot({ path: `${dir}/taste-kampf.png` }); ok('Laufen mit Tasten: Zielzeiger bleibt stehen');
  const me = () => p.evaluate(() => { const s = window.__app.session, m = s.state.actors.find((x) => x.id === s.localId); return { guard: m.guarding, action: m.action?.id ?? null }; });
  await p.mouse.down({ button: 'right' }); await until(() => { const s = window.__app.session; return s.state.actors.find((x) => x.id === s.localId).guarding; }); await wait(150);
  assert.equal(await p.evaluate(() => document.querySelector('.medal.act').classList.contains('pressed')), true); if (dir) await p.screenshot({ path: `${dir}/blocken.png` }); await wait(1200); assert.equal((await me()).guard, true); ok('Rechte Maustaste gehalten: Deckung steht, Symbol leuchtet');
  await p.mouse.down({ button: 'left' }); await wait(150); await p.mouse.up({ button: 'left' }); await p.mouse.up({ button: 'right' }); await until(() => { const s = window.__app.session, m = s.state.actors.find((x) => x.id === s.localId); return !m.guarding && !m.action; }); ok('Losgelassen: Deckung fällt');
  await p.keyboard.down('KeyC'); await until(() => { const s = window.__app.session; return /heavy|_h$/.test(s.state.actors.find((x) => x.id === s.localId).action?.id ?? ''); }); await p.keyboard.up('KeyC'); ok('C: schwerer Angriff');
  const keys = await p.evaluate(() => [...document.querySelectorAll('.medal.act kbd')].map((k) => k.getAttribute('aria-label') ?? k.textContent)); assert.deepEqual(keys, ['Rechte Maustaste', 'C']); ok('Leiste zeigt beide Tasten');
  const foe = await p.evaluate(() => { const w = window.__app.session.world, m = w.actor(window.__app.session.localId), f = w.spawnEnemy('cursed_knight', m.x + 3, m.z, { level: 1 }); f.stats.moveSpeed = 0; w.status(m, 'invulnerable', 60); return f.id; }); await wait(1200);
  const q = await p.evaluate((id) => { const a = window.__app, f = a.session.world.actor(id); return a.render.worldToScreen(f.x, 1, f.z); }, foe); await p.mouse.move(q.x, q.y); await until(() => document.body.classList.contains('caught')); assert.match(await cursor('#game'), /erfasst/); if (dir) await p.screenshot({ path: `${dir}/ziel.png` }); ok('Zeiger auf Gegner: Ziel erfasst');
  await p.evaluate(() => window.__app.emit('panel', 'inventory')); await until(() => !!document.querySelector('[data-panel="inventory"]')); assert.match(await cursor('#game'), /zeiger/); ok('Fenster offen: wieder Dolch');
  await p.evaluate(() => window.__app.emit('panel', 'map')); await until(() => !!document.querySelector('.map-view')); assert.match(await cursor('.map-view'), /greifen/); ok('Karte: Dolch mit Verschiebepfeilen');
  assert.deepEqual(errors, []);
} catch (e) { code = 1; console.error('✗', e.message, errors); if (dir) await p.screenshot({ path: `${dir}/fehler.png` }).catch(() => {}); }
await b.close(); await server.close(); process.exit(code);
