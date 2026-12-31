/**
 * Bossansage und Lebensleiste in jedem Gebiet auf dem Telefon: Nichts ragt hinaus, nichts überdeckt sich, kein Name ist gekürzt.
 *   [KERN=webkit] node e2e/bossanzeige.mjs [bilderordner] [gebiet,gebiet], HOEHE=283 wie in Safari mit Adressleiste
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
import { overlaps } from '../src/ui/dev/overlap.mjs';
import { char } from '../src/ui/dev/scenes/util.mjs';
process.env.VITE_ETAPPEN ??= 'alle';
const [dir, want] = process.argv.slice(2), regions = want?.split(',') ?? ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (const region of regions) {
  const c = await browser.newContext({ viewport: { width: 852, height: +(process.env.HOEHE ?? 393) }, hasTouch: true, isMobile: true, deviceScaleFactor: dir ? 2 : 1 }), p = await c.newPage(), found = []; p.on('pageerror', (e) => found.push(e.message));
  if (!process.env.WORLD) await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  try {
    await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 120_000 }); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 }); await p.addStyleTag({ content: ':root{--sl:59px;--sr:59px;--sb:21px}' }); await char(p, 'guardian', 32);
    await p.evaluate((r) => { const a = window.__app, s = a.profile.story; a.updateSettings((x) => { x.quality = 'low'; }); s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper']) s.bosses[b] = 'wanderer'; const g = a.startExpedition(r, 'wanderer', 'free'); if (!g.ok) throw new Error(g.message); }, region);
    await p.waitForFunction(() => window.__app.session?.state.run.phase === 'active' && window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 90_000 }); await p.waitForTimeout(3000);
    const name = await p.evaluate(() => { const w = window.__app.session.world, me = w.actor(window.__app.session.localId), A = w.map.arena, step = w.step.bind(w); if (!A) return null; w.step = (dt) => { w.status(me, 'invulnerable', 5); step(dt); }; w.state.run.discovered = w.map.rooms.map((r) => r.id); for (const a of w.state.actors) if (a === me || a.kind === 'companion') { a.x = a.px = A.x + (a === me ? 0 : 1.5); a.z = a.pz = A.z + 4; } return true; });
    if (!name) { console.log(`– ${region}: Karte ohne Bossraum`); await c.close(); continue; }
    const look = async (part) => { for (const x of await overlaps(p)) found.push(`${part}: ${x}`); for (const x of await p.evaluate(() => [...document.querySelectorAll('.intro.on *,.bossbar.on *')].filter((e) => !e.closest('svg') && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).flatMap((e) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width) return []; return [...(r.left < 58 || r.right > innerWidth - 58 || r.bottom > innerHeight - 20 || r.top < 0 ? [`„${e.textContent}“ liegt unter dem sicheren Rand`] : []), ...(e.scrollWidth > e.clientWidth + 1 && s.overflowX !== 'visible' ? [`„${e.textContent}“ ist gekürzt`] : [])]; }))) found.push(`${part}: ${x}`); if (dir) await p.screenshot({ path: `${dir}/${region}-${part}.png` }); };
    await p.waitForFunction(() => document.querySelector('.intro.on'), null, { timeout: 30_000 }); await p.waitForTimeout(900); const title = await p.evaluate(() => document.querySelector('.intro').innerText.replace(/\s+/g, ' ').trim()); await look('ansage');
    await p.waitForFunction(() => !document.querySelector('.intro.on') && document.querySelector('.bossbar.on'), null, { timeout: 40_000 }); await p.waitForTimeout(500); await look('leiste');
    if (found.length) bad++; console.log(`${found.length ? '✗' : '✓'} ${region}: ${title}${found.map((x) => `\n   ${x}`).join('')}`);
  } catch (e) { bad++; console.log(`✗ ${region}: ${String(e.message).slice(0, 260)} ${found.slice(0, 2).join(' | ')}`); if (dir) await p.screenshot({ path: `${dir}/${region}-abbruch.png` }).catch(() => {}); }
  await c.close();
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
