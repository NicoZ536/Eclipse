import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { DEV_NAME, isDesk, isDevPath } from '../server/auth/dev';
import { DEV_LIMITS } from '../src/contracts/dev';
import { PASSWORD, browser, cleanup, envelope, folder, profile, serve, site } from './server.kit';
afterEach(cleanup);

const PC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
/** Spielseite mit den Dateien des Editors */
function web(): string { const d = site(join(folder(), 'web')); mkdirSync(join(d, 'editor')); writeFileSync(join(d, 'editor', 'editor-aaaaaaaa.js'), 'console.log("editor")'); for (const f of ['editor.html', 'editor-spiel.html']) writeFileSync(join(d, f), `<!doctype html><title>${f}</title>`); return d; }
const join_ = async (s: { url: string }, name: string, agent = PC) => { const b = browser(s.url, { agent }), r = await b.json('POST', 'api/register', { name, password: PASSWORD }); expect(r.status).toBe(201); return b; };
const FILES = ['editor.html', 'editor-spiel.html', 'editor/editor-aaaaaaaa.js'];
const put = (b: ReturnType<typeof browser>, id: string, base: number, body: unknown, h: Record<string, string> = {}, kind = 'project') => b.json('PUT', `api/dev/doc?id=${id}&kind=${kind}`, body, { 'if-match': `"${base}"`, 'x-doc-name': encodeURIComponent('Mein Projekt ä'), ...h });

