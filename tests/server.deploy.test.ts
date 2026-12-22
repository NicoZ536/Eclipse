import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, chmodSync, chownSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { build } from 'vite';
import { ORIGIN, PASSWORD, browser, envelope, profile, site } from './server.kit';

// Die Betriebsskripte unter einem gewöhnlichen Nutzer in einem fremd bewohnten Heimverzeichnis. systemctl ist ein Stellvertreter, der die Unit wirklich startet.
const root = process.getuid?.() === 0, uid = root ? 54321 : process.getuid!(), top = realpathSync(mkdtempSync(join(tmpdir(), 'eclipse-betrieb-'))), home = join(top, 'heim'), stub = join(top, 'stub'), own = join(home, 'eclipse'), unit = join(home, '.config/systemd/user/rogue-duo-eclipse.service'), calls = join(top, 'aufrufe'); let port = 0, decoy: ChildProcess;
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => [join(d, e.name), ...(e.isDirectory() ? walk(join(d, e.name)) : [])]);
const own2 = (d: string) => { if (root) for (const f of [d, ...walk(d)]) if (!lstatSync(f).isSymbolicLink()) chownSync(f, uid, uid); };
const script = (name: string, text: string) => { writeFileSync(join(stub, name), text); chmodSync(join(stub, name), 0o755); };
function run(cmd: string, args: string[], o: { env?: Record<string, string>; input?: string } = {}) {
  const env = { PATH: `${stub}:${dirname(process.execPath)}:/usr/bin:/bin`, HOME: home, USER: 'spieler', LANG: 'C.UTF-8', ECLIPSE_WARTEN: '2', ECLIPSE_LEERLAUFEN: '2', ECLIPSE_FRIST: '12', ...o.env }, [c, a] = root ? ['setpriv', ['--reuid', String(uid), '--regid', String(uid), '--clear-groups', cmd, ...args]] : [cmd, args];
  return new Promise<{ code: number | null; out: string }>((ok) => { const p = spawn(c, a, { env, cwd: home, timeout: 90_000 }); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('close', (code) => ok({ code, out })); p.stdin.end(o.input ?? ''); });
}
const eclipse = (...a: string[]) => run(join(own, 'bin/eclipse'), a), url = () => `http://127.0.0.1:${port}/Eclipse/`, status = async () => (await (await fetch(`${url()}api/status`)).json()) as { ok: boolean; build: string };
/** Alles im Heimverzeichnis außer dem eigenen Ordner und der eigenen Unit: Art, Rechte, Zeit, Inhalt */
const others = () => Object.fromEntries(walk(home).filter((f) => f !== own && !f.startsWith(`${own}/`) && f !== unit).map((f) => { const s = lstatSync(f); return [relative(home, f), s.isFile() ? `${s.mode} ${s.mtimeMs} ${createHash('sha1').update(readFileSync(f)).digest('hex')}` : s.isSymbolicLink() ? readlinkSync(f) : `${s.mode}`]; }));
function paket(mark: string, change?: (dir: string) => void): string {
  const d = join(top, 'pakete', `eclipse-${mark}`); mkdirSync(d, { recursive: true }); site(join(d, 'web'), mark); cpSync(join(top, 'bau'), join(d, 'server'), { recursive: true }); cpSync('server/deploy', join(d, 'deploy'), { recursive: true }); change?.(d); writeFileSync(join(d, 'VERSION'), `fassung-${mark}\n`);
  writeFileSync(join(d, 'PRUEFSUMMEN'), walk(d).filter((f) => lstatSync(f).isFile() && !f.endsWith('PRUEFSUMMEN')).map((f) => `${createHash('sha256').update(readFileSync(f)).digest('hex')}  ./${relative(d, f)}\n`).join('')); own2(d); return d;
}
beforeAll(async () => {
  chmodSync(top, 0o755); mkdirSync(stub); await build({ configFile: 'vite.server.config.ts', logLevel: 'error', build: { outDir: join(top, 'bau') } }); port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); }); });
  for (const [f, t] of Object.entries({ '.bashrc': 'alias ll=ls', 'httpdocs/index.html': 'Hauptseite', 'httpdocs/app/.env': 'GEHEIM=1', '.config/systemd/user/anderes.service': '[Service]\nExecStart=/bin/true', 'eclipse-alt/spiel.db': 'fremd', 'daten.db': 'fremd', '.crontab': '* * * * * /bin/true' })) { mkdirSync(dirname(join(home, f)), { recursive: true }); writeFileSync(join(home, f), t); }
  writeFileSync(calls, ''); own2(home); if (root) chownSync(calls, uid, uid); chmodSync(home, 0o711); mkdirSync(join(top, 'zustand')); if (root) chownSync(join(top, 'zustand'), uid, uid);
  // Nur die eigene Unit; alles andere gilt als Fehler. `start` führt ExecStart aus und merkt sich die Prozessnummer.
  script('systemctl', `#!/bin/bash
echo "systemctl $*" >> ${calls}; [ "$1" = --user ] || exit 90; shift; U=${unit}; P=${top}/zustand/pid; q=; for a in "$@"; do case "$a" in --quiet|--now) q="$q $a" ;; *.service) [ "$a" = rogue-duo-eclipse.service ] || exit 91 ;; esac; done
an() { [ -f $P ] && kill -0 "$(cat $P)" 2>/dev/null; }
halt() { if an; then p=$(cat $P); kill -TERM "$p"; for i in $(seq 200); do kill -0 "$p" 2>/dev/null || break; sleep 0.05; done; fi; rm -f $P; }
los() { [ -f "$U" ] || exit 5; c=$(sed -n 's/^ExecStart=//p' "$U"); setsid env -i HOME="$HOME" PATH="$PATH" "$c" >> ${top}/zustand/journal 2>&1 < /dev/null & echo $! > $P; }
case "$1" in show-environment|daemon-reload|reset-failed) ;; enable) [ -f "$U" ] || exit 1; touch ${top}/zustand/an ;; disable) rm -f ${top}/zustand/an; case "$q" in *--now*) halt ;; esac ;; start) an || los ;; stop) halt ;; restart) halt; los ;; is-active) an ;; show) echo MemoryHigh=469762048 ;; *) exit 92 ;; esac
`);
  script('loginctl', '#!/bin/sh\necho no\n'); script('journalctl', '#!/bin/sh\nexit 0\n'); for (const n of ['sudo', 'su', 'crontab', 'pkill', 'killall', 'fuser', 'apachectl', 'npm', 'curl', 'wget']) script(n, `#!/bin/sh\necho "VERBOTEN ${n} $*" >> ${calls}; exit 99\n`);
  const [c, a] = root ? ['setpriv', ['--reuid', String(uid), '--regid', String(uid), '--clear-groups', process.execPath]] : [process.execPath, []]; decoy = spawn(c, [...a, '-e', 'setInterval(()=>{},1e3)'], { stdio: 'ignore', cwd: '/' }); decoy.on('exit', () => { decoy = null as never; });
}, 60_000);
afterAll(() => { const p = join(top, 'zustand/pid'); if (existsSync(p)) try { process.kill(Number(readFileSync(p, 'utf8')), 'SIGKILL'); } catch { /* schon beendet */ } decoy?.kill('SIGKILL'); rmSync(top, { recursive: true, force: true }); });

