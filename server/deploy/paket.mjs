// Baut das fertige Paket für den Server: Spielseite, Dienst, Skripte, geprüftes Node. Auf dem Server wird nichts gebaut und nichts nachgeladen.
//   npm run paket [-- --ohne-node] [-- --node <entpackter Node-Ordner>] [-- --ziel paket]
// Läuft unter Linux und macOS (Node ab 22.16); Ziel ist immer Linux x64. Am Ende steht die Inhaltssumme: gleicher Quellstand, gleiche Summe.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { contentSum, files, sha, stray, tar } from './archiv.mjs';

/** Node 26 LTS, mitgeliefert, damit eine Aktualisierung des Systems den Dienst nicht unter ihm austauscht. Summe aus SHASUMS256.txt der Veröffentlichung. */
const NODE = { version: 'v26.15.1', arch: 'linux-x64', sha256: '1866b4e5a0116e006cdffd40c32980429760613406df18fa5e8900efd0a662cd' };
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), args = process.argv.slice(2), arg = (k) => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const out = resolve(root, arg('--ziel') ?? 'paket'), stage = join(out, '.bau'), work = join(stage, 'inhalt');
const copy = (from, to) => cpSync(from, to, { recursive: true, filter: (f) => !stray(basename(f)) });
const run = (cmd, a) => execFileSync(cmd, a, { cwd: root, stdio: 'inherit' });

/** Geprüftes Node für Linux x64: { dir, version }. Es wird nie gestartet, denn gebaut wird womöglich auf einem anderen System. */
async function node() {
  if (args.includes('--ohne-node')) return null;
  const given = arg('--node'); if (given) { const dir = resolve(given), h = readFileSync(join(dir, 'include/node/node_version.h'), 'utf8'), n = (k) => new RegExp(`#define NODE_${k}_VERSION (\\d+)`).exec(h)[1]; return { dir, version: `v${n('MAJOR')}.${n('MINOR')}.${n('PATCH')}` }; }
  const name = `node-${NODE.version}-${NODE.arch}`, cache = join(root, 'node_modules', '.cache', 'eclipse-node'), dir = join(cache, name), file = join(cache, `${name}.tar.gz`); let b = existsSync(file) ? readFileSync(file) : null;
  if (!b || sha(b) !== NODE.sha256) { console.log(`Lade ${name} …`); const r = await fetch(`https://nodejs.org/dist/${NODE.version}/${name}.tar.gz`); if (!r.ok) throw new Error(`Node: ${r.status}`); b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== NODE.sha256) throw new Error('Node: Prüfsumme stimmt nicht.'); mkdirSync(cache, { recursive: true }); writeFileSync(file, b); }
  rmSync(dir, { recursive: true, force: true }); execFileSync('tar', ['xzf', file, '-C', cache, `${name}/bin/node`, `${name}/LICENSE`]); return { dir, version: NODE.version };
}
/** ELF, 64 Bit, x86-64 */
const linuxX64 = (b) => b.readUInt32BE(0) === 0x7f454c46 && b[4] === 2 && b.readUInt16LE(18) === 62;

if (!args.includes('--ohne-bau')) { run('npx', ['vite', 'build']); run('npx', ['vite', 'build', '-c', 'vite.editor.config.ts']); run('npx', ['vite', 'build', '-c', 'vite.server.config.ts']); }
rmSync(stage, { recursive: true, force: true }); mkdirSync(work, { recursive: true });
copy(join(root, 'dist'), join(work, 'web')); copy(join(root, 'dist-server'), join(work, 'server')); mkdirSync(join(work, 'deploy'));
for (const f of ['eclipse', 'einrichten.sh', 'gemeinsam.sh', 'start', 'schranke.mjs', 'eclipse.service', 'webserver']) copy(join(root, 'server/deploy', f), join(work, 'deploy', f));
// Vorab gepackt, damit der Dienst im Betrieb keine Rechenzeit dafür braucht. Modelldateien nur mit Brotli: Jeder Browser, der das Spiel zeichnen kann, nimmt es über https; die zweite Packung wog im Archiv 20 MB
for (const name of files(join(work, 'web'))) { const f = join(work, 'web', name); if (!/\.(js|css|html|svg|json|webmanifest|wasm|txt|bin)$/.test(f)) continue; const b = readFileSync(f); if (b.length < 1024) continue; const br = brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 10, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }); if (br.length < b.length * 0.95) { writeFileSync(`${f}.br`, br); if (!name.endsWith('.bin')) writeFileSync(`${f}.gz`, gzipSync(b, { level: 9 })); } }
// Der Ordner heißt nicht „node“: Neben der Datei NODE ginge das auf macOS nicht, dort zählt Großschreibung nicht
const from = await node(); if (from) { const b = readFileSync(join(from.dir, 'bin', 'node')); if (!linuxX64(b)) throw new Error('Dieses Node ist nicht für Linux x64.'); mkdirSync(join(work, 'laufzeit')); writeFileSync(join(work, 'laufzeit', 'node'), b); writeFileSync(join(work, 'laufzeit', 'LICENSE'), readFileSync(join(from.dir, 'LICENSE'))); writeFileSync(join(work, 'NODE'), `${from.version}\n`); }
const sums = () => files(work).filter((f) => f !== 'PRUEFSUMMEN').map((f) => `${sha(readFileSync(join(work, f)))}  ./${f}\n`).join(''), content = contentSum(sums());
const t = new Date(), two = (n) => String(n).padStart(2, '0'), build = `${t.getFullYear()}${two(t.getMonth() + 1)}${two(t.getDate())}-${two(t.getHours())}${two(t.getMinutes())}-${content.slice(0, 8)}`; writeFileSync(join(work, 'VERSION'), `${build}\n`); writeFileSync(join(work, 'PRUEFSUMMEN'), sums());
const name = `eclipse-${build}`, file = join(out, `${name}.tar.gz`), run755 = new Set(['deploy/eclipse', 'deploy/einrichten.sh', 'deploy/start', 'laufzeit/node']);
const packed = gzipSync(tar(files(work).map((f) => ({ path: `${name}/${f}`, body: readFileSync(join(work, f)), mode: run755.has(f) ? 0o755 : 0o644 })), t.getTime()), { level: 9 }); writeFileSync(`${file}.neu`, packed); renameSync(`${file}.neu`, file); rmSync(stage, { recursive: true, force: true });
console.log(`${file}\n${(packed.length / 1e6).toFixed(1)} MB  sha256 ${sha(packed)}\nInhaltssumme ${content}`);
