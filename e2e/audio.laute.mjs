/**
 * Laute im echten Spiel: node e2e/audio.laute.mjs   unter einer Minute auf freiem Rechner.
 * Dialog, Weiterklicken, Zuruf und Bosswort lösen je genau einen hörbaren Laut der richtigen Person und Stimmung aus; Bücher keinen. Chromium, nicht Safari.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
let bad = 0; const check = (ok, text) => { if (!ok) bad++; console.log(ok ? '✓' : '✗', text); };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } }), lost = []; page.on('pageerror', (e) => check(false, e.message)); page.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/audio/')) lost.push(r.url()); }); await page.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 240000 });
  await page.evaluate(() => { const a = window.__app; a.render.frame = () => {}; if (!a.profile.characters.length) a.createCharacter('Test', 'guardian'); a.updateSettings((s) => { s.volume.music = 0; }); }); await page.mouse.click(5, 5);
  await page.evaluate(() => window.__app.enterHub()); await page.waitForFunction(() => window.__app.screen === 'game' && window.__app.audio.utter, null, { timeout: 240000 });
  await page.waitForFunction(() => window.__app.audio.utter.store.length === 0, null, { timeout: 240000 });
  const rows = await page.evaluate(async () => {
    const app = window.__app, audio = app.audio, { utter, ctx } = audio, out = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms)), g = app.session, me = g.localId, ear = ctx.createAnalyser(), buf = new Float32Array(2048); ear.fftSize = 2048; audio.mixer.voice.connect(ear);
    // Mitschreiben: jeder Start am Stimmweg samt Datei
    const begun = [], spans = [], pick = utter.pick.bind(utter); utter.pick = (w) => { const f = pick(w); utter.__f = f; return f; }; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (utter.playing?.src === this) { begun.push(utter.__f); spans.push(this.__span = { from: a[0], to: Infinity }); } return start.apply(this, a); }; const stop = AudioBufferSourceNode.prototype.stop; AudioBufferSourceNode.prototype.stop = function (t = 0) { if (this.__span) this.__span.to = t; return stop.call(this, t); };
    const test = async (name, want, act, ms = 2600) => { begun.length = spans.length = 0; let top = 0; const at = ctx.currentTime; act(); while (ctx.currentTime - at < ms / 1000) { ear.getFloatTimeDomainData(buf); for (const v of buf) top = Math.max(top, Math.abs(v)); await sleep(20); } out.push({ name, want, got: [...begun], db: +(20 * Math.log10(top + 1e-9)).toFixed(1) }); };
    const dialog = (id, who, tone, text) => audio.handle({ type: 'dialog', playerId: me, dialog: { id, title: '', text, who, tone, kind: 'talk', options: [] } }, g), close = (id) => audio.handle({ type: 'dialogClose', playerId: me, id }, g);
    await test('Dialog', ['talla/laugh'], () => dialog('a', 'talla', 'laugh', '1')); await test('nächste Zeile', ['talla/angry'], () => { close('a'); dialog('b', 'talla', 'angry', '2'); }); await test('Zuruf im Gespräch', [], () => audio.handle({ type: 'bark', actorId: 990, text: '3', tone: 'happy' }, g)); await test('Schriftstück', [], () => { close('b'); dialog('c', undefined, undefined, 'Es war einmal'); }); close('c');
    const p = g.state.actors.find((a) => a.id === me), fake = (id, defId, boss, dx) => ({ ...p, id, defId, name: defId, kind: boss ? 'enemy' : 'companion', boss: boss ? { id: defId, phase: 1, transition: 0 } : null, x: p.x + dx, z: p.z }), view = { ...g, localId: me, state: { ...g.state, actors: [...g.state.actors, fake(990, 'c_healer', false, 4), fake(991, 'ash_tyrant', true, -9)] } }; const seen = audio.seen; audio.seen = view;
    const bark = (actorId, text, tone) => audio.handle({ type: 'bark', actorId, text, tone }, view); audio.sync = () => {}; await test('Zuruf', ['c_healer/sad'], () => bark(990, '4', 'sad')); await test('Bosswort', ['ash_tyrant/threat'], () => bark(991, '5', 'threat')); await test('Boss verdrängt Begleiter', ['c_healer/happy', 'ash_tyrant/laugh'], () => { bark(990, '6', 'happy'); setTimeout(() => bark(991, '7', 'laugh'), 250); }); await test('Stimmung, die der Boss nicht hat', ['ash_tyrant/hurt'], () => bark(991, '8', 'surprised'));
    delete audio.sync; audio.seen = seen; await test('fünf schnelle Klicks', null, () => { for (let i = 0; i < 5; i++) setTimeout(() => dialog(`k${i}`, 'veyra', 'neutral', `k${i}`), i * 60); }); out.at(-1).heard = spans.filter((x) => x.to > x.from + 0.05).length;
    close('k4'); await sleep(1500); await test('Hüter begrüßt', 'keeper', () => app.emit('panel', 'smithy')); return { out, bytes: utter.bytes };
  });
  for (const r of rows.out) if (r.want === 'keeper') check(r.got.length === 1 && r.got[0].startsWith('voice/brannoc/') && r.db > -40, `${r.name}: ${r.got.join(', ') || 'still'}`); else if (r.want) check(r.got.length === r.want.length && r.want.every((w, i) => r.got[i]?.startsWith(`voice/${w}_`)) && (r.want.length ? r.db > -40 : r.db < -50), `${r.name}: ${r.got.join(', ') || 'still'} · Spitze am Stimmweg ${r.db} dB`);
  const q = rows.out.find((r) => r.name.startsWith('fünf')); check(q.heard >= 1 && q.heard <= 3, `fünf Klicks in 0,24 s: ${q.heard} Laute zu hören`); check(rows.bytes < 3.6 * 2 ** 20, `Speicher aller Laute ${(rows.bytes / 2 ** 20).toFixed(2)} MiB`); check(!lost.length, `keine fehlende Datei ${lost.join(' ')}`);
} catch (e) { check(false, e.stack); } finally { await browser.close(); await server.close(); }
process.exit(bad ? 1 : 0);
