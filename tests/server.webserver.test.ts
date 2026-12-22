import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { request } from 'node:https';
import { connect } from 'node:http2';
import type { AddressInfo } from 'node:net';
import { join, resolve } from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';
import { PASSWORD, cleanup, envelope, folder, profile, serve } from './server.kit';

// Die Webserver-Vorlagen gegen ein echtes Apache. Läuft nur, wo eines liegt: APACHE_ROOT=<Ordner mit usr/sbin/apache2> oder ein eingerichtetes System.
const ROOT = process.env.APACHE_ROOT ?? '/', bin = join(ROOT, 'usr/sbin/apache2'), modules = join(ROOT, 'usr/lib/apache2/modules'); let apache: ChildProcess, dir: string, ports: { vhost: number; dir: number }, s: Awaited<ReturnType<typeof serve>>, live = true;
const free = async () => { const x = createServer().listen(0, '127.0.0.1'); await new Promise((r) => x.once('listening', r)); const p = (x.address() as AddressInfo).port; await new Promise((r) => x.close(r)); return p; };
const ask = (port: number, path: string, o: { method?: string; headers?: Record<string, string>; body?: string } = {}) => new Promise<{ status: number; headers: Record<string, any>; body: string }>((ok, no) => { const q = request({ host: '127.0.0.1', port, path, method: o.method ?? 'GET', headers: { host: `localhost:${port}`, ...o.headers }, rejectUnauthorized: false }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => ok({ status: r.statusCode!, headers: r.headers, body: b })); }); q.on('error', no); q.end(o.body); });
beforeAll(async () => {
  if (!existsSync(bin)) return; dir = folder(); ports = { vhost: await free(), dir: await free() }; const wss = new WebSocketServer({ noServer: true });
  // Stellvertreter des Raumteils: Echo mit Lebenszeichen, hier jede Sekunde bei 3 s Geduld des Webservers
  s = await serve({ origins: [`https://localhost:${ports.vhost}`, `https://localhost:${ports.dir}`], rooms: { upgrade: (q, k, h, who) => wss.handleUpgrade(q, k, h, (w) => { w.send(`Hallo ${who.name}`); w.on('message', (d, b) => w.send(d, { binary: b })); const t = setInterval(() => { if (live) w.ping(); }, 1000); w.on('close', () => clearInterval(t)); }) } });
  const main = createServer((q, r) => r.end(`Hauptseite ${q.url}`)).listen(0, '127.0.0.1'); await new Promise((r) => main.once('listening', r)); afterAll(() => { main.close(); });
  writeFileSync(join(dir, 'einstellungen.env'), `ECLIPSE_PORT=${s.port}\nECLIPSE_BASE=/Eclipse/\n`); execFileSync('bash', ['-c', `. "${resolve('server/deploy/gemeinsam.sh')}"; ORDNER=$1; mkdir -p "$1/f"; ln -s "${resolve('server/deploy')}" "$1/f/deploy"; webserver_schreiben "$1/f"`, '_', dir]);
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-keyout', join(dir, 'k.pem'), '-out', join(dir, 'c.pem')], { stdio: 'ignore' });
  for (const [f, t] of [['Eclipse', 'htaccess'], ['eclipse', 'htaccess-klein']] as const) { mkdirSync(join(dir, 'www', f), { recursive: true }); writeFileSync(join(dir, 'www', f, '.htaccess'), readFileSync(join(dir, 'webserver', t))); } writeFileSync(join(dir, 'www/index.html'), 'Hauptseite');
  const tls = `SSLEngine on\nSSLCertificateFile ${dir}/c.pem\nSSLCertificateKeyFile ${dir}/k.pem`;
  writeFileSync(join(dir, 'httpd.conf'), `ServerRoot ${dir}\nServerName localhost\nPidFile ${dir}/pid\nErrorLog ${dir}/error.log\nMutex file:${dir}\nTimeout 3\nProxyTimeout 3\nListen 127.0.0.1:${ports.vhost}\nListen 127.0.0.1:${ports.dir}\n${['mpm_event', 'authz_core', 'dir', 'rewrite', 'proxy', 'proxy_http', 'proxy_wstunnel', 'headers', 'ssl', 'socache_shmcb', 'http2'].map((m) => `LoadModule ${m}_module ${modules}/mod_${m}.so`).join('\n')}\nProtocols h2 http/1.1\n<Directory />\nRequire all denied\n</Directory>
<VirtualHost 127.0.0.1:${ports.vhost}>\n${tls}\nRewriteEngine On\nRewriteCond %{HTTP:X-Land} =fern\nRewriteRule ^ - [F]\n${readFileSync(join(dir, 'webserver/vhost.conf'), 'utf8')}\nRewriteRule ^/(.*)$ http://127.0.0.1:${(main.address() as AddressInfo).port}/$1 [P,L]\n</VirtualHost>
<VirtualHost 127.0.0.1:${ports.dir}>\n${tls}\nDocumentRoot ${dir}/www\n<Directory ${dir}/www>\nRequire all granted\nAllowOverride FileInfo\n</Directory>\n</VirtualHost>\n`);
  const env = { ...process.env, LD_LIBRARY_PATH: join(ROOT, 'usr/lib/x86_64-linux-gnu') }; execFileSync(bin, ['-t', '-f', join(dir, 'httpd.conf')], { env, stdio: 'pipe' }); apache = spawn(bin, ['-DFOREGROUND', '-f', join(dir, 'httpd.conf')], { env, stdio: 'ignore' }); for (let i = 0; i < 100; i++) { if (await ask(ports.vhost, '/').then(() => true, () => false)) break; await new Promise((r) => setTimeout(r, 50)); }
}, 60_000);
afterAll(async () => { if (apache) { const end = new Promise((r) => apache.on('exit', r)); apache.kill('SIGTERM'); await end; } await cleanup(); });

