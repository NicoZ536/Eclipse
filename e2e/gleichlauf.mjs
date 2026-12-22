/**
 * Läuft alles mit der Figur mit? Prüft im echten Browser je gezeichnetem Bild beim Laufen, auf Handystufe:
 * Schatten werden neu gerechnet, die Minikarte wird neu gezeichnet und steht auf derselben Zwischenposition wie die Figur.
 * npx vite build && node e2e/gleichlauf.mjs [--dist dist] [--sek 8] [--bild ziel.png]
 */
import { chromium } from '@playwright/test';
import { preview } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const server = await preview({ build: { outDir: opt('dist', 'dist') }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0; const check = (ok, text) => { console.log(`${ok ? '✓' : '✗'} ${text}`); if (!ok) failed++; };
try {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
  await page.goto(`${server.resolvedUrls.local[0]}?debug`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60_000 });
  await page.evaluate(() => {
    const app = window.__app, r = app.render; app.updateSettings((s) => { s.quality = 'medium'; }); r.gov.frame = () => 'none'; r.resize();
    app.createCharacter('Test', 'guardian'); app.startExpedition('woods', 'wanderer');
  });
  await page.waitForFunction(() => window.__app.session?.state.run.phase === 'active', null, { timeout: 60_000 }); await page.waitForTimeout(2000);
  await page.keyboard.down('KeyW');
  const m = await page.evaluate(async (sec) => {
    const app = window.__app, r = app.render, gl = r.gl, shadow = gl.shadowMap, info = gl.info.render, cv = document.querySelector('.minimap canvas'), g = cv.getContext('2d');
    let shadows = 0, at = null; const draw = shadow.render; shadow.render = function (...x) { const n = info.calls; draw.apply(this, x); if (info.calls > n) shadows++; };
    const image = g.drawImage; g.drawImage = function (...x) { if (x.length === 5 && x[3] > 40) at = [-x[1], -x[2]]; return image.apply(this, x); };
    const out = { frames: 0, moved: 0, shadows: 0, maps: 0, off: 0 }, frame = app.frame.bind(app); let last = null;
    app.frame = (dt) => {
      at = null; frame(dt); const s = app.session, me = s.me ?? s.state.actors.find((x) => x.kind === 'player'), x = me.px + (me.x - me.px) * s.alpha, z = me.pz + (me.z - me.pz) * s.alpha;
      out.frames++; if (last && Math.hypot(x - last[0], z - last[1]) > 1e-3) out.moved++; last = [x, z]; if (at) { out.maps++; out.off = Math.max(out.off, Math.hypot(at[0] - x, at[1] - z)); }
    };
    await new Promise((ok) => setTimeout(ok, sec * 1000)); out.shadows = shadows; return out;
  }, +opt('sek', '8'));
  const shot = opt('bild', ''); if (shot) await page.screenshot({ path: shot });
  console.log(JSON.stringify(m));
  check(m.moved >= 10, `die Figur läuft (${m.moved} von ${m.frames} Bildern)`);
  check(m.shadows >= m.frames - 1, `Schatten in jedem Bild neu (${m.shadows} von ${m.frames})`);
  check(m.maps === m.frames, `Minikarte in jedem Bild neu (${m.maps} von ${m.frames})`);
  check(m.off < 1e-6, `Minikarte auf der Position der Figur (größter Abstand ${m.off.toFixed(4)} m)`);
} finally { await browser.close(); await server.close(); }
process.exit(failed ? 1 : 0);
