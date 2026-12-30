/** Der Zugang zum Editor aus Sicht eines Angreifers: Wer die Rolle nicht hat, darf an keiner Antwort merken, dass es hier etwas gibt. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { DEV_NAME } from '../server/auth/dev';
import { PASSWORD, browser, cleanup, folder, raw, serve, site } from './server.kit';
afterEach(cleanup);

const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', SECRET = 'GEHEIM-EDITOR';
function web(): string {
  const d = site(join(folder(), 'web')); mkdirSync(join(d, 'editor')); const js = `console.log("${SECRET}")`; writeFileSync(join(d, 'editor', 'editor-aaaaaaaa.js'), js); writeFileSync(join(d, 'editor', 'editor-aaaaaaaa.js.gz'), gzipSync(js)); writeFileSync(join(d, 'editor', 'editor-aaaaaaaa.js.map'), SECRET);
  for (const f of ['editor.html', 'editor-spiel.html']) writeFileSync(join(d, f), `<!doctype html><title>${SECRET}</title>`); writeFileSync(join(d, 'bild.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'); return d;
}
const FILES = ['editor.html', 'editor-spiel.html', 'editor/editor-aaaaaaaa.js'], APIS = ['api/dev', 'api/dev/docs', 'api/dev/doc?id=project-a1', 'api/dev/saves', 'api/dev/save'];
const join_ = async (s: { url: string }, name: string) => { const b = browser(s.url, { agent: PC }); expect((await b.json('POST', 'api/register', { name, password: PASSWORD })).status).toBe(201); return b; };
/** Alles, was ein Fremder sieht; nur die Uhrzeit darf sich unterscheiden */
const seen = async (r: Response) => { const h = Object.fromEntries([...r.headers].filter(([k]) => k !== 'date')); return { status: r.status, h, body: await r.text() }; };

