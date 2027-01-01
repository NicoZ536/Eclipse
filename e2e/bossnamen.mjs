/**
 * Ansage und Lebensleiste für jeden Boss und Zwischengegner des Spiels, auch für die, deren Karte bossanzeige.mjs nicht betritt: Nichts ragt hinaus, nichts überdeckt sich, kein Name ist gekürzt.
 * Alle treten nacheinander in derselben Arena auf, jeder mit sechs Zuständen an der Leiste, einmal in der letzten Phase und einmal taumelnd. Welche Karte darunterliegt, prüft bossanzeige.mjs.
 *   [KERN=webkit|firefox] node e2e/bossnamen.mjs [bilderordner] [namen,…]       HOEHE=283,393 · SCHRIFT=1,1.3
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
import { overlaps } from '../src/ui/dev/overlap.mjs';
import { char } from '../src/ui/dev/scenes/util.mjs';
process.env.VITE_ETAPPEN ??= 'alle';
const [dir, want] = process.argv.slice(2), heights = (process.env.HOEHE ?? '283,393').split(',').map(Number), scales = (process.env.SCHRIFT ?? '1,1.3').split(',').map(Number); if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await browser.newContext({ viewport: { width: 852, height: heights[0] }, hasTouch: true, isMobile: true, deviceScaleFactor: dir ? 2 : 1 }), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); let bad = 0;
await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 120_000 }); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 }); await p.addStyleTag({ content: ':root{--sl:59px;--sr:59px;--sb:21px}' }); await char(p, 'guardian', 32);
await p.evaluate(() => { const a = window.__app; a.updateSettings((x) => { x.quality = 'low'; }); const g = a.startExpedition('woods', 'wanderer', 'free'); if (!g.ok) throw new Error(g.message); });
await p.waitForFunction(() => window.__app.session?.state.run.phase === 'active' && window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 90_000 }); await p.waitForTimeout(3000);
/* Die Welt läuft weiter, aber keiner handelt: Geprüft wird die Anzeige, nicht der Kampf */
const ids = (await p.evaluate(async () => { const { Enemies } = await import('/src/sim/registry.ts'), w = window.__app.session.world, step = w.step.bind(w); w.step = (dt) => { for (const a of w.state.actors) { a.action = a.mem.show ?? null; if (a.team !== 'foes') w.status(a, 'invulnerable', 5); } step(dt); }; w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); return Enemies.all().filter((d) => d.boss || d.midboss).map((d) => d.id); })).filter((id) => !want || want.split(',').includes(id));
const look = () => p.evaluate(() => [...document.querySelectorAll('.intro.on *,.bossbar.on *')].filter((e) => !e.closest('svg') && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).flatMap((e) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width) return []; return [...(r.left < 58 || r.right > innerWidth - 58 || r.bottom > innerHeight - 20 || r.top < 0 ? [`„${e.textContent}“ liegt unter dem sicheren Rand`] : []), ...(e.scrollWidth > e.clientWidth + 1 && s.overflowX !== 'visible' ? [`„${e.textContent}“ ist gekürzt`] : [])]; }));
for (const height of heights) for (const scale of scales) {
  await p.setViewportSize({ width: 852, height }); await p.evaluate((k) => window.__app.updateSettings((s) => { s.uiScale = k; }), scale); await p.waitForTimeout(500); let good = 0;
  for (const id of ids) {
    const found = [], check = async (part) => { for (const x of [...(await overlaps(p)), ...(await look())]) found.push(`${part}: ${x}`); if (dir) await p.screenshot({ path: `${dir}/${id}-${height}-${scale}-${part}.png` }); };
    await p.evaluate((b) => { const w = window.__app.session.world, me = w.actor(window.__app.session.localId); w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); const a = w.spawnEnemy(b, me.x + 5, me.z + 5, {}); w.mem.held = a.id; w.emit(a.midboss ? { type: 'midboss', actorId: a.id, midboss: b, what: 'intro' } : { type: 'bossIntro', actorId: a.id, bossId: b }); }, id);
    try {
      await p.waitForFunction(() => document.querySelector('.intro.on'), null, { timeout: 8000 }); await p.waitForTimeout(700); await check('ansage'); await p.waitForFunction(() => !document.querySelector('.intro.on') && document.querySelector('.bossbar.on'), null, { timeout: 15_000 });
      await p.evaluate(() => { const w = window.__app.session.world, a = w.actor(w.mem.held), b = a.boss ?? a.midboss; if (b?.phases) b.phase = b.phases; a.hp = a.stats.maxHp * 0.3; for (const s of ['burn', 'poison', 'chill', 'shock', 'mark', 'bleed', 'weak', 'slow']) try { w.status(a, s, 20); } catch { /* gibt es hier nicht */ } }); await p.waitForTimeout(700); await check('leiste');
      await p.evaluate(() => { const w = window.__app.session.world, a = w.actor(w.mem.held); a.poise = 0; }); await p.waitForTimeout(200); await check('taumelt');
      /* große Titel über der vollen Leiste: neue Phase, dann gefallen */ const title = async (part, ev) => { await p.evaluate((e) => { const w = window.__app.session.world, a = w.actor(w.mem.held); w.emit(a.midboss ? { type: 'midboss', actorId: a.id, midboss: a.defId, what: e === 'bossDown' ? 'down' : 'turn' } : { type: e, actorId: a.id, bossId: a.defId, phase: 2, x: a.x, z: a.z }); }, ev); if (await p.waitForFunction((c) => document.querySelector(`.titles .zone.${c}:not(.out)`), ev === 'bossDown' ? 'fallen' : 'phase', { timeout: 6000 }).then(() => true, () => false)) { await p.waitForTimeout(650); await check(part); } }; if (!(await p.evaluate(() => !!window.__app.session.world.actor(window.__app.session.world.mem.held).midboss))) await title('phase', 'bossPhase'); await title('gefallen', 'bossDown');
    } catch (e) { found.push(String(e.message).split('\n')[0]); if (dir) await p.screenshot({ path: `${dir}/${id}-${height}-${scale}-abbruch.png` }).catch(() => {}); }
    found.push(...errors.splice(0)); if (found.length) { bad++; console.log(`✗ ${id}, ${height} Punkte, Schrift ${scale}${[...new Set(found)].map((x) => `\n   ${x}`).join('')}`); } else good++;
  }
  console.log(`${good} von ${ids.length} in Ordnung: ${height} Punkte, Schrift ${scale}`);
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
