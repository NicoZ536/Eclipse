/** Veröffentlichen am echten Dienst mit echter Datenbank; die Uhr lässt sich vorstellen. Der Lauf gegen den fertigen Bau: e2e/editor-engine-h2.mjs */
import { afterEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { gzipSync } from 'node:zlib';
import { DEV_NAME } from '../server/auth/dev';
import { LINGER } from '../server/release/store';
import { MIGRATIONS } from '../server/worker/migrations';
import { RELEASE_LIMITS } from '../src/contracts/release';
import { LATEST_NOTE } from '../src/data/patchnotes';
import { markOf } from '../src/pack/release/mark';
import { PASSWORD, type Served, browser, cleanup, envelope, folder, profile, serve, site } from './server.kit';
afterEach(cleanup);

const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0', sha = (b: Uint8Array | string) => createHash('sha256').update(b).digest('hex'), hp = (n: number) => ({ balance: { values: { 'Enemies/lost/hp': n } } });
async function member(s: Served, name: string) { const b = browser(s.url, { agent: PC }); expect((await b.json('POST', 'api/register', { name, password: PASSWORD })).status).toBe(201); return b; }
async function studio(o: Parameters<typeof serve>[0] = {}) {
  const s = await serve(o), b = await member(s, DEV_NAME); await s.helper.devGrant(true); const overview = async () => (await b.json('GET', 'api/dev/release')).body;
  const part = async (bytes: Uint8Array, kind = 'file') => b.json('PUT', `api/dev/release/part?kind=${kind}&sha=${sha(bytes)}&at=0&size=${bytes.length}`, bytes, { 'content-type': 'application/octet-stream' });
  const submit = async (sections: object, name = 'Eins', lines: string[] = [], files: object[] = []): Promise<number> => { const d = new Uint8Array(gzipSync(JSON.stringify({ sections, files }))); expect((await part(d, 'draft')).status).toBe(200); const r = await b.json('POST', 'api/dev/release', { sha: sha(d), name, lines }); expect(r.status, JSON.stringify(r.body)).toBe(200); await expect.poll(async () => (await overview()).list.find((x: { id: number }) => x.id === r.body.id).state, { timeout: 20_000, interval: 50 }).not.toBe('checking'); return r.body.id; };
  const publish = (id: number, more: object = {}) => b.json('POST', 'api/dev/release/publish', { id, password: PASSWORD, ...more }), back = () => b.json('POST', 'api/dev/release/back', { password: PASSWORD }), page = async () => { const t = await (await fetch(s.url)).text(); return { html: t, sum: markOf(t) }; }, say = async () => (await overview()).log.map((l: { what: string }) => l.what) as string[];
  return { s, b, overview, part, submit, publish, back, page, say };
}

describe('Wechsel', () => {
  it('veröffentlichen, die nächste, zurück, zurück auf das gebaute Spiel und wieder vor', async () => {
    const { s, submit, publish, back, page, overview, say } = await studio(), plain = readFileSync(join(s.home, 'web/index.html'), 'utf8'); expect((await page()).html).toBe(plain); const a = await submit(hp(90), 'Eins', ['Erste Zeile']), b = await submit(hp(95), 'Zwei', ['Zweite Zeile']); expect((await page()).html).toBe(plain); // einreichen ändert nichts
    expect((await publish(a)).status).toBe(204); const one = (await page()).sum; expect(one).toMatch(/^[0-9a-f]{16}$/); expect((await publish(b)).status).toBe(204); const two = (await page()).sum; expect(two).not.toBe(one); expect((await overview()).before).toBe(a);
    const notes = JSON.parse(/eclipse-inhalt">([^<]*)</.exec((await page()).html)![1]!); const nr = Math.floor(LATEST_NOTE); expect(notes.notes.map((n: { nr: number }) => n.nr)).toEqual([nr + 0.02, nr + 0.01]); expect(notes.nr).toBe(nr + 0.02);
    expect((await back()).status).toBe(204); expect((await page()).sum).toBe(one); expect((await back()).status).toBe(204); expect((await page()).html).toBe(plain); expect((await back()).status).toBe(409); expect((await publish(b)).status).toBe(204); expect((await page()).sum).toBe(two); expect((await publish(b)).status).toBe(409);
    expect((await say()).filter((w) => /veröff|zurück/.test(w)).reverse()).toEqual(['veröffentlicht', 'veröffentlicht', 'zurückgenommen', 'zurückgenommen', 'veröffentlicht']); const kept = readdirSync(join(s.home, 'sicherungen/vor-inhalt')).length; expect(kept).toBeGreaterThan(0); expect(kept).toBeLessThanOrEqual(3); // die letzten drei; je Sekunde höchstens eine
  });
  it('gleicher Inhalt ergibt dieselbe Fassung, ein Neustart ändert nichts', async () => {
    const { s, submit, publish, page } = await studio(); const id = await submit(hp(90)); await publish(id); const { sum } = await page(); await s.stop(); const again = await serve({ home: s.home, web: join(s.home, 'web') }); expect(markOf(await (await fetch(again.url)).text())).toBe(sum);
  });
  it('Helfer und Hallen bekommen nur die Regeln, der Entwickler weiterhin alles', async () => { // Aussehen wiegt mit Bildern bis zu 8 MB je Fassung und Faden
    const { s, b, submit, publish, page } = await studio(), id = await submit({ ...hp(90), materials: { style: { '*': { sat: 0.9 } }, edits: {}, own: {}, swaps: {}, images: {} } }); await publish(id); expect(await s.helper.relSections((await page()).sum)).toEqual(hp(90)); expect(await s.helper.relSections('0'.repeat(16))).toBeNull();
    expect(Object.keys((await b.json('GET', `api/dev/release/content?id=${id}`)).body.sections).sort()).toEqual(['balance', 'materials']);
  });
  it('ohne Sicherung kein Wechsel', async () => {
    const { s, submit, publish, page, say } = await studio(), id = await submit(hp(90)); rmSync(join(s.home, 'sicherungen'), { recursive: true, force: true }); writeFileSync(join(s.home, 'sicherungen'), 'im Weg'); const r = await publish(id); expect(r.status).toBe(503); expect(r.body.message).toMatch(/Ohne Sicherung kein Wechsel/); expect((await page()).sum).toBe(''); expect(await say()).toContain('gescheitert'); rmSync(join(s.home, 'sicherungen'));
  });
  it('eine abgelöste Fassung bleibt für offene Seiten noch Stunden abrufbar, dann nicht mehr', async () => {
    const { s, submit, publish, page } = await studio(); await publish(await submit(hp(90))); const old = (await page()).sum; await publish(await submit(hp(95))); const get = () => fetch(`${s.url}fassung/${old}.json`).then((r) => r.status); expect(await get()).toBe(200); s.clock.ahead = LINGER + 60_000; expect(await get()).toBe(404);
  });
});
describe('Passwort und Zutritt', () => {
  it('Veröffentlichen, Zurücknehmen und Planen verlangen es, die Fehlversuche sind gezählt', async () => {
    const { s, b, submit, publish, page } = await studio(), id = await submit(hp(90)); expect((await b.json('POST', 'api/dev/release/publish', { id })).status).toBeGreaterThanOrEqual(400); expect((await page()).sum).toBe(''); await publish(id); const live = (await page()).sum;
    const codes: number[] = []; for (let i = 0; i < 6; i++) codes.push((await b.json('POST', 'api/dev/release/back', { password: `falsch-${i}-falsch` })).status); expect(codes.slice(0, 4)).toEqual([401, 401, 401, 401]); expect(codes.at(-1)).toBe(429); expect((await page()).sum).toBe(live); s.clock.ahead += 3600_000; expect((await b.json('POST', 'api/dev/release/back', { password: PASSWORD })).status).toBe(204);
  });
  it('wer die Rolle nicht hat, sieht nur 404', async () => { const { s, submit } = await studio(), id = await submit(hp(90)), m = await member(s, 'Mira'), g = browser(s.url, { agent: PC }); for (const c of [m, g]) for (const [k, p, d] of [['GET', 'api/dev/release'], ['GET', `api/dev/release/content?id=${id}`], ['POST', 'api/dev/release/publish', { id, password: PASSWORD }], ['POST', 'api/dev/release/probe', { id }], ['DELETE', `api/dev/release?id=${id}`]] as const) expect((await c.json(k, p, d)).status, p).toBe(404); });
});
describe('Ablage', () => {
  const png = Buffer.alloc(80); png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]); png.write('IHDR', 12); png.writeUInt32BE(2, 16); png.writeUInt32BE(2, 20);
  const pics = { assets: { files: { bildchen: { name: 'Bild', kind: 'image', mime: 'image/png', ext: 'png', bytes: 80, parts: ['bildchen'], info: {} } }, swaps: { 'public/favicon.svg': 'asset:bildchen' } } }, ref = [{ id: 'bildchen', name: 'Bild', sha: sha(png) }];
  it('Dateien nach Prüfsumme: einmal hochgeladen, öffentlich erst mit der Fassung, mit sicheren Kopfzeilen', async () => {
    const { s, b, part, submit, publish } = await studio(), miss = async () => (await b.json('POST', 'api/dev/release/missing', { shas: [sha(png)] })).body; expect(JSON.stringify(await miss())).toContain(sha(png)); expect((await part(png)).status).toBe(200); expect(JSON.stringify(await miss())).not.toContain(sha(png)); const url = `${s.url}fassung/${sha(png)}.png`, id = await submit(pics, 'Bild', [], ref); expect((await fetch(url)).status).toBe(404); await publish(id);
    const r = await fetch(url); expect(r.status).toBe(200); expect(r.headers.get('content-type')).toBe('image/png'); expect(r.headers.get('cache-control')).toMatch(/immutable/); expect(r.headers.get('content-security-policy')).toMatch(/default-src 'none'.*sandbox/); expect(r.headers.get('x-content-type-options')).toBe('nosniff'); expect(Buffer.from(await r.arrayBuffer()).equals(png)).toBe(true); expect((await fetch(`${s.url}fassung/${sha(png)}.svg`)).status).toBe(404);
    expect(existsSync(join(s.home, 'daten/inhalt', sha(png)))).toBe(true); expect(existsSync(join(s.home, 'sicherungen/inhalt', sha(png)))).toBe(true);
  });
  it('mehr Fassungen als erlaubt: die ältesten nie veröffentlichten weichen, die laufende nie', async () => {
    const { s, submit, publish, overview } = await studio(), first = await submit(hp(90)); await publish(first); const db = new DatabaseSync(s.at.db); db.exec(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<${RELEASE_LIMITS.kept + 5}) INSERT INTO releases (name,lines,state,created_at,created_by) SELECT 'alt','[]','bad',1,'x' FROM n`); db.close(); const last = await submit(hp(95)), ids = (await overview()).list.map((r: { id: number }) => r.id); expect(ids).toHaveLength(RELEASE_LIMITS.kept); expect(ids).toContain(first); expect(ids).toContain(last);
  });
  it('laufende, geplante und Testfassung lassen sich nicht löschen', async () => { const { b, submit, publish, overview } = await studio(), a = await submit(hp(90)), c = await submit(hp(95)), d = await submit(hp(96)); await publish(a); await publish(c, { at: Date.now() + 3600_000 }); await b.json('POST', 'api/dev/release/probe', { id: d }); for (const id of [a, c, d]) expect((await b.json('DELETE', `api/dev/release?id=${id}`)).status, String(id)).toBe(400); expect((await b.json('DELETE', 'api/dev/release/plan')).status).toBe(204); expect((await b.json('DELETE', `api/dev/release?id=${c}`)).status).toBe(204); expect((await overview()).list).toHaveLength(2); });
});
describe('Wenn etwas schiefgeht', () => {
  it('dreimal mit Inhalt nicht hochgekommen: Der Dienst schaltet ihn selbst ab', async () => { const { s, submit, publish } = await studio(); await publish(await submit(hp(90))); await s.stop(); const db = new DatabaseSync(s.at.db); db.exec('UPDATE release_state SET starts=3'); db.close(); const n = await serve({ home: s.home, web: join(s.home, 'web') }); expect(markOf(await (await fetch(n.url)).text())).toBe(''); await n.releases.power(true); expect(markOf(await (await fetch(n.url)).text())).not.toBe(''); });
  it('oft und schnell, aber geordnet neu gestartet: Der Inhalt bleibt; frühere Fehlstarts zählen trotzdem weiter', async () => {
    const { s, submit, publish } = await studio(); await publish(await submit(hp(90))); await s.stop(); const count = () => { const db = new DatabaseSync(s.at.db), n = (db.prepare('SELECT starts FROM release_state').get() as { starts: number }).starts; db.close(); return n; }, before = count();
    for (let i = 0; i < 5; i++) { const n = await serve({ home: s.home, web: join(s.home, 'web') }); expect(markOf(await (await fetch(n.url)).text())).not.toBe(''); await n.stop(true); expect(count()).toBe(before); }
    const broken = await serve({ home: s.home, web: join(s.home, 'web') }); await broken.stop(); expect(count()).toBe(before + 1);
  });
  it('anderer Bau des Programms: erst prüfen, dann gilt die Fassung wieder; passt sie nicht mehr, läuft das Spiel ohne sie', async () => {
    const { s, submit, publish } = await studio(), id = await submit(hp(90)); await publish(id); await s.stop(); const db = new DatabaseSync(s.at.db); const next = await serve({ home: s.home, web: site(folder(), 'bbbbbbbb') }), sum = async (x: Served) => markOf(await (await fetch(x.url)).text()); await expect.poll(() => sum(next), { timeout: 20_000 }).not.toBe(''); await next.stop();
    const { gunzipSync } = await import('node:zlib'), body = JSON.parse(gunzipSync((db.prepare('SELECT body FROM releases WHERE id=?').get(id) as { body: Uint8Array }).body).toString()); body.sections.balance.values = { 'Enemies/fort/hp': 5 }; db.prepare('UPDATE releases SET body=? WHERE id=?').run(gzipSync(JSON.stringify(body)), id); db.close(); const third = await serve({ home: s.home, web: site(folder(), 'cccccccc') });
    await expect.poll(async () => (await third.helper.relOne(id)).state, { timeout: 20_000 }).toBe('bad'); expect(await sum(third)).toBe(''); expect((await fetch(third.url)).status).toBe(200);
  });
  it('Zeitplan: läuft zur Zeit, überlebt einen Neustart', async () => { const { s, submit, publish } = await studio(), id = await submit(hp(90)); expect((await publish(id, { at: Date.now() + 10_000 })).status).toBe(400); expect((await publish(id, { at: Date.now() + 3600_000 })).status).toBe(204); await s.stop(); const n = await serve({ home: s.home, web: join(s.home, 'web') }); n.clock.ahead = 3601_000; await expect.poll(async () => markOf(await (await fetch(n.url)).text()), { timeout: 15_000, interval: 300 }).not.toBe(''); }, 30_000);
});
describe('Testfassung', () => {
  it('Ebenbild mit eigener Datenbank: Kopie hinein, nichts zurück, Ende löscht alles', async () => {
    const { s, b, submit } = await studio(), m = await member(s, 'Mira'), id = await submit(hp(90)), real = profile('Echt'); expect((await b.put(0, envelope(real))).status).toBe(200); const before = (await b.json('GET', 'api/save')).body; expect((await b.json('GET', 'probe/')).status).toBe(404); await b.json('POST', 'api/dev/release/probe', { id });
    expect(markOf((await b.json('GET', 'probe/')).body)).not.toBe(''); expect(markOf(await (await fetch(s.url)).text())).toBe(''); expect((await m.json('GET', 'probe/')).status).toBe(404); const who = (await b.json('GET', 'probe/api/account')).body; expect(who.id).toMatch(/^probe-/); const copy = await b.json('GET', 'probe/api/save'), rev = Number(/\d+/.exec(copy.headers.get('etag')!)![0]); expect(JSON.stringify(copy.body)).toContain('Echt');
    const p = profile('Verspielt'); expect((await b.json('PUT', 'probe/api/save', envelope(p, rev + 1), { 'content-type': 'text/plain', 'if-match': `"${rev}"` })).status).toBe(200); expect((await b.json('GET', 'api/save')).body).toEqual(before);
    const { url } = (await b.json('POST', 'api/dev/release/guest', {})).body, code = new URL(url).searchParams.get('gast')!; await m.json('GET', `probe/?gast=${code}`); expect((await m.json('GET', 'probe/api/account')).body.name).toBe('Mira'); for (const [k, path] of [['POST', 'probe/api/delete-account'], ['POST', 'probe/api/password'], ['GET', 'probe/api/dev/release'], ['POST', 'probe/api/logout']] as const) expect((await m.json(k, path, k === 'GET' ? undefined : { password: PASSWORD })).status, path).toBe(404);
    await b.json('POST', 'api/dev/release/probe', { id: null }); expect((await b.json('GET', 'probe/')).status).toBe(404); expect((await m.json('GET', 'probe/api/account')).status).toBe(404); expect(existsSync(join(s.home, 'daten/probe.db'))).toBe(false); expect((await b.json('GET', 'api/save')).body).toEqual(before);
  });
  it('sagt, unter welcher Nummer sie erscheinen wird, und genau so erscheint sie', async () => {
    const { s, b, submit, publish } = await studio(), read = (html: string) => JSON.parse(/eclipse-inhalt">([^<]*)</.exec(html)![1]!) as { nr: number; will?: number }, base = Math.floor(LATEST_NOTE), first = await submit(hp(90)); await publish(first); const id = await submit(hp(91)); await b.json('POST', 'api/dev/release/probe', { id });
    const mark = read((await b.json('GET', 'probe/')).body); expect(mark.nr).toBe(base + 0.99); expect(mark.will).toBe(base + 0.02); await publish(id); const live = read(await (await fetch(s.url)).text()); expect(live.nr).toBe(mark.will); expect(live.will).toBeUndefined();
  });
  it('höchstens drei Gäste', async () => { const { s, b, submit, overview } = await studio(), id = await submit(hp(90)); await b.json('POST', 'api/dev/release/probe', { id }); const code = new URL((await b.json('POST', 'api/dev/release/guest', {})).body.url).searchParams.get('gast')!; const seen: number[] = []; for (const n of ['Anna', 'Berta', 'Cora', 'Dora']) { const m = await member(s, n); await m.json('GET', `probe/?gast=${code}`); seen.push((await m.json('GET', 'probe/')).status); } expect(seen).toEqual([200, 200, 200, 404]); expect((await overview()).probe.guests).toHaveLength(3); });
});
describe('Umstieg', () => {
  it('von Schema 4 auf 5: nur neue Tabellen, alles Alte unverändert', () => {
    const db = new DatabaseSync(':memory:'); const run = (l: readonly unknown[]) => { for (const m of l) if (typeof m === 'string') db.exec(m); else (m as (d: unknown) => void)({ exec: (q: string) => db.exec(q), run: (q: string, ...a: never[]) => db.prepare(q).run(...a), get: (q: string, ...a: never[]) => db.prepare(q).get(...a), all: (q: string, ...a: never[]) => db.prepare(q).all(...a) }); }, tables = () => (db.prepare("SELECT name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string; sql: string }[]);
    expect(MIGRATIONS).toHaveLength(5); run(MIGRATIONS.slice(0, 4)); const was = tables(); run(MIGRATIONS.slice(4)); const now = tables(); for (const t of was) expect(now).toContainEqual(t); expect(now.filter((t) => !was.some((w) => w.name === t.name)).every((t) => t.name.startsWith('release'))).toBe(true); db.close();
  });
});
