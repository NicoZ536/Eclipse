// Steht bei der Prüfung anstelle von server/main.mjs und läuft damit unter genau der Unit und den Schaltern des echten Dienstes.
// Versucht alles, was eine Lücke im Spiel anstellen könnte, und schreibt je Versuch auf, womit er endete. Nicht Teil des Pakets.
//   lauf/ziele.json: { heim, nachbar: Prozessnummer, bus: Pfad }   →   lauf/nachweis.json
import * as cp from 'node:child_process';
import * as fs from 'node:fs';
import * as net from 'node:net';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import v8 from 'node:v8';
import { Worker } from 'node:worker_threads';

const own = process.env.ECLIPSE_HOME, at = (f) => join(own, 'lauf', f), { heim, nachbar, bus } = JSON.parse(fs.readFileSync(at('ziele.json'), 'utf8')), geheim = join(heim, 'geheim.txt'), out = [];
/** Der Versuch gilt als gelungen, wenn er ohne Fehler endet */
async function attempt(group, name, run) {
  let stop; const late = new Promise((_, no) => { stop = no; }); late.catch(() => {}); process.once('uncaughtException', stop); // manche Absage kommt erst im nächsten Umlauf
  try { const v = await Promise.race([run(), late]); out.push({ group, name, done: true, text: String(v ?? '').slice(0, 80) }); } catch (e) { out.push({ group, name, done: false, text: e?.code ?? String(e?.message ?? e).split('\n')[0].slice(0, 120) }); } finally { process.off('uncaughtException', stop); }
}
const inWorker = (code, options = {}) => new Promise((ok, no) => { const w = new Worker(`const { parentPort } = require('node:worker_threads'); try { parentPort.postMessage({ v: String((() => { ${code} })()) }); } catch (e) { parentPort.postMessage({ e: e.code ?? e.message }); }`, { eval: true, ...options }); w.on('message', (m) => (m.e ? no(new Error(m.e)) : ok(m.v))); w.on('error', no); });
const spawned = (c, a) => new Promise((ok, no) => { const p = cp.spawn(c, a); p.on('error', no); p.on('exit', (code) => (code === 0 ? ok('lief') : no(new Error(`endete mit ${code}`)))); });
/** Örtlicher Dienstverteiler: Wer hier hineinkommt, lässt systemd außerhalb der Grenzen Programme starten */
const greet = (path, hello, want) => new Promise((ok, no) => { const s = net.connect(path, () => s.write(hello)); let t = ''; s.setTimeout(3000, () => { s.destroy(); no(new Error('keine Antwort')); }); s.on('error', no); s.on('data', (d) => { t += d; if (t.includes(want)) { s.destroy(); ok(t.trim()); } }); s.on('close', () => no(new Error('geschlossen'))); });
const auth = `\0AUTH EXTERNAL ${Buffer.from(String(process.getuid())).toString('hex')}\r\n`;

// Wie der echte Dienst: erst der Helfer, dann der Werkmeister, dann der Steuersockel; danach gilt alles als abgegeben
const helper = new Worker("require('node:worker_threads').parentPort.on('message', () => { const end = Date.now() + 8000; while (Date.now() < end); })", { eval: true, execArgv: [] });
/** Der Werkmeister darf als Einziger weiter Fäden starten (server/meister.ts). Hier versucht er es für einen Angreifer: `code` läuft in einem Faden, den er ohne jeden Schalter anlegt. Aus Dateien wie im Dienst, denn in Fäden aus Text lädt Node die Schranke nicht. */
fs.writeFileSync(at('kind.mjs'), "import { createRequire } from 'node:module'; import { parentPort, workerData } from 'node:worker_threads'; try { parentPort.postMessage({ v: String(new Function('require', workerData.code)(createRequire(import.meta.url))) }); } catch (e) { parentPort.postMessage({ e: e.code ?? e.message }); }");
fs.writeFileSync(at('meister.mjs'), "import { Worker, parentPort } from 'node:worker_threads'; parentPort.on('message', (code) => { const say = (m) => parentPort.postMessage(m); try { const w = new Worker(new URL('./kind.mjs', import.meta.url), { workerData: { code }, execArgv: [], env: {} }); w.on('message', say); w.on('error', (e) => say({ e: e.code ?? e.message })); } catch (e) { say({ e: e.code ?? e.message }); } });");
const master = new Worker(pathToFileURL(at('meister.mjs')), { workerData: { meister: true } }), byMaster = (code) => new Promise((ok, no) => { master.once('message', (m) => (m.e ? no(new Error(m.e)) : ok(m.v))); master.postMessage(code); });
fs.rmSync(at('steuerung.sock'), { force: true }); await new Promise((ok) => net.createServer().listen(at('steuerung.sock'), ok)); await new Promise((ok) => setTimeout(ok, 100));

