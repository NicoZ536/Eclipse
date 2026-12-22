// Baut das fertige Paket für den Server: Spielseite, Dienst, Skripte, geprüftes Node. Auf dem Server wird nichts gebaut und nichts nachgeladen.
//   npm run paket [-- --ohne-node] [-- --node <entpackter Node-Ordner>] [-- --ziel paket]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

/** Node 26 LTS, mitgeliefert, damit eine Aktualisierung des Systems den Dienst nicht unter ihm austauscht. Summe aus SHASUMS256.txt der Veröffentlichung. */
const NODE = { version: 'v26.15.1', arch: 'linux-x64', sha256: '1866b4e5a0116e006cdffd40c32980429760613406df18fa5e8900efd0a662cd' };
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), args = process.argv.slice(2), arg = (k) => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const out = resolve(root, arg('--ziel') ?? 'paket'), stage = join(out, '.bau'), work = join(stage, 'inhalt'), sha = (b) => createHash('sha256').update(b).digest('hex');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const run = (cmd, a) => execFileSync(cmd, a, { cwd: root, stdio: 'inherit' });

async function node() {
  if (args.includes('--ohne-node')) return null; const given = arg('--node'); if (given) return resolve(given);
  const name = `node-${NODE.version}-${NODE.arch}`, cache = join(root, 'node_modules', '.cache', 'eclipse-node'), dir = join(cache, name); if (existsSync(join(dir, 'bin', 'node'))) return dir;
  console.log(`Lade ${name} …`); const r = await fetch(`https://nodejs.org/dist/${NODE.version}/${name}.tar.gz`); if (!r.ok) throw new Error(`Node: ${r.status}`); const b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== NODE.sha256) throw new Error('Node: Prüfsumme stimmt nicht.');
  mkdirSync(cache, { recursive: true }); writeFileSync(join(cache, 'node.tgz'), b); execFileSync('tar', ['xzf', join(cache, 'node.tgz'), '-C', cache, `${name}/bin/node`, `${name}/LICENSE`]); rmSync(join(cache, 'node.tgz')); return dir;
}

if (!args.includes('--ohne-bau')) { run('npx', ['vite', 'build']); run('npx', ['vite', 'build', '-c', 'vite.server.config.ts']); }
rmSync(stage, { recursive: true, force: true }); mkdirSync(work, { recursive: true });
cpSync(join(root, 'dist'), join(work, 'web'), { recursive: true }); cpSync(join(root, 'dist-server'), join(work, 'server'), { recursive: true }); mkdirSync(join(work, 'deploy'));
for (const f of ['eclipse', 'einrichten.sh', 'gemeinsam.sh', 'start', 'eclipse.service', 'webserver']) cpSync(join(root, 'server/deploy', f), join(work, 'deploy', f), { recursive: true });
// Vorab gepackt, damit der Dienst im Betrieb keine Rechenzeit dafür braucht
for (const f of walk(join(work, 'web'))) if (/\.(js|css|html|svg|json|webmanifest|wasm|txt)$/.test(f)) { const b = readFileSync(f); if (b.length < 1024) continue; const br = brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 10, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }), gz = gzipSync(b, { level: 9 }); if (br.length < b.length * 0.95) { writeFileSync(`${f}.br`, br); writeFileSync(`${f}.gz`, gz); } }
const from = await node(); if (from) { const v = execFileSync(join(from, 'bin', 'node'), ['--version']).toString().trim(); mkdirSync(join(work, 'node')); copyFileSync(join(from, 'bin', 'node'), join(work, 'node', 'node')); copyFileSync(join(from, 'LICENSE'), join(work, 'node', 'LICENSE')); chmodSync(join(work, 'node', 'node'), 0o755); writeFileSync(join(work, 'NODE'), `${v}\n`); }
const list = () => walk(work).map((f) => relative(work, f)).filter((f) => f !== 'PRUEFSUMMEN').sort(), sums = () => list().map((f) => `${sha(readFileSync(join(work, f)))}  ./${f}\n`).join('');
const t = new Date(), two = (n) => String(n).padStart(2, '0'), build = `${t.getFullYear()}${two(t.getMonth() + 1)}${two(t.getDate())}-${two(t.getHours())}${two(t.getMinutes())}-${sha(sums()).slice(0, 8)}`; writeFileSync(join(work, 'VERSION'), `${build}\n`); writeFileSync(join(work, 'PRUEFSUMMEN'), sums());
const name = `eclipse-${build}`, file = join(out, `${name}.tar.gz`); renameSync(work, join(stage, name)); execFileSync('tar', ['czf', file, '-C', stage, name]); rmSync(stage, { recursive: true, force: true }); console.log(`${file}\n${(readFileSync(file).length / 1e6).toFixed(1)} MB  sha256 ${sha(readFileSync(file))}`);
