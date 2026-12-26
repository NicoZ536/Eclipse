/**
 * Land im Morgen von nahem: Rastplatz am Start, Albrecht dunkel, hell und am Ende, die Schlussszene mit allen vieren samt Gespräch. Echtes Spiel mit laufender Simulation, die Wege werden abgekürzt.
 * node e2e/morgenland.mjs <ordner> [--size 852x393] [--cls guardian] [--quality medium] [--gruppe 4 (Mitspieler als Bots, für die Zeichenkosten)] [--teil rast,boss,ende]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= '8';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number), parts = opt('teil', 'rast,boss,ende').split(','), wait = (ms) => new Promise((r) => setTimeout(r, ms)); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = []; let page;
/** Jeder Teil beginnt mit leerem Speicher */ const fresh = async () => { await page?.context().close(); page = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text()); }); };
const peak = { drawCalls: 0, triangles: 0 }, until = (f, arg, ms = 120000) => page.waitForFunction(f, arg, { timeout: ms, polling: 60 }); let n = 0, code = 0;
const shot = async (name) => { await wait(250); const p = await page.evaluate(() => ({ ...window.__renderPerf })).catch(() => ({})); for (const k in peak) peak[k] = Math.max(peak[k], p[k] ?? 0); await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}_${name}_${width}.png`, timeout: 60000 }); console.log(`  · ${name}: ${p.drawCalls} Aufrufe, ${p.triangles} Dreiecke`); };
const begin = async (id, done) => {
  await fresh();
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await until(() => window.__app?.screen === 'title');
  await page.evaluate(async ([id, cls, q, done, group]) => {
    const app = window.__app, { questText } = await import('/src/data/chapters/index.ts'), t = questText(id); app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = q; s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; }); app.character.level = 30;
    const s = app.profile.story, B = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper', 'councilman']; s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'morningland']; for (const b of B) { s.bosses[b] = 'wanderer'; s.flags[`boss_${b}`] = 1; } for (const f of done) s.flags[`done_morning_${f}`] = 1; (s.chapters ??= {}).morningland = { stage: done.length, free: 0, have: 0, fails: 0, n: 14, log: [] };
    app.questOf = () => ({ id, kind: t.kind, step: t.kind === 'boss' ? 'boss' : 'free', stage: done.length, level: 33, site: `q_${id}`, ...(t.foe ? { foe: t.foe } : {}) }); app.startExpedition('morningland', 'wanderer'); window.__group = group;
  }, [id, opt('cls', 'guardian'), opt('quality', 'medium'), done, +opt('gruppe', '1')]);
  await until(() => window.__app.session?.world?.state.run.quest && window.__app.screen === 'game' && !window.__app.curtain?.up); await wait(1500);
  await page.evaluate(async () => { // Mitspieler nur für das Bild und die Zeichenkosten
    const w = window.__app.session.world, me = w.players[0]; for (const [k, c] of ['arcanist', 'shade', 'soulcaller'].slice(0, window.__group - 1).entries()) { const p = w.addPlayer({ ...me.setup, classId: c, name: ['Elowen', 'Nyxa', 'Morwen'][k] }); if (p) { const s = w.freeSpot(me.x + 1.5 * (k - 1), me.z + 1.8, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; } }
    setInterval(() => { const w = window.__app.session?.world; if (w?.state.run.phase === 'active') for (const h of w.heroes) { w.status(h, 'invulnerable', 6); h.hp = Math.max(h.hp, h.stats.maxHp * 0.7); h.downed = false; } }, 400);
  });
};
const put = (x) => page.evaluate((code) => { const w = window.__app.session.world, r = new Function('w', `return ${code}`)(w); w.heroes.forEach((h, i) => { const p = w.freeSpot(r.x + (i % 2) * 1.6, r.z + 3 + (i >> 1) * 1.5, h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; }); }, x);
const boss = () => page.evaluate(() => { const b = window.__app.session.world.state.actors.find((x) => x.boss); return b && { phase: b.boss.phase, turn: b.boss.transition, hp: b.hp / b.stats.maxHp, dead: b.dead }; });
const hit = (share) => page.evaluate((k) => { const w = window.__app.session.world, b = w.state.actors.find((x) => x.boss && !x.dead); if (b) w.damage(w.players[0], b, { amount: b.stats.maxHp * k, flat: true, element: 'physical', secondary: true }); }, share);
const reach = async (ok) => { for (let i = 0; i < 90; i++) { const b = await boss(); if (!b || b.dead || ok(b)) return; if (!b.turn) await hit(0.03); await wait(350); } throw new Error('Albrecht kommt nicht so weit'); };
try {
  if (parts.includes('rast')) { await begin('morning_names', ['trail', 'looms', 'witness', 'bell', 'lantern']); await put('w.map.rooms.find((r) => r.type === "start")'); await wait(3500); await shot('rastplatz'); }
  if (parts.includes('boss') || parts.includes('ende')) {
    await begin('morning_albrecht', ['trail', 'looms', 'witness', 'bell', 'lantern']); await page.evaluate(() => { for (const g of window.__app.session.world.state.gates) g.closed = false; }); await put('w.map.rooms.find((r) => r.type === "boss")'); await until(() => window.__app.session.world.state.actors.some((x) => x.boss)); await wait(3500); await shot('albrecht_dunkel');
    if (parts.includes('boss')) {
      await page.evaluate(async () => { const { setCover, covers } = await import('/src/sim/world/light.ts'), w = window.__app.session.world; for (const i of covers(w).filter((i) => i.data.arena).slice(0, 5)) setCover(w, i, true); }); await wait(2500); await shot('albrecht_halb_hell');
      await page.evaluate(async () => { const { setCover, covers } = await import('/src/sim/world/light.ts'), w = window.__app.session.world; for (const i of covers(w).filter((i) => i.data.arena)) setCover(w, i, true); }); await wait(1500); await shot('albrecht_kniet');
    }
    await reach((b) => b.phase >= 2 && !b.turn); await wait(2500); await shot('albrecht_zwei'); await reach((b) => b.phase >= 3 && !b.turn); await wait(2500); await shot('albrecht_drei'); await reach((b) => b.hp < 0.21); await wait(1200); await shot('hoehepunkt'); await wait(1500); await shot('hoehepunkt2');
    await reach(() => false); await wait(1500); await shot('gefallen'); await until(() => !!document.querySelector('.dialog-veil')); await wait(900);
    for (let k = 0; k < 14 && (await page.evaluate(() => !!document.querySelector('.dialog-veil'))); k++) { if (k < 9) { await wait(6000); await shot(`gespraech${k + 1}`); console.log('    ', await page.evaluate(() => document.querySelector('.dialog-veil').innerText.replace(/\s+/g, ' ').slice(0, 200))); } await page.evaluate(() => { document.querySelector('.dialog-veil .talk-row:not(.off)')?.click(); }); await wait(900); }
    await wait(1500); await shot('danach'); if (+opt('gruppe', '1') > 1) throw new Error('Zu mehreren endet der Lauf hier: Die Mitspieler sind nur Statisten');
    // Heimkehr wie im Spiel: Portal, Abrechnung, Schlussfilm, Zuflucht
    await page.evaluate(async () => { const { InteractableHandlers } = await import('/src/sim/registry.ts'), w = window.__app.session.world, i = w.state.interactables.find((x) => x.kind === 'exit_portal'); InteractableHandlers.get(i.kind).use(w, i, w.players[0]); }); await wait(1500);
    await page.evaluate(() => { const l = [...document.querySelectorAll('.dialog-veil .talk-row:not(.off), .dialog-veil button')]; l.find((x) => /Heim|heim/.test(x.textContent))?.click(); }); await until(() => window.__app.screen === 'result'); await wait(3500); await shot('ergebnis'); await page.locator('.screen.result button', { hasText: 'Ans Feuer' }).or(page.locator('.screen.result button', { hasText: 'ans Feuer' })).first().tap();
    await until(() => window.__app.prolog?.filming); console.log('  Film läuft'); for (const k of [1, 2, 3]) { await wait(9000); await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}_film${k}_${width}.png` }); } await until(() => window.__app.session?.state.run.phase === 'hub' && window.__app.screen === 'game', undefined, 280000); await wait(3000); await shot('zuflucht');
  }
} catch (e) { code = /Statisten/.test(e.message) ? 0 : 1; console.log(code ? '✗' : '–', e.message.split('\n')[0]); if (code) await shot('abbruch').catch(() => {}); }
console.log('Spitze:', JSON.stringify(peak), 'Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(code || errors.length ? 1 : 0);