describe('Angriffe auf den Zugang', () => {
  it('eine gesperrte Adresse gleicht einer unbekannten bis in die Kopfzeilen', async () => {
    const s = await serve({ web: web() }), dev = await join_(s, DEV_NAME), other = await join_(s, 'Mira'), stale = browser(s.url, { agent: PC }); await s.helper.devGrant(true); await dev.json('POST', 'api/logout', {}); stale.cookie = `${other.cookie.split('=')[0]}=${'A'.repeat(43)}`;
    for (const b of [browser(s.url, { agent: PC }), other, stale]) for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'DELETE']) {
      const pairs = [['editor.html', 'gibtesnicht.html'], ['editor-spiel.html', 'gibtesnicht.html'], ['editor/editor-aaaaaaaa.js', 'gibtesnicht/x.js'], ...APIS.map((a) => [a, 'api/gibtesnicht'])] as const;
      for (const [path, none] of pairs) { const keep = b.cookie, a = await seen(await b.fetch(s.url + path, { method })); b.cookie = keep; const n = await seen(await b.fetch(s.url + none, { method })); b.cookie = keep; expect(a, `${method} ${path}`).toEqual(n); }
    }
  });
  it('kein Umweg über Schreibweise, Kodierung, Pfadteile, Beigaben oder Kopfzeilen', async () => {
    const s = await serve({ web: web() }), dev = await join_(s, DEV_NAME), other = await join_(s, 'Mira'); await s.helper.devGrant(true); const port = Number(new URL(s.url).port), etag = (await dev.fetch(s.url + FILES[0])).headers.get('etag')!;
    const ways = ['editor.html', 'Editor.html', 'EDITOR.HTML', 'editor%2ehtml', '%65ditor.html', '/editor.html', './editor.html', 'x/../editor.html', 'editor.html/', 'editor.html%00', 'editor.html?h=aaaaaaaa', 'editor.html;x', 'editor/editor-aaaaaaaa.js.gz', 'editor/editor-aaaaaaaa.js.map', 'editor%2Feditor-aaaaaaaa.js', 'editor//editor-aaaaaaaa.js', 'assets/../editor/editor-aaaaaaaa.js', 'editor\\editor-aaaaaaaa.js', '%2e%2e/editor.html'];
    const heads: Record<string, string>[] = [{}, { 'x-forwarded-user': DEV_NAME, 'x-original-url': '/Eclipse/editor.html', 'x-rewrite-url': '/editor.html', 'x-forwarded-for': '127.0.0.1' }, { 'if-none-match': etag }, { 'if-none-match': '*' }, { range: 'bytes=0-5' }, { 'accept-encoding': 'gzip' }];
    for (const prefix of ['/Eclipse/', '/', '/eclipse/']) for (const w of ways) for (const h of heads) { const r = await raw(port, prefix + w, { headers: { cookie: other.cookie, 'user-agent': PC, ...h } }); expect([200, 206, 304, 416], `${prefix}${w} ${JSON.stringify(h)}`).not.toContain(r.status); expect(r.body).not.toContain(SECRET); }
  });
  it('ähnliche Namen und vertauschte Schreibweisen sind nicht der Entwickler', async () => {
    const s = await serve({ web: web() }); await join_(s, DEV_NAME); await s.helper.devGrant(true);
    for (const name of [DEV_NAME.toLowerCase(), DEV_NAME.toUpperCase(), ` ${DEV_NAME} `, 'NicоZ536', 'NicoZ536\u200b', 'NicoZ５36']) { const b = browser(s.url, { agent: PC }), r = await b.json('POST', 'api/register', { name, password: PASSWORD }); expect(r.status, JSON.stringify(name)).toBeGreaterThanOrEqual(400); }
    for (const name of ['NicoZ537', 'NicoZ-536', 'NicoZ5361']) { const b = browser(s.url, { agent: PC }); if ((await b.json('POST', 'api/register', { name, password: PASSWORD })).status !== 201) continue; for (const p of [...FILES, ...APIS]) expect((await b.fetch(s.url + p)).status).toBe(404); }
  });
  it('Entzug und Abmelden wirken sofort, auch auf eine längst offene Sitzung und mit altem Zwischenspeicher', async () => {
    const s = await serve({ web: web() }), dev = await join_(s, DEV_NAME); await s.helper.devGrant(true); const r = await dev.fetch(s.url + FILES[2]), etag = r.headers.get('etag')!; expect(await r.text()).toContain(SECRET); expect(r.headers.get('cache-control')).toBe('private, no-cache');
    expect((await dev.fetch(s.url + FILES[2], { headers: { 'if-none-match': etag } })).status).toBe(304); const cookie = dev.cookie; await s.helper.devGrant(false); for (const p of [...FILES, ...APIS]) expect((await dev.fetch(s.url + p, { headers: { 'if-none-match': etag } })).status, p).toBe(404);
    await s.helper.devGrant(true); expect((await dev.fetch(s.url + FILES[0])).status).toBe(200); await dev.json('POST', 'api/logout', {}); dev.cookie = cookie; for (const p of [...FILES, ...APIS]) expect((await dev.fetch(s.url + p)).status, p).toBe(404);
  });
  it('eine fremde Seite kann nichts schreiben, auch nicht mit den Keksen des Entwicklers', async () => {
    const s = await serve({ web: web() }), dev = await join_(s, DEV_NAME); await s.helper.devGrant(true); const port = Number(new URL(s.url).port);
    for (const origin of [undefined, 'null', 'https://boese.example', 'https://spiel.example.org.boese.example']) for (const method of ['PUT', 'DELETE']) expect((await raw(port, '/Eclipse/api/dev/doc?id=project-a1&kind=project', { method, headers: { cookie: dev.cookie, 'user-agent': PC, ...(origin ? { origin } : {}), 'if-match': '"0"', 'x-doc-name': 'x' }, body: '{}' })).status).toBe(403);
    expect((await dev.json('GET', 'api/dev/docs')).body).toEqual([]);
  });
  it('eine Zeichnung darf unter der Adresse des Spiels kein Skript ausführen', async () => { const s = await serve({ web: web() }), c = (await fetch(`${s.url}bild.svg`)).headers.get('content-security-policy')!; expect(c).toContain("default-src 'none'"); expect(c).toContain('sandbox'); expect(c).not.toMatch(/script-src|allow-scripts/); });
});
