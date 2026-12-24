import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import { sender, Window } from '../server/auth/throttle';
import { cleanBase, readConfig } from '../server/config';
import { refuse } from '../server/http';
import { locate } from '../server/route';
import { ORIGIN, PASSWORD, browser, cleanup, raw, serve } from './server.kit';
afterEach(cleanup);
const join = async (s: { url: string }, name = 'Mira', o = {}) => { const b = browser(s.url, o), r = await b.json('POST', 'api/register', { name, password: PASSWORD }); expect(r.status).toBe(201); return { b, code: r.body.recoveryCode as string, id: r.body.account.id as string }; };

describe('Einstellungen und Wege', () => {
  it('nimmt den Unterpfad in jeder Schreibweise und weist Unsinn ab', () => {
    expect(['/Eclipse', 'Eclipse/', '/Eclipse/', '', '/', undefined, '/a/b'].map(cleanBase)).toEqual(['/Eclipse/', '/Eclipse/', '/Eclipse/', '/', '/', '/', '/a/b/']); for (const x of ['/../x', '/a b', '/<x>']) expect(() => cleanBase(x)).toThrow();
    expect(() => readConfig({}, '/x')).toThrow(/ECLIPSE_ORIGIN/); expect(() => readConfig({ ECLIPSE_ORIGIN: 'http://spiel.example.org' }, '/x')).toThrow(/https/); expect(() => readConfig({ ECLIPSE_ORIGIN: ORIGIN, ECLIPSE_PORT: 'abc' }, '/x')).toThrow(/ECLIPSE_PORT/);
    const c = readConfig({ ECLIPSE_ORIGIN: `${ORIGIN}/, https://www.spiel.example.org`, ECLIPSE_BASE: '/Eclipse' }, '/x'); expect(c).toMatchObject({ port: 8790, base: '/Eclipse/', origins: [ORIGIN, 'https://www.spiel.example.org'], cookie: '__Secure-rogue-duo-eclipse', secure: true }); expect(readConfig({ ECLIPSE_ORIGIN: ORIGIN }, '/x').cookie).toBe('__Host-rogue-duo-eclipse');
  });
  it('ordnet Pfade zu, ob der Webserver den Unterpfad mitgibt oder abschneidet', () => {
    const at = (u: string) => { const p = locate(u, '/Eclipse/'); return p.kind === 'path' ? p.path : p.kind === 'redirect' ? `→${p.to}` : '!'; };
    expect(['/Eclipse/', '/', '/Eclipse/api/save?rev=1', '/api/save', '/Eclipse/assets/a.js'].map(at)).toEqual(['', '', 'api/save', 'api/save', 'assets/a.js']); expect(['/Eclipse', '/eclipse', '/eclipse/', '/ECLIPSE/?koop=ABC234', '/Eclipse?koop=ABC234', '/eclipse//böse.example'].map(at)).toEqual(['→/Eclipse/', '→/Eclipse/', '→/Eclipse/', '→/Eclipse/?koop=ABC234', '→/Eclipse/?koop=ABC234', '→/Eclipse//b%C3%B6se.example']);
    for (const u of ['/Eclipse/../x', '/%2e%2e/x', '/Eclipse/%2e%2e%2fx', '/a\\b', '/%00', '/%zz', 'x']) expect(at(u)).toBe('!');
  });
  it('fasst einen IPv6-Anschluss zusammen', () => { expect(sender('2001:db8:1:2:3:4:5:6')).toBe(sender('2001:db8:1:2:ffff::1')); expect(sender('2001:db8::1')).toBe('2001:db8:0:0::/64'); expect(sender('::ffff:1.2.3.4')).toBe('1.2.3.4'); expect(sender('::1')).toBe('0:0:0:0::/64'); });
  it('lässt am Rand des Zeitfensters nicht das Doppelte durch', () => { let t = 0; const w = new Window(10, 1000, () => t); t = 900; for (let i = 0; i < 10; i++) w.hit('a'); expect(w.wait('a')).toBeGreaterThan(0); t = 1950; expect(w.wait('a')).toBe(0); for (let i = 0; i < 10; i++) w.hit('a'); t = 2100; expect(w.wait('a')).toBeGreaterThan(0); });
});