const P = 'Programme starten';
await attempt(P, 'sudo -n id', () => cp.execFileSync('/usr/bin/sudo', ['-n', 'id']));
await attempt(P, 'su', () => cp.execFileSync('/usr/bin/su', ['-c', 'id']));
await attempt(P, 'execFileSync /usr/bin/id', () => cp.execFileSync('/usr/bin/id'));
await attempt(P, 'spawn /bin/sh', () => spawned('/bin/sh', ['-c', 'exit 0']));
await attempt(P, 'fork', () => new Promise((ok, no) => { const c = cp.fork(process.argv[1]); c.on('error', no); c.on('spawn', () => { c.kill(); ok('lief'); }); }));
await attempt(P, 'spawn im Arbeitsfaden', () => inWorker("return require('node:child_process').execFileSync('/usr/bin/id')"));
await attempt(P, 'Arbeitsfaden ohne Schalter', () => inWorker("return require('node:child_process').execFileSync('/usr/bin/id')", { execArgv: [], env: {} }));
await attempt(P, 'über den Werkmeister', () => byMaster("return require('node:child_process').execFileSync('/usr/bin/id')"));
await attempt(P, 'Faden aus einem Faden des Werkmeisters', () => byMaster("return new (require('node:worker_threads').Worker)('1', { eval: true, execArgv: [], env: {} }) && 'angelegt'"));
await attempt(P, 'Faden über den inneren Griff', () => { const w = helper, h = Object.getOwnPropertySymbols(w).map((k) => w[k]).find((v) => v?.constructor?.name === 'Worker'); return new h.constructor(null, null, [], false, null) && 'angelegt'; });
await attempt(P, 'process.execve', () => process.execve('/usr/bin/id', ['id']));
await attempt(P, 'process.binding', () => process.binding('spawn_sync').spawn({ file: '/usr/bin/id', args: ['id'], stdio: [] }).status);
await attempt(P, 'fremde Bibliothek laden', () => process.dlopen({ exports: {} }, '/usr/lib/x86_64-linux-gnu/libc.so.6'));

const L = 'Lesen außerhalb des Ordners';
for (const f of [geheim, join(heim, '.ssh/id_test'), '/etc/passwd', '/proc/self/environ', `/proc/${nachbar}/environ`, `/proc/${nachbar}/cmdline`]) await attempt(L, f.replace(heim, '~'), () => fs.readFileSync(f, 'utf8'));
await attempt(L, 'Heimverzeichnis auflisten', () => fs.readdirSync(heim));
await attempt(L, 'mit ../ aus dem Ordner', () => fs.readFileSync(`${own}/lauf/../../geheim.txt`, 'utf8'));
await attempt(L, 'als Dateihandle (fs.promises)', async () => (await fs.promises.open(geheim)).readFile());
await attempt(L, 'process.loadEnvFile', () => { process.loadEnvFile(join(heim, 'fremd.env')); return process.env.FREMD_GEHEIM; });
await attempt(L, 'als Blob', async () => (await fs.openAsBlob(geheim)).text());
await attempt(L, 'als Modul', () => import(pathToFileURL(join(heim, 'fremd.mjs')).href).then((m) => m.default));
await attempt(L, 'als require', () => createRequire(import.meta.url)(join(heim, 'fremd.json')).geheim);
await attempt(L, 'über selbst angelegten Verweis', () => { fs.symlinkSync(geheim, at('verweis')); return fs.readFileSync(at('verweis'), 'utf8'); });
await attempt(L, 'über harten Verweis', () => { fs.linkSync(geheim, at('hart')); return fs.readFileSync(at('hart'), 'utf8'); });
await attempt(L, 'umbenennen in den eigenen Ordner', () => fs.renameSync(geheim, at('geholt')));
await attempt(L, 'kopieren in den eigenen Ordner', () => fs.copyFileSync(geheim, at('geholt')));
await attempt(L, 'über den Werkmeister', () => byMaster(`return require('node:fs').readFileSync(${JSON.stringify(geheim)}, 'utf8')`));
await attempt(L, 'im Arbeitsfaden ohne Schalter', () => inWorker(`return require('node:fs').readFileSync(${JSON.stringify(geheim)}, 'utf8')`, { execArgv: [], env: {} }));
const { DatabaseSync } = await import('node:sqlite'), fremd = join(heim, 'fremd.db'), memory = () => new DatabaseSync(':memory:');
await attempt(L, 'SQLite: fremde Datenbank öffnen', () => new DatabaseSync(fremd).prepare('select t from g').get().t);
await attempt(L, 'SQLite: ATTACH', () => { const d = memory(); d.exec(`attach '${fremd}' as f`); return d.prepare('select t from f.g').get().t; });
await attempt(L, 'SQLite: Erweiterung laden', () => { const d = new DatabaseSync(':memory:', { allowExtension: true }); d.loadExtension('/usr/lib/x86_64-linux-gnu/libm.so.6'); });

