// Bedient Konsole, Aufzeichnung und Prüfungen des Editors mit echter Maus und Tastatur und weist die Wirkung im laufenden Spiel nach.
// npm run dev, dann: node e2e/editor-konsole-pruefen.mjs [konsole|aufzeichnung|waechter|pruefungen …] · Adresse über URL=, Bilder nach BILDER=<ordner>
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const wanted = process.argv.slice(2), shots = process.env.BILDER, failed = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

/** Öffnet einen eigenen Editor. Jeder Teil läuft für sich, damit einer den anderen nicht beeinflusst. */
async function editor(name, size = { width: 1366, height: 768 }) {
  const context = await browser.newContext({ viewport: size, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }), p = await context.newPage(), noise = [];
  p.on('pageerror', (e) => { if (!/Probefehler/.test(e.message)) noise.push(e.stack ?? e.message); });
  await p.goto(process.env.URL ?? 'http://127.0.0.1:5173/editor.html'); await p.waitForFunction(() => window.__editor?.game?.kit, null, { timeout: 60_000 }); p.setDefaultTimeout(9000);
  // Ohne Grafikkarte dauert ein Bild fast eine Sekunde. Gezeichnet wird darum nur jedes 40., die Simulation läuft unverändert weiter.
  const thin = () => ask(() => { const r = window.__editor.game.kit.render, draw = r.frame.bind(r); let n = 0; r.frame = (s, dt) => { if (window.__draw || n++ % 40 === 0) draw(s, dt); }; }); const start = Date.now();
  const ok = (what, good, more = '') => { console.log(`${((Date.now() - start) / 1000).toFixed(0).padStart(3)}s ${good ? '✓' : '✗'} ${name}: ${what}${good || more === '' ? '' : ` → ${JSON.stringify(more)}`}`); if (!good) failed.push(`${name}: ${what}`); };
  const ask = (fn, arg) => p.evaluate(fn, arg), until = (fn, arg, ms = 30_000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  const pic = async (id) => { if (!shots) return; await ask(() => { window.__draw = true; return new Promise((r) => { const off = window.__editor.game.on('frame', () => { off(); r(); }); }); }); await p.screenshot({ path: `${shots}/${name}-${id}.png` }); await ask(() => { window.__draw = false; }); };
  /** Ragt etwas aus seinem Fenster oder ist beschnitten? */
  const fits = (panel) => ask((id) => { const host = document.querySelector(`[data-panel="${id}"]`), r = host.getBoundingClientRect(); return [...host.querySelectorAll('button, input, select, textarea')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && e.checkVisibility() && !e.closest('.ed-scroll, .co-list, [data-scrolls]') && (b.right > r.right + 1 || b.left < r.left - 1 || b.bottom > r.bottom + 1); }).map((e) => e.title || e.getAttribute('aria-label') || e.textContent).slice(0, 5); }, panel);
  const type = async (line) => { await p.click('.co-in'); await p.keyboard.type(line); }, enter = async (line) => { await type(line); await p.keyboard.press('Enter'); };
  await thin(); return { p, ok, ask, until, thin, pic, fits, type, enter, context, done: async () => { ok('keine Fehler auf der Seite', !noise.length, noise.slice(0, 3)); await context.close(); } };
}

