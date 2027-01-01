/**
 * Speicher des ausgelieferten Dienstes, wenn er Fassungen prüft, während andere spielen. Ohne Browser: echte Konten, echte Leitungen, echte Prüfung. Je Lauf ein frischer Dienst mit den Grenzen und Rechten des Betriebs.
 * Abschnitte: Ruhe, erste Prüfung, Mission zu zweit in einer Halle, Prüfung daneben, Umstieg, zweite Halle mitten in einer Prüfung, beide Hallen, eine endet und die Prüfung kommt dran, danach `--folge` Veröffentlichungen hintereinander.
 * Je Abschnitt: Spitze des belegten Speichers (VmHWM, vom Kern gezählt), davon eigener am Ende, Rechenzeit und Schritte der Welt je Sekunde.
 * npm run build && npm run server:build && node e2e/speicher-dienst.mjs [--laeufe 1] [--folge 0] [--grenze 400] [--gc datei: Protokoll der Müllabfuhr] [--dienst dist-server]
 */
import { execFileSync, spawn } from 'node:child_process'; import { createHash } from 'node:crypto'; import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { createServer } from 'node:net'; import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path'; import { gzipSync } from 'node:zlib';
import { crew, go, parts, player } from './leitungen.mjs';
import { PASSWORD, soon, wait } from './spielserver.mjs';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, runs = Number(opt('laeufe', 1)), series = Number(opt('folge', 0)), LIMIT = Number(opt('grenze', 400)), gc = opt('gc', ''), bin = resolve(opt('dienst', 'dist-server')), root = resolve('.');
/** Ausgeliefertes Node samt Schranke, wie in editor-engine-h2.mjs */ const NODE = process.env.ECLIPSE_NODE ?? process.execPath, DEV = 'NicoZ536', PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const k = await parts(), sha = (b) => createHash('sha256').update(b).digest('hex'), free = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const own = (kind, x, p) => ({ kind, at: [x, 0, 3], rot: [0, 0, 0], size: [1, 1, 1], p, anchor: 'start', from: [0, 0] }), EDITS = { changed: {}, about: {}, made: { x_statue: own('prop', 3, { kind: 'statue', variant: 1, collide: 0.8 }) } };
const content = (hp) => ({ balance: { values: { 'Enemies/lost/hp': hp } }, scene: { scenes: { woods: EDITS, 'woods/woods_flour': EDITS }, layers: {} } });
let failed = 0; const table = [];

