/**
 * Entwicklerwerkzeug: jede Auftragsart mittendrin, hoch und quer. Ein Bot spielt im echten Spiel bis zur gesuchten Stelle, dann entsteht das Bild.
 * node e2e/auftragsarten.mjs <ordner> [--nur ash_sled,cit_gate] [--form hoch|quer] [--dichte 1]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
/** Auftrag → Stelle des Bildes: Bedingung im Lauf, `w` = Welt, `q` = Auftrag, `me` = Held, `d(x)` = Entfernung zu ihm */
const CASES = {
  woods_fog: 'q.done === 1 && q.marks.some((m) => !m.done && d(m) < 5)', woods_cutters: 'q.done === 1 && q.marks.some((m) => !m.done && d(m) < 7)', valtheris_seals: 'q.done === 1 && w.mem.fights.some((f) => f.active && f.locked && f.wave > 1)',
  ash_smith: 'w.state.run.bossId && w.actor(w.state.run.bossId).hp < w.actor(w.state.run.bossId).stats.maxHp * 0.85', valtheris_tools: 'w.mem.escort.task > 6 && d(q.marks[w.mem.escort.leg]) < 5', ash_signal: 'w.mem.hold?.wave >= 3 && d(q.marks[2]) < 5 && w.actor(w.mem.hold.id)?.hp > 0', valtheris_market: 'w.mem.hold?.wave >= 3 && d(q.marks[2]) < 3 && me.x < q.marks[2].x && w.actor(w.mem.hold.id)?.hp > 0', cit_gate: 'w.mem.hold?.wave >= 3 && d(q.marks[2]) < 5 && w.actor(w.mem.hold.id)?.hp > 0',
  ash_sled: 'q.done === 1 && q.carrier && d(w.mem.salvage.cart) < 4.4 && !me.action && w.state.time > (w.state.interactables.find((i) => i.data.by)?.data.since ?? 1e9) + 0.5', valtheris_chronicle: 'q.done === 1 && q.carrier && d(w.mem.salvage.cart) < 4.4 && !me.action && w.state.time > (w.state.interactables.find((i) => i.data.by)?.data.since ?? 1e9) + 0.5', sanctum_blackwater: 'q.done === 1 && q.marks.some((m) => !m.done && d(m) < 6)', woods_stag: 'w.state.run.bossId && w.actor(w.state.run.bossId).hp < w.actor(w.state.run.bossId).stats.maxHp * 0.7',
};
const a = process.argv.slice(2), dir = a[0], opt = (n, v) => { const i = a.indexOf('--' + n); return i < 0 ? v : a[i + 1]; }, ids = opt('nur', Object.keys(CASES).join(',')).split(','), forms = opt('form', 'hoch,quer').split(','), errors = []; mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: process.env.CACHE ?? 'node_modules/.vite', logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const { questText, CHAPTERS } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of ids) for (const form of forms) {
  const [width, height] = form === 'hoch' ? [390, 844] : [844, 390], t = questText(id), region = siteOf(t.sites[0]).region, level = CHAPTERS[region].stages.find((s) => s.story === t)?.level ?? CHAPTERS[region].bossLevel;
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dichte', '1'), hasTouch: true, isMobile: true }); page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug&kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 });
  await page.evaluate(async ([region, quest]) => { const app = window.__app, { gainXp, xpForLevel } = await import('/src/meta/progress.ts'); app.updateSettings((s) => { s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; }); const c = app.createCharacter('Test', 'guardian'); while (c.level < quest.level) gainXp(app.profile, c, xpForLevel(c.level) - c.xp); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; app.questOf = () => quest; app.startExpedition(region, 'wanderer'); }, [region, { id, kind: t.kind, step: 'free', stage: 0, level, site: t.sites[0], ...(t.foe ? { foe: t.foe } : {}) }]);
  await page.waitForFunction(() => window.__app.session?.world?.state.run.quest && window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 90_000 });
  // Zeit nur noch von Hand: Ein langsamer Rechner spielt sonst ruckweise, und das Bild träfe die Stelle nicht
  await page.evaluate(() => { let now = performance.now(), queue = []; window.requestAnimationFrame = (f) => queue.push(f); window.__frame = () => { const l = queue; queue = []; now += 1000 / 30; for (const f of l) f(now); }; const r = window.__app.render; r.gov.frame = () => 'none'; r.gov.scale = 1; r.resize(); });
  await page.waitForTimeout(300); for (let i = 0; i < 180; i++) await page.evaluate(() => window.__frame()); // Titel des Gebiets ausklingen lassen
  const found = await page.evaluate(async (code) => {
    const { act } = await import('/tests/world.bot.ts'), s = window.__app.session, w = s.world, me = w.actor(s.localId), skip = new Set(), power = me.stats.power, hit = new Function('w', 'q', 'me', 'd', `return ${code}`), d = (p) => Math.hypot(p.x - me.x, p.z - me.z); let n = 0; me.stats.power = power * 2.5; // Probefigur ohne Ausrüstung
    for (; n < 60_000 && w.state.run.phase === 'active' && !hit(w, w.state.run.quest, me, d); n++) { for (const h of w.heroes) if (h.kind !== 'summon') { h.hp = Math.max(h.hp, h.stats.maxHp * 0.7); h.downed = false; } act(w, me, true, false, false, skip); w.step(); for (const e of w.drain()) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0].id : 'close' }); if (n % 400 === 0) await new Promise((r) => setTimeout(r)); }
    w.inputs.delete(me.id); w.inputs.set(me.id, { ...(await import('/src/sim/World.ts')).emptyInput() }); w.openDialog = () => {}; return w.state.run.phase === 'active' && n < 60_000;
  }, CASES[id] ?? 'q.done === 1');
  // Ein Portal braucht gut zwei Sekunden, bis es steht
  for (let i = 0; i < (t.keep?.portal ? 75 : 24); i++) await page.evaluate(() => window.__frame()); await page.waitForTimeout(200);
  await page.screenshot({ path: `${dir}/${id}-${form}.png` }); console.log(id, form, found ? '' : 'Stelle nicht erreicht', await page.evaluate(() => { const s = window.__app.session, me = s.state.actors.find((a) => a.id === s.localId); return `Startwert ${s.state.spec.seed}, Held ${me.x.toFixed(1)},${me.z.toFixed(1)}`; }), '|', await page.evaluate(() => window.__app.session.state.run.objective)); await page.close();
}
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
