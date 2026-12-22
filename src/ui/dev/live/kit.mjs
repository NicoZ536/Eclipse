/** Hilfsschicht für live.mjs: Werkbank (Dienst, Seite aus dem Quellstand, Browser) und Geräte, die man wie ein Spieler bedient. */
import { createLogger, createServer as createVite, build } from 'vite';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PASSWORD, game, launch, soon, until, wait } from '../../../../e2e/spielserver.mjs';
import { inspect } from '../checks.mjs';
import { SAFE, SIZES } from '../scenes.mjs';
import { fingers } from '../scenes/util.mjs';

export { PASSWORD, soon, wait };
export const ROOT = resolve(import.meta.dirname, '../../../..');
const SERVICE = ['dist-server/main.mjs', 'dist-server/worker.mjs', 'dist-e2e/dienst.mjs'];
/** Mit gezeichneter Welt läuft alles um ein Vielfaches langsamer */ const SLOW = process.env.WORLD ? 5 : 1;
/** So meldet sich das Telefon; danach richten sich Hinweise auf dem Titel und der Gerätename im Konto. */
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

// ---------------------------------------------------------------- Dienst bauen
const bundle = async (dir) => { const env = process.env.NODE_ENV; await Promise.all([
  build({ root: ROOT, configFile: join(ROOT, 'vite.server.config.ts'), logLevel: 'error', build: { outDir: join(dir, 'dist-server'), emptyOutDir: true } }),
  build({ root: ROOT, configFile: false, publicDir: false, logLevel: 'error', build: { ssr: 'e2e/dienst.ts', target: 'node22', outDir: join(dir, 'dist-e2e'), emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'dienst.mjs' } } }, ssr: { noExternal: true } }),
]); if (env === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = env; /* Ein Bau stellt den ganzen Prozess auf „production“; die Seite danach braucht den Entwicklungsstand. */ };
/** Baut den Dienst für alle nach dist-server und dist-e2e. Erst fertig gebaut wird kopiert, damit gleichzeitig startende Läufe höchstens einen Augenblick lang stören. */
export async function buildShared() {
  const tmp = mkdtempSync(join(tmpdir(), 'eclipse-bau-')); try { await bundle(tmp); for (const d of ['dist-server', 'dist-e2e']) cpSync(join(tmp, d), join(ROOT, d), { recursive: true }); } finally { rmSync(tmp, { recursive: true, force: true }); }
}
const newest = (path) => { const s = statSync(path); return s.isDirectory() ? Math.max(0, ...readdirSync(path).map((n) => newest(join(path, n)))) : s.mtimeMs; };
/** Passt der liegende Bau zum Quellstand? Oberfläche, Darstellung, Klang und Eingabe laufen nur im Browser und zählen nicht. */
export function serviceState() {
  if (SERVICE.some((f) => !existsSync(join(ROOT, f)))) return 'fehlt';
  const src = readdirSync(join(ROOT, 'src'), { withFileTypes: true }).filter((e) => e.isDirectory() && !['ui', 'render', 'audio', 'input'].includes(e.name)).map((e) => join(ROOT, 'src', e.name));
  return Math.max(...[...src, join(ROOT, 'server'), join(ROOT, 'e2e/dienst.ts')].map(newest)) > Math.min(...SERVICE.map((f) => statSync(join(ROOT, f)).mtimeMs)) ? 'veraltet' : 'frisch';
}

// ---------------------------------------------------------------- Werkbank
const freePort = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
/**
 * Alles Eigene dieses Laufs liegt in einem Wegwerfordner: Datenbanken, Vite-Zwischenspeicher, bei veraltetem Bau auch der Dienst.
 * Der Dienst kennt nur seinen eigenen Ursprung (`ECLIPSE_ORIGIN`). Die Weitergabe setzt darum `Origin` auf ihn um, so darf die Seite von einem anderen Port kommen.
 */
