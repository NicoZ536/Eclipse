/**
 * Jeder Untertitel jedes Films in der echten Filmanzeige: höchstens drei Zeilen, ganz im Bild und neben Aussparung und Home-Leiste, lange genug zu lesen.
 *   [KERN=webkit] node e2e/untertitel.mjs [bilderordner]     Bild je Größe mit dem längsten Text
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
const [dir] = process.argv.slice(2); if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen(); const browser = await chromium.launch(); let bad = 0;
for (const [name, W, H, touch, inset] of [['iphone', 852, 393, true, [59, 59, 21]], ['leiste', 852, 283, true, [59, 59, 21]], ['pc', 1440, 900, false, [0, 0, 0]]]) for (const scale of [1, 1.3]) {
  const c = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2 }), p = await c.newPage(); await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 90_000 }); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60_000 }); await p.addStyleTag({ content: `:root{--sl:${inset[0]}px;--sr:${inset[1]}px;--sb:${inset[2]}px}` }); await p.evaluate((k) => window.__app.updateSettings((s) => { s.uiScale = k; }), scale); await p.waitForTimeout(400);
  const r = await p.evaluate(async ([l, rr, b]) => {
    const [{ SCRIPTS }, { scriptOf }, { isLate }, { barsFor }] = await Promise.all([import('/src/film/script.ts'), import('/src/film/late.ts'), import('/src/film/live.ts'), import('/src/film/frame.ts')]), src = await (await fetch('/src/contracts/film.ts?raw')).text(); for (const id of new Set([...src.matchAll(/'([a-z]+(?:_[a-z]+)?)'/g)].map((m) => m[1]))) { try { for (let i = 0; i < 60 && !SCRIPTS[id] && isLate(id); i++) { scriptOf(id); await new Promise((ok) => setTimeout(ok, 50)); } } catch { /* kein Film */ } }
    const box = document.createElement('div'), t = document.createElement('p'); box.className = 'film'; box.style.background = '#2a4a5c'; t.className = 'film-text on'; box.append(t); (document.querySelector('#ui') ?? document.body).append(box); box.style.setProperty('--low', `${Math.round(barsFor(innerWidth / innerHeight).bottom * innerHeight)}px`); await document.fonts.ready;
    let films = 0, lines = 0, longest = ''; const wrong = []; for (const [id, s] of Object.entries(SCRIPTS)) { if (!s) continue; films++; for (const x of s.captions) { lines++; t.textContent = x.text; const g = document.createRange(); g.selectNodeContents(t); const q = g.getBoundingClientRect(), n = Math.round(q.height / (parseFloat(getComputedStyle(t).lineHeight) || 1)); if (x.text.length > longest.length) longest = x.text; const say = (w) => wrong.push(`${id}: „${x.text}“ ${w}`); if (n > 3) say(`${n} Zeilen`); if (q.left < l || q.right > innerWidth - rr || q.bottom > innerHeight - b || q.top < 0) say(`ragt hinaus (${[q.left, q.top, q.right, q.bottom].map(Math.round)})`); if ((x.to - x.from) * 1000 < x.text.length * 38) say(`steht nur ${(x.to - x.from).toFixed(1)} s`); } } t.textContent = longest; return { films, lines, wrong };
  }, inset);
  if (dir) { await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/${name}-${scale}.png` }); } if (r.wrong.length || r.films < 20) bad++; console.log(`${r.wrong.length || r.films < 20 ? '✗' : '✓'} ${name}, Schrift ${scale}: ${r.films} Filme, ${r.lines} Untertitel${r.wrong.slice(0, 12).map((x) => `\n   ${x}`).join('')}`); await c.close();
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