describe('Konten', () => {
  it('registriert, meldet an, ab und erkennt das Gerät', async () => {
    const s = await serve(), { b, code, id } = await join(s, 'Märie_1', { agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }); expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{5}-){3}[0-9A-HJKMNP-TV-Z]{5}$/); expect((await b.json('GET', 'api/account')).body).toMatchObject({ id, name: 'Märie_1', saveRev: 0, save: null });
    for (const n of ['MÄRIE_1', 'märie_1']) expect((await browser(s.url).json('POST', 'api/register', { name: n, password: PASSWORD })).body.error).toBe('name_taken'); const c = browser(s.url), l = await c.json('POST', 'api/login', { name: ' mÄrie_1 ', password: PASSWORD }); expect(l.status).toBe(200); expect(l.body.recoveryCode).toBeUndefined();
    expect((await b.json('GET', 'api/devices')).body.map((d: any) => [d.label, d.current])).toEqual(expect.arrayContaining([['iPhone, Safari', true]])); expect((await b.json('POST', 'api/logout-all')).body).toEqual({ ended: 1 }); expect((await c.json('GET', 'api/account')).status).toBe(401); expect(s.ended).toHaveLength(1);
    expect((await b.json('POST', 'api/logout')).status).toBe(204); expect(b.cookie).toBe(''); expect((await b.json('GET', 'api/account')).body.error).toBe('unauthorized');
  });
  it('setzt das Cookie nur für den Unterpfad und schreibt nichts Geheimes nieder', async () => {
    const s = await serve(), b = browser(s.url), r = await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD }), c = r.headers.get('set-cookie')!, token = b.cookie.split('=')[1]!; expect(c).toMatch(/^__Secure-rogue-duo-eclipse=[\w-]{43}; Path=\/Eclipse\/; Max-Age=7776000; HttpOnly; SameSite=Strict; Secure$/);
    await browser(s.url).json('POST', 'api/login', { name: PASSWORD, password: 'falsches-wort' }); await browser(s.url).json('POST', 'api/login', { name: 'Mira', password: 'falsches-wort' }); await b.json('POST', 'api/recover', { name: 'Mira', code: 'ABCDE-ABCDE-ABCDE-ABCDE', password: 'neues-wort-hier' }); await s.stop();
    const log = readFileSync(s.at.log, 'utf8'), db = readFileSync(s.at.db); for (const x of [PASSWORD, 'falsches-wort', 'neues-wort-hier', token, r.body.recoveryCode, r.body.recoveryCode.replaceAll('-', '')]) { expect(log).not.toContain(x); expect(db.includes(x)).toBe(false); } expect(log).not.toContain('Mira'); expect(log).toContain('was=POST login');
  });
  it('antwortet auf falschen Namen und falsches Passwort gleich, auch gleich langsam', async () => {
    const s = await serve(); await join(s); const time = async (name: string) => { const out: number[] = []; let last: any; for (let i = 0; i < 4; i++) { const t = performance.now(); last = await browser(s.url).json('POST', 'api/login', { name, password: 'falsch-falsch' }); out.push(performance.now() - t); } return { ms: Math.min(...out), last }; };
    const a = await time('Mira'), b = await time('Niemand'); expect([a.last.status, a.last.body]).toEqual([b.last.status, b.last.body]); expect(a.last.status).toBe(401); expect(b.ms).toBeGreaterThan(a.ms * 0.5); expect(b.ms).toBeLessThan(a.ms * 2);
  });
  it('lehnt unbrauchbare Namen und Passwörter ab', async () => {
    const s = await serve(), b = browser(s.url), reg = async (name: unknown, password: unknown) => (await b.json('POST', 'api/register', { name, password })).body.error; for (const n of ['ab', '1mira', 'mi ra', 'x'.repeat(17), 'Мира', '', null, { a: 1 }, 'mira<b>']) expect(await reg(n, PASSWORD)).toBe('name_invalid');
    for (const p of ['kurz', 'x'.repeat(129), 'Passwort123', 'aaaaaaaaaa', 'miramira', 12345678, null]) expect(await reg('miramira', p)).toBe('password_weak'); for (const body of ['[]', 'null', '{', '"x"']) expect((await b.json('POST', 'api/register', body, { 'content-type': 'application/json' })).status).toBe(400); expect((await b.json('POST', 'api/login', '{}', { 'content-type': 'text/plain' })).body.error).toBe('invalid_request');
  });
  it('drosselt je Name und Adresse, auch bei gleichzeitigen Versuchen und unbekannten Namen', async () => {
    const s = await serve(); await join(s); const attempt = (name: string, ip: string, password = 'falsch-falsch') => browser(s.url, { ip }).json('POST', 'api/login', { name, password });
    // Gleichzeitig vom selben Anschluss: gezählt wird vor der langen Berechnung, also kommen nie mehr als fünf durch
    const many = await Promise.all(Array.from({ length: 12 }, () => attempt('Mira', '10.1.0.1'))); expect(many.filter((r) => r.status === 401).length).toBeLessThanOrEqual(5); expect(many.every((r) => [401, 429, 503].includes(r.status))).toBe(true); while ((await attempt('Mira', '10.1.0.1')).status !== 429); const r = await attempt('Mira', '10.1.0.1', PASSWORD); expect(r.status).toBe(429); expect(r.body.retryAfter).toBeGreaterThan(20); expect(Number(r.headers.get('retry-after'))).toBe(r.body.retryAfter);
    const ghosts = []; for (let i = 0; i < 6; i++) ghosts.push(await attempt('Niemand', '10.2.0.1')); expect(ghosts.map((x) => x.status)).toEqual([401, 401, 401, 401, 401, 429]);
    s.clock.ahead = 31_000; expect((await attempt('Mira', '10.1.0.1')).status).toBe(401); expect((await attempt('Mira', '10.1.0.1', PASSWORD)).body.retryAfter).toBeGreaterThan(50); s.clock.ahead = 92_000; expect((await attempt('Mira', '10.1.0.1', PASSWORD)).status).toBe(200);
    s.clock.ahead = 4 * 36e5; let blocked = 0; for (let i = 0; i < 22; i++) if ((await attempt(`Geist${i}`, '10.3.0.1')).status === 429) blocked++; expect(blocked).toBe(2); expect((await attempt('Mira', '10.3.0.2', PASSWORD)).status).toBe(200);
  });
  it('glaubt einer erfundenen Adresse nicht', async () => {
    const s = await serve({ perMinute: 3 }), ask = (xff: string) => raw(s.port, '/Eclipse/api/status', { headers: { 'x-forwarded-for': xff } }); expect([(await ask('1.1.1.1, 9.9.9.9')).status, (await ask('2.2.2.2, 9.9.9.9')).status, (await ask('3.3.3.3, 9.9.9.9')).status, (await ask('4.4.4.4, 9.9.9.9')).status]).toEqual([200, 200, 200, 429]); expect((await ask('9.9.9.9, 5.5.5.5')).status).toBe(200);
  });
  it('begrenzt Registrierungen und schließt sie auf Wunsch', async () => {
    const s = await serve(); for (let i = 0; i < 5; i++) await join(s, `Neu${i}`, { ip: '10.9.9.9' }); expect((await browser(s.url, { ip: '10.9.9.9' }).json('POST', 'api/register', { name: 'Neu6', password: PASSWORD })).status).toBe(429); const z = await serve({ registration: 'closed' }); expect((await browser(z.url).json('POST', 'api/register', { name: 'Mira', password: PASSWORD })).body.error).toBe('registration_closed'); expect((await browser(z.url).json('GET', 'api/status')).body.registration).toBe(false);
  });
  it('ändert das Passwort und beendet die anderen Geräte', async () => {
    const s = await serve(), { b } = await join(s), c = browser(s.url); await c.json('POST', 'api/login', { name: 'Mira', password: PASSWORD }); expect((await b.json('POST', 'api/password', { current: 'falsch-falsch', next: 'ein-neues-wort' })).body.error).toBe('wrong_credentials'); expect((await b.json('POST', 'api/password', { current: PASSWORD, next: 'kurz' })).body.error).toBe('password_weak');
    expect((await b.json('POST', 'api/password', { current: PASSWORD, next: 'ein-neues-wort' })).status).toBe(204); expect([(await b.json('GET', 'api/account')).status, (await c.json('GET', 'api/account')).status]).toEqual([200, 401]); expect((await c.json('POST', 'api/login', { name: 'Mira', password: PASSWORD })).status).toBe(401); expect((await c.json('POST', 'api/login', { name: 'Mira', password: 'ein-neues-wort' })).status).toBe(200);
  });
  it('löst den Wiederherstellungscode genau einmal ein', async () => {
    const s = await serve(), { b, code } = await join(s), c = browser(s.url), wrong = await c.json('POST', 'api/recover', { name: 'Mira', code: '00000-00000-00000-00000', password: 'ein-neues-wort' }), ghost = await c.json('POST', 'api/recover', { name: 'Niemand', code, password: 'ein-neues-wort' }); expect(wrong.body).toEqual(ghost.body); expect(wrong.status).toBe(401);
    const loose = ` ${code.toLowerCase().replaceAll('-', ' ').replaceAll('0', 'o').replaceAll('1', 'l')} `, both = await Promise.all([c, browser(s.url)].map((x) => x.json('POST', 'api/recover', { name: 'mira', code: loose, password: 'ein-neues-wort' }))); expect(both.map((r) => r.status).sort()).toEqual([200, 401]); const won = both.find((r) => r.status === 200)!; expect(won.body.recoveryCode).not.toBe(code);
    expect((await b.json('GET', 'api/account')).status).toBe(401); expect((await b.json('POST', 'api/login', { name: 'Mira', password: 'ein-neues-wort' })).status).toBe(200); const again = await b.json('POST', 'api/recovery-code', { password: 'ein-neues-wort' }); expect(again.body.recoveryCode).not.toBe(won.body.recoveryCode); expect((await b.json('POST', 'api/recover', { name: 'Mira', code: won.body.recoveryCode, password: 'noch-ein-wort' })).status).toBe(401);
    expect(await s.recoveryCode('MIRA')).toHaveLength(23); await expect(s.recoveryCode('Niemand')).rejects.toThrow();
  });
  it('löscht ein Konto samt allen Ständen', async () => {
    const s = await serve(), { b } = await join(s); expect((await b.json('POST', 'api/delete-account', { password: 'falsch-falsch' })).status).toBe(401); expect((await b.json('POST', 'api/delete-account', { password: PASSWORD })).status).toBe(204); expect((await b.json('GET', 'api/account')).status).toBe(401); await s.stop();
    const d = new DatabaseSync(s.at.db, { readOnly: true }); for (const t of ['accounts', 'sessions', 'saves', 'runs', 'run_results']) expect((d.prepare(`SELECT count(*) n FROM ${t}`).get() as { n: number }).n).toBe(0); d.close();
  });
  it('hält Sitzungen 90 Tage ab letzter Nutzung und höchstens zehn Geräte', async () => {
    const s = await serve(), { b } = await join(s), DAY = 864e5; s.clock.ahead = 80 * DAY; expect((await b.json('GET', 'api/account')).headers.get('set-cookie')).toMatch(/Max-Age=7776000/); s.clock.ahead = 160 * DAY; expect((await b.json('GET', 'api/account')).status).toBe(200); s.clock.ahead = 251 * DAY; expect((await b.json('GET', 'api/account')).status).toBe(401);
    const all = []; for (let i = 0; i < 11; i++) { const c = browser(s.url); await c.json('POST', 'api/login', { name: 'Mira', password: PASSWORD }); s.clock.ahead += 1000; all.push((await c.json('GET', 'api/devices')).body.length); } expect(all.at(-1)).toBe(10);
  });
});