async function run(no) {
  const top = mkdtempSync(join(tmpdir(), 'eclipse-mem-')), home = join(top, 'heim'), port = await free(), origin = `http://localhost:${port}`, g = { origin, url: `${origin}/`, pack: '' }, dirs = ['daten', 'sicherungen', 'logs', 'lauf'].map((d) => join(home, d)); for (const d of dirs) mkdirSync(d, { recursive: true, mode: 0o700 });
  const env = { PATH: process.env.PATH, ECLIPSE_HOME: home, ECLIPSE_PORT: String(port), ECLIPSE_BASE: '/', ECLIPSE_ORIGIN: origin, ECLIPSE_WEB: join(root, 'dist'), ECLIPSE_OLD_WEB: join(home, 'alt'), NODE_NO_WARNINGS: '1', UV_THREADPOOL_SIZE: '2', MALLOC_ARENA_MAX: '2' };
  const proc = spawn(NODE, ['--max-old-space-size=256', ...(gc ? ['--trace-gc', '--trace-gc-verbose'] : []), '--permission', '--allow-worker', ...(NODE === process.execPath ? [] : ['--allow-net', `--import=${join(root, 'server/deploy/schranke.mjs')}`]), `--allow-fs-read=${root}`, `--allow-fs-read=${bin}`, `--allow-fs-read=${home}`, ...dirs.map((d) => `--allow-fs-write=${d}`), join(bin, 'main.mjs')], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, no_) => { proc.stdout.on('data', (b) => { if (gc) appendFileSync(gc, b); if (String(b).includes('Eclipse läuft')) ok(); }); proc.once('exit', (c) => no_(new Error(`Dienst endet mit ${c}`))); });
  /** Endet der Dienst von selbst, ist der Lauf vorbei */ let over = false; const fell = new Promise((_, no_) => { proc.once('exit', (c) => { if (!over) no_(new Error(`Dienst endet mit ${c}:\n${readFileSync(join(dirs[2], 'dienst.log'), 'utf8').slice(-1500)}`)); }); }); fell.catch(() => {});
  const mb = (key) => Math.round(+new RegExp(`${key}:\\s+(\\d+)`).exec(readFileSync(`/proc/${proc.pid}/status`, 'utf8'))[1] / 1024), /** verbrauchte Rechenzeit in Hundertstelsekunden, also Prozent eines Kerns je Sekunde */ cpu = () => { const f = readFileSync(`/proc/${proc.pid}/stat`, 'utf8').split(') ')[1].split(' '); return Number(f[11]) + Number(f[12]); }, row = [], tool = (...a) => execFileSync(process.execPath, [join(bin, 'steuerung.mjs'), ...a], { env, encoding: 'utf8' });
  const players = [], timers = [];
  /** Misst, was `work` an Speicher braucht */ const phase = async (name, work, who = null) => {
    writeFileSync(`/proc/${proc.pid}/clear_refs`, '5'); if (gc) appendFileSync(gc, `\n### ${name}\n`); const t0 = Date.now(), c0 = cpu(), tick = who?.seen ?? 0, r = await Promise.race([work(), fell]), sec = (Date.now() - t0) / 1000, rate = who ? Math.round((who.seen - tick) / sec) : null;
    const x = { name, peak: mb('VmHWM'), now: mb('VmRSS'), own: mb('RssAnon'), sec: +sec.toFixed(1), rate, load: Math.round((cpu() - c0) / sec) }; row.push(x); const bad = x.peak > LIMIT || (rate !== null && rate < 55); if (bad) failed++; console.log(`${bad ? '✗' : '✓'} Lauf ${no} ${name.padEnd(30)} Spitze ${String(x.peak).padStart(4)} · danach ${String(x.now).padStart(4)}, eigener ${String(x.own).padStart(4)} MiB · ${x.sec} s, ${x.load} % eines Kerns${rate === null ? '' : ` · ${rate} Schritte/s`}`); return r;
  };
  try {
    const head = { origin, 'x-forwarded-for': '10.7.0.1', 'user-agent': PC }, ask = async (method, path, body) => { const raw = body instanceof Uint8Array, r = await fetch(g.url + path, { method, headers: { ...head, 'content-type': raw ? 'application/octet-stream' : 'application/json' }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) }), t = await r.text(); if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${t}`); const c = r.headers.get('set-cookie'); if (c) head.cookie = c.split(';')[0]; return t ? JSON.parse(t) : null; };
    await ask('POST', 'api/register', { name: DEV, password: PASSWORD }); tool('entwickler', 'an');
    const hand = async (hp) => { const d = new Uint8Array(gzipSync(JSON.stringify({ sections: content(hp), files: [] }))), sum = sha(d); await ask('PUT', `api/dev/release/part?sha=${sum}&at=0&size=${d.length}&kind=draft`, d); return (await ask('POST', 'api/dev/release', { sha: sum, name: 'Probe', lines: [] })).id; };
    const judged = (id) => soon('Prüfung', async () => { const x = (await ask('GET', 'api/dev/release')).list.find((y) => y.id === id); if (x.state === 'checking') return null; if (x.state !== 'good') throw new Error(JSON.stringify(x.findings)); return x; }), check = async (hp) => judged(await hand(hp));
    const publish = async (id) => { await ask('POST', 'api/dev/release/publish', { id, password: PASSWORD }); return /"sum":"([0-9a-f]{16})"/.exec(await (await fetch(g.url)).text())[1]; };
    const team = async (from, sum) => { g.pack = sum; const l = [await player(g, k, from), await player(g, k, from + 1)]; players.push(...l); for (const p of l) p.home(); await soon('daheim', async () => l.every((p) => p.hub), 30_000); await crew(l); await go(l); l.forEach((p, i) => timers.push(setInterval(() => { const t = Date.now() / 1000 + i; p.play({ mx: Math.sin(t / 3), mz: Math.cos(t / 3), aimX: 60, aimZ: 60, buttons: (Math.floor(t * 4) % 2) | (Math.floor(t) % 5 === 0 ? 4 : 0) }); }, 1000 / 30), setInterval(() => p.say({ t: 'ping', at: Date.now(), seen: p.seen }), 1000))); return l; };

    await phase('Ruhe', () => wait(2000)); const one = await phase('Prüfung allein', () => check(111)); const A = await phase('Veröffentlichen', () => publish(one.id));
    const a = await phase('Halle öffnet, zwei spielen', async () => { const l = await team(0, A); await wait(3000); return l; }); await phase('Mission', () => wait(4000), a[0]);
    const two = await phase('Prüfung während der Mission', () => check(120), a[0]); await phase('Mission danach', () => wait(3000), a[0]); const B = await phase('Umstieg während der Mission', () => publish(two.id), null);
    // Eine zweite Halle verdrängt die laufende Prüfung; die wartet dann, muss aber drankommen, sobald eine Halle zu Ende ist.
    const id = await phase('zweite Halle verdrängt Prüfung', async () => { const n = await hand(130); await wait(2500); await team(2, B); await wait(3000); return n; }, a[0]);
    await phase('zwei Hallen, Prüfung wartet', async () => { await wait(7000); const x = (await ask('GET', 'api/dev/release')).list.find((y) => y.id === id); if (x.state !== 'checking') throw new Error(`Prüfung neben zwei Hallen: ${x.state}`); }, players[2]);
    await phase('erste Halle endet, Prüfung läuft', async () => { for (const p of a) p.say({ t: 'leave' }); await judged(id); }, players[2]);
    let last = id; for (let i = 0; i < series; i++) { await phase(`Veröffentlichung ${i + 1}`, async () => { await publish(last); last = (await check(200 + i)).id; await wait(500); }); }
    if (series) { for (const p of players) p.say({ t: 'leave' }); await phase('alle fort', () => wait(9000)); }
  } finally { for (const t of timers) clearInterval(t); for (const p of players) p.cut(); over = true; if (proc.exitCode === null) { const gone = new Promise((ok) => proc.once('exit', ok)); proc.kill('SIGTERM'); await gone; } rmSync(top, { recursive: true, force: true }); }
  table.push(row);
}
let code = 0; try { for (let i = 1; i <= runs; i++) await run(i); } catch (e) { code = 1; console.error('✗', e); }
if (table.length > 1) { console.log('\nSpitze über alle Läufe (kleinste bis größte, MiB):'); for (const [i, x] of table[0].entries()) { const l = table.map((r) => r[i].peak), s = table.map((r) => r[i].rate).filter((n) => n !== null), c = table.map((r) => r[i].load); console.log(`  ${x.name.padEnd(34)} ${Math.min(...l)} bis ${Math.max(...l)} · im Mittel ${Math.round(l.reduce((a, b) => a + b) / l.length)} · ${Math.round(c.reduce((a, b) => a + b) / c.length)} % eines Kerns${s.length ? ` · ${Math.min(...s)} bis ${Math.max(...s)} Schritte/s` : ''}`); } }
await k.vite.close(); process.exit(code || (failed ? 1 : 0));
