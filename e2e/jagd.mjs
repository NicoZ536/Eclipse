/**
 * Jagden vom Brett über die echte Touch-Oberfläche: Brett in der Zuflucht, Spuren, Lager, Flucht, Versteck, Kettenglied. Mit laufenden Bildern.
 * node e2e/jagd.mjs <ordner> [--jagd cap_banner,cap_shield] [--size 852x393] [--dpr 1] [--cls guardian] [--quality medium] [--takt 5] [--seed 7] [--level 27]
 * Die Wege werden abgekürzt, die Kämpfe nach echten Angriffen verkürzt (solo/play.mjs). Setzt voraus, dass die Jagd freigeschaltet ist (HUNTS_READY).
 */
import { mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
import { Thumbs, wait } from './solo/kit.mjs';
import { Quest } from './solo/play.mjs';
process.env.VITE_ETAPPEN ??= 'alle'; // im Spiel noch abgeschaltet (data/stages)
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(dir, { recursive: true });
const WHERE = { cap_houndmaster: 'woods', cap_banner: 'woods', cap_shield: 'valtheris', cap_drummer: 'valtheris', cap_ferryman: 'sanctum', cap_surgeon: 'sanctum', cap_powder: 'ashlands', cap_chainer: 'ashlands', cap_watcher: 'citadel', cap_twins: 'citadel', cap_quarter: 'frostcrown' }, liste = opt('jagd', Object.keys(WHERE).join()).split(',');
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (const id of liste) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1'), hasTouch: true, isMobile: true }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text()); });
  let n = 0, busy = false; const peak = { drawCalls: 0, triangles: 0 }, shot = async (name) => { if (busy) return; busy = true; try { await page.screenshot({ path: `${dir}/${id.slice(4)}_${String(++n).padStart(2, '0')}_${name}.png`, timeout: 60000 }); } catch { /* Seite wechselt gerade */ } busy = false; }, until = (f, arg) => page.waitForFunction(f, arg, { timeout: 180000 });
  let watch, guard; const step = () => page.evaluate(() => window.__app.session.world.state.run.hunt?.step);
  /** Stellt die Helden an einen Ort; der Weg dorthin ist hier nicht die Prüfung */
const go = (what) => page.evaluate(async (k) => {
    const w = window.__app.session.world, h = w.mem.hunt, { beatAt, endBeat } = await import('/src/sim/world/quests/beats.ts'), { markRooms } = await import('/src/sim/world/quests/index.ts'), rooms = markRooms(w); let at;
    if (k === 'track') { const i = w.state.interactables.find((x) => x.state === 0 && ((x.kind === 'quest' && x.data.captain) || x.kind === 'hunt_track')); w.mem.spawned = { ...w.mem.spawned, [i.roomId]: true }; const b = i.kind === 'quest' && beatAt(w, 0); if (b) endBeat(w, b); for (const f of [...w.state.actors]) if (f.team === 'foes') w.removeActor(f.id); at = { x: i.x + 1.1, z: i.z }; }
    else if (k === 'chase') { const a = w.actor(h.captain); if (!a || h.leg === 'halt') return h.leg; at = { x: a.x + 5, z: a.z }; }
    else at = k === 'camp' ? rooms[1] : rooms[2];
    for (const o of w.heroes) { const q = w.freeSpot(at.x, at.z, o.radius); o.x = o.px = q.x; o.z = o.pz = q.z; } return h.leg;
  }, what);
  try {
    const t = await Thumbs.on(page); await page.goto(url); await until(() => window.__app?.screen === 'title');
    await page.evaluate(([cls, q, lv]) => { const app = window.__app; app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = q; }); const p = app.profile; app.character.level = lv; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse']) { p.story.flags[`boss_${b}`] = true; p.story.bosses[b] = 'wanderer'; } for (const f of ['talk_guest_lodge', 'talk_hunt_board', 'hunt_x1', 'links_1']) p.story.flags[f] = true; }, [opt('cls', 'guardian'), opt('quality', 'medium'), +opt('level', '27')]);
    if (id === liste[0]) { // Einmal der echte Weg über das Brett
      await page.evaluate(() => window.__app.enterHub()); await until(() => window.__app.screen === 'game' && !window.__app.curtain?.up); await wait(1500);
      const ok = await page.evaluate(() => { const w = window.__app.session.world, b = w.state.interactables.find((i) => i.kind === 'hunt_board'); if (!b) return false; for (const h of w.heroes) { const p = w.freeSpot(b.x + Math.sin(b.rot) * 1.6, b.z + Math.cos(b.rot) * 1.6, h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; } return true; }); if (!ok) throw new Error('In der Zuflucht hängt kein Brett');
      await wait(2500); await shot('zuflucht'); await t.tap('.t-pill.on', 'Jagdbrett'); await wait(1500); if (!(await page.$('.hb-wall'))) await t.tap('.window button', 'Hauptleute jagen'); await page.waitForSelector('.hb-wall', { timeout: 60000 }); await wait(700); await shot('brett'); await t.tap('.window button[aria-label="Schließen"]'); await wait(500);
    }
    await page.evaluate(([c, r, s, all]) => { const app = window.__app; /* alle anderen Glieder sind da: So hängt jeder Hauptmann am Brett */ for (const o of all) if (o !== c) app.profile.story.flags[`hunt_${o}`] = 1; else delete app.profile.story.flags[`hunt_${o}`]; app.profile.story.board = { hunt: c }; const rnd = Math.random; Math.random = () => (s + 0.5) / 2 ** 31; app.startExpedition(r, 'wanderer'); Math.random = rnd; }, [id, WHERE[id], +opt('seed', '7'), Object.keys(WHERE)]); await until((r) => window.__app.session?.state.run.phase === 'active' && window.__app.session.state.spec.regionId === r, WHERE[id]);
    guard = setInterval(() => page.evaluate(() => { const w = window.__app.session?.world; if (w?.state.run.phase === 'active') for (const h of w.heroes) { w.status(h, 'invulnerable', 6); h.hp = Math.max(h.hp, h.stats.maxHp * 0.6); } /* ein nackter Held bräuchte zu lange */ for (const f of w.state.actors) if (f.team === 'foes' && !f.dead && f.mem.alert) w.damage(w.players[0], f, { amount: f.stats.maxHp * 0.015, flat: true, element: 'physical' }); }).catch(() => {}), 700);
    await until(() => !!window.__app.session.world.state.run.hunt); await wait(1200); await shot('start');
    const q = new Quest(t, (s) => console.log(`  · ${s}`)), clear = () => q.run({ ms: 60000, stop: () => page.evaluate(() => !document.querySelector('.dialog-veil')) });
    if (id !== 'cap_banner') await page.waitForSelector('.dialog-veil', { timeout: 30000 }).catch(() => {}); await wait(1500); await clear(); // Segen aus Gerlinds Fahne, erscheint erst nach dem Vorhang
    for (let k = 0; k < 2; k++) {
      await go('track'); await wait(2200); await shot(`spur${k + 1}`); const f = await t.find('.t-pill.on'); if (!f) throw new Error('Kein Aktionsschild an der Spur'); await t.touch('touchStart', 2, f.x, f.y); await until((n) => window.__app.session.world.state.run.hunt.read > n, k); await t.touch('touchEnd', 2); await wait(900); await shot(`gelesen${k + 1}`); await clear(); await wait(400);
    }
    watch = setInterval(async () => { const p = await page.evaluate(() => { const b = window.__app.session?.state.actors.find((x) => x.boss && !x.dead), s = window.__app.session?.state.run.hunt?.step; return { ...window.__renderPerf, name: `${s}${b ? `_${b.boss.phase}` : ''}` }; }).catch(() => null); if (!p) return; for (const k in peak) peak[k] = Math.max(peak[k], p[k] ?? 0); await shot(p.name); }, +opt('takt', '5') * 1000);
    await go('camp'); await q.run({ ms: 240000, stop: async () => (await step()) !== 'camp' && (await step()) !== 'tracks' }).catch(async (e) => { if ((await step()) !== 'chase') throw e; /* er ist gerade losgerannt */ }); await shot('flucht'); if ((await step()) === 'chase') {
      for (let k = 0, leg = 'run'; k < 150 && leg !== 'wait' && leg !== 'last'; k++) { leg = await go('chase'); await clear(); await wait(700); } await shot('verfolgt'); await go('hide'); await q.run({ ms: 240000, stop: async () => (await step()) === 'done' }); }
    await wait(1200); await shot('glied'); await clear(); await wait(1200); await shot('ende');
    const end = await page.evaluate((c) => { const s = window.__app.session.world.state; return { glied: !!window.__app.profile.story.flags[`hunt_${c}`] || s.run.hunted, spuren: s.run.tracks, schritt: s.run.hunt.step }; }, id); console.log(`✓ ${id}`, JSON.stringify(end), 'Spitze', JSON.stringify(peak)); if (!end.glied) throw new Error('Kein Glied'); if (errors.length) throw new Error(errors.join(' | '));
  } catch (e) { bad++; console.error(`✗ ${id}: ${e.message}`, 'Spitze', JSON.stringify(peak)); busy = false; await shot('fehler'); }
  clearInterval(watch); clearInterval(guard); await ctx.close();
}
await Promise.race([browser.close().then(() => server.close()), wait(5000)]); process.exit(bad ? 1 : 0);