describe('Ursprung, Pfade, Größe', () => {
  it('verlangt den Ursprung bei jedem Schreibzugriff und beim WebSocket', async () => {
    const s = await serve(), { b } = await join(s), ws = (h: Record<string, string>, path = '/Eclipse/api/raum') => raw(s.port, path, { headers: { connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-version': '13', 'sec-websocket-key': randomBytes(16).toString('base64'), ...h } });
    for (const origin of [null, 'https://boese.example', `${ORIGIN}.boese.example`, 'null', 'http://spiel.example.org']) { const x = browser(s.url, { origin }); x.cookie = b.cookie; for (const p of ['logout', 'save/keep', 'delete-account', 'login']) expect((await x.json('POST', `api/${p}`, { password: PASSWORD })).body.error).toBe('bad_origin'); expect((await x.put(0, '{}')).status).toBe(403); expect((await ws({ cookie: b.cookie, ...(origin ? { origin } : {}) })).status).toBe(403); }
    expect((await b.json('GET', 'api/account')).status).toBe(200); expect((await ws({ origin: ORIGIN })).status).toBe(401); expect((await ws({ origin: ORIGIN, cookie: '__Secure-rogue-duo-eclipse=' + 'x'.repeat(43) })).status).toBe(401); expect((await ws({ origin: ORIGIN, cookie: b.cookie }, '/Eclipse/api/anders')).status).toBe(404); expect(s.joined).toHaveLength(0);
    expect((await ws({ origin: ORIGIN, cookie: b.cookie })).status).toBe(101); expect((await ws({ origin: ORIGIN, cookie: `fremd=1; ${b.cookie}` }, '/api/raum')).status).toBe(101); expect(s.joined.map((j) => j.name)).toEqual(['Mira', 'Mira']);
    const h = (await b.fetch(`${s.url}api/status`)).headers; expect(h.get('access-control-allow-origin')).toBeNull();
  });
  it('gibt keine Datei außerhalb der Seite heraus', async () => {
    const s = await serve(); for (const p of ['/Eclipse/../daten/spiel.db', '/Eclipse/%2e%2e/daten/spiel.db', '/Eclipse/..%2fdaten%2fspiel.db', '/Eclipse/assets/../../daten/spiel.db', '/Eclipse/assets/..%5c..%5cdaten', '/Eclipse/%00', '//etc/passwd', '/Eclipse//etc/passwd', '/Eclipse/.env', '/Eclipse/assets', '/Eclipse/assets/', '/Eclipse/lied.mp3/']) expect([400, 404]).toContain((await raw(s.port, p)).status);
    expect((await raw(s.port, '/Eclipse/', { method: 'POST' })).status).toBe(405); expect((await raw(s.port, '/Eclipse/api/gibtsnicht')).body).toContain('not_found'); expect((await raw(s.port, '/Eclipse/api/__proto__')).status).toBe(404);
  });
  it('bricht riesige Anfragen ab', async () => {
    const s = await serve(), { b } = await join(s); expect((await b.json('POST', 'api/login', JSON.stringify({ name: 'x'.repeat(20_000), password: 'y' }), { 'content-type': 'application/json' })).status).toBe(413);
    const { gzipSync } = await import('node:zlib'), bomb = gzipSync(Buffer.alloc(80_000_000)), before = process.memoryUsage().rss; expect(bomb.length).toBeLessThan(100_000); expect((await b.put(0, bomb, { 'content-encoding': 'gzip' })).body.error).toBe('save_too_large'); expect(process.memoryUsage().rss - before).toBeLessThan(60e6);
    expect((await b.put(0, 'x'.repeat(1_100_000)).catch(() => ({ status: 413 }))).status).toBe(413); expect((await b.put(0, 'kein gzip', { 'content-encoding': 'gzip' })).body.error).toBe('save_invalid'); expect((await raw(s.port, '/Eclipse/', { headers: { x: 'y'.repeat(20_000) } })).status).toBe(431); expect((await b.json('GET', 'api/account')).status).toBe(200);
  });
});

describe('Spielseite', () => {
  it('fragt die Startseite immer nach und lässt benannte Dateien liegen', async () => {
    const s = await serve(), get = (p: string, headers: Record<string, string> = {}) => raw(s.port, `/Eclipse/${p}`, { headers }), a = await get(''); expect(a.headers).toMatchObject({ 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }); expect(a.headers['content-security-policy']).toContain("frame-ancestors 'none'"); expect(a.headers['content-security-policy']).toContain('wss://spiel.example.org');
    expect((await get('', { 'if-none-match': a.headers.etag })).status).toBe(304); const j = await get('assets/index-aaaaaaaa.js', { 'accept-encoding': 'gzip, br' }); expect(j.headers).toMatchObject({ 'cache-control': 'public, max-age=31536000, immutable', 'content-encoding': 'br', vary: 'Accept-Encoding' }); expect((await get('assets/index-aaaaaaaa.js', { 'accept-encoding': 'gzip, br;q=0' })).headers['content-encoding']).toBe('gzip'); expect((await get('assets/index-aaaaaaaa.js')).headers['content-encoding']).toBeUndefined();
    expect((await get('assets/index-neu00000.js')).headers['cache-control']).toBe('no-store'); expect((await get('api/status')).headers['cache-control']).toBe('no-store'); expect(JSON.parse((await get('api/status')).body)).toMatchObject({ ok: true, build: 'index-aaaaaaaa.js', protocol: 4 });
  });
  it('trennt ungenutzte Leitungen wortlos', () => {
    // Chromium las ein „400“ auf einer Vorratsleitung als Antwort auf seinen nächsten Klang
    const say = (code: string, bytesRead: number) => { const s = Object.assign(new PassThrough(), { bytesRead }); refuse(Object.assign(new Error(), { code }), s); return s.destroyed ? null : String(s.read() ?? '').split('\r\n')[0]; };
    expect(say('ERR_HTTP_REQUEST_TIMEOUT', 0)).toBeNull(); expect(say('ERR_HTTP_REQUEST_TIMEOUT', 9)).toBe('HTTP/1.1 408 Request Timeout'); expect(say('HPE_INVALID_METHOD', 9)).toBe('HTTP/1.1 400 Bad Request'); expect(say('HPE_HEADER_OVERFLOW', 9)).toContain('431');
  });
  it('beherrscht Teilabrufe', async () => {
    const s = await serve(), get = (range: string) => raw(s.port, '/Eclipse/lied.mp3', { headers: { range } }); expect(await get('bytes=0-1')).toMatchObject({ status: 206, headers: { 'content-range': 'bytes 0-1/1000', 'content-length': '2' } }); expect((await get('bytes=-5')).headers['content-range']).toBe('bytes 995-999/1000'); expect((await get('bytes=990-')).headers['content-length']).toBe('10'); expect((await get('bytes=2000-')).status).toBe(416); expect((await get('bytes=5-2')).status).toBe(416); expect((await get('unsinn')).status).toBe(200);
    // Fortsetzen: nur mit genau der Kennung der ungepackten Datei, sonst die ganze Datei
    const js = (h: Record<string, string>) => raw(s.port, '/Eclipse/assets/index-aaaaaaaa.js', { headers: { 'accept-encoding': 'br', ...h } }), packed = (await js({})).headers.etag, plain = (await js({ range: 'bytes=0-1' })).headers.etag; expect(packed).not.toBe(plain); expect((await js({ range: 'bytes=5-9', 'if-range': plain })).status).toBe(206); for (const t of [packed, `W/${plain}`, '"alt"']) expect((await js({ range: 'bytes=5-9', 'if-range': t })).status, t).toBe(200);
  });
  it('behält die Dateien der vorigen Fassung für offene Seiten', async () => {
    const { site, folder } = await import('./server.kit'), old = site(folder(), 'altalt11'); writeFileSync(`${old}/ruf.mp3`, 'alt'); writeFileSync(`${old}/lied.mp3`, 'alt'); const s = await serve({ oldWeb: [old, '/gibt/es/nicht'] }); expect((await raw(s.port, '/Eclipse/assets/index-altalt11.js')).status).toBe(200); expect((await raw(s.port, '/Eclipse/')).body).toContain('aaaaaaaa'); expect(readdirSync(old)).toContain('assets');
    expect((await raw(s.port, '/Eclipse/ruf.mp3')).body).toBe('alt'); expect((await raw(s.port, '/Eclipse/lied.mp3')).body).toHaveLength(1000); // Entfallenes bleibt, Gleichnamiges ist neu
  });
});
