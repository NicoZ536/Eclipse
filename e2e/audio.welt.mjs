/**
 * Messung im echten Spiel: node e2e/audio.welt.mjs   rund eine Minute.
 * 1. Oberfläche: Zeit vom Aufruf `ui(name)` bis zum ersten hörbaren Wert am Ausgang (docs/SOUNDDESIGN.md, 11, C6).
 * 2. Weltregie: Rechenzeit je Bild von `audio.update` beim Gang durch die Karte, dazu Dekodieren im Kampf.
 * Chromium ohne Grafikausgabe, nicht Safari auf dem iPhone. Die Ausgabelatenz des Geräts kommt noch hinzu.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
let bad = 0; const check = (ok, text) => { if (!ok) bad++; console.log(ok ? '✓' : '✗', text); };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } }); page.on('pageerror', (e) => check(false, e.message));
  // Mithören am Ausgang: ein Worklet meldet die Kontextzeit des ersten Werts über −60 dBFS nach dem Scharfstellen
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect, code = `registerProcessor('ear', class extends AudioWorkletProcessor { constructor() { super(); this.on = false; this.port.onmessage = () => { this.on = true; }; } process([i]) { const d = i[0]; if (this.on && d) for (let k = 0; k < d.length; k++) if (Math.abs(d[k]) > 0.001) { this.on = false; this.port.postMessage(currentTime + k / sampleRate); break; } return true; } });`;
    window.__outs = []; AudioNode.prototype.connect = function (to, ...r) { if (to === this.context.destination && !(this.context instanceof OfflineAudioContext)) window.__outs.push(this); return connect.call(this, to, ...r); };
    window.__listen = async () => { const c = window.__outs[0].context; await c.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); const n = new AudioWorkletNode(c, 'ear'); for (const o of window.__outs) connect.call(o, n); window.__ear = n; return { rate: c.sampleRate, base: c.baseLatency, out: c.outputLatency }; };
    const get = window.fetch, from = new WeakMap(), read = Response.prototype.arrayBuffer; window.fetch = async (...a) => { const r = await get(...a); from.set(r, String(a[0]).split('/').slice(-2).join('/')); return r; }; Response.prototype.arrayBuffer = async function () { const b = await read.call(this); from.set(b, from.get(this) ?? '?'); return b; };
    const decode = BaseAudioContext.prototype.decodeAudioData; window.__decodes = []; BaseAudioContext.prototype.decodeAudioData = function (...a) { window.__decodes.push(from.get(a[0]) ?? 'Musik'); // Musik dekodiert Ausschnitte, die hier keinen Dateinamen haben
      return decode.apply(this, a); };
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
  await page.evaluate(() => { const a = window.__app; a.updateSettings((s) => { s.volume.music = 0; s.volume.voice = 0; /* sonst hört der Lauscher die Titelmusik */ }); a.render.frame = () => {}; });
  await page.mouse.click(5, 5); await page.waitForTimeout(6000);
  const rows = await page.evaluate(async () => {
    const { UI_SOUND } = await import('/src/audio/worldCues.ts'), audio = window.__app.audio, info = await window.__listen(), c = window.__ear.context, out = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const name of Object.keys(UI_SOUND)) {
      if (name === 'levelup') continue; audio.preload.soon(UI_SOUND[name][0]); await sleep(120); audio.player.silence(0.02); await sleep(180);
      const heard = new Promise((r) => { window.__ear.port.onmessage = (e) => r(e.data); setTimeout(() => r(null), 700); }); window.__ear.port.postMessage(0); await sleep(60); let early = false; void heard.then(() => { early = true; }); await sleep(0); if (early) { out.push({ name, early: true, call: 0, ms: null }); continue; } // schon vorher etwas zu hören: ungültig
      const t = performance.now(), at = c.currentTime; audio.ui(name); const call = performance.now() - t, first = await heard; out.push({ name, call, ms: first === null ? null : (first - at) * 1000 });
    }
    return { info, out };
  });
  const ms = rows.out.filter((r) => r.ms !== null).map((r) => r.ms).sort((a, b) => a - b), slow = rows.out.filter((r) => r.ms !== null && r.ms >= 30), mute = rows.out.filter((r) => r.ms === null);
  console.log(`  Kontext ${rows.info.rate} Hz, Grundlatenz ${(rows.info.base * 1000).toFixed(1)} ms, Ausgabelatenz ${(rows.info.out * 1000).toFixed(1)} ms (nicht eingerechnet)`);
  check(!mute.length, `${rows.out.length} Klänge der Oberfläche, stumm: ${mute.map((r) => r.name + (r.early ? ' (Messung gestört)' : '')).join(', ') || 'keiner'}`);
  check(!slow.length, `Aufruf bis Ton: Median ${ms[ms.length >> 1].toFixed(1)} ms, höchstens ${ms.at(-1).toFixed(1)} ms; Aufruf selbst höchstens ${Math.max(...rows.out.map((r) => r.call)).toFixed(2)} ms ${slow.map((r) => `${r.name} ${r.ms.toFixed(1)}`).join(', ')}`);
  const enter = async (region) => {
    await page.evaluate((r) => { const a = window.__app; if (!a.profile?.characters?.length) a.createCharacter('Test', 'guardian'); a.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; r === 'hub' ? a.enterHub() : a.startExpedition(r, 'wanderer'); }, region);
    await page.waitForFunction((r) => window.__app.screen === 'game' && window.__app.session?.state?.spec.regionId === r, region, { timeout: 60000 }); await page.waitForTimeout(3000); await page.waitForFunction(() => window.__app.audio.preload.pending === 0, null, { timeout: 60000 });
  };
  for (const region of ['hub', 'citadel']) {
    await enter(region);
    const r = await page.evaluate(async () => {
      const app = window.__app, audio = app.audio, g = app.session, rooms = g.map.rooms.filter((x) => x.type !== 'boss'), /* ohne Arena: sonst begänne der Boss ohne gebrochenes Siegel, also ohne Vorladen */ me = g.state.actors.find((a) => a.id === g.localId), all = [], world = [], part = audio.parts.find((p) => p.constructor.name === 'WorldPart'); if (!part) return null;
      const orig = part.update; let inner = 0; const alive = setInterval(() => { me.hp = me.stats?.maxHp ?? me.hp; }, 50); part.update = function (...a) { const t = performance.now(); orig.apply(this, a); inner = performance.now() - t; }; const spot = { x: me.x, z: me.z }; let most = 0;
      for (let i = 0; i < 1800; i++) { // 30 s Spielzeit: quer durch die Räume
        const k = (i / 1800) * (rooms.length - 1), a = rooms[Math.floor(k)], b = rooms[Math.min(rooms.length - 1, Math.floor(k) + 1)]; const x = a.x + (b.x - a.x) * (k % 1), z = a.z + (b.z - a.z) * (k % 1), ar = g.map.arena; if (!ar || Math.hypot(x - ar.x, z - ar.z) > (ar.r ?? 16) + 10) { me.x = x; me.z = z; }
        const t = performance.now(); audio.update(g, 'game', 1 / 60); all.push(performance.now() - t); world.push(inner); most = Math.max(most, audio.loops.active); if (i % 6 === 0) await new Promise((r) => setTimeout(r, 4));
      }
      Object.assign(me, spot); part.update = orig; const q = (l, p) => [...l].sort((x, y) => x - y)[Math.floor(l.length * p)], mean = (l) => l.reduce((x, y) => x + y, 0) / l.length;
      for (let i = 0; i < 200 && audio.preload.pending; i++) await new Promise((r) => setTimeout(r, 50)); const pending = audio.preload.pending, boss = g.state.run.bossId; g.state.mood.danger = 0.6; window.__decodes.length = 0; const until = performance.now() + 1500; while (performance.now() < until) { g.state.mood.danger = 0.6; audio.update(g, 'game', 1 / 60); await new Promise((r) => setTimeout(r, 16)); }
      clearInterval(alive); return { pending, boss, all: [mean(all), q(all, 0.5), q(all, 0.99)], world: [mean(world), q(world, 0.5), q(world, 0.99)], most, fight: [...window.__decodes], mib: audio.bytes().total / 2 ** 20 };
    });
    if (!r) { check(false, `${region}: Weltregie nicht gefunden`); continue; } const f = (l) => l.map((x) => x.toFixed(3)).join(' / ');
    check(r.most <= 6 && r.world[0] < 0.5, `${region}: Weltregie Mittel/Median/99 % ${f(r.world)} ms je Bild, ganze Klangregie ${f(r.all)} ms, höchstens ${r.most} Schleifen, dekodierter Speicher ${r.mib.toFixed(1)} MiB`); const own = r.fight.filter((x) => x !== 'Musik'); check(!own.length, `${region}: 1,5 s Kampf, dekodierte Klänge ${own.length} ${own.join(', ')}, Musikstücke ${r.fight.length - own.length}; vorher offen ${r.pending}, Boss ${r.boss ? 'ja' : 'nein'}`);
  }
  // Regulärer Bossbeginn in einem frischen Lauf: Siegel gebrochen, in Ruhe vorgeladen, dann in die Arena
  await page.evaluate(() => window.__app.enterHub()); await enter('woods');
  const start = await page.evaluate(async () => {
    const app = window.__app, audio = app.audio, g = app.session, s = g.state, me = s.actors.find((a) => a.id === g.localId), wait = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (ok, tries) => { for (let i = 0; i < tries && !ok(); i++) await wait(50); };
    s.run.cleared.push(...g.map.rooms.filter((x) => x.tags.includes('key')).map((x) => x.id)); await wait(1500); await until(() => !audio.preload.pending, 1000); const open = audio.preload.pending;
    me.x = g.map.arena.x; me.z = g.map.arena.z + 4; window.__decodes.length = 0; await until(() => s.run.bossId, 100); await wait(6000); const all = [...window.__decodes]; return { open, boss: !!s.run.bossId, voice: all.filter((x) => x.startsWith('voice/')).length, music: all.filter((x) => x === 'Musik').length, sounds: all.filter((x) => x !== 'Musik' && !x.startsWith('voice/')), mib: audio.bytes().total / 2 ** 20 };
  });
  check(start.boss && !start.open && !start.sounds.length, `woods: Boss nach gebrochenen Siegeln ${start.boss ? 'gestartet' : 'NICHT gestartet'}, vorher offen ${start.open}; in 6 s dekodierte Klänge ${start.sounds.length} ${start.sounds.join(', ')}, Zurufe ${start.voice}, Musikstücke ${start.music}, Speicher ${start.mib.toFixed(1)} MiB`);
} catch (e) { check(false, e.message); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
