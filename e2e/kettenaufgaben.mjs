/**
 * Bilder jeder Aufgabe auf den Kettengliedern und der Wahl am Rastplatz, wenige Sekunden nach Beginn.
 * VITE_ETAPPEN=5 node e2e/kettenaufgaben.mjs <ordner> [--size 393x852] [--nur cart,winch]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= '5';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen(); const { TASKS } = await server.ssrLoadModule('/src/data/climb.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
await page.evaluate(() => { const app = window.__app; app.createCharacter('Probe', 'arcanist'); app.updateSettings((s) => { s.quality = 'low'; }); const p = app.profile, s = p.story; app.character.level = 29; s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper']) s.bosses[b] = 'wanderer'; for (const b of ['chain_father', 'chain_daughter']) s.flags[`boss_${b}`] = 1; (s.chapters ??= {}).skychain = { stage: 5, free: 0, have: 0, fails: 0, n: 12, log: [] }; s.climb = { best: 16 }; app.startExpedition('skychain', 'wanderer', 'free'); });
await page.waitForFunction(() => window.__app.session?.state.run.climb && window.__app.screen === 'game', null, { timeout: 90000 }); await page.waitForTimeout(4000);
const put = (place) => page.evaluate((k) => { const w = window.__app.session.world, r = w.map.rooms[k % 12]; for (const h of w.heroes) { const f = w.freeSpot(r.x, r.z + 2, h.radius); h.x = h.px = f.x; h.z = h.pz = f.z; h.stats.maxHp = h.hp = 1e7; w.status(h, 'invulnerable', 60); } }, place);
/** Offene Segen vorher beantworten */ const shut = async () => { for (let i = 0; i < 8 && (await page.$('.dialog-veil')); i++) { await page.evaluate(() => document.querySelector('.dialog-veil .gift, .dialog-veil .gift button, .dialog-veil .talk-row, .dialog-veil button')?.click()); await page.waitForTimeout(900); } };
let k = 0; for (const task of opt('nur', Object.keys(TASKS).join(',')).split(',')) {
  const place = [1, 2, 3, 4, 7, 8, 9, 10][k++ % 8]; await page.evaluate(async ([t, at]) => { const { ROUTES } = await import('/src/data/climb.ts'), w = window.__app.session.world, m = w.mem.climb, c = w.state.run.climb; ROUTES[0].tasks.fill(t); c.route = 'stairs'; for (const x of [...w.state.actors]) if (x.team === 'foes') w.removeActor(x.id); w.mem.fights = []; for (const g of w.state.gates) g.closed = false; w.state.run.cleared = []; Object.assign(m, { at, phase: 'walk', fought: false, beat: null }); c.height = at - 1 - Math.floor(at / 6); }, [task, place]);
  await shut(); await put(place); await page.waitForTimeout(6500); await page.screenshot({ path: `${dir}/${task}_${width}.png` });
}
await page.evaluate(() => { const w = window.__app.session.world, m = w.mem.climb; for (const x of [...w.state.actors]) if (x.team === 'foes') w.removeActor(x.id); w.mem.fights = []; Object.assign(m, { at: 6, phase: 'walk', beat: null }); w.state.run.climb.height = 5; }); await shut(); await put(6); await page.waitForSelector('.dialog-veil', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(3000); await page.screenshot({ path: `${dir}/rastplatz_${width}.png` });
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
