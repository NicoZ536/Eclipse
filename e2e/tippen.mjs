/**
 * Hängende Zustände: tippt schnell und wahllos auf sichtbare Knöpfe in der Zuflucht und im Wald und schließt danach alles. Danach muss das Spiel wieder frei sein.
 *   [KERN=webkit] node e2e/tippen.mjs [startwerte, sonst 1,2,3] [bilderordner]       SCHRITTE=40 Tipper je Runde · ORT=hub|woods
 * Geprüft wird nach jeder Runde: kein Fenster und kein Schleier bleibt stehen, das Spiel läuft weiter, der Held geht mit dem Stick, keine Fehler. Nebenbei: Knöpfe, deren Mitte unter der Aussparung oder der Home-Leiste liegt.
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
import { fakeSocial } from '../src/ui/dev/socialplugin.mjs';
import { play } from '../src/ui/dev/scenes/util.mjs';
process.env.VITE_ETAPPEN ??= 'alle';
const [seeds = '1,2,3', dir] = process.argv.slice(2), steps = +(process.env.SCHRITTE ?? 40), places = (process.env.ORT ?? 'hub,woods').split(','), INSET = [59, 59, 0, 21]; if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error', plugins: [fakeSocial(), { name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0; const edges = new Set();
/** Führt aus dem Spiel hinaus oder löscht etwas: nicht Gegenstand der Prüfung */
const AWAY = /Zum Titel|Aufgeben|aufgeben|Aufbrechen|Losziehen|Neuer Lauf|Überspringen|Abmelden|löschen|Löschen|Laden aus|Neu laden|Vollbild/;
for (const place of places) for (const seed of seeds.split(',').map(Number)) {
  const ctx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: dir ? 2 : 1 }), p = await ctx.newPage(), errors = [], name = `${place}-${seed}`; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/api\/|503|Failed to load/.test(m.text() + (m.location?.().url ?? ''))) errors.push(m.text()); });
  await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 120_000 }); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 }); await p.addStyleTag({ content: `:root{${['l', 'r', 't', 'b'].map((k, i) => `--s${k}:${INSET[i]}px`).join(';')}}` });
  await p.evaluate(() => window.__app.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_turn', 'tip_keep']; })); await play(p, place, 'guardian', 17);
  await p.evaluate(() => { const w = window.__app.session.world, me = w.actor(window.__app.session.localId), step = w.step.bind(w); w.step = (dt) => { w.status(me, 'invulnerable', 5); step(dt); }; });
  let s = seed * 7919; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, log = [], cdp = await ctx.newCDPSession(p), touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  /** Sichtbare Knöpfe der obersten Ebene, wie sie der Finger trifft */
  const targets = () => p.evaluate(([away, [l, r, , b]]) => { const re = new RegExp(away), out = [], low = []; for (const e of document.querySelectorAll('#ui button, #ui [role=tab], #ui [role=switch], #ui .cell.it, #ui .minimap')) { const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, text = `${e.getAttribute('aria-label') ?? ''} ${e.textContent}`.trim().replace(/\s+/g, ' ').slice(0, 40); if (q.width < 4 || e.disabled || re.test(text)) continue; const hit = document.elementFromPoint(x, y); if (!hit || !(e.contains(hit) || hit.contains(e))) continue; out.push([x, y, text || String(e.className)]); if (x < l || x > innerWidth - r || y > innerHeight - b) low.push(`${e.closest('[data-panel]')?.dataset.panel ?? 'Anzeige'}: ${text || e.className} (${Math.round(x)}, ${Math.round(y)})`); } return { out, low }; }, [AWAY.source, INSET]);
  try {
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < steps; i++) {
        const { out, low } = await targets(); for (const x of low) edges.add(x); if (!out.length) { await p.waitForTimeout(150); continue; } const [x, y, text] = out[Math.floor(rnd() * out.length)]; log.push(text);
        const times = rnd() < 0.25 ? 2 : 1; for (let k = 0; k < times; k++) { await touch('touchStart', { x, y, id: 1 }); await touch('touchEnd'); } if (rnd() < 0.5) await p.waitForTimeout(rnd() * 160);
        if ((await p.evaluate(() => window.__app.screen)) !== 'game') throw new Error('hat das Spiel verlassen');
      }
      // Alles schließen, wie ein Spieler es täte
      for (let i = 0; i < 14; i++) { const open = await p.evaluate(() => [...document.querySelectorAll('.window,.ask,.dialog-veil,.soc-sheet')].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length); if (!open) break; await p.keyboard.press('Escape'); await p.waitForTimeout(450); }
      await p.waitForTimeout(700); const state = () => p.evaluate(() => { const a = window.__app, me = a.session.state.actors.find((x) => x.id === a.session.localId); return { time: a.session.state.time, x: me.x, z: me.z, paused: a.paused, windows: [...document.querySelectorAll('.window,.ask,.dialog-veil')].map((e) => e.className), hud: +getComputedStyle(document.querySelector('.layer-hud')).opacity, over: (() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e?.closest('#ui') ? `${e.tagName}.${e.className}` : ''; })() }; });
      const a = await state(); let b = a, far = 0; for (const [dx, dy] of [[50, 0], [-50, 0], [0, 50], [0, -50]]) { await touch('touchStart', { x: 160, y: 270, id: 2 }); await touch('touchMove', { x: 160 + dx, y: 270 + dy, id: 2 }); await p.waitForTimeout(450); await touch('touchEnd'); b = await state(); far = Math.max(far, Math.hypot(b.x - a.x, b.z - a.z)); if (far > 0.3) break; }
      const wrong = [...(a.windows.length ? [`bleibt offen: ${a.windows}`] : []), ...(a.paused || b.time <= a.time ? ['das Spiel steht'] : []), ...(a.hud < 0.9 ? [`Anzeige verblasst (${a.hud})`] : []), ...(a.over && !/CANVAS/.test(a.over) ? [`über dem Bild liegt ${a.over}`] : []), ...(far <= 0.3 ? ['der Stick bewegt nichts'] : []), ...errors.splice(0)];
      if (wrong.length) { bad++; console.log(`✗ ${name}, Runde ${round + 1}: ${wrong.join('; ')}\n   zuletzt: ${log.slice(-14).join(' > ')}`); if (dir) await p.screenshot({ path: `${dir}/${name}-${round + 1}.png` }); } else console.log(`✓ ${name}, Runde ${round + 1}`);
    }
  } catch (e) { bad++; console.log(`✗ ${name}: ${String(e.message).slice(0, 300)}\n   zuletzt: ${log.slice(-10).join(' > ')}`); if (dir) await p.screenshot({ path: `${dir}/${name}-abbruch.png` }).catch(() => {}); }
  await ctx.close();
}
if (edges.size) { console.log(`Mitte unter dem sicheren Rand:\n   ${[...edges].join('\n   ')}`); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
