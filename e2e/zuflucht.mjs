/**
 * Die Zuflucht in Bildern: jeder Ort in der echten Spielansicht, je Ausbaustufe und Kapitel. Dazu Zeichenaufrufe und Dreiecke.
 * node e2e/zuflucht.mjs <ordner> [--stand 0/0,1/1,2/3,3/4,3/5 (Ausbau/Kapitel, 5 = Tageslicht, 6 = dazu alle Geretteten, Jagdbrett, Glocke und Hafen)] [--orte start,feuer,…] [--sicht quer,pc] [--dpr 1] [--ui] [--gespraech veyra] [--gelesen (alle Aufzeichnungen eingesteckt)]
 * --gespraech spricht einen Bewohner an und fotografiert die Nahansicht (je Lauf einer).
 * --orte nimmt auch freie Stellen als x:z (Versatz zum Feuer in Metern). Bilder, auf denen das Holzschild der Kater lesbar ist, gehören nicht ins Repo.
 */
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, out = a[0]; mkdirSync(out, { recursive: true });
/** Wo der Held steht, Versatz zum Feuer */
export const SPOTS = { start: [4.35, 4.35], feuer: [-3.4, -3], platz_nord: [3, -8.5], platz_west: [-8.5, 0.5], platz_sued: [-1.5, 9.5], ufer: [2.5, 15.5], portal: [-9.6, -9.6], schmiede: [9.5, -18], archiv: [-20.5, -0.5], weiher: [-8, 13], heiligtum: [-13.5, 18.5], markt: [22, -5.5], markt_ost: [29.5, -4], training: [18, 20], zelte: [17.5, 5.5], linde: [31, 7], steg: [0, 24], graeber: [-5, -18.4] };
const SIZES = { quer: [852, 393], pc: [1600, 900] };
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: mkdtempSync(join(tmpdir(), 'zuflucht-')) /* mehrere Läufe nebeneinander */, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const view of opt('sicht', 'quer').split(',')) for (const state of opt('stand', '0/0,1/1,2/3,3/4,3/5').split(',')) {
  const [level, life] = state.split('/').map(Number), [width, height] = SIZES[view], page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1') }); page.on('pageerror', (e) => console.log('FEHLER', e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug`, { timeout: 200_000 }); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 200_000 });
  await page.evaluate(async ([level, life, read]) => {
    const { STORY_REGIONS } = await import('/src/contracts/ids.ts'), { Regions } = await import('/src/sim/registry.ts'), app = window.__app; app.updateSettings((s) => { s.quality = 'high'; s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; }); app.render.gov.frame = () => 'none'; app.render.gov.scale = 1;
    app.createCharacter('Test', 'guardian'); const q = app.profile; for (const b in q.hub.buildings) q.hub.buildings[b] = level; q.story.unlockedRegions = ['woods', 'valtheris']; STORY_REGIONS.slice(0, life).forEach((r) => { q.story.bosses[Regions.get(r).boss] = 'wanderer'; }); if (life >= 5) q.story.bosses.eclipse_heart = 'wanderer';
    if (life >= 6) { const { DOOR_IDS } = await import('/src/contracts/ids.ts'), { BOSS_FLAG, BELL_FLAG } = await import('/src/data/story/types.ts'), { HOMECOMING } = await import('/src/data/story/sea.ts'); for (const f of [...DOOR_IDS.map((d) => `door_${d}`), ...Object.values(BOSS_FLAG), BELL_FLAG, 'talk_guest_lodge', HOMECOMING.id]) q.story.flags[f] = true; }
    if (read) { const { LORE } = await import('/src/data/lore.ts'); q.story.lore = LORE.map((l) => l.id); for (const l of LORE) q.story.flags[`lore_${l.id}`] = true; }
    app.enterHub();
  }, [level, life, a.includes('--gelesen')]);
  await page.waitForFunction(() => { const s = window.__app.session; return window.__app.screen === 'game' && s?.world?.mem?.cats && s.world.state.time > 1.5 && !window.__app.curtain?.up; }, null, { timeout: 200_000 });
  if (!a.includes('--ui')) await page.addStyleTag({ content: '#ui { display: none !important; }' });
  for (const name of opt('orte', Object.keys(SPOTS).join()).split(',').filter(Boolean)) {
    const spot = SPOTS[name] ?? name.split(':').map(Number);
    await page.evaluate(([x, z]) => { const w = window.__app.session.world, c = w.map.rooms[0], me = w.players[0], p = w.freeSpot(c.x + x, c.z + z, 0.5) ?? { x: c.x + x, z: c.z + z }; me.x = me.px = p.x; me.z = me.pz = p.z; me.facing = Math.PI / 4; }, spot);
    await page.waitForTimeout(+opt('warten', '2600')); const file = `${out}/${view}-${level}${life}-${name.replace(':', '_')}.jpg`; await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
    const f = await page.evaluate(() => { const p = window.__renderPerf; return p ? `${p.drawCalls} Aufrufe, ${p.triangles} Dreiecke` : ''; }); console.log(file, f);
  }
  for (const who of opt('gespraech', '').split(',').filter(Boolean)) {
    await page.evaluate((who) => { const w = window.__app.session.world, i = w.state.interactables.find((o) => o.data.npc === who), me = w.players[0], p = w.freeSpot(i.x + Math.sin(i.rot) * 1.3, i.z + Math.cos(i.rot) * 1.3, 0.5); me.x = me.px = p.x; me.z = me.pz = p.z; }, who); await page.waitForTimeout(900);
    await page.evaluate(() => window.__app.input.useOnce()); let near = 0; for (let n = 0; n < 45 && near < 0.99; n++) { await page.waitForTimeout(600); near = await page.evaluate(async () => (await import('/src/render/closeup.ts')).closeUp.k); } if (near < 0.99) console.log(`${who}: keine Nahansicht (${near.toFixed(2)})`); await page.waitForTimeout(1500); const file = `${out}/${view}-${level}${life}-gespraech-${who}.jpg`; await page.screenshot({ path: file, type: 'jpeg', quality: 88 }); console.log(file); for (let n = 0; n < 12; n++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); }
  }
  await page.close();
}
await browser.close(); await server.close(); process.exit(0);
