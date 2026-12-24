/**
 * Unterstadt von nahem: Regel Stille, Wenzel und Osric mit jeder Mechanik, danach durch den Gang ins nächste Gebiet. Echtes Spiel mit laufender Simulation, die Wege werden abgekürzt.
 * node e2e/unterstadt.mjs <ordner> [--size 852x393] [--dpr 1] [--cls guardian] [--quality medium] [--seed 7] [--teil stille,wenzel,osric,gang]
 * Setzt voraus, dass die Etappe eingeschaltet ist (ON.undercity in src/data/stages.ts).
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number), parts = opt('teil', 'stille,wenzel,osric,gang').split(','), wait = (ms) => new Promise((r) => setTimeout(r, ms)); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1'), hasTouch: true, isMobile: true })).newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text()); });
let n = 0, code = 0; const peak = { drawCalls: 0, triangles: 0 }, until = (f, arg, ms = 120000) => page.waitForFunction(f, arg, { timeout: ms, polling: 60 });
const shot = async (name) => { const p = await page.evaluate(() => ({ ...window.__renderPerf })).catch(() => ({})); for (const k in peak) peak[k] = Math.max(peak[k], p[k] ?? 0); await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}_${name}.png`, timeout: 60000 }); console.log(`  · ${name}: ${p.drawCalls} Aufrufe, ${p.triangles} Dreiecke`); };
/** Schließt Gespräche, damit die Welt weiterläuft */
const clear = async () => { for (let i = 0; i < 12; i++) { const more = await page.evaluate(() => { const b = document.querySelector('.dialog-veil button'); if (!b) return false; b.click(); return true; }); if (!more) return; await wait(350); } };
/** Stellt die Helden in einen Raum */
const go = (want) => page.evaluate((k) => { const w = window.__app.session.world, r = w.map.rooms.find((x) => (k === 'boss' ? x.type === 'boss' : x.tags.includes(k) || x.type === k)); for (const h of w.heroes) { const p = w.freeSpot(r.x + 3, r.z + 3, h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; } }, want);
/** Wartet auf den Boss, ruft einen Angriff und nimmt ihn in der gewünschten Phase auf */
const act = async (id, phase, at, name) => {
  await clear(); await until(() => { const b = window.__app.session.world.state.actors.find((x) => x.boss && !x.dead); return b && !b.boss.transition; });
  await page.evaluate((k) => { window.__ruf = setInterval(() => { const b = window.__app.session.world.state.actors.find((x) => x.boss && !x.dead); if (b && b.action?.id !== k && !b.boss.transition && b.action?.phase !== 'active') { b.action = null; delete b.cooldowns[k]; b.mem.queue = [k]; b.mem.next = 0; } }, 120); }, id);
  try { await until(([k, ph, t]) => { const b = window.__app.session.world.state.actors.find((x) => x.boss && !x.dead); return b?.action?.id === k && b.action.phase === ph && b.action.t >= t; }, [id, phase, at], 60000); } finally { await page.evaluate(() => clearInterval(window.__ruf)); } await shot(name);
};
const life = (share) => page.evaluate((k) => { const w = window.__app.session.world, b = w.state.actors.find((x) => x.boss && !x.dead); w.damage(null, b, { amount: Math.max(1, b.hp - b.stats.maxHp * k), flat: true, element: 'physical', secondary: true }); }, share);
const ring = (all) => page.evaluate(async (every) => { const { ringChime } = await import('/src/sim/world/noise.ts'), w = window.__app.session.world, b = w.state.actors.find((x) => x.boss && !x.dead), l = w.state.interactables.filter((i) => i.kind === 'chime' && i.state === 0 && (!b || Math.hypot(i.x - b.x, i.z - b.z) < 24)).slice(0, every ? 9 : 1); for (const i of l) ringChime(w, i); return l.length; }, all);
try {
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await until(() => window.__app?.screen === 'title');
  await page.evaluate(([cls, q, seed]) => { const app = window.__app; app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = q; }); const p = app.profile; app.character.level = 28; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'undercity']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse']) { p.story.flags[`boss_${b}`] = true; p.story.bosses[b] = 'wanderer'; } if (seed) { const rnd = Math.random; Math.random = () => (seed + 0.5) / 2 ** 31; app.startExpedition('undercity', 'wanderer'); Math.random = rnd; } }, [opt('cls', 'guardian'), opt('quality', 'medium'), +opt('seed', '7')]);
  await until(() => window.__app.session?.state.run.phase === 'active'); const guard = setInterval(() => page.evaluate(() => { const w = window.__app.session?.world; if (w?.state.run.phase === 'active') for (const h of w.heroes) { w.status(h, 'invulnerable', 6); h.hp = Math.max(h.hp, h.stats.maxHp * 0.6); } }).catch(() => {}), 700);
  await wait(2500); await clear(); await shot('ankunft');
  if (parts.includes('stille')) {
    await go('combat'); await wait(2500); await clear(); await shot('kampfraum');
    await page.evaluate(() => { const w = window.__app.session.world, h = w.players[0], ids = ['cellar_dweller', 'wall_listener', 'tunnel_digger', 'bell_bearer', 'cave_bat', 'beam_carrier']; ids.forEach((id, i) => { const an = (i / 6) * 6.283, p = w.freeSpot(h.x + Math.sin(an) * 5, h.z + Math.cos(an) * 5, 0.6); w.spawnEnemy(id, p.x, p.z); }); }); await wait(2600); await shot('gegner'); await wait(2500); await shot('gegner2'); await wait(3000); await shot('gegner3');
    await page.evaluate(() => { const w = window.__app.session.world; for (const f of w.state.actors) if (f.team === 'foes' && f.kind === 'enemy' && !f.boss && !f.midboss) w.damage(null, f, { amount: 1e9, flat: true, element: 'physical' }); }); await wait(1500);
  }
  if (parts.includes('wenzel')) {
    await go('mini:town_crier'); await until(() => window.__app.session.world.state.actors.some((x) => x.defId === 'town_crier')); await wait(1200); await shot('wenzel_auftritt');
    for (const [id, ph, t, name] of [['wz_bell', 'windup', 0.7, 'wz_glocke'], ['wz_staff', 'active', 0.02, 'wz_stab'], ['wz_shout', 'recover', 0.15, 'wz_welle'], ['wz_toll', 'recover', 0.4, 'wz_ringe'], ['wz_plaster', 'recover', 0.2, 'wz_putz'], ['wz_proclaim', 'active', 2, 'wz_rede']]) await act(id, ph, t, name);
    await life(0.4); await wait(2500); await shot('wz_wendung'); await life(0); await wait(2200); await shot('wz_ende'); await clear(); await wait(800);
  }
  if (parts.includes('osric')) {
    await page.evaluate(() => { const w = window.__app.session.world; for (const g of w.state.gates) g.open = true; }); await go('boss'); await until(() => window.__app.session.world.state.actors.some((x) => x.defId === 'councilman')); await wait(1300); await shot('osric_auftritt');
    for (const [id, ph, t, name] of [['os_gavel', 'windup', 0.8, 'os_hammer'], ['os_gavel', 'recover', 0.1, 'os_hammer_schlag'], ['os_keys', 'active', 0.02, 'os_schluessel'], ['os_decree', 'recover', 0.2, 'os_verordnung'], ['os_locks', 'recover', 0.35, 'os_schloesser'], ['os_hush', 'active', 1, 'os_ruhe']]) await act(id, ph, t, name);
    await life(0.62); await wait(4200); await act('os_crowd', 'windup', 1.2, 'os_tuer'); await until(() => { const z = window.__app.session.world.state.zones.find((q) => q.look === 'crowd_run'); return z && z.t > z.arm - 0.05; }); await shot('os_leute');
    await life(0.3); await wait(4500); await act('os_shut', 'windup', 3, 'os_ketten'); console.log('  Glocken:', await ring(true)); await wait(1500); await shot('os_befreit');
    await life(0); await wait(2500); await shot('osric_ende'); await wait(3500); await clear(); await shot('danach');
  }
  if (parts.includes('gang')) {
    await until(() => window.__app.session.world.state.interactables.some((i) => i.kind === 'exit_portal'), undefined, 90000).catch(() => {}); console.log('  Dinge nach dem Boss:', await page.evaluate(() => window.__app.session.world.state.interactables.filter((i) => ['exit_portal', 'tunnel'].includes(i.kind)).map((i) => i.kind).join()));
    await page.evaluate(() => { const w = window.__app.session.world, i = w.state.interactables.find((x) => x.kind === 'tunnel') ?? w.state.interactables.find((x) => x.kind === 'exit_portal'), p = w.freeSpot(i.x + 1.5, i.z + 1.5, 0.5); for (const h of w.heroes) { h.x = h.px = p.x; h.z = h.pz = p.z; } }); await wait(2500); await clear(); await shot('gang');
  }
  clearInterval(guard);
} catch (e) { code = 1; console.error('✗', e.message.split('\n')[0]); await shot('fehler').catch(() => {}); }
console.log('Spitze:', JSON.stringify(peak), 'Fehler:', JSON.stringify(errors)); await Promise.race([browser.close().then(() => server.close()), wait(5000)]); process.exit(code || (errors.length ? 1 : 0));
