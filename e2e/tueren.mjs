/**
 * Alle acht Orte hinter vereisten Türen über die echte Touch-Oberfläche: Tür antippen, Angebot lesen, eintreten, Wärter, hinaus. Mit laufenden Bildern.
 * node e2e/tueren.mjs <ordner> [--orte mill,lodge] [--size 852x393] [--dpr 1] [--cls guardian] [--quality medium] [--takt 5]
 * Der Weg zur Tür wird abgekürzt, der Kampf nach echten Angriffen verkürzt (solo/play.mjs). Setzt voraus, dass Türen im Spiel erscheinen (DOORS_READY).
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { Thumbs, wait } from './solo/kit.mjs';
import { Quest } from './solo/play.mjs';
process.env.VITE_ETAPPEN ??= 'alle'; // im Spiel noch abgeschaltet (data/stages)
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(dir, { recursive: true });
const WHERE = { mill: 'woods', lodge: 'woods', archive: 'valtheris', belfry: 'valtheris', bath: 'sanctum', boathouse: 'sanctum', chainforge: 'ashlands', kiln: 'ashlands' }, orte = opt('orte', Object.keys(WHERE).join()).split(',');
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (const ort of orte) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1'), hasTouch: true, isMobile: true }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text()); });
  let n = 0, busy = false; const peak = { drawCalls: 0, triangles: 0 }, shot = async (name) => { if (busy) return; busy = true; try { await page.screenshot({ path: `${dir}/${ort}_${String(++n).padStart(2, '0')}_${name}.png`, timeout: 60000 }); } catch { /* Seite wechselt gerade */ } busy = false; }, until = (f, arg) => page.waitForFunction(f, arg, { timeout: 180000 });
  let watch, guard;
  try {
    const t = await Thumbs.on(page); await page.goto(url); await until(() => window.__app?.screen === 'title');
    await page.evaluate(([cls, q]) => { const app = window.__app; app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = q; }); const p = app.profile; app.character.level = 20; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'frost_nurse']) p.story.flags[`boss_${b}`] = true; }, [opt('cls', 'guardian'), opt('quality', 'medium')]);
    // Ein Startwert, bei dem genau diese Tür kommt
    const seed = await page.evaluate(async ([r, o]) => { const { generateLevel } = await import('/src/sim/world/generator.ts'), buildings = window.__app.profile.hub.buildings; for (let s = 1; s < 40; s++) if (generateLevel({ regionId: r, seed: s, difficulty: 'wanderer', buildings }).interactables.some((i) => i.kind === 'ice_door' && i.data.door === o)) return s; return 0; }, [WHERE[ort], ort]); if (!seed) throw new Error('Kein Startwert mit dieser Tür');
    await page.evaluate(([r, s]) => { const rnd = Math.random; Math.random = () => (s + 0.5) / 2 ** 31; window.__app.startExpedition(r, 'wanderer'); Math.random = rnd; }, [WHERE[ort], seed]); await until((r) => window.__app.session?.state.run.phase === 'active' && window.__app.session.state.spec.regionId === r, WHERE[ort]);
    if (!(await page.evaluate((o) => window.__app.session.state.interactables.some((i) => i.kind === 'ice_door' && i.data.door === o), ort))) throw new Error('Tür fehlt auf der gespielten Karte');
    guard = setInterval(() => page.evaluate(() => { const w = window.__app.session?.world; if (w?.state.run.phase === 'active') for (const h of w.heroes) { w.status(h, 'invulnerable', 6); h.hp = Math.max(h.hp, h.stats.maxHp * 0.6); } }).catch(() => {}), 700);
    await page.evaluate(() => { const w = window.__app.session.world, d = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); for (const h of w.heroes) { const p = w.freeSpot(d.x + Math.sin(d.rot) * 1.7, d.z + Math.cos(d.rot) * 1.7, h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; } });
    await wait(3500); await shot('tuer'); const q = new Quest(t, (s) => console.log(`  · ${s}`)), hold = async () => { const f = await t.find('.t-pill.on'); if (!f) throw new Error('Kein Aktionsschild an der Tür'); await t.touch('touchStart', 2, f.x, f.y); /* bis das Ding nachgibt: Unter Last läuft die Spielzeit langsamer als die Uhr */ await until(() => !document.querySelector('.t-pill.on') || !!document.querySelector('.dialog-veil')).catch(() => {}); await t.touch('touchEnd', 2); };
    await hold(); await wait(900); await shot('angebot'); await t.tap('.dialog-veil .talk-row:not(.off), .dialog-veil button:not([disabled])', 'eintreten'); await until(() => !!window.__app.session.world.mem.door); await wait(1500); await shot('drinnen');
    watch = setInterval(async () => { const p = await page.evaluate(() => { const b = window.__app.session?.state.actors.find((x) => x.boss && !x.dead); return { ...window.__renderPerf, boss: b && `${b.defId}_${b.boss.phase}` }; }).catch(() => null); if (!p) return; for (const k in peak) peak[k] = Math.max(peak[k], p[k] ?? 0); await shot(p.boss ?? 'frei'); }, +opt('takt', '5') * 1000);
    await q.run({ ms: 240000, stop: () => page.evaluate(() => !!window.__app.session.world.mem.door?.won && !document.querySelector('.dialog-veil')) }); await wait(1500); await shot('befreit');
    await page.evaluate(() => { const w = window.__app.session.world, d = w.state.interactables.find((i) => i.data.exit); for (const h of w.heroes) { const p = w.freeSpot(d.x + Math.sin(d.rot) * 1.5, d.z + Math.cos(d.rot) * 1.5, h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; } }); await wait(1200); for (let k = 0; k < 4 && (await page.evaluate(() => !!document.querySelector('.dialog-veil'))); k++) { await q.talk(); await wait(800); } await hold(); await until(() => !window.__app.session.world.mem.door); await wait(1500); await shot('draussen');
    const end = await page.evaluate(() => { const s = window.__app.session.world.state; return { tuer: s.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit).state, frei: s.run.doors, falle: s.run.tricked ?? 0 }; }); console.log(`✓ ${ort}`, JSON.stringify(end), 'Phasen', [...q.seen.phases].join(), 'Spitze', JSON.stringify(peak)); if (errors.length) throw new Error(errors.join(' | '));
  } catch (e) { bad++; console.error(`✗ ${ort}: ${e.message}`); busy = false; await shot('fehler'); }
  clearInterval(watch); clearInterval(guard); await ctx.close();
}
await Promise.race([browser.close().then(() => server.close()), wait(5000)]); process.exit(bad ? 1 : 0);
