/**
 * Benutzbare Dinge in allen Zuständen im echten Spiel: stellt sie in eine Reihe hinter den Helden und fotografiert sie aus der Spielkamera.
 *   node tools/modelle/dinge.mjs <gebiet> <ziel.png> <art[:zustand[:json]]> …     z. B. chest:0:{"tier":2} chest:1:{"tier":2} resource:1:{"resource":"moonwood"}
 *   +            beginnt das nächste Bild (ziel-2.png, ziel-3.png …), das Gebiet lädt nur einmal; +4.6 = Abstand der Dinge in Metern (sonst 3.4)
 *   --reihe 8    statt eines Bildes acht untereinander, je 100 ms Spielzeit auseinander: für Bewegung und Flackern. `"run": 13` in den Daten lässt ein Ding wie die Lichtpferde galoppieren (m/s)
 *   --alt        zum Vergleich mit den bisherigen Modellen (Baupläne)
 *   --zoom 2     Ausschnitt um die Reihe vergrößern      --warten 6     Sekunden, bis Bewegungen ausgelaufen sind
 * Läuft ein Vorschauserver, kommt seine Adresse in OBJEKT_URL.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { ROOT } from './start.mjs';

const args = process.argv.slice(2), value = (name, other) => { const i = args.indexOf(`--${name}`); return i < 0 ? other : Number(args.splice(i, 2)[1]); };
const zoom = value('zoom', 1), wait = value('warten', 5), series = value('reihe', 0), old = args.includes('--alt'), [region, target, ...wanted] = args.filter((a) => a !== '--alt');
if (!wanted.length) { console.error('Aufruf: node tools/modelle/dinge.mjs <gebiet> <ziel.png> <art[:zustand[:json]]> …'); process.exit(1); }
const shots = [{ step: 3.4, things: [] }];
for (const w of wanted) {
  if (/^\+[\d.]*$/.test(w)) { shots.push({ step: Number(w.slice(1)) || 3.4, things: [] }); continue; }
  const [kind, state = '0', ...data] = w.split(':'); shots.at(-1).things.push({ kind, state: Number(state), data: data.length ? JSON.parse(data.join(':')) : {} });
}

const server = process.env.OBJEKT_URL ? null : await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server?.listen();
const url = process.env.OBJEKT_URL ?? `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2 }); page.on('pageerror', (e) => console.error('Seitenfehler:', e.message));
  await page.addInitScript(() => { let s = 12345; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }); // gleiche Karte bei jedem Lauf
  if (old) await page.addInitScript(() => { globalThis.__imported = { props: new Proxy({}, { get: () => '', ownKeys: () => [] }) }; });
  if (series) await page.clock.install();
  await page.goto(url); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120_000 });
  await page.evaluate((r) => {
    const a = window.__app, q = a.render; a.updateSettings((s) => { s.quality = 'high'; }); q.gov.frame = () => 'none'; a.createCharacter('Test', 'guardian');
    a.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', r]; window.__old = a.session?.world; a.startExpedition(r, 'wanderer');
  }, region);
  await page.waitForFunction(() => window.__app.session?.world && window.__app.session.world !== window.__old && window.__app.screen === 'game' && window.__app.session.world.state.time > 1, null, { timeout: 120_000 });
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  await page.evaluate(() => { const w = window.__app.session.world, me = w.players[0]; for (const r of w.map.rooms) (w.mem.spawned ??= {})[r.id] = true; me.stats.maxHp = me.hp = 1e6; });
  for (const [n, shot] of shots.entries()) {
    console.log(await page.evaluate(({ things, step }) => {
      const w = window.__app.session.world, me = w.players[0], list = w.state.interactables, mine = (window.__things ??= new Set());
      for (let k = list.length - 1; k >= 0; k--) if (mine.has(list[k].id)) list.splice(k, 1);
      // Bildschirm-rechts liegt schräg zur Karte: Die Kamera schaut aus +x/+z
      const right = [Math.SQRT1_2, -Math.SQRT1_2], back = [-Math.SQRT1_2, -Math.SQRT1_2], last = (window.__last ??= Math.max(0, ...list.map((i) => i.id)));
      things.forEach((t, k) => { const id = (window.__last = Math.max(window.__last, last) + 1), s = (k - (things.length - 1) / 2) * step; mine.add(id); list.push({ id, kind: t.kind, x: me.x + right[0] * s + back[0] * 2.4, z: me.z + right[1] * s + back[1] * 2.4, rot: t.data.rot ?? Math.PI / 4, radius: 1, state: t.state, prompt: 'x', hold: 1, progress: 0, roomId: -1, data: t.data }); });
      return `${things.length} Dinge bei ${me.x.toFixed(1)}, ${me.z.toFixed(1)}`;
    }, shot));
    await page.waitForTimeout(wait * 1000);
    const w = 852 / zoom, h = 393 / zoom, path = n ? target.replace(/\.png$/, `-${n + 1}.png`) : target, clip = { x: (852 - w) / 2, y: Math.max(0, 150 - h / 2), width: w, height: h };
    if (!series) await page.screenshot({ path, clip });
    else {
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1500)); const frames = [];
      for (let k = 0, tick = 0; k < series; k++) {
        for (let q = 0; q < 6; q++, tick++) {
          await page.evaluate((tick) => {
            for (const i of window.__app.session.world.state.interactables) { const speed = window.__things.has(i.id) && i.data.run; if (!speed) continue; const s = speed / 60; i.data.from ??= [i.x, i.z]; i.x = i.data.from[0] + Math.sin(i.rot) * s * tick; i.z = i.data.from[1] + Math.cos(i.rot) * s * tick; i.data.high = Math.round(Math.abs(Math.sin((tick / 60) * 9 + i.id)) * 4) / 10; }
          }, tick);
          await page.clock.runFor(17);
        }
        frames.push((await page.screenshot({ clip })).toString('base64'));
      }
      await page.clock.resume(); const sheet = await browser.newPage({ viewport: { width: Math.round(w * 2), height: 200 } });
      await sheet.setContent(`<body style="margin:0">${frames.map((b) => `<img style="width:100%;display:block;margin-bottom:2px" src="data:image/png;base64,${b}">`).join('')}`); await sheet.screenshot({ path, fullPage: true }); await sheet.close();
    }
    console.log(path);
  }
} finally { await browser.close(); await server?.close(); }
