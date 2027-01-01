/** Gemeinsames Werkzeug der Prüfungen mit Spielserver: Bau, Dienst in einem Wegwerfordner, Browserseiten. */
import { chromium } from './browser.mjs';
import { build } from 'vite';
import { fork, spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const wait = (ms) => new Promise((r) => setTimeout(r, ms)), PASSWORD = 'mond-und-asche', /** eigener Ordner, damit zwei Läufe zugleich einander den Dienst nicht unter den Füßen wegbauen */ PROBE = process.env.E2E_PROBE || 'dist-e2e';
/** Baut Seite, Dienst und die Prüffassung des Dienstes. `stage`: bis zu dieser Etappe ist hier alles an (wie `VITE_ETAPPEN`), ohne den Schalter in src/data/stages.ts anzufassen; ihr Bau liegt in eigenen Ordnern (`stageDirs`). */
export async function buildAll(ready, stage) {
  const dir = stage ? stageDirs(stage) : { web: 'dist', server: 'dist-server', probe: PROBE }; if (stage) process.env.VITE_ETAPPEN = String(stage);
  if (!ready) { await build({ logLevel: 'error', build: { outDir: dir.web } }); await build({ configFile: 'vite.server.config.ts', logLevel: 'error', build: { outDir: dir.server } }); }
  await build({ configFile: false, publicDir: false, logLevel: 'error', build: { ssr: 'e2e/dienst.ts', target: 'node22', outDir: dir.probe, emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'dienst.mjs' } } } });
}
export const stageDirs = (stage) => ({ web: `dist-e2e-${stage}/web`, server: `dist-e2e-${stage}/server`, probe: `dist-e2e-${stage}/probe` });
/** Dienst auf einem freien Port; der Ordner überdauert Neustarts. */
export async function game(base = '/', more = {}, stage) {
  const top = mkdtempSync(join(tmpdir(), 'eclipse-e2e-')), port = await new Promise((r) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); }), origin = `http://${more.E2E_HOST ?? 'localhost' /* WebKit findet den Dienst nur unter der Zahl */}:${port}`; let child = null, n = 0; const open = new Map();
  const env = { PATH: process.env.PATH, ECLIPSE_HOME: join(top, 'heim'), ECLIPSE_PORT: String(port), ECLIPSE_BASE: base, ECLIPSE_ORIGIN: origin, ECLIPSE_WEB: resolve(stage ? stageDirs(stage).web : 'dist'), ECLIPSE_OLD_WEB: '', ECLIPSE_WORKER: resolve(stage ? stageDirs(stage).server : 'dist-server', 'worker.mjs'), ...(stage ? { VITE_ETAPPEN: String(stage) } : null), ...more };
  const g = {
    origin, url: origin + base, home: env.ECLIPSE_HOME,
    /** `real`: genau die Datei, die ausgeliefert wird; dann ohne Eingriffe */
    async start(real = false) {
      child = real ? spawn(process.execPath, ['dist-server/main.mjs'], { env, stdio: ['ignore', 'ignore', 'inherit'] }) : fork(stage ? `${stageDirs(stage).probe}/dienst.mjs` : `${PROBE}/dienst.mjs`, { env, execArgv: [], stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); const c = child;
      if (!real) c.on('message', (m) => { open.get(m.id)?.(m.answer); open.delete(m.id); });
      for (let i = 0; ; i++) { if (c.exitCode !== null) throw new Error('Dienst nicht gestartet'); if (await fetch(`${g.url}api/status`).then((r) => r.ok, () => false)) return; if (i > 200) throw new Error('Dienst antwortet nicht'); await wait(100); }
    },
    async stop() { const c = child; child = null; if (!c || c.exitCode !== null || c.signalCode) return; const gone = new Promise((r) => c.once('exit', r)); c.kill('SIGTERM'); await gone; },
    /** Absturz: weg ohne Abschied */ async kill() { const c = child; child = null; if (!c) return; const gone = new Promise((r) => c.once('exit', r)); c.kill('SIGKILL'); await gone; },
    /** Eingriff in die Welt des ersten Raums */ act: (wish) => new Promise((ok, no) => { const id = ++n; if (!child?.connected) return no(new Error('kein Dienst')); open.set(id, ok); child.send({ id, wish }); setTimeout(() => { if (open.delete(id)) no(new Error('Dienst antwortet nicht')); }, 20_000).unref(); }),
    log: () => { try { return readFileSync(join(g.home, 'logs/dienst.log'), 'utf8').split('\n').slice(-(Number(process.env.E2E_ZEILEN) || 25)).join('\n'); } catch { return ''; } },
    async close() { await g.stop().catch(() => {}); rmSync(top, { recursive: true, force: true }); },
  }; return g;
}
export const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });

