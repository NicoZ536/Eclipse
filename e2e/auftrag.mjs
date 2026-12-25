/**
 * Entwicklerwerkzeug: Bilder der Zielorte eines Auftrags im echten Spiel, je Schauplatz und Ziel eines.
 * node e2e/auftrag.mjs <ordner> ash_sled,ash_links [--mark 0] [--sites a_haus] [--size 1280x720] [--used (Ziel schon benutzt)] [--act (Bergen: am Karren; Halten: Verteidigung läuft; Dunkle Stunde: Riss wird geschlossen)]  [--cls guardian] [--raeume (jeder Raum einmal, dazu die Wegmitten)] [--touch (Handy: 393x760 oder 852x393)]
 * Aufträge aus Etappen: VITE_ETAPPEN=alle davor setzen.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const [width, height] = opt('size', '1280x720').split('x').map(Number), only = opt('mark', ''), used = a.includes('--used'), act = a.includes('--act');
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
for (const id of a[1].split(',')) for (const site of opt('sites', questText(id).sites.join(',')).split(',')) {
  const t = questText(id), page = await browser.newPage({ viewport: { width, height }, ...(a.includes('--touch') ? { hasTouch: true, isMobile: true } : {}) }); page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
  await page.evaluate(([region, quest, cls]) => { const app = window.__app; app.createCharacter('Test', cls); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', region]; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart']) { app.profile.story.bosses[b] = 'wanderer'; app.profile.story.flags[`boss_${b}`] = 1; } app.questOf = () => quest; app.startExpedition(region, 'wanderer'); }, [siteOf(site).region, { id, kind: t.kind, step: 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}) }, opt('cls', 'guardian')]);
  await page.waitForFunction(() => window.__app.session?.world?.state.run.quest && window.__app.screen === 'game', null, { timeout: 60000 });
  for (const n of only === 'keins' ? [] : only === '' ? [0, 1, 2] : only.split(',').map(Number)) {
    await page.evaluate(([n, used]) => {
      const w = window.__app.session.world, m = w.state.run.quest.marks[n]; for (const r of w.map.rooms) (w.mem.spawned ??= {})[r.id] = true; // Bilder ohne Kämpfe
      for (const p of w.heroes) { const s = w.freeSpot(m.x + 0.6, m.z + 2.6, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; } if (used) { const i = w.state.interactables.find((o) => o.kind === 'quest' && o.data.n === n); if (i) i.state = 2; }
    }, [n, used]);
    await page.waitForTimeout(+opt('wait', '3') * 1000); await page.screenshot({ path: `${a[0]}/${id}-${site}-${n}${used ? '-benutzt' : ''}_${width}.png` });
  }
  if (a.includes('--raeume')) for (const k of await page.evaluate(() => { const w = window.__app.session.world; w.state.run.quest.complete = true; for (const p of w.heroes) { p.stats.maxHp = p.hp = 1e6; } for (const g of w.state.gates) g.closed = false; return w.map.rooms.map((r) => r.id); })) {
    const name = await page.evaluate((k) => { const w = window.__app.session.world, r = w.map.rooms.find((q) => q.id === k); for (const q of w.map.rooms) (w.mem.spawned ??= {})[q.id] = true; for (const e of [...w.state.actors]) if (e.team === 'foes') w.removeActor(e.id); for (const p of w.heroes) { const s = w.freeSpot(r.x + 0.6, r.z + 1.6, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; } return r.name; }, k);
    await page.waitForTimeout(+opt('wait', '3') * 1000); await page.screenshot({ path: `${a[0]}/${id}-raum${k}-${name.replace(/[^\p{L}]+/gu, '_')}_${width}.png` });
  }
  if (act) {
    const n = await page.evaluate((kind) => {
      const w = window.__app.session.world, q = w.state.run.quest, cart = w.state.interactables.find((i) => i.kind === 'quest' && i.data.look === 'cart'), n = kind === 'hold' ? 2 : 0; if (kind === 'hold') { q.done = 2; q.marks[0].done = q.marks[1].done = true; w.mem.hold && (w.mem.hold.wood = 5); }
      const m = kind === 'salvage' && cart ? cart : q.marks[n]; for (const p of w.heroes) { const s = w.freeSpot(m.x + 0.5, m.z + 1.6, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; p.stats.maxHp = p.hp = 1e6; } return n; }, t.kind);
    if (t.kind !== 'salvage') await page.evaluate(async ([kind, n]) => { // Das Objekt gleich benutzen und die Welt vorspulen: Ohne Grafikkarte liefe sie viel zu langsam
      const { QUEST_USE } = await import('/src/sim/world/quests/use.ts'), w = window.__app.session.world; QUEST_USE[kind].use(w, w.state.interactables.find((i) => i.kind === 'quest' && i.data.n === n), w.players[0]); for (let i = 0; i < 260; i++) w.step(); }, [t.kind, n]);
    await page.waitForTimeout(+opt('wait', '3') * 1000); await page.screenshot({ path: `${a[0]}/${id}-${site}-läuft_${width}.png` });
  }
  await page.close();
}
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