describe('Betriebsskripte', () => {
  it('richtet ein, aktualisiert, schaltet zurück, stellt her und entfernt, ohne sonst etwas anzufassen', async () => {
    const before = others(), first = paket('eins1111', (d) => { mkdirSync(join(d, 'laufzeit')); cpSync(process.execPath, join(d, 'laufzeit/node')); writeFileSync(join(d, 'laufzeit/LICENSE'), 'x'); writeFileSync(join(d, 'NODE'), `${process.version}\n`); }), setup = (dir: string, ...x: string[]) => run(join(dir, 'deploy/einrichten.sh'), ['--ja', '--port', String(port), '--ursprung', ORIGIN, '--basis', '/Eclipse', ...x]);
    // Abweisungen verändern nichts
    for (const [args, text] of [[['--ordner', home], 'Heimverzeichnis'], [['--ordner', '/tmp/x'], 'Heimverzeichnis'], [['--ordner', join(home, 'eclipse-alt')], 'nicht leer'], [['--ordner', `${home}/a/../b`], 'Ungeeigneter'], [['--port', '80'], 'Port'], [['--ursprung', 'http://spiel.example.org'], 'https'], [['--ursprung', `${ORIGIN}/Eclipse`], 'ohne Unterpfad'], [['--basis', '/a b/'], 'Unterpfad']] as const) { const r = await setup(first, ...args); expect([r.code, r.out.includes(text), r.out]).toEqual([1, true, r.out]); }
    const block = createServer().listen(port, '127.0.0.1'); await new Promise((r) => block.once('listening', r)); expect((await setup(first)).out).toContain('ist belegt'); await new Promise((r) => block.close(r)); writeFileSync(unit, '[Service]\nExecStart=/bin/true\n'); expect((await setup(first)).out).toContain('gehört nicht zu'); expect(readFileSync(unit, 'utf8')).toContain('/bin/true'); rmSync(unit); expect((await run(join(first, 'deploy/einrichten.sh'), [], { input: `${ORIGIN}\n\n${port}\nnein\n` })).out).toContain('Nichts wurde verändert'); expect(existsSync(own)).toBe(false); expect(others()).toEqual(before);
    if (root) expect(spawnSync('bash', [join(first, 'deploy/einrichten.sh')], { encoding: 'utf8' }).stderr).toContain('Nicht als root');

    const r = await setup(first); expect(r.out + (existsSync(join(top, 'zustand/journal')) ? readFileSync(join(top, 'zustand/journal'), 'utf8') : '')).toContain('Der Dienst läuft.'); expect(r.out).toContain('loginctl enable-linger'); expect(r.code).toBe(0); expect((await status()).build).toContain('eins1111'); expect(lstatSync(own).mode & 0o077).toBe(0); expect((await setup(first)).out).toContain('schon eingerichtet'); expect(existsSync(join(top, 'zustand/an'))).toBe(true);
    const line = readFileSync(`/proc/${readFileSync(join(top, 'zustand/pid'), 'utf8').trim()}/cmdline`, 'utf8').split('\0'); expect(line[0]).toBe(join(own, 'node', process.version, 'node')); expect(line).toContain('--permission'); // das mitgelieferte Node, in seinen Grenzen
    const u = readFileSync(unit, 'utf8'); expect(u).not.toMatch(/@[A-Z]+@/); expect(u).toContain('MemoryMax=576M'); expect(u).toContain('OOMScoreAdjust=900'); for (const f of ['htaccess', 'vhost.conf']) { const t = readFileSync(join(own, 'webserver', f), 'utf8'); expect(t).not.toMatch(/@[A-Z]+@/); expect(t).toContain(`127.0.0.1:${port}/Eclipse/`); }
    const b = browser(url()); expect((await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD })).status).toBe(201); await b.put(0, envelope(profile('Mira', 'guardian', 11))); expect((await eclipse('status')).out).toMatch(/fassung-eins1111[\s\S]*Konten +1/); const code = await eclipse('code', 'Mira'); expect(code.out.trim()).toHaveLength(23);

    // Aktualisieren: beschädigt, untauglich, gut, defekt mit Rückschaltung
    const broken = paket('kaputt11'); appendFileSync(join(broken, 'web/index.html'), 'x'); expect((await eclipse('aktualisieren', broken)).out).toContain('Prüfsummen'); const extra = paket('zusatz11'); writeFileSync(join(extra, 'server/mehr.mjs'), ''); expect((await eclipse('aktualisieren', extra)).out).toContain('ohne Prüfsumme'); const unfit = paket('leer1111', (d) => rmSync(join(d, 'web/assets'), { recursive: true })); expect((await eclipse('aktualisieren', unfit)).out).toContain('Probe schlug fehl'); expect((await status()).build).toContain('eins1111');
    const second = paket('zwei2222', (d) => writeFileSync(join(d, 'NODE'), `${process.version}\n`)), tar = join(top, 'zwei.tar.gz'); spawnSync('tar', ['czf', tar, '-C', dirname(second), 'eclipse-zwei2222']); const up = await eclipse('aktualisieren', tar); expect(up.out).toContain('Läuft:       fassung-zwei2222'); expect((await status()).build).toContain('zwei2222'); expect((await b.json('GET', 'api/account')).body.saveRev).toBe(1); expect((await fetch(`${url()}assets/index-eins1111.js`)).status).toBe(200); expect(readdirSync(join(own, 'sicherungen/vor-update')).length).toBeGreaterThan(0); expect(readdirSync(join(own, 'lauf')).sort()).toEqual(['.sperre', 'steuerung.sock']);
    const dead = paket('tot33333', (d) => writeFileSync(join(d, 'server/main.mjs'), 'process.exit(1)')); const d = await eclipse('aktualisieren', dead); expect(d.code).toBe(1); expect(d.out).toContain('Zurückgeschaltet auf fassung-zwei2222'); expect((await status()).build).toContain('zwei2222'); expect(readlinkSync(join(own, 'vorige'))).toBe('fassungen/fassung-eins1111');
    await b.put(1, envelope(profile('Mira', 'guardian', 22))); expect((await eclipse('zurueck', '--ja')).out).toContain('fassung-eins1111'); expect((await status()).build).toContain('eins1111'); expect((await b.json('GET', 'api/account')).body.saveRev).toBe(2); await eclipse('zurueck', '--ja'); expect((await eclipse('aktualisieren', paket('vier4444'))).code).toBe(0); expect(readdirSync(join(own, 'fassungen')).length).toBeLessThanOrEqual(3); expect(readdirSync(join(own, 'node'))).toEqual([process.version]);

    // Einstellungen, Sicherung, Wiederherstellung
    const conf = join(own, 'einstellungen.env'), text = readFileSync(conf, 'utf8'); writeFileSync(conf, text.replace('MEMORY_MAX=576M', 'MEMORY_MAX=viel')); expect((await eclipse('einstellen')).out).toContain('Form 448M'); writeFileSync(conf, text.replace('MEMORY_MAX=576M', 'MEMORY_MAX=600M')); expect((await eclipse('einstellen')).out).toContain('Übernommen'); expect(readFileSync(unit, 'utf8')).toContain('MemoryMax=600M');
    const file = (await eclipse('sichern')).out.trim(); await b.put(2, envelope(profile('Mira', 'guardian', 33))); expect((await eclipse('wiederherstellen', conf)).out).toContain('unbrauchbar'); const back = await eclipse('wiederherstellen', file, '--ja'); expect(back.out).toContain('Eingesetzt'); expect((await b.json('GET', 'api/account')).status).toBe(401); await b.json('POST', 'api/login', { name: 'Mira', password: PASSWORD }); expect((await b.json('GET', 'api/account')).body.saveRev).toBe(2); expect((await b.put(2, envelope(profile('Mira', 'guardian', 44)))).body.rev).toBeGreaterThan(1e9); expect(readdirSync(join(own, 'daten')).some((f) => f.startsWith('vor-wiederherstellung-'))).toBe(true);
    expect((await eclipse('anhalten')).out).toContain('Angehalten'); await expect(status()).rejects.toThrow(); expect((await eclipse('status')).code).toBe(1); expect((await eclipse('starten')).out).toContain('Läuft.'); expect((await eclipse('unsinn')).code).toBe(1);

    // Entfernen
    expect((await eclipse('entfernen')).out).toContain('Nichts verändert'); const mark = join(own, '.rogue-duo-eclipse'), m = readFileSync(mark); rmSync(mark); expect((await eclipse('entfernen', '--alles', '--ja')).out).toContain('Kennmarke fehlt'); writeFileSync(mark, m); if (root) chownSync(mark, uid, uid); expect((await status()).ok).toBe(true);
    expect((await eclipse('entfernen', '--ja')).out).toContain('Entfernt'); expect(readdirSync(own)).toEqual(['sicherungen']); expect(existsSync(unit)).toBe(false); expect(existsSync(join(top, 'zustand/an'))).toBe(false); await expect(status()).rejects.toThrow();
    const again = join(home, 'spiel'); expect((await setup(first, '--ordner', again)).code).toBe(0); expect((await run(join(again, 'bin/eclipse'), ['entfernen', '--alles', '--ja'])).code).toBe(0); expect(existsSync(again)).toBe(false); expect(others()).toEqual(before); expect(decoy?.exitCode).toBeNull();
    const log = readFileSync(calls, 'utf8'); expect(log).not.toContain('VERBOTEN'); for (const l of log.trim().split('\n')) expect(l).toMatch(/^systemctl --user (show-environment|daemon-reload|(enable|start|restart|stop|reset-failed|is-active --quiet|show|disable( --now)?) rogue-duo-eclipse\.service.*)$/);
  }, 240_000);
});
