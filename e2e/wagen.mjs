/**
 * Entwicklerwerkzeug: der fahrende Wagen einer Bergung im echten Spiel, je Stelle ein Bild: Aufbruch, Halt mit Last in der Nähe, Tragen, Fahrt, Verteidigung.
 * node e2e/wagen.mjs <ordner> [--quest woods_flour] [--site w_heimweg] [--size 1280x720] [--dpr 1] [--nur fahrt,halt] [--cls guardian]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, [width, height] = opt('size', '1280x720').split('x').map(Number), only = opt('nur', 'start,halt,tragen,fahrt,ende').split(','), id = opt('quest', 'woods_flour'); mkdirSync(a[0], { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts'), t = questText(id), site = opt('site', t.sites[0]);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1'), hasTouch: width < 1000, isMobile: width < 1000 }); page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug&kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 });
await page.evaluate(([region, quest, cls]) => { const app = window.__app; app.updateSettings((s) => { s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; }); app.createCharacter('Test', cls); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; app.questOf = () => quest; app.startExpedition(region, 'wanderer'); }, [siteOf(site).region, { id, kind: t.kind, step: 'free', stage: 0, level: 1, site }, opt('cls', 'guardian')]);
await page.waitForFunction(() => window.__app.session?.world?.state.run.quest && window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 90000 });
await page.evaluate(() => { // Zeit von Hand, ohne Gegner am Wegrand
  let now = performance.now(), queue = []; window.requestAnimationFrame = (f) => queue.push(f); window.__frame = () => { const l = queue; queue = []; now += 1000 / 30; for (const f of l) f(now); }; const r = window.__app.render; r.gov.frame = () => 'none'; r.gov.scale = 1; r.resize();
  const w = window.__app.session.world; for (const q of w.map.rooms) (w.mem.spawned ??= {})[q.id] = true;
  window.__calm = () => { w.state.actors = w.state.actors.filter((o) => o.team === 'heroes'); }; window.__to = (p, d = 2.4) => { for (const h of w.heroes) { const s = w.freeSpot(p.x + d, p.z + d * 0.6, 0.5); h.x = h.px = s.x; h.z = h.pz = s.z; h.stats.maxHp = h.hp = 1e6; } };
  window.__skip = (n, calm = true) => { for (let i = 0; i < n; i++) { w.step(); if (calm) window.__calm(); for (const e of w.drain()) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.options[0].id }); } };
  window.__load = async (n) => { const { QUEST_USE } = await import('/src/sim/world/quests/use.ts'), i = w.state.interactables.find((o) => o.kind === 'quest' && o.data.n === n), h = w.players[0]; window.__to(i, 1); QUEST_USE.salvage.use(w, i, h); window.__skip(2); };
});
await page.waitForTimeout(1500); const shoot = async (name, frames = 24) => { await page.evaluate((n) => { for (let i = 0; i < n; i++) window.__frame(); }, frames); await page.screenshot({ path: `${a[0]}/${id}-${name}_${width}.png` }); const p = await page.evaluate(() => { const w = window.__app.session.world, c = w.mem.salvage.cart; return [w.state.run.objective, Math.round(w.mem.salvage.wagon.s), +w.mem.salvage.wagon.v.toFixed(1), +c.x.toFixed(1), +c.z.toFixed(1)]; }); console.log(name, JSON.stringify(p)); };
const go = (code) => page.evaluate(code);
if (only.includes('start')) await shoot('start');
await go(`(() => { const w = window.__app.session.world; window.__to(w.state.run.quest.marks[0]); window.__skip(900); window.__to(w.mem.salvage.cart, 3); window.__skip(2); })()`); if (only.includes('halt')) await shoot('halt');
await go(`window.__load(0)`); await go(`(() => { const w = window.__app.session.world, c = w.mem.salvage.cart, h = w.players[0], q = w.state.run.quest.marks[0], d = Math.hypot(q.x - c.x, q.z - c.z), s = w.freeSpot(c.x + (q.x - c.x) / d * 4.2, c.z + (q.z - c.z) / d * 4.2, 0.5); h.x = h.px = s.x; h.z = h.pz = s.z; h.facing = Math.atan2(c.x - h.x, c.z - h.z); window.__skip(1); })()`); if (only.includes('tragen')) await shoot('tragen', 10);
await go(`(() => { const w = window.__app.session.world; window.__to(w.mem.salvage.cart, 1.2); window.__skip(60 * 3); window.__to(w.mem.salvage.cart, 2.2); window.__skip(60); window.__to(w.mem.salvage.cart, 2.2); window.__skip(2); })()`); if (only.includes('fahrt')) await shoot('fahrt', 20);
for (const n of [1, 2]) { await go(`(() => { const w = window.__app.session.world; window.__to(w.state.run.quest.marks[${n}]); window.__skip(1500); })()`); await go(`window.__load(${n})`); await go(`(() => { const w = window.__app.session.world; window.__to(w.mem.salvage.cart, 1.2); window.__skip(120); })()`); }
await go(`(() => { const w = window.__app.session.world, e = w.map.rooms.find((r) => r.tags.includes('end')); window.__to(e, 3); for (let i = 0; i < 3000 && !w.mem.salvage.last; i++) window.__skip(1); window.__to(w.mem.salvage.cart, 3); window.__skip(150, false); })()`); if (only.includes('ende')) await shoot('ende', 20);
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
