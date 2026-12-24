/**
 * Ein ganzer Lauf durch ein Gebiet über die echte Touch-Oberfläche, mit laufenden Bildern: Portal, Weg, Kämpfe, Siegel, Boss, Heimkehr, Ergebnis.
 * node e2e/gebiet.mjs <ordner> [--region frostcrown] [--size 393x852] [--dpr 2] [--cls guardian] [--quality high] [--level 20] [--takt 6] [--seed 7] [--early] [--dauer 480 (Sekunden bis zum Boss)]
 * Der Spielstand ist so weit, dass das Gebiet offen steht; Kämpfe werden nach echten Angriffen verkürzt (siehe solo/play.mjs).
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { Thumbs, wait } from './solo/kit.mjs';
import { Quest } from './solo/play.mjs';
process.env.VITE_ETAPPEN ??= 'alle'; // im Spiel noch abgeschaltet (data/stages)
import { SeaQuest } from './solo/sail.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], region = opt('region', 'frostcrown'), [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '2'), hasTouch: true, isMobile: true })).newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text()); });
let n = 0, busy = false, peak = { drawCalls: 0, triangles: 0 }; const shot = async (name) => { if (busy) return; busy = true; try { await page.screenshot({ path: `${dir}/${String(++n).padStart(3, '0')}_${name}.png`, timeout: 60000 }); } catch { /* Seite wechselt gerade */ } busy = false; };
const until = (f, arg) => page.waitForFunction(f, arg, { timeout: 180000 }); let code = 0;
try {
  const t = await Thumbs.on(page); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await until(() => window.__app?.screen === 'title');
  await page.evaluate(([cls, level, quality, seed, region, late]) => {
    const app = window.__app; app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = quality; }); const p = app.profile, c = app.character; c.level = +level; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'mistsea', 'undercity', 'morningland'];
    if (late) for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper', 'fleet_captain', 'councilman', ...(late === 'early' ? ['house_steward'] : [])]) p.story.bosses[b] = 'wanderer';
    for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', ...(region === 'lightsands' ? ['frost_nurse'] : []), ...(region === 'mistsea' ? ['eclipse_heart'] : [])]) p.story.flags[`boss_${b}`] = true; for (const f of { lightsands: ['links_11', 'talk_jorid_done'], mistsea: ['boss_chain_father', 'boss_chain_daughter'] }[region] ?? []) p.story.flags[f] = 1; for (const b in p.hub.buildings) p.hub.buildings[b] = 1; app.enterHub(); window.__saat = +seed;
  }, [opt('cls', 'guardian'), opt('level', '20'), opt('quality', 'medium'), opt('seed', '7'), region, a.includes('--early') ? 'early' : region === 'morningland' || region === 'undercity' ? 'morning' : '']);
  await until(() => window.__app.session?.state.run.phase === 'hub'); await wait(1500); await shot('zuflucht');
  const portal = await page.evaluate(() => { const i = window.__app.session.state.interactables.find((x) => x.data.building === 'portal'); return { x: i.x, z: i.z }; });
  await t.walk(portal, { near: 2, ms: 60000 }).catch(async (e) => { console.log('Zum Portal versetzt:', e.message); await page.evaluate((q) => { const w = window.__app.session.world, h = w.players[0], f = w.freeSpot(q.x, q.z + 1.8, 0.5); h.x = h.px = f.x; h.z = h.pz = f.z; }, portal); await wait(1200); }); /* am Portal spricht zuerst Reesa, hier geht es nur um das Gebiet */ await page.evaluate(() => window.__app.emit('panel', 'portal')); await wait(900); await t.tap(`[data-fk="rg-${region}"]`, undefined, { ms: 8000 }).catch(() => page.evaluate((r) => document.querySelector(`[data-pick="${r}"]`).click(), region)); await wait(500); if (a.includes('--early')) { await t.tap('[data-fk="day-early"]'); await wait(400); } await shot('karte'); await t.tap('.window button', 'Aufbrechen');
  await until((r) => window.__app.session?.state.run.phase === 'active' && window.__app.session.state.spec.regionId === r, region); await wait(3000); await shot('ankunft');
  const watch = setInterval(async () => { const p = await page.evaluate(() => { const s = window.__app.session?.state, b = s?.actors.find((x) => x.boss && !x.dead); return { ...window.__renderPerf, boss: b && `${b.defId}_${b.boss.phase}`, room: s?.run.cleared?.length }; }).catch(() => null); if (!p) return; for (const k in peak) peak[k] = Math.max(peak[k], p[k] ?? 0); await shot(p.boss ?? `raum${p.room}`); }, +opt('takt', '6') * 1000);
  /* Der Lauf soll das ganze Gebiet zeigen: niemand fällt */ const guard = setInterval(() => page.evaluate(() => { const w = window.__app.session?.world; if (w?.state.run.phase === 'active') for (const h of w.heroes) { w.status(h, 'invulnerable', 6); h.hp = Math.max(h.hp, h.stats.maxHp * 0.5); } }).catch(() => {}), 700);
  const q = new (region === 'mistsea' ? SeaQuest : Quest)(t, (s) => console.log(`  · ${s}`), shot); const portalUp = () => page.evaluate(() => !!window.__app.session.state.interactables.find((i) => i.kind === 'exit_portal'));
  await q.run({ ms: +opt('dauer', region === 'mistsea' ? '1200' : '480') * 1000, stop: portalUp, light: a.includes('--early') || region === 'morningland' }); if (!(await portalUp().catch(() => false))) throw new Error('Lauf endete vor dem Boss'); await shot('boss-besiegt'); console.log(`Boss besiegt: ${q.seen.fights} Kämpfe, ${q.seen.pickups} Funde, ${q.seen.boons} Segen, Phasen ${[...q.seen.phases]}`);
  await q.run({ ms: 90000 }); clearInterval(watch); clearInterval(guard); await until(() => window.__app.screen === 'result'); await wait(3000); busy = false; await shot('ergebnis');
  console.log('Ergebnis:', JSON.stringify(await page.evaluate(() => { const s = window.__app.summary, st = window.__app.profile.story; return { sieg: s.victory, xp: s.xpGained, stoffe: s.resources, story: Object.keys(st.flags).filter((k) => /frost|nurse|warden|light|marshal|links|sea_|isle_|signal|fleet|master|ringer|bosun|steward|weaver|early|council|crier|tunnel|under/.test(k)) }; })));
  await t.tap('.screen.result button', 'Ans Feuer', { ms: 12000 }); await until(() => window.__app.session?.state.run.phase === 'hub'); await wait(2000); await shot('heim'); console.log('Dialoge:', q.seen.dialogs.join(' | ')); if (t.snags.length) console.log('Festgehakt:', t.snags.join('; '));
} catch (e) { code = 1; console.error('✗', e.message); busy = false; await shot('fehler'); }
console.log('Spitze:', JSON.stringify(peak), 'Fehler:', JSON.stringify(errors)); await Promise.race([browser.close().then(() => server.close()), wait(5000)]); process.exit(code || (errors.length ? 1 : 0));
