/**
 * ÜBERHOLT, seit die Frostkrone ein Kapitel ist: Der erste Besuch ist jetzt ein Auftrag, keine freie Expedition mit zwei Eisschlössern. Ersatz: VITE_ETAPPEN=1 node e2e/kapitel-gemeinsam.mjs --nur frost_sled,frost_edda
 * Etappe 1 von Anfang bis Ende über die echte Touch-Oberfläche: Morgen nach dem Herz der Eclipse, Reesas Bitte, Portal, der ganze Lauf, Edda, Heimkehr, Reesas Dank.
 * node e2e/frostkrone.mjs <ordner> [--size 393x852] [--cls guardian] [--quality medium] [--takt 8] [--level 27]
 * Kämpfe werden nach echten Angriffen verkürzt (solo/play.mjs), niemand fällt. Alle Texte stehen in `texte.txt`.
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { Thumbs, wait } from './solo/kit.mjs';
import { Quest } from './solo/play.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/texte.txt`, '');
process.env.VITE_ETAPPEN ??= '1'; // im Spiel noch abgeschaltet
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text().slice(0, 300)); });
let n = 0, busy = false; const peak = { drawCalls: 0, triangles: 0 }, shot = async (name) => { if (busy) return; busy = true; try { await page.screenshot({ path: `${dir}/${String(++n).padStart(3, '0')}_${name}.png`, timeout: 60000 }); } catch { /* Seite wechselt gerade */ } busy = false; };
const until = (f, arg, ms = 180000) => page.waitForFunction(f, arg, { timeout: ms }), hub = () => until(() => window.__app.screen === 'game' && window.__app.session?.state.run.phase === 'hub' && !window.__app.curtain?.up); let code = 0;
try {
  const t = await Thumbs.on(page); await page.exposeFunction('__said', (l) => appendFileSync(`${dir}/texte.txt`, l + '\n')); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await until(() => window.__app?.screen === 'title');
  await page.evaluate(async ([cls, level, quality]) => {
    const app = window.__app, { npcById } = await import('/src/data/npcs/index.ts'); app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = quality; }); const p = app.profile, c = app.character; c.level = +level; c.stats.runs = 90; p.story.flags.prolog_done = 1;
    p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart']) { p.story.bosses[b] = 'wanderer'; p.story.flags[`boss_${b}`] = 1; } for (const b in p.hub.buildings) p.hub.buildings[b] = 2;
    // Alles bis zum Ende von Kapitel 5 gilt als erzählt, nur Reesas Bitte nicht
    for (const r of p.story.unlockedRegions) p.story.flags[`chapter_${r}`] = 1; for (const id of ['veyra', 'brannoc', 'ysolde', 'maera', 'corvin', 'talla']) for (const k of npcById(id).talks) if (!/frost/.test(k.id)) p.story.flags[k.id] = 1; (await import('/src/meta/run.ts')).updateUnlocks(p, c.level);
    const say = (l) => window.__said(l); let goal = ''; app.on('sim', (e) => { const s = app.session; if (e.type === 'bark') say(`${s.state.actors.find((q) => q.id === e.actorId)?.name ?? '?'}: ${e.text}`); else if (e.type === 'dialog') say(`[${e.dialog.kind}] ${e.dialog.title ?? ''} ${e.dialog.speaker ?? ''}: ${e.dialog.text ?? ''} → ${e.dialog.options.map((o) => o.label ?? o.id).join(' | ')}`); }); app.on('toast', (e) => say(`Meldung: ${e.text}`)); app.on('frame', () => { const o = app.session?.state.run.objective; if (o && o !== goal) { goal = o; say(`Auftrag: ${o}`); } });
    app.enterHub();
  }, [opt('cls', 'guardian'), opt('level', '27'), opt('quality', 'medium')]);
  await hub(); await wait(2500); await shot('zuflucht');
  const go = async (k, v, near) => { const g = await page.evaluate(([x, y]) => { const i = window.__app.session.state.interactables.find((q) => q.data.building === y || (q.kind === 'npc' && q.data.npc === y)); return i && { x: i.x, z: i.z }; }, [k, v]); await t.walk(g, { near, ms: 60000 }).catch(async () => { await page.evaluate((q) => { const w = window.__app.session.world, h = w.players[0], f = w.freeSpot(q.x, q.z + 1.4, 0.5); h.x = h.px = f.x; h.z = h.pz = f.z; }, g); await wait(1200); }); };
  const film = async (name) => { if (!(await page.evaluate(() => window.__app.screen === 'film'))) return false; for (let i = 0; i < 9 && (await page.evaluate(() => window.__app.screen === 'film')); i++) { await shot(`${name}-${i}`); await wait(2600); } await until(() => window.__app.screen === 'game'); return true; };
  const talk = async (name) => { await go('npc', name, 1.6); await t.tap('.t-pill.on', undefined, { ms: 8000 }); await until(() => document.querySelector('.dialog-veil')); for (let i = 0; i < 12 && (await t.find('.dialog-veil')); i++) { await wait(900); await shot(`gespraech-${name}`); await t.tap('.dialog-veil .talk-row:not(.off)', undefined, { ms: 5000 }).catch(() => {}); await wait(500); } };
  await talk('veyra'); await wait(1500); console.log('Film nach der Bitte:', await film('auftakt')); await hub(); await wait(1000);
  await go('building', 'portal', 2); await t.tap('.t-pill.on', undefined, { ms: 8000 }); await wait(1200); await shot('portal'); await t.tap('[data-fk="rg-frostcrown"]'); await wait(700); await shot('karte'); await t.tap('.window button', 'Aufbrechen');
  await until(() => window.__app.session?.state.run.phase === 'active'); await wait(3000); await shot('ankunft');
  const watch = setInterval(async () => { const p = await page.evaluate(() => { const s = window.__app.session?.state, b = s?.actors.find((x) => x.boss && !x.dead); return { ...window.__renderPerf, boss: b && `${b.defId}_${b.boss.phase}`, room: s?.run.cleared?.length }; }).catch(() => null); if (!p) return; for (const k in peak) peak[k] = Math.max(peak[k], p[k] ?? 0); await shot(p.boss ?? `raum${p.room}`); }, +opt('takt', '8') * 1000);
  const guard = setInterval(() => page.evaluate(() => { const w = window.__app.session?.world; if (w?.state.run.phase === 'active') for (const h of w.heroes) { w.status(h, 'invulnerable', 6); h.hp = Math.max(h.hp, h.stats.maxHp * 0.5); } }).catch(() => {}), 700);
  const q = new Quest(t, (s) => console.log(`  · ${s}`)), portalUp = () => page.evaluate(() => !!window.__app.session.state.interactables.find((i) => i.kind === 'exit_portal'));
  await q.run({ ms: 2400000, stop: portalUp }); if (!(await portalUp().catch(() => false))) throw new Error('Lauf endete vor dem Boss'); await shot('boss-besiegt'); console.log(`Boss besiegt: ${q.seen.fights} Kämpfe, Phasen ${[...q.seen.phases]}`);
  await q.run({ ms: 400000 }); clearInterval(watch); clearInterval(guard); await until(() => window.__app.screen === 'result'); await wait(4000); busy = false; await shot('ergebnis');
  await t.tap('.screen.result button', 'Ans Feuer', { ms: 12000 }).catch(() => t.tap('.screen.result button', 'ans Feuer', { ms: 12000 })); await until(() => window.__app.screen !== 'result'); await wait(1500); console.log('Film nach dem Sieg:', await film('abschluss')); await hub(); await wait(2500); await shot('heim');
  for (const id of ['veyra', 'brannoc', 'ysolde', 'maera', 'corvin', 'talla']) await talk(id).catch((e) => console.log('Gespräch', id, e.message.slice(0, 120))); if (t.snags.length) console.log('Festgehakt:', t.snags.join('; '));
} catch (e) { code = 1; console.error('✗', e.message); busy = false; await shot('fehler'); }
console.log('Spitze:', JSON.stringify(peak), 'Fehler:', JSON.stringify(errors)); await Promise.race([browser.close().then(() => server.close()), wait(5000)]); process.exit(code || (errors.length ? 1 : 0));
