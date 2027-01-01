/**
 * KERN=firefox: dieselben Läufe in Firefox. Playwright steuert ein gewöhnliches Firefox über WebDriver BiDi; hier steht nur, was dabei fehlt.
 *   FIREFOX=/pfad/FirefoxApp/firefox-bin KERN=firefox node src/ui/dev/shots.mjs <ordner> <szene> quer
 *
 * Einrichten: Paket `firefox` aus conda-forge (conda.anaconda.org) in einen Ordner außerhalb des Repos entpacken, dazu `apt-get install xvfb libegl1`. Ton braucht das stumme Gerät aus webkit.mjs.
 * Ohne Fenster bekommt Firefox hier keine 3D-Grafik, darum läuft es auf eigenen Bildschirmen (Xvfb).
 * Ein Gerät mit `hasTouch` gibt sich als Firefox für Android aus: eigener Prozess mit grobem Zeiger und fünf Fingern. Finger sind echte Eingaben, aus denen Firefox selbst Zeigerereignisse und Klicks macht.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { firefox } from '@playwright/test';

const TON = '/tmp/pulse-stumm', PHONE = (v) => `Mozilla/5.0 (Android 15; Mobile; rv:${v}) Gecko/${v} Firefox/${v}`;
const PREFS = {
  'webgl.force-enabled': true, 'webgl.disable-fail-if-major-performance-caveat': true, 'media.autoplay.default': 1,
  /* nichts nach außen: keine Nachschlagedienste, keine Aktualisierung, keine Messdaten */
  'services.settings.server': 'data:,', 'app.update.auto': false, 'app.normandy.enabled': false, 'toolkit.telemetry.enabled': false, 'datareporting.policy.dataSubmissionEnabled': false, 'browser.safebrowsing.malware.enabled': false, 'browser.safebrowsing.phishing.enabled': false, 'network.captive-portal-service.enabled': false, 'network.connectivity-service.enabled': false, 'network.proxy.type': 0,
};
const TOUCH = { 'ui.primaryPointerCapabilities': 1, 'ui.allPointerCapabilities': 1, 'dom.maxtouchpoints.testing.value': 5, 'dom.w3c_touch_events.enabled': 1, 'dom.w3c_touch_events.legacy_apis.enabled': true };

