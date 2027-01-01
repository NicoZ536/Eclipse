/**
 * Der allererste Besuch: Gerät ohne jeden Speicher, gepackte Dateien über eine begrenzte Leitung, in WebKit oder Chromium.
 *   node e2e/erstbesuch.mjs <bau> [andererBau …] [--kern webkit|chromium] [--laeufe 3] [--wege feuer|film|gang] [--mbit 0] [--ms 30] [--titel 3] [--wahl 6] [--film 8] [--rast 8] [--stufe medium] [--liste] [--json datei]
 * Wege: `feuer` = Titel → Zuflucht → Wald (Wanderer vorhanden, wie mit einem Konto am neuen Gerät). `film` = neues Spiel → Anfangsfilm → erste Mission (Überspringen nach --film Sekunden). `gang` = Wald → Valtheris durch den Gang, ohne Halt in der Zuflucht, nach --rast Sekunden im Wald; danach noch einmal zurück.
 * `--mbit 0`: ohne Drossel. Alle Abrufe teilen sich eine Leitung, auch die der Helfer. Fassungen im Wechsel, jeder Lauf ein frisches Gerät. Angegeben: Mitte (kleinster bis größter Lauf). Gezeichnet wird nicht (Zeichenaufrufe stumm), übersetzt und hochgeladen schon.
 * `hakt`: längster Stillstand des Hauptfadens am Titel, bei der Wahl, im Film, im Wald, also dort, wo Vorausladen stören könnte. `Helfer`: Aufträge und Antworten, ms ab dem Antippen. `--liste`: was vor und nach dem Antippen über die Leitung ging.
 */
