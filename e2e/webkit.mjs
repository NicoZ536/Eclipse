/**
 * WebKit, der Kern von Safari: kleine Fernsteuerung über WebDriver. Braucht `apt-get install webkit2gtk-driver xvfb`.
 * Gleich wie auf dem iPhone sind JavaScriptCore, Stile, Anordnung und die Übersetzung der Schattierer durch ANGLE. Anders sind die Grafikkarte (hier zeichnet der Prozessor) und Safaris eigener Grafikprozess.
 *
 *   const b = await webkit({ width: 852, height: 393 }); await b.go(adresse); await b.run('return a + 1', wert); await b.shot('bild.png'); await b.end();
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
/** Stummes Tongerät, falls vorhanden; ohne läuft die Uhr des Tons nicht verlässlich:
 * apt-get install pulseaudio gstreamer1.0-pulseaudio; pulseaudio --daemonize=yes --exit-idle-time=-1 -n -L "module-null-sink rate=48000" -L "module-native-protocol-unix auth-anonymous=1 socket=/tmp/pulse-stumm" */
const TON = '/tmp/pulse-stumm';
const MINI = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Auch bei Abbruch (Strg+C, kill) bleibt kein Browser stehen */ const live = new Set(), sweep = () => { for (const [d, x] of live) { try { process.kill(-d.pid, 'SIGKILL'); } catch { /* schon weg */ } x.kill('SIGKILL'); } live.clear(); };
process.on('exit', sweep); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, () => { sweep(); process.exit(1); });
/** `scale` = Bildpunkte je Punkt (GDK_SCALE, ganze Zahl), `room` = Bildschirm, falls das Fenster später wächst, `agent` = Kennung, `eager` = nie auf das Ladeende warten (macht der Aufrufer) */
export async function webkit({ port = 4470, width = 1280, height = 720, scale = 1, room = [width, height + 80], agent, eager } = {}) {
  scale = Math.max(1, Math.round(scale));
  const env = { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', /* Mesa hebt übersetzte Programme sonst auf der Platte auf: Der zweite Lauf derselben Fassung wäre bis zu siebenmal so schnell wie der erste, und eine neue Fassung sähe langsamer aus als die alte */ MESA_SHADER_CACHE_DISABLE: process.env.MESA_SHADER_CACHE_DISABLE ?? 'true', NO_PROXY: '127.0.0.1', ...(existsSync(TON) ? { PULSE_SERVER: 'unix:' + TON } : {}), http_proxy: '', https_proxy: '', HTTP_PROXY: '', HTTPS_PROXY: '', no_proxy: '127.0.0.1' };
  env.GDK_SCALE = String(scale); env.DISPLAY = ':' + port; const x = spawn('Xvfb', [env.DISPLAY, '-screen', '0', `${room[0] * scale}x${room[1] * scale}x24`], { stdio: 'ignore' }); await wait(800);
  const d = spawn('WebKitWebDriver', ['--port=' + port], { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true }), mine = [d, x]; live.add(mine); let log = ''; d.stdout.on('data', (b) => (log += b)); d.stderr.on('data', (b) => (log += b)); await wait(700);
  const call = async (method, path, body) => { const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }), j = await r.json(); if (j.value?.error) throw new Error(`${j.value.error}: ${j.value.message}`); return j.value; };
  const end = async () => { try { if (id) await call('DELETE', `/session/${id}`); } catch {} try { process.kill(-d.pid); } catch {} x.kill(); live.delete(mine); }; let id;
  try { ({ sessionId: id } = await call('POST', '/session', { capabilities: { alwaysMatch: { ...(eager ? { pageLoadStrategy: 'none' } : {}), 'webkitgtk:browserOptions': { binary: MINI, args: ['--automation', '--enable-page-cache=false', /* weitere Schalter von WebKitSettings, etwa WEBKIT_ARGS=--draw-compositing-indicators=true */ ...(process.env.WEBKIT_ARGS?.split(' ') ?? []), ...(agent ? ['--user-agent=' + agent] : [])] } } } })); } catch (e) { await end(); throw new Error(e.message + '\n' + log.slice(-800)); }
  const p = `/session/${id}`; await call('POST', p + '/timeouts', { script: 600000, pageLoad: 300000 }); await call('POST', p + '/window/rect', { width, height }).catch(() => {});
  return { go: (url) => call('POST', p + '/url', { url }), run: (code, ...args) => call('POST', p + '/execute/async', { script: `const done = arguments[arguments.length - 1], a = [...arguments].slice(0, -1); (async (...args) => { ${code} })(...a).then((v) => done({ v: v === undefined ? null : JSON.stringify(v) }), (e) => done({ e: String(e) + (e && e.stack ? '\\n' + e.stack : '') }));`, args }).then((r) => { if (r.e) throw new Error(r.e); return r.v == null ? undefined : JSON.parse(r.v); }), shot: async (file) => (await import('node:fs')).writeFileSync(file, Buffer.from(await call('GET', p + '/screenshot'), 'base64')), end, wait, display: env.DISPLAY, log: () => log, call: (method, path, body) => call(method, p + path, body) };
}