// Geprüft wird das Netz, nicht das Bild: Nur jedes sechste Bild zeichnen, sonst läuft die Simulation auf langsamen CI-Rechnern weit unter Echtzeit (dt ist auf 0,1 s begrenzt).
/** Merkt sich, was an der Seite nach Maus oder Taste aussieht: Schaltet ein Smartphone die Tippflächen ab, steht in `describe`, wodurch. */
const trace = () => { const seen = window.__zeiger = [`grob ${matchMedia('(pointer: coarse)').matches}`]; for (const t of ['pointermove', 'pointerdown', 'keydown']) addEventListener(t, (e) => { if (e.pointerType !== 'touch' && seen.length < 12) seen.push(`${t} ${e.pointerType ?? e.code} ${e.movementX ?? ''},${e.movementY ?? ''} bei ${e.clientX ?? ''},${e.clientY ?? ''} ${Math.round(performance.now())} ms${e.isTrusted ? '' : ' (Skript)'}`); }, true); };
export const thin = (p) => p.evaluate(() => { const a = window.__app; window.__said = []; a.on('toast', (t) => window.__said.push(t.text)); const r = a.render, draw = r.frame.bind(r); let n = 0, owed = 0; r.frame = (s, dt) => { owed += dt; if (n++ % (window.__duenn ?? 6) === 0 || window.__alle) { draw(s, Math.min(owed, 0.5)); owed = 0; } }; }); // ausgelassene Bilder zählen mit, sonst liefe ein Film sechsmal zu langsam
/** Vier Seiten mit Softwarezeichnung überfordern kleine Rechner schon beim Laden. Ohne Bilder entfallen darum die Zeichenaufrufe selbst; alles andere läuft unverändert. */
const blind = () => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; };
/** Eigene Abfrage: `waitForFunction` braucht eval, und das verbietet die Seite. Während des Neuladens schlägt eine Abfrage fehl. */
export const until = async (p, f, arg, ms = 150_000) => { for (const end = Date.now() + ms; ;) { if (await p.evaluate(f, arg).catch(() => false)) return; if (Date.now() > end) throw new Error(`Zeitlimit: ${f}`); await wait(150); } };
export const soon = async (what, f, ms = 150_000) => { for (const end = Date.now() + ms; ;) { const r = await f(); if (r) return r; if (Date.now() > end) throw new Error(`Zeitlimit: ${what}`); await wait(250); } };