import { createServer } from 'node:http'; import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { brotliCompressSync, constants } from 'node:zlib';
import { openPage } from './hauptfaden/fenster.mjs'; import { before } from './hauptfaden/seite.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, flag = (k) => { const i = args.indexOf('--' + k); if (i >= 0) args.splice(i, 1); return i >= 0; };
const CORE = take('kern', process.env.KERN || 'webkit'), RUNS = +take('laeufe', 3), WAY = take('wege', 'feuer'), MBIT = +take('mbit', 0), MS = +take('ms', 30), TITLE = +take('titel', 3), PICK = +take('wahl', 6), FILM = +take('film', 8), REST = +take('rast', 8), TIER = take('stufe', 'medium'), LIST = flag('liste'), JSONS = take('json', ''), builds = (args.length ? args : ['dist']).map((p) => resolve(p)), sleep = (t) => new Promise((ok) => setTimeout(ok, t));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
/** vor dem Spiel: Stillstände und Helfer mitschreiben */
const early = () => {
  const L = (window.__erst = { gaps: [], helper: [] }); let last = performance.now(); (function beat() { const t = performance.now(); if (t - last > 25) L.gaps.push([last, t - last]); last = t; setTimeout(beat, 1); })();
  const Own = window.Worker; window.Worker = class extends Own { constructor(u, o) { super(u, o); const n = /\/([\w.]+?)(?:\.worker)?-[\w-]{8}\.js/.exec(String(u))?.[1] ?? 'helfer', post = this.postMessage.bind(this); L.helper.push([n, 'start', performance.now()]); this.postMessage = (m, h) => { L.helper.push([n, `auftrag ${m?.spec?.scene ?? m?.spec?.regionId ?? m?.scene ?? m?.regionId ?? ''}`, performance.now()]); post(m, h); }; this.addEventListener('message', () => L.helper.push([n, 'antwort', performance.now()])); this.addEventListener('error', (e) => L.helper.push([n, `AUSFALL ${e.message}`, performance.now()])); } };
};
const packed = new Map();
/** Liefert wie der Dienst (server/deploy/paket.mjs): gepackt, mit dauerhaftem Zwischenspeicher für alles unter assets */
function host(root, save) {
  const line = [], log = []; let free = 0, turning = false; const held = packed.get(root) ?? packed.set(root, new Map()).get(root);
  const file = (p) => { let f = held.get(p); if (!f) { const raw = readFileSync(join(root, p)), br = /\.(js|css|html|svg|bin)$/.test(p) && raw.length > 1024; held.set(p, (f = { br, body: br ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 6, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }) : raw })); } return f; };
  for (const f of readdirSync(join(root, 'assets'))) if (/\.(js|css|bin)$/.test(f)) file(`assets/${f}`); // Packen zählt nicht mit
  const turn = async () => { turning = true; while (line.length) { const j = line.shift(), part = j.body.subarray(j.sent, j.sent + 8192); j.sent += part.length; const now = performance.now(); free = Math.max(free, now - 5) + (part.length * 8) / (MBIT * 1000); if (free > now) await sleep(free - now); if (j.s.destroyed) continue; j.s.write(part); if (j.sent < j.body.length) line.push(j); else { j.s.end(); j.row.to = Date.now(); } } turning = false; };
  const seed = `<script>window.__err = []; addEventListener('error', (e) => __err.push(String(e.message))); addEventListener('unhandledrejection', (e) => __err.push(String(e.reason)));${save ? `for (const [k, v] of Object.entries(${JSON.stringify(save).replaceAll('<', '\\u003c')})) localStorage.setItem(k, v);` : ''} (${before})(); (${early})();</script>`;
  return new Promise((ok) => { const s = createServer(async (q, r) => {
    const p = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; if (MBIT) await sleep(MS); if (p.startsWith('api/')) return void r.writeHead(503).end(); let f; try { f = file(p); } catch { return void r.writeHead(404).end(); }
    if (p === 'index.html') { r.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-cache' }); return void r.end(readFileSync(join(root, p), 'utf8').replace(/<head>/i, `<head>${seed}`)); }
    const row = { p, n: f.body.length, from: Date.now(), to: 0 }; log.push(row); r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream', 'content-length': f.body.length, 'cache-control': p.startsWith('assets/') || /[?&]h=/.test(q.url) ? 'public, max-age=31536000, immutable' : 'no-cache', ...(f.br ? { 'content-encoding': 'br' } : {}) });
    if (!MBIT) { r.end(f.body); row.to = Date.now(); return; } line.push({ body: f.body, sent: 0, s: r, row }); if (!turning) void turn();
  }); s.listen(0, '127.0.0.1', () => ok({ log, url: `http://127.0.0.1:${s.address().port}/?debug`, close: () => { s.closeAllConnections(); s.close(); } })); });
}
const when = (b, code) => b.run(`for (let i = 0; i < 30000; i++) { try { if (${code}) return performance.now(); } catch { /* noch nicht da */ } await new Promise((ok) => setTimeout(ok, 3)); } throw new Error('wartet vergeblich: ' + args[0] + ' ' + window.__app?.screen + ' ' + __err.join());`, code);
const TITLED = `window.__app?.screen === 'title'`, AT = (r, scene = '') => `__app.screen === 'game' && !__app.curtain?.up && !__app.loader.busy && __app.session?.state.spec.regionId === '${r}' && (__app.session.state.spec.scene ?? '') === '${scene}'`;
/** Spielstand eines Wanderers, der schon einmal da war */
async function savedGame() {
  const h = await host(builds[0], null), b = await openPage(CORE); try { await b.go(h.url); await when(b, TITLED); return await b.run(`const a = __app; a.updateSettings((s) => { s.quality = '${TIER}'; }); a.createCharacter('Torvald', 'guardian'); const p = a.profile.story; p.unlockedRegions = ['woods', 'valtheris']; p.flags.prolog_done = 1; p.flags.film_seen = 1; p.flags.boss_councilman = p.flags.boss_hollow_stag = p.flags.boss_fallen_guardian = 1; a.character.level = 12; a.character.stats.runs = 4; a.touch(); await a.flush(); await new Promise((ok) => setTimeout(ok, 300)); return Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('rogue-duo-eclipse')).map((k) => [k, localStorage.getItem(k)]));`); } finally { await b.end(); h.close(); }
}
async function one(root, save) {
  const h = await host(root, WAY === 'film' ? null : save), b = await openPage(CORE), o = { stages: {}, calm: {}, helper: {}, sent: {} };
  const calm = async (name, from, to) => { o.calm[name] = Math.max(0, ...(await b.run('return __erst.gaps')).filter(([t, d]) => t >= from && t + d <= to).map((g) => g[1])); };
  const clock = async () => b.run('return performance.now()'), step = async (name, code, done) => { const n = h.log.length, wall = Date.now(), from = await b.run(`const t = performance.now(); ${code} return t;`), to = await when(b, done); o.stages[name] = to - from; o.helper[name] = (await b.run('return __erst.helper')).filter(([, , t]) => t > from - 12000 && t < to + 50).map(([w, a, t]) => [w, a, Math.round(t - from)]); o.sent[name] = { wall, before: h.log.slice(0, n), after: h.log.slice(n).map((r) => ({ ...r })) }; return [from, to]; };
  try {
    await b.go(h.url); const shown = await when(b, TITLED); o.stages['bis zum Titel'] = shown;
    if (WAY === 'film') {
      await b.run(`__app.updateSettings((s) => { s.quality = '${TIER}'; });`); await sleep(TITLE * 1000); const c = await clock(); await calm('am Titel', shown, c); await b.run(`__app.go('create'); __app.prolog.prepare('guardian');`); await sleep(PICK * 1000); await calm('bei der Wahl', c + 300, await clock());
      const [, on] = await step('Losspielen → Film läuft', `__app.createCharacter('Torvald', 'guardian'); __app.setOut();`, `__deck()?.rolling`); await sleep(FILM * 1000); await calm('im Film', on + 300, await clock());
      await step('Überspringen → erste Mission', `__app.prolog.film.stop();`, AT('woods', 'prolog'));
    } else {
      await sleep(TITLE * 1000); await calm('am Titel', shown, await clock()); let [, at] = await step('Titel → Zuflucht', '__app.enterHub();', AT('hub')); await sleep(REST * 1000); await calm('am Feuer', at + 1500, await clock()); [, at] = await step('Zuflucht → Wald', `__app.begin('woods', 'wanderer');`, AT('woods')); 
      if (WAY === 'gang') for (const [name, to] of [['Wald → Valtheris, Gang', 'valtheris'], ['Valtheris → Wald, Gang', 'woods']]) { await b.run('__app.session.state.run.openFor = 1;'); await sleep(REST * 1000); await calm(`vor „${name}“`, at + 1500, await clock()); [, at] = await step(name, `const s = __app.session; s.state.run.onward = '${to}'; if (!__app.settle(s) || !__app.pushOn(s, '${to}')) throw new Error('Gang ${to}');`, AT(to)); }
    }
    o.errors = await b.run('return __err');
  } finally { await b.end(); h.close(); } return o;
}
const save = WAY === 'film' ? null : await savedGame(), all = builds.map(() => []); for (let k = 0; k < RUNS; k++) for (let i = 0; i < builds.length; i++) { const at = k % 2 ? builds.length - 1 - i : i; all[at].push(await one(builds[at], save)); }
const span = (l) => { const s = l.map(Math.round).sort((a, b) => a - b); return s.length > 1 ? `${s[s.length >> 1]} (${s[0]}–${s.at(-1)})` : `${s[0]}`; }, kB = (l) => Math.round(l.reduce((n, r) => n + r.n, 0) / 1000);
const kind = (p) => (/\.bin$/.test(p) ? 'Modelldateien' : /\.mp3/.test(p) ? 'Klänge' : p.replace('assets/', '').replace(/-[\w-]{8}\./, '.')), groups = (l) => { const m = new Map(); for (const r of l) { const e = m.get(kind(r.p)) ?? [0, 0]; e[0]++; e[1] += r.n; m.set(kind(r.p), e); } return [...m].sort((a, b) => b[1][1] - a[1][1]).slice(0, 14).map(([f, [c, n]]) => `${f}${c > 1 ? ` ×${c}` : ''} ${Math.round(n / 1000)}`).join(', '); };
for (const [i, runs] of all.entries()) {
  console.log(`\n${builds[i].split('/').pop()} (${CORE}, ${WAY}, ${RUNS} Läufe, ${MBIT ? `${MBIT} Mbit/s, ${MS} ms` : 'ohne Drossel'})`);
  for (const n of Object.keys(runs[0].stages)) { const mid = [...runs].sort((a, b) => a.stages[n] - b.stages[n])[runs.length >> 1]; console.log(`  ${n.padEnd(30)} ${span(runs.map((o) => o.stages[n]))} ms`); if (LIST && mid.sent[n]) { const { before, after } = mid.sent[n]; console.log(`     Helfer: ${mid.helper[n].reduce((l, [w, a, t]) => { const p = l.at(-1); if (p && p[0] === w && p[1] === a) { p[3] = t; p[4]++; } else l.push([w, a, t, t, 1]); return l; }, []).map(([w, a, t, e, c]) => `${w} ${a}${c > 1 ? ` ×${c} @${t}…${e}` : ` @${t}`}`).join(' · ')}`); console.log(`     davor ${kB(before)} kB: ${groups(before)}`); console.log(`     danach ${kB(after)} kB: ${groups(after)}`); } }
  console.log(`  hakt (ms): ${Object.keys(runs[0].calm).map((n) => `${n} ${span(runs.map((o) => o.calm[n]))}`).join(' · ')}`); const e = [...new Set(runs.flatMap((o) => o.errors))]; if (e.length) console.log('  Seitenfehler', e.join(' | ').slice(0, 300));
}
if (JSONS) writeFileSync(JSONS, JSON.stringify(builds.map((b, i) => [b, all[i].map(({ stages, calm }) => ({ stages, calm }))]))); process.exit(0);