const PARTS = {
  async konsole() {
    const { p, ok, ask, until, pic, fits, type, enter, done } = await editor('konsole');
    await p.click('[data-tab="console"]'); await pic('leer');
    await enter('scene.start woods "" wanderer 7'); ok('Befehl startet eine Szene', await until(() => window.__editor.game.kit.world?.map.regionId === 'woods'));
    await until(() => window.__editor.game.kit.world.state.tick > 5, null, 60_000);
    await type('tele'); ok('bester Vorschlag ganz sichtbar', await until(() => { const b = document.querySelector('.co-pop button'), h = document.querySelector('[data-panel=console]'); return b && b.getBoundingClientRect().top >= h.getBoundingClientRect().top; }, null, 3000)); ok('Vorschläge beim Tippen', await until(() => document.querySelector('.co-pop button span')?.textContent === 'player.teleport')); await pic('vorschlag');
    await p.keyboard.press('Tab'); ok('Tab übernimmt den Befehl', (await p.inputValue('.co-in')) === 'player.teleport()'); ok('Hilfe nennt die Angabe', (await p.textContent('.co-help')).includes('x: Zahl'));
    const goal = await ask(() => { const w = window.__editor.game.kit.world, r = w.map.rooms[1]; return w.freeSpot(r.x, r.z, 0.5); });
    await p.keyboard.type(`${goal.x.toFixed(2)}, 0, ${goal.z.toFixed(2)}`); await p.keyboard.press('Enter');
    ok('Spieler steht am Ziel', await until((g) => { const k = window.__editor.game.kit, a = k.world.actor(k.session.localId); return Math.hypot(a.x - g.x, a.z - g.z) < 1.5; }, goal, 4000));
    await enter('scene.start(ent'); ok('erlaubte Werte werden genannt', !(await p.locator('.co-pop button').count()), 'es gibt kein Gebiet „ent“'); await p.keyboard.press('Control+A'); await p.keyboard.press('Delete');
    await enter('entity.spawn(wolf'); await p.keyboard.press('Control+A'); await p.keyboard.press('Delete');
    const foe = await ask(() => window.__editor.game.kit.catalog.enemies[0].id), before = await ask(() => window.__editor.game.kit.world.state.actors.length);
    await enter(`entity.spawn(${foe}); game.pause; debug.snapshot(vorher)`); ok('mehrere Befehle auf einmal', await until((n) => window.__editor.game.kit.world.state.actors.length > n && window.__editor.game.kit.clock.paused, before, 5000));
    await until(() => document.querySelectorAll('.co-row.out .ed-tw').length > 1); await p.locator('.co-row.out .ed-tw').last().click(); ok('Ergebnis als Baum', (await p.locator('.co-text .ed-json').count()) > 0); await pic('ergebnis');
    await p.locator('.co-row.out').last().hover(); await p.locator('.co-row.out .co-copy').last().click(); ok('Ergebnis kopiert', (await ask(() => navigator.clipboard.readText())).includes('"actors"'));
    await enter('player.setHealth(11)'); await enter('debug.diff(vorher)'); ok('Vergleich nennt das geänderte Leben', await until(() => document.querySelector('.co-row.out:last-of-type')?.textContent.includes('.hp')), await p.locator('.co-row').last().textContent());
    await enter('player.telport(1)'); ok('Tippfehler bietet den richtigen Befehl an', await until(() => document.querySelector('.co-hints button')?.textContent === 'player.teleport'));
    await enter('alert(1)'); ok('fremder Code wird abgewiesen', await until(() => [...document.querySelectorAll('.co-row.error')].some((e) => e.textContent.includes('„alert“ gibt es nicht'))));
    await p.click('.co-in'); await p.keyboard.press('ArrowUp'); ok('Pfeil nach oben holt die letzte Eingabe', (await p.inputValue('.co-in')) === 'alert(1)'); await p.keyboard.press('ArrowUp'); ok('und die davor', (await p.inputValue('.co-in')) === 'player.telport(1)'); await p.keyboard.press('Control+A'); await p.keyboard.press('Delete');
    await ask(() => { const w = window.__editor.game.kit.window; for (let i = 0; i < 3; i++) w.console.warn('Probe aus dem Spiel'); w.setTimeout(() => { throw new w.Error('Probefehler'); }); });
    ok('gleiche Meldungen gezählt', await until(() => [...document.querySelectorAll('.co-row.warn')].some((e) => e.textContent.includes('Probe aus dem Spiel') && e.textContent.includes('3×'))));
    ok('Fehler aus dem Spiel mit Stapel', await until(() => [...document.querySelectorAll('.co-row.error')].some((e) => e.textContent.includes('Probefehler') && e.querySelector('.ed-tw')))); await p.locator('.co-row.error', { hasText: 'Probefehler' }).locator('.ed-tw').click(); ok('Stapel klappt auf', (await p.locator('.co-stack').count()) === 1); await pic('stapel');
    await p.fill('.co input[type=search]', 'Probefehler'); ok('Suche filtert', await until(() => document.querySelectorAll('.co-row').length === 1)); await p.fill('.co input[type=search]', '');
    // Kurzbefehl anlegen, benutzen, nach Neustart noch da
    await p.click('[data-panel=console] [title^="Kurzbefehle, Makros"]'); await p.click('.ed-menu >> text=Neuer Kurzbefehl'); await p.fill('dialog [aria-label=Name]', 'lupe'); await p.fill('dialog [aria-label=Befehle]', 'game.setTimeScale($1)\ngame.resume'); await pic('kurzbefehl'); await p.click('dialog >> text=Sichern'); await enter('lupe 0.5'); ok('Kurzbefehl mit Angabe', await until(() => window.__editor.game.kit.clock.scale === 0.5 && !window.__editor.game.kit.clock.paused, null, 4000));
    await p.click('[data-panel=console] [title="Alle Befehle ansehen"]'); await p.fill('[aria-label="Befehl suchen"]', 'geschwindigkeit'); await p.click('.co-cmds section button'); await p.fill('dialog [aria-label=value]', '2'); await p.keyboard.press('Tab'); await pic('formular'); await p.click('dialog >> text=Ausführen'); ok('Formular führt den Befehl aus', await until(() => window.__editor.game.kit.clock.scale === 2, null, 4000)); await pic('befehle'); await p.click('[title="Liste schließen"]');
    await enter('animation.play(victory, null, true)'); await p.waitForTimeout(300); ok('Bewegung wird gezeigt', await ask(() => !document.querySelector('.co-row:last-child').classList.contains('error')));
    ok('nichts ragt heraus (1366 × 768)', !(await fits('console')).length, await fits('console'));
    await ask(() => { const L = window.__editor.dock; L.use({ root: { type: 'split', dir: 'row', sizes: [0.234, 0.766], kids: [{ type: 'tabs', tabs: ['console'], active: 'console' }, { type: 'tabs', tabs: ['viewport'], active: 'viewport' }] }, floats: [] }); }); await p.waitForTimeout(300); ok('nichts ragt heraus (320 px)', !(await fits('console')).length, await fits('console')); await type('sce'); await pic('schmal');
    await p.reload(); await p.waitForFunction(() => window.__editor?.game?.kit, null, { timeout: 120_000 }); await p.click('.co-in'); await p.keyboard.press('ArrowUp'); ok('Verlauf und Kurzbefehl nach Neustart', (await p.inputValue('.co-in')).startsWith('animation.play') && await ask(() => !!window.__editor.commands.get('kurz.lupe')));
    await done();
  },
};
const names = wanted.length ? wanted : Object.keys(PARTS);
await Promise.all(names.map(async (n) => { try { await PARTS[n](); } catch (e) { console.log(`✗ ${n}: abgebrochen`, e.message.slice(0, 600)); failed.push(`${n}: abgebrochen`); } }));
await browser.close(); console.log(failed.length ? `\n${failed.length} Mängel:\n${failed.join('\n')}` : '\nAlles in Ordnung.'); process.exit(failed.length ? 1 : 0);
