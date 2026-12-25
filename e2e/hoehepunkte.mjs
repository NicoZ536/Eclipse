/**
 * Je Auftrag zwei Bilder vom Höhepunkt: Der Laufbot spielt im Zeitraffer bis dorthin, dann hält das Spiel an (`w.mem.moment`, src/data/quests/moments).
 * VITE_ETAPPEN=5 node e2e/hoehepunkte.mjs <ordner> chain_tracks,chain_frauke [--size 852x393] [--cls guardian]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen(); const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = []; let bad = 0;
for (const id of a[1].split(',')) {
  const t = questText(id), site = t.sites[0], page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true }); page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
  await page.evaluate(([region, quest, cls]) => { const app = window.__app; app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = 'medium'; }); app.character.level = 30; const s = app.profile.story; s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', region]; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart']) { s.bosses[b] = 'wanderer'; s.flags[`boss_${b}`] = 1; } app.questOf = () => quest; app.startExpedition(region, 'wanderer'); }, [siteOf(site).region, { id, kind: t.kind, step: 'free', stage: 1, level: 30, site, ...(t.foe ? { foe: t.foe } : {}) }, opt('cls', 'guardian')]);
  await page.waitForFunction(() => window.__app.session?.world?.state.run.quest && window.__app.screen === 'game', null, { timeout: 90000 });
  // Der Bot spielt die Welt ohne Bild vor. Dialoge beantwortet er selbst, damit nichts vor dem Bild liegt.
  await page.evaluate(async () => { window.__stop = window.__app.frame; const app = window.__app, { act } = await import('/tests/world.bot.ts'), w = app.session.world; window.__run = (sec, until) => { const skip = (window.__skip ??= new Set()); for (let i = 0; i < sec * 60; i++) { for (const h of w.heroes) { if (h.dead || h.downed) h.downed = false; h.stats.power = Math.max(h.stats.power, window.__power ??= h.stats.power * 7); w.status(h, 'invulnerable', 2); } act(w, w.players[0], true, false, false, skip); w.step(); if (until?.(w)) return true; /* Die Ereignisse dieses Schritts bleiben liegen: Mit ihnen beginnt gleich das Bild */ for (const e of w.drain()) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0].id : 'close' }); } return false; }; app.frame = () => {}; });
  let hit = false; for (let k = 0; k < 60 && !hit; k++) hit = await page.evaluate(() => window.__run(15, (w) => { const m = w.mem.moment; return !!m && Object.keys(m).some((q) => !['seen', 't', 'over', 'hush'].includes(q)); }));
  const at = await page.evaluate(() => Math.round(window.__app.session.world.state.time)); if (!hit) { bad++; console.log(`${id}: kein Höhepunkt bis ${at} s`); await page.close(); continue; }
  // Ab hier zeichnet das Spiel selbst mit, damit auch Effekte und Meldungen zu sehen sind
  for (const [n, steps] of [[1, 26], [2, 50]]) { await page.evaluate(async (k) => { const app = window.__app, w = app.session.world; for (let i = 0; i < k; i++) { for (const h of w.heroes) w.status(h, 'invulnerable', 2); window.__stop.call(app, 1 / 30); if (i % 4 === 0) await new Promise((r) => setTimeout(r)); } document.querySelector('.region-title, .hud-region')?.remove(); }, steps); await page.screenshot({ path: `${dir}/${id}_${width}_${n}.png` }); }
  console.log(`${id}: Höhepunkt nach ${at} s`); await page.close();
}
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length || bad ? 1 : 0);