const live = new Set(), sweep = () => { for (const x of live) x.kill('SIGKILL'); live.clear(); };
process.on('exit', sweep); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, () => { sweep(); process.exit(1); });
/** Eigener Bildschirm; die freie Nummer sucht Xvfb selbst */
function screen() {
  const x = spawn('Xvfb', ['-displayfd', '3', '-screen', '0', '2560x1600x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] }); live.add(x);
  return new Promise((ok, no) => { x.once('error', no); x.once('exit', () => no(new Error('Xvfb startet nicht'))); x.stdio[3].once('data', (d) => ok({ name: ':' + String(d).trim(), end: () => { live.delete(x); x.kill(); } })); });
}

/** Die Serverseite desselben Objekts (Playwright läuft im eigenen Prozess): Nur dort ist die BiDi-Sitzung zu erreichen */
const session = (page) => page._connection.toImpl(page).delegate;
/** Finger auf dem Glas. Firefox behält ihren Stand zwischen den Befehlen, es gehen also nur die Änderungen hinüber. */
class Hand {
  constructor(page) { this.page = page; this.on = new Map(); this.queue = Promise.resolve(); }
  send(actions) {
    const s = session(this.page)._session; if (!actions.length) return this.queue;
    return (this.queue = this.queue.catch(() => {}).then(() => s.send('input.performActions', { context: s.sessionId, actions: actions.map(([id, list]) => ({ type: 'pointer', id: `finger${id}`, parameters: { pointerType: 'touch' }, actions: list })) })));
  }
  /** Punkte in der Form von `Input.dispatchTouchEvent` */
  touch(type, points) {
    const at = (q) => ({ type: 'pointerMove', x: Math.round(q.x), y: Math.round(q.y), duration: 0 });
    if (type === 'touchStart' || type === 'touchMove') {
      const list = points.map((q) => [q.id ?? 0, q]), old = list.filter(([id]) => this.on.has(id)), fresh = type === 'touchStart' ? list.filter(([id]) => !this.on.has(id)) : []; for (const [id, q] of list) if (type === 'touchStart' || this.on.has(id)) this.on.set(id, q);
      return this.send([...old.map(([id, q]) => [id, [at(q)]]), ...fresh.map(([id, q]) => [id, [at(q), { type: 'pointerDown', button: 0 }]])]);
    }
    /* Ende: `points` nennt die abgehobenen Finger, leer heißt alle */ const gone = (points.length ? points.map((q) => q.id ?? 0) : [...this.on.keys()]).filter((id) => this.on.has(id)); for (const id of gone) this.on.delete(id);
    return this.send(gone.map((id) => [id, [{ type: 'pointerUp', button: 0 }]]));
  }
}
const hands = new WeakMap(), hand = (page) => hands.get(page) ?? (hands.set(page, new Hand(page)), hands.get(page));

/** Jede Anfrage einzeln zu melden, macht das Laden im Entwicklungsdienst (gut tausend Dateien) vier- bis zehnmal so lang. Darum hört Playwright das Netz erst ab, wenn ein Lauf danach fragt. */
const loud = new WeakMap();
async function network(browser, on) { if (loud.get(browser) === on) return; loud.set(browser, on); await browser._connection.toImpl(browser)._browserSession.send(on ? 'session.subscribe' : 'session.unsubscribe', { events: ['network'] }); }
function listens(x, browser) {
  for (const k of ['on', 'once', 'addListener']) { const f = x[k]; x[k] = (type, ...a) => { if (/^(request|response)/.test(type)) void network(browser, true); return f.call(x, type, ...a); }; }
  for (const k of ['route', 'waitForResponse', 'waitForRequest', 'routeFromHAR']) if (x[k]) { const f = x[k].bind(x); x[k] = async (...a) => { await network(browser, true); return f(...a); }; }
}

function dress(context, browser) {
  listens(context, browser); context.on('page', (p) => listens(p, browser));
  /* Playwright lässt `tap` bei BiDi leer */
  context.on('page', (p) => { const d = session(p); d.rawTouchscreen.tap = async (_progress, x, y) => { const h = hand(p); await h.touch('touchStart', [{ x, y }]); await h.touch('touchEnd', []); }; });
  /** Vom DevTools-Protokoll gibt es hier nur die Finger; Messbefehle bleiben ohne Wirkung. */
  context.newCDPSession = async (page) => ({ on() {}, off() {}, detach: async () => {}, send: async (what, x = {}) => {
    if (what === 'Input.dispatchTouchEvent') { await hand(page).touch(x.type, x.touchPoints ?? []); return {}; }
    if (/^(Performance\.getMetrics|Profiler\.stop|Tracing|HeapProfiler\.take|Runtime|Page\.crash)/.test(what)) throw new Error('Firefox kennt nicht: ' + what); return {};
  } });
  return context;
}

export const firefoxKern = {
  async launch({ args = [], ...options } = {}) {
    /* Echte Skalierung des Bildschirms wie in Windows (nur mit `viewport: null`); eine nachgestellte `deviceScaleFactor` rundet Rahmen auf ganze Punkte statt auf Bildpunkte */ const zoom = args.find((a) => a.startsWith('--force-device-scale-factor='))?.split('=')[1];
    const file = process.env.FIREFOX; if (!file || !existsSync(file)) throw new Error('FIREFOX=/pfad/firefox-bin fehlt (siehe Kopf von e2e/firefox-seite.mjs)');
    const env = { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', ...(existsSync(TON) ? { PULSE_SERVER: 'unix:' + TON } : {}) }; for (const k of ['http_proxy', 'https_proxy', 'HTTP_PROXY', 'HTTPS_PROXY', 'WAYLAND_DISPLAY']) delete env[k];
    /* Der grobe Zeiger gilt für den ganzen Prozess, und ein verdecktes Fenster meldet `hidden`, das Spiel hielte an. Jedes gleichzeitig offene Gerät bekommt darum einen eigenen Prozess auf eigenem Bildschirm; ein freier wird weiterbenutzt. */
    const pool = [], of = async (touch) => { let e = pool.find((x) => x.touch === touch && !x.busy); if (!e) { e = { touch, busy: true }; pool.push(e); e.screen = await screen(); e.real = await firefox.launch({ ...options, channel: 'moz-firefox', headless: false, executablePath: file, env: { ...env, DISPLAY: e.screen.name }, firefoxUserPrefs: { ...PREFS, ...(touch ? TOUCH : {}), ...(zoom && { 'layout.css.devPixelsPerPx': zoom }), ...options.firefoxUserPrefs } }); } e.busy = true; return e; };
    const version = /^Version=(.+)$/m.exec(readFileSync(dirname(file) + '/application.ini', 'utf8'))?.[1] ?? '?';
    const b = {
      version: () => `Firefox ${version}`, isConnected: () => true, on() {}, contexts: () => [],
      newContext: async ({ isMobile, ...o } = {}) => { const touch = !!(o.hasTouch || isMobile), e = await of(touch), { real } = e; await network(real, loud.get(real) ?? false); const c = await real.newContext({ ...o, ...(touch && !o.userAgent ? { userAgent: PHONE(version.split('.')[0] + '.0') } : {}) }); c.on('close', () => { e.busy = false; }); return dress(c, real); },
      newPage: async (o) => { const c = await b.newContext(o), p = await c.newPage(); p.once('close', () => void c.close().catch(() => {})); return p; },
      close: async () => { for (const e of pool) { await e.real?.close().catch(() => {}); e.screen?.end(); } },
    }; return b;
  },
  async launchPersistentContext() { throw new Error('Firefox: fester Ordner fehlt'); }, executablePath: () => process.env.FIREFOX,
};