/** Browserseiten eines Laufs. Jede ist ein eigenes Gerät mit eigenem Anschluss; Fehler und Zugriffe außerhalb des Unterpfads werden gesammelt. */
export function devices(browser, g, base, shots) {
  const pages = new Map(), errors = [], outside = []; let n = 0;
  const visit = async (p, q = '') => { await p.goto(`${g.url}?debug${q}`, { timeout: 120_000 }); await until(p, () => !!window.__app && window.__app.screen !== 'loading'); await thin(p); };
  const reload = async (p) => { await p.reload(); await until(p, () => !!window.__app && window.__app.screen !== 'loading'); await thin(p); };
  const device = async (name, q = '', viewport = { width: 320, height: 180 }) => {
    // Die Drosselung zählt je Anschluss; der Dienst glaubt der Angabe, weil sie wie vom Webserver auf demselben Rechner kommt.
    const { touch, dpr, width, height } = viewport, c = await browser.newContext({ viewport: { width, height }, ...(dpr ? { deviceScaleFactor: dpr } : {}), hasTouch: !!touch, isMobile: !!touch, extraHTTPHeaders: { 'x-forwarded-for': `10.0.0.${++n}` } }), p = await c.newPage(); pages.set(name, p); await p.addInitScript(trace); if (!shots) await p.addInitScript(blind);
    p.on('pageerror', (e) => { errors.push(`${name}: ${e.message}${process.env.SPUR ? '\n' + e.stack : ''}`); if (process.env.SPUR && errors.length <= 3) console.error('Seitenfehler', errors.at(-1)); }); p.on('console', (m) => { if (m.type() === 'error' && /Content Security|Refused/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
    for (const type of ['request', 'websocket']) p.on(type, (r) => { const u = new URL(r.url()); if (/^(http|ws)/.test(u.protocol) && !u.pathname.startsWith(base)) outside.push(u.pathname); });
    await visit(p, q); await until(p, () => window.__app.account.state.status !== 'checking'); await p.evaluate(() => window.__app.updateSettings((s) => { s.quality = 'low'; })); return p;
  };
  const close = async (name) => { const p = pages.get(name); pages.delete(name); await p.context().close(); };
  /** Zustand aller Seiten, damit ein Fehlschlag ohne Wiederholung erklärbar ist */
  const report = async () => { for (const [name, p] of pages) console.error(name, await Promise.race([wait(8000).then(() => 'antwortet nicht'), p.evaluate(async () => {
    const a = window.__app; if (!a) return location.href; const st = a.session?.state; let n = 0; const t0 = performance.now(); while (performance.now() - t0 < 1500) { await new Promise((r) => requestAnimationFrame(r)); n++; }
    return JSON.stringify({ screen: a.screen, offen: [document.querySelector('#ui')?.className, ...[...document.querySelectorAll('#ui [role=dialog]')].map((e) => (e.className + ': ' + e.innerText).replace(/\s+/g, ' ').slice(0, 90))], bild: a.system.lost ? 'verloren' : 'da', pause: a.paused, meldungen: window.__said, zeiger: window.__zeiger, konto: a.account.state, leitung: a.social.status, instanz: a.social.instance, besucher: a.social.visitors.length, gruppe: a.social.party?.members.map((q) => [q.name, q.hero?.classId, q.tint, q.where, q.inRun, q.joining]) ?? null, lauf: a.social.party?.run ?? null, wartet: a.social.waiting, rolle: a.session?.role, /* warum niemand dazukommen kann */ umzug: a.hand && { ...a.hand, ruht: a.handRest, zweifel: !!a.doubt, ausruestung: !!(a.wearing || a.behind), vermerkt: a.handed.has(a.session) }, dialoge: a.session?.world?.mem.dialogLines, bilder: n, phase: st?.run.phase, region: st?.spec.regionId, actors: st?.actors.filter((q) => q.kind !== 'enemy').map((q) => [q.name, +q.x.toFixed(1), +q.z.toFixed(1), Math.round(q.hp), q.downed]) });
  }).catch(String)])); console.error('Dienst', JSON.stringify(await g.act({ do: 'state' }).catch(String)).slice(0, 1500), '\n', g.log()); };
  return { device, visit, reload, close, report, errors, outside, pages };
}
/** Steht in einer Welt dieses Gebiets, mit `n` Helden */ export const inside = (p, region, n = 1) => until(p, ([r, k]) => window.__app.screen === 'game' && !window.__app.curtain?.up && window.__app.session?.state.spec.regionId === r && window.__app.session.state.actors.filter((a) => a.kind === 'player').length === k, [region, n]);
/** Alle in die Zuflucht und über den Einladungslink des Ersten in eine Gruppe */
export async function together(l) {
  const [lead, ...others] = l; for (const p of l) await until(p, () => window.__app.social.status === 'online' && !!window.__app.character); for (const p of l) await p.evaluate(() => window.__app.enterHub()); for (const p of l) await inside(p, 'hub'); const code = new URL(await lead.evaluate(() => window.__app.social.inviteLink())).searchParams.get('mit');
  for (const p of others) await p.evaluate((c) => window.__app.social.useLink(c), code); for (const p of l) await until(p, (k) => window.__app.social.party?.members.length === k, l.length); return code;
}
/** Aufbruch der ganzen Gruppe: Der Erste wählt das Ziel (`quest`: Auftrag, `free` = ganze Karte mit Bossraum), die anderen sagen zu. */
export async function depart(l, region = 'woods', quest) {
  const [lead, ...others] = l; for (const p of l) await until(p, (k) => window.__app.social.status === 'online' && window.__app.social.party?.members.filter((m) => m.online && m.where === 'hub').length === k, l.length); const r = await lead.evaluate(([x, q]) => window.__app.startExpedition(x, 'wanderer', q ?? undefined), [region, quest ?? null]); if (!r.ok) throw new Error(r.message);
  for (const p of others) { await until(p, () => !!window.__app.social.embark); await p.evaluate(() => window.__app.social.answerEmbark(true)); } for (const p of l) await inside(p, region, l.length); await until(lead, () => window.__app.social.party.members.every((m) => m.inRun));
}
/** Der Spieler tut in jedem Bild, was `window.__act` sagt. */
export const steer = (p) => p.evaluate(() => { const s = window.__app.session, o = s.update.bind(s); let n = 0; s.update = (dt, i) => { window.__act?.(i, s, n++); o(dt, i); }; });
/** Meldet Schritte und bricht nach `limit` Sekunden hart ab: Ein Fehler in der Bildschleife kann sonst auch das geordnete Schließen blockieren. */
export function steps(limit, kill) {
  const from = Date.now(), s = { last: 'Start', ok(text) { s.last = text; console.log('✓', text, `(${Math.round((Date.now() - from) / 1000)} s)`); } };
  const abort = (why) => { console.error('✗ abgebrochen:', why, 'nach:', s.last); kill(); process.exit(1); }; setTimeout(() => abort(`Zeitlimit ${limit} s`), limit * 1000).unref(); process.on('SIGTERM', () => abort('SIGTERM')); return s;
}
