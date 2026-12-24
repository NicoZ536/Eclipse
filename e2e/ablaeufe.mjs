/**
 * Entwicklerwerkzeug: jeder Ablauf mittendrin, hoch und quer. Ein Bot spielt im echten Spiel bis zur gesuchten Stelle, dann entsteht das Bild.
 * node e2e/ablaeufe.mjs <ordner> [--nur winch,nest] [--form hoch|quer] [--dichte 1]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
/** Ablauf → Gebiet, Stelle des Bildes: `b` = Ablauf am gerade besuchten Ziel */
const CASES = {
  sleepers: ['valtheris', 'b.t > 3 && !b.mem.awake && b.mem.ids?.some((i) => d(w.actor(i) ?? { x: 0, z: 0 }) < 5)'], runner: ['valtheris', 'b.t > 4 && b.mem.id && d(w.actor(b.mem.id) ?? { x: 0, z: 0 }) < 5'], winch: ['ashlands', 'b.mem.p > 0.45 && d(crank()) < 6'], clues: ['sanctum', 'b.t > 6 && d(b.room) < 6'],
  levers: ['citadel', 'b.step === 1 && d(b.room) < 9'], falling: ['ashlands', 'b.t > 7 && w.state.zones.some((z) => z.tags.includes("beat") && z.t > 0.8 && z.t < 1)'], nest: ['woods', 'b.t > 9 && w.state.actors.some((o) => o.defId === "beat_core" && !o.dead && d(o) < 5)'], ally: ['valtheris', 'b.t > 5 && b.mem.id && d(w.actor(b.mem.id) ?? { x: 0, z: 0 }) < 5'],
  duel: ['citadel', 'b.mem.go && b.t > 8'], lure: ['valtheris', 'b.t > 3 && w.state.zones.some((z) => z.look === "fire_burst" && z.t > 0.6)'], bridge: ['woods', 'b.mem.at !== undefined && way()', true], bridge2: ['ashlands', 'b.mem.at !== undefined && way()', true], bridge3: ['woods', 'b.mem.fell && way()', true],
};
const a = process.argv.slice(2), dir = a[0], opt = (n, v) => { const i = a.indexOf('--' + n); return i < 0 ? v : a[i + 1]; }, ids = opt('nur', Object.keys(CASES).join(',')).split(','), forms = opt('form', 'hoch,quer').split(','), errors = []; mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: process.env.CACHE ?? 'node_modules/.vite', logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const { CHAPTERS, questsOf } = await server.ssrLoadModule('/src/data/chapters/index.ts'), SITE = { woods: 'w_hoefe', valtheris: 'v_terrasse', sanctum: 's_fall', ashlands: 'a_haus', citadel: 'z_turm' }, ACTS = { bridge: [{ mode: 'bridge' }], bridge2: [{ mode: 'wall' }], bridge3: [{ mode: 'bridge' }] };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of ids) for (const form of forms) {
  const [width, height] = form === 'hoch' ? [390, 844] : [844, 390], region = opt('gebiet', CASES[id][0]), t = questsOf(CHAPTERS[region]).find((q) => q.kind === 'traces') ?? questsOf(CHAPTERS.woods).find((q) => q.kind === 'traces'), level = CHAPTERS[region].stages[1].level, beat = id.replace(/\d/, '');
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dichte', '1'), hasTouch: true, isMobile: true }); page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug&kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 });
  await page.evaluate(async ([region, quest, acts]) => { (await import('/src/data/chapters/index.ts')).questText(quest.id).acts = acts; const app = window.__app, { gainXp, xpForLevel } = await import('/src/meta/progress.ts'); app.updateSettings((s) => { s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; }); const c = app.createCharacter('Test', 'guardian'); while (c.level < quest.level) gainXp(app.profile, c, xpForLevel(c.level) - c.xp); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; app.questOf = () => quest; app.startExpedition(region, 'wanderer'); }, [region, { id: t.id, kind: t.kind, step: 'free', stage: 0, level, site: SITE[region], beats: [beat, beat, beat] }, ACTS[id] ? [ACTS[id][0], ACTS[id][0], ACTS[id][0]] : undefined]);
  await page.waitForFunction(() => window.__app.session?.world?.state.run.quest && window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 90_000 });
  // Zeit nur noch von Hand: Ein langsamer Rechner spielt sonst ruckweise, und das Bild träfe die Stelle nicht
  await page.evaluate(() => { let now = performance.now(), queue = []; window.requestAnimationFrame = (f) => queue.push(f); window.__frame = () => { const l = queue; queue = []; now += 1000 / 30; for (const f of l) f(now); }; const r = window.__app.render; r.gov.frame = () => 'none'; r.gov.scale = 1; r.resize(); });
  await page.waitForTimeout(300); for (let i = 0; i < 180; i++) await page.evaluate(() => window.__frame()); // Titel des Gebiets ausklingen lassen
  const found = await page.evaluate(async ([code, go]) => {
    const { act } = await import('/tests/world.bot.ts'), s = window.__app.session, w = s.world, me = w.actor(s.localId), skip = new Set(), power = me.stats.power, hit = new Function('w', 'b', 'd', `const of = (r) => w.state.interactables.find((i) => i.data.beat === b.n && i.data.role === r), crank = () => of('crank'), way = () => of('way'); return ${code}`), now = () => (w.mem.beats ?? []).find((b) => b?.phase === 'run'), d = (p) => Math.hypot(p.x - me.x, p.z - me.z); let n = 0; me.stats.power = power * 2.5; // Probefigur ohne Ausrüstung
    for (; n < 30_000 && w.state.run.phase === 'active' && !(now() && hit(w, now(), d)); n++) { for (const h of w.heroes) if (h.kind !== 'summon') { h.hp = Math.max(h.hp, h.stats.maxHp * 0.7); h.downed = false; } act(w, me, true, false, false, skip); w.step(); for (const e of w.drain()) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0].id : 'close' }); if (n % 400 === 0) await new Promise((r) => setTimeout(r)); }
    if (go && now()) { const b = now(), g = w.state.interactables.find((i) => i.data.beat === b.n && i.data.role === 'way'), k = 4 / Math.max(1, Math.hypot(b.room.x - g.x, b.room.z - g.z)), p = w.freeSpot(g.x + (b.room.x - g.x) * k, g.z + (b.room.z - g.z) * k, 0.5); me.x = me.px = p.x; me.z = me.pz = p.z; }
    w.inputs.delete(me.id); w.inputs.set(me.id, { ...(await import('/src/sim/World.ts')).emptyInput() }); w.openDialog = () => {}; return w.state.run.phase === 'active' && n < 30_000;
  }, [CASES[id][1], !!CASES[id][2]]);
  // Ein Portal braucht gut zwei Sekunden, bis es steht
  for (let i = 0; i < (CASES[id][2] ? 60 : 6); i++) await page.evaluate(() => window.__frame()); await page.waitForTimeout(200);
  await page.screenshot({ path: `${dir}/${id}-${form}.png` }); console.log(id, form, found ? '' : 'Stelle nicht erreicht', await page.evaluate(() => { const s = window.__app.session, me = s.state.actors.find((a) => a.id === s.localId); return `Startwert ${s.state.spec.seed}, Held ${me.x.toFixed(1)},${me.z.toFixed(1)}`; }), '|', await page.evaluate(() => window.__app.session.state.run.objective)); await page.close();
}
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