export async function openBench({ ready = false } = {}) {
  const top = mkdtempSync(join(tmpdir(), 'eclipse-live-')); process.env.TMPDIR = top; mkdirSync(join(top, 'dist')); writeFileSync(join(top, 'dist/index.html'), '<!doctype html><title>Seite kommt aus dem Quellstand</title>');
  const state = serviceState(); if (state === 'fehlt' && ready) throw new Error('Der Dienst ist nicht gebaut: node src/ui/dev/live.mjs --bauen');
  if (ready || state === 'frisch') for (const d of ['dist-server', 'dist-e2e']) symlinkSync(join(ROOT, d), join(top, d)); else await bundle(top);
  if (ready && state === 'veraltet') console.log('Hinweis: Der gebaute Dienst ist älter als sein Quellstand. Ohne --fertig baut dieser Lauf seinen eigenen, --bauen erneuert ihn für alle.');
  process.chdir(top); // e2e/spielserver.mjs sucht den Dienst im Arbeitsordner

  const browsers = await launch(), cutOff = new Set(), lines = new Map(), who = (req) => String(req.headers['x-forwarded-for'] ?? ''), log = createLogger('error'), plain = log.error; log.error = (m, o) => { if (!/proxy/i.test(m)) plain(m, o); }; let way = null;
  const vite = await createVite({
    root: ROOT, configFile: join(ROOT, 'vite.config.ts'), cacheDir: join(top, 'vite'), customLogger: log, optimizeDeps: { entries: ['index.html'] },
    server: { host: '127.0.0.1', port: await freePort(), strictPort: false, hmr: false, watch: null, fs: { allow: [ROOT, realpathSync(join(ROOT, 'node_modules')), top] }, proxy: { '/api': { target: 'http://127.0.0.1:9', ws: true, configure: (proxy, o) => {
      way = o; proxy.on('proxyReqWs', (_out, req, socket) => { const id = who(req); if (cutOff.has(id)) return void socket.destroy(); const set = lines.get(id) ?? new Set(); lines.set(id, set.add(socket)); socket.on('close', () => set.delete(socket)); });
    } } } },
    plugins: [{ name: 'funkloch', configureServer: (s) => { s.middlewares.use((req, res, next) => { if (req.url?.startsWith('/api') && cutOff.has(who(req))) req.socket.destroy(); else next(); }); } }],
  }); await vite.listen();
  const url = `http://localhost:${vite.httpServer.address().port}/`;
  return {
    browser: browsers, url,
    /** Frischer Dienst mit leerer Datenbank */
    async service() { const g = await game(); await g.start(); way.target = g.origin; way.headers = { origin: g.origin }; return g; },
    /** Funkloch: offene Leitungen reißen ab, neue kommen nicht zustande */ cut(id) { cutOff.add(id); for (const s of lines.get(id) ?? []) s.destroy(); }, mend: (id) => cutOff.delete(id), wired: (id) => lines.get(id)?.size ?? 0,
    async close() { await browsers.close().catch(() => {}); await vite.close().catch(() => {}); process.chdir(ROOT); rmSync(top, { recursive: true, force: true }); }, top,
  };
}

