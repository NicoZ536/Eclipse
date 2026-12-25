/**
 * Das Ende des Nebelmeers als Bilder: die Fischer mit ihren Laternen, jeder Schritt des Gesprächs an Deck und danach die Heimkehr am Alten Steg.
 * VITE_ETAPPEN=6 node e2e/runa.mjs <ordner> [--size 393x852] [--start 1] [--nur deck|steg]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= '6';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
let n = 0; const shot = async (name) => { await page.waitForTimeout(3500); await page.screenshot({ path: `${dir}/${width}_${++n}_${name}.png` }); };
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
const only = opt('nur', ''), step = async (name) => { await shot(name); await page.evaluate(() => document.querySelector('.dialog-veil .talk-row:not(.off)')?.click()); };
await page.evaluate(() => { const app = window.__app; app.createCharacter('Probe', 'guardian'); app.updateSettings((s) => { s.quality = 'medium'; }); const s = app.profile.story; app.character.level = 31; s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper', 'chain_father', 'chain_daughter']) { s.bosses[b] = 'wanderer'; s.flags[`boss_${b}`] = 1; } (s.chapters ??= {}).mistsea = { stage: 5, free: 0, have: 0, fails: 0, n: 14, log: [] }; });
if (only !== 'steg') {
  await page.evaluate(() => { window.__app.questOf = () => ({ id: 'sea_runa', kind: 'boss', step: 'boss', stage: 5, level: 31, site: 'q_sea_runa' }); window.__app.startExpedition('mistsea', 'wanderer', 'sea_runa'); });
  await page.waitForFunction(() => window.__app.session?.state.run.quest?.id === 'sea_runa' && window.__app.screen === 'game', null, { timeout: 90000 }); await page.waitForTimeout(3000);
  /** Spult die Welt vor, bis `until` gilt */
  const skip = (until, act = '') => page.evaluate(([u, x]) => { const w = window.__app.session.world, ok = new Function('w', `return ${u}`), each = new Function('w', x); for (let i = 0; i < 60 * 90 && !ok(w); i++) { for (const h of w.heroes) { h.stats.maxHp = 1e7; h.hp = 1e7; } each(w); w.step(); } return ok(w); }, [until, act]), boss = 'w.actor(w.state.run.bossId ?? 0)';
  /** Der Segen zu Beginn läge sonst vor jedem Bild */ for (let i = 0; i < 8 && (await page.$('.dialog-veil')); i++) { await page.evaluate(() => document.querySelector('.dialog-veil .gift, .dialog-veil .gift button, .dialog-veil button')?.click()); await page.waitForTimeout(1200); }
  await page.evaluate((s) => { const w = window.__app.session.world, c = w.map.arena; w.mem.keysLeft = 0; w.mem.lastPort = w.map.sea.landings.length - 1; const t = s * 1.3, at = w.freeSpot(c.x + Math.sin(t) * 5, c.z + Math.cos(t) * 5, 0.6); for (const h of w.heroes) { h.x = h.px = at.x; h.z = h.pz = at.z; } }, +opt('start', '1'));
  console.log('Boss', await skip(`!!${boss}?.boss && ${boss}.mem.alert`), 'Laternen', await skip("w.state.interactables.some((i) => i.kind === 'convoy')", `const b = ${boss}; if (b && !b.boss?.transition) b.hp = Math.min(b.hp, b.stats.maxHp * 0.3);`)); await page.waitForTimeout(1500); await page.screenshot({ path: `${dir}/${width}_${++n}_laternen.png` });
  await skip(`${boss}?.dead`, `const b = ${boss}; if (b) { b.statuses = []; w.damage(w.players[0], b, { amount: 1e9, flat: true, element: 'physical' }); }`); await page.waitForSelector('.dialog-veil', { timeout: 60000 }); for (const s of ['runa', 'sonne', 'swantje', 'maedchen', 'schluss']) await step(s); await shot('danach');
}
if (only !== 'deck') {
  await page.evaluate(() => { const app = window.__app, f = app.profile.story.flags; app.quitToTitle(); f.boss_fleet_captain = 1; app.profile.story.bosses.fleet_captain = 'wanderer'; app.profile.story.chapters.mistsea.stage = 5; delete f.scene_sea_home; }); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__app.enterHub()); console.log('Hof', await page.waitForFunction(() => window.__app.session?.state.run.phase === 'hub' && window.__app.screen === 'game', null, { timeout: 60000 }).then(() => true, () => false)); await page.waitForTimeout(6000); await page.screenshot({ path: `${dir}/${width}_${++n}_boote.png` });
  await page.waitForSelector('.dialog-veil', { timeout: 90000 }); for (const s of ['anlegen', 'reesa', 'falk', 'abschied']) await step(s); await shot('hafen');
}
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