describe('Entwicklerrolle', () => {
  it('gibt es nur für genau dieses Konto, und erst nach der Freigabe auf dem Server', async () => {
    const s = await serve({ web: web() }), dev = await join_(s, DEV_NAME), other = await join_(s, 'Mira'), guest = browser(s.url, { agent: PC });
    const shut = async (b: ReturnType<typeof browser>) => { for (const f of FILES) { const r = await b.fetch(s.url + f); expect([f, r.status, await r.text()]).toEqual([f, 404, 'Hier ist nichts.']); } const r = await b.json('GET', 'api/dev'), no = await b.json('GET', 'api/gibtesnicht'); expect([r.status, r.body]).toEqual([no.status, no.body]); expect(r.status).toBe(404); };
    // Der Name allein öffnet nichts.
    for (const b of [dev, other, guest]) await shut(b); expect((await dev.json('GET', 'api/account')).body.dev).toBeUndefined(); expect(await s.helper.devRole()).toMatchObject({ account: true, granted: false });
    await s.helper.devGrant(true); expect((await dev.json('GET', 'api/account')).body.dev).toBe(true); expect((await other.json('GET', 'api/account')).body.dev).toBeUndefined(); for (const b of [other, guest]) await shut(b);
    for (const f of FILES) { const r = await dev.fetch(s.url + f); expect(r.status).toBe(200); expect(r.headers.get('cache-control')).toMatch(/private/); } expect((await dev.json('GET', 'api/dev')).body).toMatchObject({ name: DEV_NAME });
    await s.helper.devGrant(false); await shut(dev);
  });
  it('lässt nur den Editor das Spiel einrahmen, sonst niemanden', async () => {
    const s = await serve({ web: web() }), dev = await join_(s, DEV_NAME); await s.helper.devGrant(true); const head = async (f: string) => { const r = await dev.fetch(s.url + f), c = r.headers.get('content-security-policy')!; return [r.headers.get('x-frame-options'), /frame-ancestors '(\w+)'/.exec(c)![1], /frame-src/.test(c)]; };
    expect(await head('editor-spiel.html')).toEqual(['SAMEORIGIN', 'self', true].map((v, i) => (i === 2 ? false : v))); expect(await head('editor.html')).toEqual(['DENY', 'none', true]); expect(await head('')).toEqual(['DENY', 'none', false]);
  });
  it('bleibt auf Telefonen geschlossen', async () => {
    const s = await serve({ web: web() }), phone = await join_(s, DEV_NAME, PHONE); await s.helper.devGrant(true); for (const f of FILES) expect((await phone.fetch(s.url + f)).status).toBe(404); for (const p of ['api/dev', 'api/dev/docs']) expect((await phone.json('GET', p)).status).toBe(404); expect((await put(phone, 'project-a1', 0, {})).status).toBe(404);
    expect([isDesk('iPhone, Safari'), isDesk('iPad, Safari'), isDesk('Android, Chrome'), isDesk('Mac, Chrome'), isDesk('Windows, Edge')]).toEqual([false, false, false, true, true]);
  });
  it('geht nicht auf ein neues Konto mit demselben Namen über', async () => {
    const s = await serve({ web: web() }), dev = await join_(s, DEV_NAME); await s.helper.devGrant(true); expect((await dev.json('GET', 'api/dev')).status).toBe(200);
    const gone = await dev.json('POST', 'api/delete-account', { password: PASSWORD }); expect(gone.status).toBeLessThan(300); const again = await join_(s, DEV_NAME); expect((await again.json('GET', 'api/dev')).status).toBe(404); expect((await again.json('GET', 'api/account')).body.dev).toBeUndefined();
  });
  it('lässt sich ohne das Konto nicht vergeben', async () => { const s = await serve(); await expect(s.helper.devGrant(true)).rejects.toThrow(); await join_(s, DEV_NAME.toLowerCase()); await expect(s.helper.devGrant(true)).rejects.toThrow(); });
  it('kennt die Dateien des Editors', () => { expect(['editor.html', 'editor-spiel.html', 'editor/x.js', 'editor/'].every(isDevPath)).toBe(true); expect(['', 'index.html', 'assets/editor.js', 'editorial.html'].some(isDevPath)).toBe(false); });
});
describe('Echter Spielstand im Editor', () => {
  it('lässt sich nur lesen, nur vom Entwickler und nur der eigene', async () => {
    const s = await serve(), dev = await join_(s, DEV_NAME), other = await join_(s, 'Mira'), text = envelope(profile('Astra', 'guardian', 12)); expect((await dev.put(0, text)).status).toBe(200); expect((await other.put(0, envelope(profile('Tarn', 'shade', 5)))).status).toBe(200);
    for (const p of ['api/dev/saves', 'api/dev/save', 'api/dev/save?rev=1']) for (const b of [dev, other]) expect((await b.json('GET', p)).status).toBe(404); await s.helper.devGrant(true); for (const p of ['api/dev/saves', 'api/dev/save']) expect((await other.json('GET', p)).status).toBe(404);
    const l = (await dev.json('GET', 'api/dev/saves')).body; expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ rev: 1, current: true, characters: [{ name: 'Astra', level: 1 }] }); const r = await dev.fetch(`${s.url}api/dev/save`); expect(r.headers.get('etag')).toMatch(/^"1/); expect(await r.text()).toBe(text); expect((await dev.fetch(`${s.url}api/dev/save?rev=9`)).status).toBe(404); expect((await dev.json('GET', 'api/dev/save?rev=x')).status).toBe(400);
    // Schreiben, Löschen, Zurückdrehen: Dafür gibt es hier schlicht keine Adresse
    for (const m of ['PUT', 'POST', 'DELETE', 'PATCH']) for (const p of ['api/dev/saves', 'api/dev/save']) expect((await dev.json(m, p, {})).status, `${m} ${p}`).toBeGreaterThanOrEqual(400); expect(await (await dev.fetch(`${s.url}api/dev/save`)).text()).toBe(text); expect((await dev.json('GET', 'api/account')).body.saveRev).toBe(1);
  });
});
describe('Dokumente des Editors', () => {
  it('sichert Fassungen, erkennt fremde Änderungen und lässt andere Konten nicht heran', async () => {
    const s = await serve(), dev = await join_(s, DEV_NAME), other = await join_(s, 'Mira'); await s.helper.devGrant(true); expect((await put(dev, 'project-a1', 0, { a: 1 })).body).toMatchObject({ rev: 1, name: 'Mein Projekt ä', kind: 'project' }); expect((await put(dev, 'project-a1', 1, { a: 2 })).body.rev).toBe(2);
    expect((await put(dev, 'project-a1', 1, { a: 3 })).status).toBe(409); expect((await dev.json('GET', 'api/dev/doc?id=project-a1')).body).toEqual({ a: 2 }); expect((await dev.json('GET', 'api/dev/doc?id=project-a1&rev=1')).body).toEqual({ a: 1 }); expect((await dev.json('GET', 'api/dev/docs')).body).toHaveLength(1); expect((await dev.json('GET', 'api/dev/docs?id=project-a1')).body.map((d: { rev: number }) => d.rev)).toEqual([2, 1]);
    for (const [m, p] of [['GET', 'api/dev/docs'], ['GET', 'api/dev/doc?id=project-a1'], ['DELETE', 'api/dev/doc?id=project-a1']] as const) expect((await other.json(m, p)).status).toBe(404); expect((await put(other, 'project-a1', 2, {})).status).toBe(404); expect((await dev.json('DELETE', 'api/dev/doc?id=project-a1')).status).toBe(204); expect((await dev.json('GET', 'api/dev/doc?id=project-a1')).status).toBe(404);
  });
  it('weist Unlesbares, Fremdes und zu Großes ab', async () => {
    const s = await serve(), dev = await join_(s, DEV_NAME); await s.helper.devGrant(true); expect((await put(dev, '../x', 0, {})).status).toBe(400); expect((await put(dev, 'project-a1', 0, {}, {}, 'quatsch')).status).toBe(400);
    const send = (body: Uint8Array, h: Record<string, string>) => dev.fetch(`${s.url}api/dev/doc?id=project-b1&kind=project`, { method: 'PUT', body: body as BodyInit, headers: { 'if-match': '"0"', 'x-doc-name': 'B', 'content-type': 'application/json', ...h } }).then((r) => r.status);
    expect(await send(Buffer.from('{kaputt'), {})).toBe(400); expect(await send(gzipSync('{"a":1}'), { 'content-encoding': 'gzip' })).toBe(200); expect(await send(Buffer.alloc(DEV_LIMITS.docBytes * 2 + 10, 32), {})).toBe(413); expect((await browser(s.url, { origin: 'https://boese.example' }).json('PUT', 'api/dev/doc?id=project-a1&kind=project', {})).status).toBe(403);
  });
  it('behält höchstens die letzten Fassungen', async () => { const s = await serve(), dev = await join_(s, DEV_NAME); await s.helper.devGrant(true); for (let i = 0; i < DEV_LIMITS.revs + 5; i++) expect((await put(dev, 'state-a1', i, { i }, {}, 'state')).status).toBe(200); const l = (await dev.json('GET', 'api/dev/docs?id=state-a1')).body; expect(l).toHaveLength(DEV_LIMITS.revs); expect(l[0].rev).toBe(DEV_LIMITS.revs + 5); });
});