// ---------------------------------------------------------------- Gerät
/** Läuft in der Seite vor allem anderen, auch nach jedem Neuladen: sicherer Rand, Güte, Schriftgröße, Meldungen mitschreiben, Zeichnen nur für Aufnahmen. */
function inPage({ inset, quality, scale, world, touch }) {
  // Unter Last kennt der nachgestellte Bildschirm seinen Finger manchmal erst nach dem Laden; ein Telefon weiß es immer.
  const ask = matchMedia.bind(window); if (touch) window.matchMedia = (q) => { const m = ask(q); if (/pointer:\s*coarse/.test(q)) Object.defineProperty(m, 'matches', { value: true }); return m; };
  const live = (window.__live = { said: [], open: false, full: false, still: false, drawn: 0 }), gl = WebGL2RenderingContext.prototype;
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const draw = gl[k]; gl[k] = function (...a) { if (live.open && world) return draw.apply(this, a); }; }
  const t = setInterval(() => {
    const a = window.__app, root = document.documentElement; if (inset && root) ['l', 'r', 't', 'b'].forEach((k, i) => root.style.setProperty('--s' + k, inset[i] + 'px')); if (!a) return; clearInterval(t);
    new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList?.contains('toast')) live.said.push(n.textContent); }).observe(document.getElementById('ui'), { childList: true, subtree: true }); const r = a.render, frame = r.frame.bind(r); let n = 0; r.frame = (s, dt) => { if (live.still) return; if (live.full || n++ % 3 === 0) { frame(s, dt); live.drawn++; } };
    // Ohne Bild braucht es auch die Landschaft nicht (2–4 s je Gerät); Kamera und Figuren laufen weiter, Marken über Figuren sitzen also richtig.
    if (!world) { const set = r.setLevel.bind(r); r.setLevel = (m) => { set(null); if (m) r.rig?.snap(m.spawn.x, m.spawn.z); }; }
    // Ein Konto bringt seine eigenen Einstellungen mit: nach jedem Wechsel wieder anlegen
    const wear = () => { const s = a.settings; if (s.quality !== quality || (scale && s.uiScale !== scale)) a.updateSettings((x) => { x.quality = quality; if (scale) x.uiScale = scale; }); }; a.on('settings', wear); wear();
  }, 15);
}
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), PRESS = 'button,a[href],[role="button"],[role="tab"],[role="radio"],label,summary';
const isCss = (t) => /^[.#[]|^\w+[.[#]/.test(t);

export class Device {
  #hand = null; #lying = new Set();
  constructor(bench, page, o) { Object.assign(this, { bench, page, ...o }); }
  // ---- Zustand
  /** Funktion in der Seite ausführen, `window.__app` ist die App. Für das Herstellen einer Lage, nicht für das, was geprüft werden soll. */ app(fn, arg) { return this.page.evaluate(fn, arg); }
  until(fn, arg, ms = 30_000) { return until(this.page, fn, arg, ms * SLOW).catch((e) => { throw new Error(`${this.name}: ${e.message}`); }); }
  screen(s, ms) { return this.until((x) => window.__app.screen === x, s, ms); }
  /** in einer Welt mit `n` Spielern; `region` ohne Angabe: egal */ world(region, n, ms) { return this.until(([r, k]) => { const a = window.__app, s = a.session?.state; return a.screen === 'game' && !!s && (!r || s.spec.regionId === r) && (!k || s.actors.filter((x) => x.kind === 'player').length === k); }, [region ?? null, n ?? 0], ms); }
  /** Meldung am Bildrand, auch eine schon verschwundene */ said(text, ms) { return this.until((t) => window.__live.said.some((x) => x.includes(t)), text, ms); }
  // ---- Finden
  /**
   * Text: Taste, die damit beginnt (oder so vorgelesen wird) · CSS: beginnt mit `.`, `#`, `[` oder `tag.` · [CSS, Text]: beides.
   * Gibt es mehrere, gilt die zuletzt gezeichnete, also die der obersten Ebene.
   */
  find(target) {
    const ui = this.page.locator('#ui'), [css, text] = Array.isArray(target) ? target : isCss(target) ? [target] : [];
    const l = css ? ui.locator(css, text ? { hasText: text } : undefined) : ui.locator(PRESS, { hasText: new RegExp('^\\s*' + esc(target)) }).or(ui.locator(`[aria-label^="${target.replace(/"/g, '\\"')}"]:is(${PRESS})`)); return l.filter({ visible: true }).last();
  }
  has(target) { return this.find(target).count().then((n) => n > 0); }
  text(target) { return this.find(target).innerText(); }
  // ---- Bedienen
  /** Tippen mit dem Finger. Scheitert, wenn die Taste fehlt, gesperrt ist oder etwas darüberliegt. */
  async tap(target, ms = 12_000 * SLOW) { const l = this.find(target); await l.waitFor({ timeout: ms }).catch(() => { throw new Error(`${this.name}: „${target}“ ist nicht zu sehen`); }); try { if (this.touch) await l.tap({ timeout: ms }); else await l.click({ timeout: ms }); } catch (e) { throw new Error(`${this.name}: „${target}“ lässt sich nicht antippen: ${String(e.message).split('\n').filter((x) => /intercepts|disabled|not stable|outside|Timeout/.test(x)).slice(0, 2).join(' ').trim()}`); } await wait(80); }
  /** Feld antippen und Zeichen für Zeichen schreiben; Vorhandenes wird ersetzt. Der Inhalt erscheint in keiner Meldung. */
  async type(field, text) { await this.tap(field); await this.page.keyboard.press('ControlOrMeta+a'); await this.page.keyboard.press('Delete'); await this.page.keyboard.type(text, { delay: 12 }); }
  key(k) { return this.page.keyboard.press(k); }
  async #finger(id, x, y) { this.#hand ??= await fingers(this.page); await this.#hand.down(id, x, y); this.#lying.add(id); }
  /** Finger auflegen und liegen lassen, bis `lift()`. Der Daumen am Stick darf zugleich liegen. */
  async hold(target) { const l = this.find(target); await l.waitFor({ timeout: 12_000 * SLOW }); const b = await l.boundingBox(); await this.#finger(2, b.x + b.width / 2, b.y + b.height / 2); }
  /** Daumen auf dem Stick, Auslenkung -1..1 nach rechts und oben; bleibt liegen bis `lift()` */
  async stick(x, y) { const at = [this.width * 0.2, this.height * 0.68]; if (!this.#lying.has(1)) await this.#finger(1, ...at); await this.#hand.move(1, at[0] + x * 62, at[1] - y * 62); }
  /** Alle Finger heben, oder nur den am `'stick'` */
  async lift(which) { for (const id of [...this.#lying]) if (which !== 'stick' || id === 1) { this.#lying.delete(id); await this.#hand.up(id); } }
  // ---- Verbindung
  /** Funkloch bis `mend()`; Gäste merken es sofort, der Dienst auch */ cut() { this.bench.cut(this.ip); } mend() { this.bench.mend(this.ip); }
  async visit(query = '') { await this.page.goto(this.bench.url + query); await this.#loaded(); }
  async reload() { await this.page.reload(); await this.#loaded(); }
  async #loaded() { await this.until(() => !!window.__app && window.__app.screen !== 'loading' && window.__app.account.state.status !== 'checking', null, 60_000); }
  // ---- Sehen
  /** Muss jetzt oder gleich ganz im Bild stehen: nicht nur im Baum, sondern sichtbar, nicht weggerollt, nicht abgeschnitten. Text gilt überall in der Oberfläche. */
  async expectVisible(target, ms = 8000 * SLOW) {
    const l = Array.isArray(target) || isCss(target) ? this.find(target) : this.page.locator('#ui').getByText(target).filter({ visible: true }).last(); let why = 'fehlt';
    for (const end = Date.now() + ms; ;) {
      why = await l.evaluate((e) => { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1) return 'liegt außerhalb des Bildes';
        for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (+s.opacity < 0.2 || s.visibility === 'hidden') return 'ist unsichtbar'; if (p !== e && /auto|scroll|hidden/.test(s.overflowY + s.overflowX)) { const q = p.getBoundingClientRect(); if (r.bottom > q.bottom + 2 || r.top < q.top - 2 || r.right > q.right + 2 || r.left < q.left - 2) return 'ist weggerollt oder abgeschnitten'; } } return ''; }, null, { timeout: 500 * SLOW }).catch(() => 'fehlt');
      if (!why) return; if (Date.now() > end) throw new Error(`${this.name}: „${target}“ ${why}`); await wait(120);
    }
  }
  /** Bild mit laufender Nummer und Prüfungen. `calm`: so lange darf sich die Ansicht vorher setzen. */
  async shot(label, { calm = 350 } = {}) {
    const { page } = this, want = process.env.WORLD, world = !!want && (want === '1' || want.split(',').includes(label)); await page.evaluate(() => document.fonts.ready.then(() => { window.__live.full = true; })); await wait(calm);
    // Welt: zwei Bilder zeichnen und dann stehen lassen. Jedes weitere kostet mit Software-GL Sekunden, in denen auch die anderen Geräte stocken.
    const from = await page.evaluate((w) => { window.__live.open = w; return window.__live.drawn; }, world); await this.until(([n, w]) => { const l = window.__live; if (l.drawn < n + 2) return false; if (w) l.still = true; return true; }, [from, world], 120_000);
    try {
      const file = this.keep(label); await page.screenshot({ path: file, timeout: 120_000 }); const found = await inspect(page, true);
      if (this.touch && !await page.evaluate(() => document.getElementById('ui').classList.contains('touch'))) found.push(['Bedienung', ['Das Spiel hält das Telefon für einen Rechner mit Maus oder Tastatur']]); this.found(label, found);
    } finally { await page.evaluate(() => { Object.assign(window.__live, { full: false, open: false, still: false }); }).catch(() => {}); }
  }
  close() { this.mend(); return this.page.context().close(); }

  // ---- Wege, die fast jeder Ablauf braucht
  /** Anmelden oder registrieren über das Blatt auf dem Titel. `seen(code)` läuft, solange der Wiederherstellungscode zu sehen ist. */
  async signIn(name = this.name, { fresh = false, password = PASSWORD, seen } = {}) {
    if (!await this.has('.acc-sheet')) await this.tap('.acc-door'); await this.find('.acc-sheet').waitFor(); if (fresh) await this.tap(['.acc-sheet .tab', 'Registrieren']);
    await this.type('.acc-sheet input[name="username"]', name); await this.type('.acc-sheet input[name="password"]', password); await this.tap('.acc-submit');
    if (fresh) { await this.find('.acc-code').waitFor({ timeout: 60_000 }); await seen?.((await this.text('.acc-code')).replace(/\s/g, '')); await wait(600); /* Das Blatt überhört Tippen im ersten Augenblick */ await this.tap('.acc-check'); await this.tap('.acc-submit'); }
  }
  /** angemeldet, alles übertragen, Blatt geschlossen */ signedIn(ms) { return this.until(() => window.__app.account.state.status === 'active' && window.__app.account.state.sync === 'saved' && !document.querySelector('.acc-sheet'), null, ms); }
  /** Abkürzung ohne Oberfläche: Konto samt Wanderer, für Abläufe, die später beginnen */
  async prepare(cls, { level = 1, name = this.name } = {}) {
    const r = await this.app(([n, w]) => window.__app.account.register(n, w).then((q) => (q.ok ? '' : q.message)), [this.name, PASSWORD]); if (r) throw new Error(`${this.name}: ${r}`);
    await this.app(([n, c, l]) => { const a = window.__app; a.createCharacter(n, c).level = l; a.act(() => ({ ok: true })); a.go('title'); }, [name, cls, level]); await this.signedIn();
  }
}

// ---------------------------------------------------------------- Ablauf
/** Umgebung eines Ablaufs in einer Größe: eigener Dienst, eigene Geräte, eigene Bilder. */
export async function openStage(bench, { flow, size, dir, note }) {
  const g = await bench.service(), [width, height, touch] = SIZES[size], list = [], errors = []; let shots = 0, serial = 0; const env = process.env;
  const stage = {
    flow, size, width, height, devices: list, errors, wait,
    /** Eingriff in die Welt des ersten Raums (e2e/dienst.ts): state, calm, foe, fell, gather, end */ act: g.act,
    /** Neues Gerät auf dem Titel. `query`: Adresse, z. B. `?koop=CODE` */
    async device(name, query = '') {
      const ip = `10.0.0.${++serial}`, inset = env.SAFE === '0' ? null : SAFE[size] ?? null;
      const ctx = await bench.browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: +(env.DPR ?? (touch ? 1.5 : 1)), userAgent: touch ? IPHONE : undefined, extraHTTPHeaders: { 'x-forwarded-for': ip }, reducedMotion: env.REDUCED ? 'reduce' : undefined }), page = await ctx.newPage();
      await page.addInitScript(inPage, { inset, quality: env.QUALITY ?? 'low', scale: +(env.SCALE ?? 0), world: !!env.WORLD, touch: !!touch }); const lines = [];
      page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); page.on('console', (m) => { lines.push(m.text()); if (m.type() === 'error' && !/Failed to load resource|WebSocket connection/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
      page.on('response', (r) => { if (r.status() >= 500 && r.url().includes('/api/')) errors.push(`${name}: ${r.status()} ${new URL(r.url()).pathname}`); });
      const d = new Device(bench, page, { name, ip, width, height, touch: !!touch, console: lines, keep: (label) => join(dir, `${flow}-${size}-${String(++shots).padStart(2, '0')}-${label}.png`), found: (label, l) => { for (const [what, where] of l) note(`${flow} ${size} ${label} · ${what}: ${where.join(' ; ')}`); } }); list.push(d); await d.visit(query); return d;
    },
    /** Raum mit fertigen Wanderern, [Name, Klasse] in Platzfolge; der erste führt. Kommt ohne Oberfläche aus. */
    async room(players, level = 6) {
      const all = await Promise.all(players.map(async ([name, cls], i) => { const d = await stage.device(name); await d.prepare(cls, { level: level + i }); return d; })), [lead, ...rest] = all;
      await lead.app(() => { window.__app.go('lobby'); window.__app.hostCoop(); }); await lead.until(() => window.__app.lobby.status === 'waiting'); const code = await lead.app(() => window.__app.lobby.code); let n = 1;
      for (const d of rest) { n++; await d.app((c) => { window.__app.go('lobby'); window.__app.joinCoop(c); }, code); await lead.until((k) => window.__app.lobby.players.length === k, n); } return { all, code };
    },
    /** Alle bereit; der Server führt sie in die Zuflucht. */
    async hub(all) { for (const d of all) await d.app(() => window.__app.setReady(true)); for (const d of all) { await d.world('hub', all.length); await d.until(() => window.__app.lobby.players.every((p) => p.inWorld)); } },
    /** Aufbruch über das Portal der Leitung, bis alle auf der Karte stehen. `calm`: ohne Gegner */
    async depart(all, { region = 'woods', calm = true, before } = {}) {
      const [lead] = all; await lead.app(() => window.__app.emit('panel', 'portal')); await lead.expectVisible('Aufbrechen'); await before?.(); await lead.tap('Aufbrechen'); for (const d of all) await d.world(region, all.length, 60_000); await lead.until(() => window.__app.lobby.players.every((p) => p.inWorld)); if (calm) await g.act({ do: 'calm' });
    },
    async close() { for (const d of list) await d.close().catch(() => {}); await g.close(); },
    /** Bild und Zustand jedes Geräts nach einem Fehlschlag */
    async report() {
      for (const d of list) { await Promise.race([d.page.screenshot({ path: join(dir, `${flow}-${size}-fehler-${d.name}.png`), timeout: 8000 }), wait(8000)]).catch(() => {});
        console.log(d.name, await Promise.race([wait(4000).then(() => 'antwortet nicht'), d.app(() => { const a = window.__app; return a ? JSON.stringify({ bild: a.screen, konto: [a.account.state.status, a.account.state.sync], raum: [a.lobby.status, a.lobby.role, a.lobby.phase, a.lobby.error, a.lobby.players.map((p) => `${p.name}${p.ready ? ' bereit' : ''}${p.connected ? '' : ' getrennt'}${p.inWorld ? ' in der Welt' : ''}`)], welt: a.session?.state.run.phase, meldungen: window.__live.said.slice(-5) }) : location.pathname; }).catch((e) => String(e.message).slice(0, 120))])); }
      console.log('Dienst', JSON.stringify(await g.act({ do: 'state' }).catch(String)).slice(0, 600), '\n' + g.log().split('\n').slice(-8).join('\n'));
    },
  }; return stage;
}
/** Steht eins dieser Geheimnisse an einem Ort, an den es nie gehört? Liefert die Orte, nicht den Inhalt. */
export async function leaks(d, secrets) {
  const at = await d.app(async (list) => {
    const hit = (t) => list.some((s) => String(t).includes(s)), out = []; if (hit(location.href)) out.push('Adresse'); for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) if (hit(s.key(i) + s.getItem(s.key(i)))) out.push('Speicher ' + s.key(i)); if (window.__live.said.some(hit)) out.push('Meldung');
    for (const e of document.querySelectorAll('*')) for (const a of e.attributes) if (hit(a.value)) out.push(`Attribut ${e.tagName.toLowerCase()}[${a.name}]`);
    for (const { name } of await indexedDB.databases()) { const db = await new Promise((ok, no) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = no; }); for (const st of db.objectStoreNames) { const all = await new Promise((ok, no) => { const r = db.transaction(st).objectStore(st).getAll(); r.onsuccess = () => ok(r.result); r.onerror = no; }); if (hit(JSON.stringify(all))) out.push(`IndexedDB ${st}`); } db.close(); } return out;
  }, secrets); if (d.console.some((l) => secrets.some((s) => l.includes(s)))) at.push('Konsole'); return at;
}
