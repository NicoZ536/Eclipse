/**
 * Tonprüfung im echten Chromium mit Autoplay-Sperre und Touch: node tests/audio.browser.mjs
 * Misst das Signal am Ausgang des ganzen Spiels mit selbst erzeugten WAV-Tönen. Chromiums Sperre gilt je Seite, nicht je Element;
 * der Durchlauf 'iOS-Regel' bildet deshalb nach, was WebKit verlangt: play() je Element einmal direkt in touchend, click oder keydown.
 * Ersetzt keinen Test auf einem iPhone, auch Anruf und Hintergrund sind hier nur nachgestellt.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
const HZ = { title: 440, hub: 660, woods: 880, wind: 1760, bash: 3000 }, ok = (s) => console.log('✓', s);
/** 1 s Sinus, 16 Bit mono; ganzzahlige Frequenz ergibt eine nahtlose Schleife */
const wav = (hz, sr = 22050) => { const b = Buffer.alloc(44 + sr * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + sr * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(sr * 2, 40); for (let i = 0; i < sr; i++) b.writeInt16LE(Math.round(Math.sin((i / sr) * hz * 2 * Math.PI) * 16000), 44 + i * 2); return b; };
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`; let code = 0;

async function pruefen(flag, ios) {
  const policy = ios ? 'iOS-Regel' : flag;
  const browser = await chromium.launch({ args: [`--autoplay-policy=${flag}`, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await browser.newPage({ viewport: { width: 480, height: 270 }, hasTouch: true, isMobile: true }), errors = [], asked = []; p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/audio/*.wav', (r) => { const n = r.request().url().split('/').pop().replace('.wav', ''); asked.push(n); return HZ[n] ? r.fulfill({ contentType: 'audio/wav', body: wav(HZ[n]) }) : r.fulfill({ status: 404, body: '' }); });
    await p.addInitScript(() => {
      const connect = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...r) { if (n === this.context.destination && !(this.context instanceof OfflineAudioContext)) { const an = this.context.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0; connect.call(this, an); window.__out = { ctx: this.context, an }; } return connect.call(this, n, ...r); };
      window.__els = []; const A = window.Audio; window.Audio = function (...a) { const e = new A(...a); window.__els.push(e); return e; };
      /** Pegel in dB bei einer Frequenz */ window.__db = (hz) => { const o = window.__out; if (!o || o.ctx.state !== 'running') return -200; const d = new Float32Array(o.an.frequencyBinCount); o.an.getFloatFrequencyData(d); const i = Math.round((hz * o.an.fftSize) / o.ctx.sampleRate); return Math.max(d[i - 1], d[i], d[i + 1]); };
    });
    if (ios) await p.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play, free = new WeakSet();
      HTMLMediaElement.prototype.play = function () { const e = window.event; if (e?.isTrusted && ['touchend', 'click', 'keydown'].includes(e.type)) free.add(this); return free.has(this) ? play.call(this) : Promise.reject(new DOMException('Geste fehlt', 'NotAllowedError')); };
    });
    await p.goto(url, { timeout: 180000 }); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 180000 });
    await p.evaluate(async () => { const { MANIFEST: m } = await import('/src/audio/manifest.ts'); Object.assign(m.music, { title: 'title.wav', hub: 'hub.wav', woods: 'woods.wav' }); m.ambience.woods = 'wind.wav'; m.sfx.ab_shield_bash = ['fehlt.wav']; });
    const hear = (n, what) => p.waitForFunction((hz) => window.__db(hz) > -60, HZ[n], { timeout: 60000 }).then(() => ok(`${policy}: ${what}`), () => { throw new Error(`${what}: ${n} nicht hörbar`); });
    /** Spielklänge enthalten dieselben Frequenzen: Für diese Messung schweigen alle Regler außer der Musik. */
    const others = (v) => p.evaluate((x) => { const app = window.__app, was = { ...app.profile.settings.volume }; app.updateSettings((s) => Object.assign(s.volume, x)); return { sfx: was.sfx, voice: was.voice, ambience: was.ambience }; }, v);
    const silent = async (n, what) => { const was = await others({ sfx: 0, voice: 0, ambience: 0 }); await p.waitForFunction((hz) => window.__db(hz) < -90, HZ[n], { timeout: 60000 }).then(() => ok(`${policy}: ${what}`), () => { throw new Error(`${what}: ${n} noch hörbar`); }); await others(was); };
    await p.waitForTimeout(500); assert.equal(await p.evaluate(() => window.__db(440)), -200); ok(`${policy}: vor der ersten Berührung still`);
    await p.touchscreen.tap(3, 3); await hear('title', 'Titelmusik nach einer einzigen Berührung');
    await p.evaluate(() => { window.__app.createCharacter('Test', 'guardian'); window.__app.startExpedition('woods', 'wanderer'); }); await hear('woods', 'Musikwechsel ohne weitere Geste'); await hear('wind', 'Ambiente ohne weitere Geste'); await silent('title', 'alter Titel ausgeblendet');
    assert.equal(await p.evaluate(() => window.__els.length), 4);
    /** Spitze über 1,5 s: Auf ausgelasteten Rechnern stockt die 1-s-Schleife, eine Einzelmessung träfe die Lücke. */
    const peak = async () => { let m = -200; for (let i = 0; i < 15; i++) { m = Math.max(m, await p.evaluate(() => window.__db(880))); await p.waitForTimeout(100); } return m; };
    // Lautstärke: nur über GainNode, el.volume bleibt unberührt (auf iOS wirkungslos)
    await p.waitForTimeout(3000); const vol = (v) => p.evaluate((x) => window.__app.updateSettings((s) => { s.volume.music = x; }), v); await vol(1); await p.waitForTimeout(600); const loud = await peak(); await vol(0.3); await p.waitForTimeout(600); const low = await peak();
    assert.ok(loud - low > 10, `Musikregler: ${loud} -> ${low} dB`); await vol(0); await silent('woods', `Musikregler wirkt (${loud.toFixed(0)} dB, ${low.toFixed(0)} dB, still)`); await hear('wind', 'Ambiente vom Musikregler unabhängig'); assert.ok(await p.evaluate(() => window.__els.every((e) => e.volume === 1))); await vol(1);
    // Hintergrund
    const hide = (v) => p.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, value: h }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await hide(true); await p.waitForTimeout(400); assert.deepEqual(await p.evaluate(() => [window.__out.ctx.state, window.__els.every((e) => e.paused)]), ['suspended', true]); ok(`${policy}: im Hintergrund angehalten`); await hide(false); await hear('woods', 'nach dem Hintergrund von selbst zurück');
    // Anruf: Kontext und Elemente halten ohne visibilitychange an
    await p.evaluate(() => { window.__els.forEach((e) => e.pause()); return window.__out.ctx.suspend(); }); await hear('woods', 'nach nachgestellter Unterbrechung zurück'); await hear('wind', 'Ambiente ebenso');
    // nur das Element angehalten (Kopfhörertaste): nächste Berührung
    await p.evaluate(() => window.__els.forEach((e) => e.pause())); await p.touchscreen.tap(3, 3); await hear('woods', 'angehaltenes Element läuft nach Berührung weiter');
    // Die Vorladeliste kommt auf ausgelasteten Rechnern erst spät bei der fehlenden Datei an
    for (let i = 0; i < 180 && !asked.includes('fehlt'); i++) await p.waitForTimeout(1000);
    await p.evaluate(() => window.__app.quitToTitle()); await hear('title', 'zurück im Titel');
    assert.equal(asked.filter((n) => n === 'fehlt').length, 1); ok(`${policy}: fehlende Datei nur einmal abgefragt`); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
try { await pruefen('document-user-activation-required', false); await pruefen('user-gesture-required', true); } catch (e) { console.error('✗', e.message); code = 1; }
await server.close(); process.exit(code);