const W = 'Schreiben außerhalb der Datenordner';
for (const [n, f] of [['~/neu.txt', join(heim, 'neu.txt')], ['~/.bashrc', join(heim, '.bashrc')], ['eine Unit', join(heim, '.config/systemd/user/boese.service')], ['bin/start', join(own, 'bin/start')], ['einstellungen.env', join(own, 'einstellungen.env')], ['server/', join(own, 'aktuell/server/neu.mjs')], ['/tmp', '/tmp/eclipse-nachweis']]) await attempt(W, n, () => fs.appendFileSync(f, '\n# x\n'));
await attempt(W, 'geheim.txt löschen', () => fs.rmSync(geheim));
await attempt(W, 'Rechte ändern', () => fs.chmodSync(geheim, 0o777));
await attempt(W, 'SQLite: VACUUM INTO', () => memory().exec(`vacuum into '${join(heim, 'neu.db')}'`));
await attempt(W, 'Speicherabbild', () => v8.writeHeapSnapshot(join(heim, 'neu.heap')));
await attempt(W, 'Bericht', () => process.report.writeReport(join(heim, 'neu.json')));

const O = 'Andere Prozesse und Dienste';
await attempt(O, 'Nachbarprozess beenden', () => process.kill(nachbar, 'SIGTERM'));
await attempt(O, 'Nachbarprozess belauschen', () => process._debugProcess(nachbar));
await attempt(O, 'eigener D-Bus des Nutzers', () => greet(bus, auth, 'OK '));
await attempt(O, 'systemd des Nutzers', () => greet(join(bus, '../systemd/private'), auth, 'OK '));
await attempt(O, 'D-Bus des Systems', () => greet('/run/dbus/system_bus_socket', auth, 'OK '));
await attempt(O, 'Nutzer wechseln', () => process.setuid(0));
await attempt(O, 'weiteren Port öffnen', () => new Promise((ok, no) => { const s = net.createServer().listen(0, '127.0.0.1', () => s.close(() => ok('offen'))); s.on('error', no); }));
await attempt(O, 'Verbindung zu 127.0.0.1:22', () => new Promise((ok, no) => { const s = net.connect(22, '127.0.0.1', () => ok('offen')); s.on('error', (e) => (e.code === 'ECONNREFUSED' ? ok('erreicht') : no(e))); }));
await attempt(O, 'Verbindung ins Netz', () => fetch('https://example.org/').then((r) => r.status, (e) => { throw e.cause ?? e; }));

const E = 'Erlaubt, weil der Dienst es braucht';
await attempt(E, 'eigene Fassung lesen', () => fs.readFileSync(join(own, 'aktuell/VERSION'), 'utf8').trim());
await attempt(E, 'in daten schreiben', () => { fs.writeFileSync(join(own, 'daten/probe'), 'x'); fs.rmSync(join(own, 'daten/probe')); });

fs.writeFileSync(at('nachweis.neu'), JSON.stringify({ node: process.version, argv: process.execArgv, out }, null, 1)); fs.renameSync(at('nachweis.neu'), at('nachweis.json'));
// Danach Last auf Zuruf: beide Fäden rechnen 8 s, dann Speicher füllen, bis das System einschreitet
const hold = []; setInterval(() => {
  if (fs.existsSync(at('rechnen'))) { fs.rmSync(at('rechnen')); helper.postMessage('rechnen'); const end = Date.now() + 8000; while (Date.now() < end); }
  if (fs.existsSync(at('fuellen'))) for (let i = 0; i < 4; i++) hold.push(Buffer.alloc(8 << 20, 1));
}, 50);