describe.skipIf(!existsSync(bin))('Webserver davor', () => {
  for (const kind of ['vhost', 'dir'] as const) it(kind === 'vhost' ? 'vHost-Schnipsel vor einer Sammelregel' : '.htaccess im Unterordner', async () => {
    const port = ports[kind], origin = `https://localhost:${port}`, to = async (p: string) => { const r = await ask(port, p); return [r.status, String(r.headers.location).replace(origin, '')]; };
    expect((await ask(port, '/')).body).toContain('Hauptseite'); const page = await ask(port, '/Eclipse/'); expect([page.status, page.body.includes('<title>Probe'), page.headers['cache-control']]).toEqual([200, true, 'no-cache']); const js = await ask(port, '/Eclipse/assets/index-aaaaaaaa.js', { headers: { 'accept-encoding': 'br' } }); expect([js.status, js.headers['content-encoding'], js.headers['cache-control']]).toEqual([200, 'br', 'public, max-age=31536000, immutable']);
    for (const p of ['/Eclipse', '/eclipse', '/eclipse/']) { let l = `${p}?koop=ABC234`; for (let i = 0; i < 3 && !l.startsWith('/Eclipse/'); i++) { const [st, next] = await to(l); expect([301, 302, 307, 308]).toContain(st); l = next as string; } expect(l).toBe('/Eclipse/?koop=ABC234'); } if (kind === 'vhost') { expect((await to('/Eclipsen'))[0]).toBe(200); for (const p of ['/Eclipse', '/eclipse/', '/ECLIPSE/index.html']) expect((await ask(port, p)).headers.location).toMatch(/^\/Eclipse\//); } // nur der Pfad, kein Name
    if (kind === 'vhost') { expect((await ask(port, '/Eclipse/', { headers: { 'x-land': 'fern' } })).status).toBe(403); expect((await ask(port, '/Eclipsen')).body).toBe('Hauptseite /Eclipsen'); }
    for (const p of ['/Eclipse/../daten/spiel.db', '/Eclipse/%2e%2e/%2e%2e/daten/spiel.db', '/Eclipse/%2e%2e%2fdaten', '/Eclipse/a%5c..%5cb', '/Eclipse/a%0d%0aX:1']) { const r = await ask(port, p); expect(r.body).not.toContain('SQLite'); if (!r.body.startsWith('Hauptseite')) expect([400, 403, 404]).toContain(r.status); }
    // Konto, Cookie, Spielstand, Ursprung
    const post = (p: string, b: object, h = {}) => ask(port, `/Eclipse/api/${p}`, { method: 'POST', headers: { origin, 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }), r = await post('register', { name: `Mira_${kind}`, password: PASSWORD }); expect(r.status).toBe(201); const set = r.headers['set-cookie'][0] as string, cookie = set.split(';')[0]!; expect(set).toContain('Path=/Eclipse/;');
    const put = await ask(port, '/Eclipse/api/save', { method: 'PUT', headers: { origin, cookie, 'if-match': '"0"', 'content-type': 'text/plain' }, body: envelope(profile()) }); expect([put.status, put.body]).toEqual([200, '{"rev":1}']); const got = await ask(port, '/Eclipse/api/save', { headers: { cookie } }); expect(got.headers.etag).toBe('"1"'); expect((await post('logout', {}, { origin: 'https://boese.example', cookie })).status).toBe(403);
    // WebSocket: durch, Ursprung, Lebenszeichen hält die Leitung über die Geduld des Webservers hinaus offen
    const ws = (h: Record<string, string>) => new WebSocket(`wss://127.0.0.1:${port}/Eclipse/api/raum`, { rejectUnauthorized: false, headers: h }), code = (w: WebSocket) => new Promise<number>((ok) => { w.on('unexpected-response', (_q, x) => { ok(x.statusCode!); w.terminate(); }); w.on('open', () => ok(101)); w.on('error', () => {}); }); expect(await code(ws({ origin: 'https://boese.example', cookie }))).toBe(403); expect(await code(ws({ origin }))).toBe(401);
    live = true; const w = ws({ origin, cookie }), seen: string[] = []; w.on('message', (d) => seen.push(d.toString())); let shut = false; w.on('close', () => { shut = true; }); expect(await code(w)).toBe(101); await new Promise((r2) => setTimeout(r2, 7000)); expect(shut).toBe(false); w.send('x'.repeat(100_000)); await new Promise((r2) => setTimeout(r2, 300)); expect(seen.map((x) => x.slice(0, 5))).toEqual(['Hallo', 'xxxxx']); expect(seen[1]).toHaveLength(100_000); live = false; await new Promise((r2) => setTimeout(r2, 5500)); expect(shut).toBe(true);
  }, 40_000);
  it('liefert auch über HTTP/2', async () => { const c = connect(`https://127.0.0.1:${ports.vhost}`, { rejectUnauthorized: false }), q = c.request({ ':path': '/Eclipse/api/status', ':authority': `localhost:${ports.vhost}` }); let b = ''; q.on('data', (d) => { b += d; }); await new Promise((r) => q.on('end', r)); c.close(); expect(JSON.parse(b).ok).toBe(true); });
});
