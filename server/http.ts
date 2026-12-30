import { type IncomingMessage, type Server, type ServerResponse, createServer } from 'node:http';
import type { Duplex } from 'node:stream';
import { SOCKET_PATH } from '../src/contracts/net';
import { CONTENT_ROOT, PROBE_ROOT } from '../src/contracts/release';
import { isDesk, isDevPath } from './auth/dev';
import { TOKEN, sha256 } from './auth/password';
import { Window, sender } from './auth/throttle';
import type { Config } from './config';
import { FAULT, Fault } from './fault';
import { type Log, shortIp } from './log';
import type { Login, RoomPort } from './ports';
import type { ReleaseService } from './release/service';
import { locate } from './route';
import { reject } from './socket';
import type { Site } from './static';
import type { Helper } from './worker/jobs';

export interface Ctx {
  req: IncomingMessage; res: ServerResponse; query: URLSearchParams; /** gekürzt auf den Anschluss, für die Drosselung */ sender: string; /** aus der Kennung des Browsers, z. B. „iPhone, Safari“ */ device: string;
  /** wirft 401 ohne gültige Anmeldung */ login(): Promise<Login>; json<T>(): Promise<T>; body(max: number): Promise<Buffer>;
  setToken(token: string | null): void; /** für das Protokoll */ note(f: Record<string, string | number>): void;
}
/** `undefined` = 204 */
export type Route = (c: Ctx) => Promise<unknown>;
export interface Reply { status?: number; headers?: Record<string, string>; body?: unknown; raw?: Uint8Array | string }
export class Answer implements Reply { status?: number; headers?: Record<string, string>; body?: unknown; raw?: Uint8Array | string; constructor(r: Reply) { Object.assign(this, r); } }
export interface HttpDeps { config: Config; log: Log; site: Site; helper: Helper; routes: Map<string, Route>; rooms(): RoomPort; /** veröffentlichter Inhalt; während des Starts noch keiner */ releases?(): ReleaseService | undefined; /** übrige Zugriffe je Anschluss und Minute */ perMinute?: number }

const YEAR = 90 * 86400;
/** Was die Testfassung vom Dienst braucht. Kontoverwaltung und Werkzeuge gibt es nur im echten Spiel: Dort gilt das echte Konto. */ const PROBE_API = /^(GET (status|account|save|saves|runs\/unseen|ladder|expedition)|PUT save|POST (save\/keep|saves\/restore|runs\/seen|expedition))$/;
/** `iPhone, Safari` aus der Kennung des Browsers; nur zur Anzeige */
export function deviceOf(ua: string | undefined): string {
  const u = (ua ?? '').slice(0, 400), sys = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS X|Macintosh/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : /Linux/.test(u) ? 'Linux' : 'Unbekanntes Gerät';
  const app = /Edg\w*\//.test(u) ? 'Edge' : /OPR\/|Opera/.test(u) ? 'Opera' : /Firefox\/|FxiOS/.test(u) ? 'Firefox' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) || /iPhone|iPad/.test(u) ? 'Safari' : ''; return app ? `${sys}, ${app}` : sys;
}
export function readCookie(req: IncomingMessage, name: string): string | null { for (const part of (req.headers.cookie ?? '').split(';')) { const i = part.indexOf('='); if (i > 0 && part.slice(0, i).trim() === name) { const v = part.slice(i + 1).trim(); if (TOKEN.test(v)) return v; } } return null; }
/** Adresse des Spielers. Nur dem eigenen Weiterleiter auf 127.0.0.1 wird geglaubt, gezählt von rechts: Links davon kann jeder etwas erfinden. */
export function clientIp(req: IncomingMessage, proxies: number): string {
  const peer = req.socket.remoteAddress ?? ''; if (!proxies || !/^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/.test(peer)) return peer;
  const l = String(req.headers['x-forwarded-for'] ?? '').split(',').map((s) => s.trim()).filter(Boolean), ip = l.at(-proxies) ?? peer; return /^[0-9a-f:.%]{2,64}$/i.test(ip) ? ip : peer;
}

/**
 * Unlesbare oder zu langsame Anfragen. Browser öffnen Leitungen auf Vorrat; läuft deren Frist ab, ohne dass je etwas kam, wird wortlos getrennt:
 * Eine Antwort darauf hielte der Browser für die Antwort auf seine nächste Anfrage, und ein Klang gälte als fehlend.
 */
export function refuse(e: NodeJS.ErrnoException, s: Duplex & { bytesRead?: number }) {
  const late = e.code === 'ERR_HTTP_REQUEST_TIMEOUT'; if (!s.writable || (late && !s.bytesRead)) { s.destroy(); return; }
  s.end(`HTTP/1.1 ${late ? '408 Request Timeout' : e.code === 'HPE_HEADER_OVERFLOW' ? '431 Request Header Fields Too Large' : '400 Bad Request'}\r\nConnection: close\r\n\r\n`);
}

export function createHttp(d: HttpDeps): Server {
  const { config, log, helper, site } = d, general = new Window(d.perMinute ?? 300, 60_000), origins = new Set(config.origins), sockets = config.origins.map((o) => o.replace(/^http/, 'ws')).join(' ');
  // Alles stammt von der eigenen Seite. `data:`/`blob:` brauchen Bilder und Klänge, die das Spiel selbst erzeugt; ältere Safari-Fassungen zählen wss nicht zu 'self'.
  const csp = `default-src 'none'; script-src 'self' ${site.scripts.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob: ${sockets}; worker-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`.replace(/ +/g, ' ');
  const fromPage = (req: IncomingMessage) => { const o = req.headers.origin; return typeof o === 'string' && origins.has(o); };
  const who = async (req: IncomingMessage) => { const t = readCookie(req, config.cookie); return t ? { token: t, login: await helper.session(sha256(t)) } : { token: null, login: null }; };
  const cookie = (token: string | null) => `${config.cookie}=${token ?? ''}; Path=${config.base}; Max-Age=${token ? YEAR : 0}; HttpOnly; SameSite=Strict${config.secure ? '; Secure' : ''}`;

  async function body(req: IncomingMessage, max: number): Promise<Buffer> {
    if (Number(req.headers['content-length'] ?? 0) > max) throw FAULT.large(); const parts: Buffer[] = []; let n = 0;
    for await (const p of req as AsyncIterable<Buffer>) { if ((n += p.length) > max) throw FAULT.large(); parts.push(p); } return Buffer.concat(parts);
  }
  async function api(name: string, query: URLSearchParams, req: IncomingMessage, res: ServerResponse, /** Schnittstelle der Testfassung: Es gilt das Ebenbild des Kontos mit eigenen Spielständen */ probe = false) {
    const from = performance.now(), ip = clientIp(req, config.proxies), who_ = sender(ip), extra: Record<string, string | number> = {}; let account: number | undefined, status = 200;
    res.setHeader('Cache-Control', 'no-store'); const send = (s: number, v?: unknown) => { status = s; if (v === undefined) { res.writeHead(s).end(); return; } const b = Buffer.from(JSON.stringify(v)); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Content-Length', b.length); res.writeHead(s).end(b); };
    try {
      const wait = general.wait(who_); if (wait) throw FAULT.tooMany(wait); general.hit(who_);
      const method = req.method === 'HEAD' ? 'GET' : req.method ?? '', route = d.routes.get(`${method} ${name}`); if (method !== 'GET' && !fromPage(req)) throw FAULT.origin(); if (!route || (probe && !PROBE_API.test(`${method} ${name}`))) throw FAULT.missing();
      const c: Ctx = {
        req, res, query, sender: who_, device: deviceOf(req.headers['user-agent']), note: (f) => { Object.assign(extra, f); }, setToken: (t) => { res.setHeader('Set-Cookie', cookie(t)); },
        login: async () => { const s = await who(req); if (!s.login) { if (s.token) res.setHeader('Set-Cookie', cookie(null)); throw FAULT.login(); } if (s.login.renewed) res.setHeader('Set-Cookie', cookie(s.token)); const l = probe ? await d.releases?.()?.tester(s.login) : s.login; if (!l) { res.removeHeader('Set-Cookie'); throw FAULT.missing(); } account = l.accountId; return l; },
        body: (max) => body(req, max), json: async <T>() => { if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw FAULT.request(); let v: unknown; try { v = JSON.parse((await body(req, 8192)).toString('utf8')); } catch (e) { throw e instanceof Fault ? e : FAULT.request(); } if (!v || typeof v !== 'object' || Array.isArray(v)) throw FAULT.request(); return v as T; },
      };
      if (probe) await c.login(); const r = await route(c); if (r instanceof Answer) { for (const [k, v] of Object.entries(r.headers ?? {})) res.setHeader(k, v); if (r.raw !== undefined) { status = r.status ?? 200; res.setHeader('Content-Length', Buffer.byteLength(r.raw)); res.writeHead(status).end(r.raw); } else send(r.status ?? 200, r.body); } else send(r === undefined ? 204 : 200, r);
    } catch (e) {
      if (res.headersSent) { res.destroy(); return; }
      if (e instanceof Fault) { if (e.extra.retryAfter) res.setHeader('Retry-After', e.extra.retryAfter); extra.fehler = e.code; if (e.status === 429) extra.von = shortIp(ip); if (e.status === 413) res.setHeader('Connection', 'close'); send(e.status, e.body()); }
      else if (req.destroyed && !req.complete) { res.destroy(); return; } // Verbindung brach mitten in der Anfrage ab
      else { const no = Math.random().toString(36).slice(2, 8); log.error(`vorgang=${no} ${req.method} api/${name}`, e); extra.vorgang = no; send(500, { error: 'internal', message: `Auf dem Server ist etwas schiefgegangen (Vorgang ${no}). Versuche es gleich noch einmal.` }); }
    }
    if (name !== 'status') log('api', { was: `${req.method} ${d.routes.has(`${req.method} ${name}`) ? name : '?'}`, konto: account, status, ms: Math.round(performance.now() - from), ...extra });
  }

  const server = createServer({ requestTimeout: 30_000, headersTimeout: 10_000, keepAliveTimeout: 65_000, maxHeaderSize: 16_384 }, (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const p = locate(req.url, config.base); if (p.kind === 'bad') { res.writeHead(400).end(); return; } if (p.kind === 'redirect') { res.setHeader('Location', p.to); res.setHeader('Cache-Control', 'no-cache'); res.writeHead(308).end(); return; }
    if (p.path.startsWith('api/')) { void api(p.path.slice(4), p.query, req, res); return; } if (p.path.startsWith(`${PROBE_ROOT}api/`)) { void api(p.path.slice(PROBE_ROOT.length + 4), p.query, req, res, true); return; }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.setHeader('Allow', 'GET, HEAD'); res.writeHead(405).end(); return; }
    if (isDevPath(p.path)) { void devOnly(p.path, req, res); return; } if (p.path.startsWith(PROBE_ROOT)) { void testers(p.path.slice(PROBE_ROOT.length), p.query, req, res); return; }
    if (p.path.startsWith(CONTENT_ROOT)) { void content(p.path, false, req, res); return; }
    page(p.path, req, res);
  });
  function page(path: string, req: IncomingMessage, res: ServerResponse, /** nur für dieses Konto: Kein Zwischenspeicher unterwegs darf es behalten */ own = false, /** gesperrt: genau dieselbe Antwort wie bei einer Datei, die es nicht gibt, bis in die Kopfzeilen */ shut = false, /** Seite der Testfassung */ probe = false) {
    if (path === '' || path.endsWith('.html')) {
      // Der Editor zeigt das Spiel in einem Rahmen; ebenso die Werkstatt für eigene Spiele. Nur diese Seiten dürfen das, und nur unter der eigenen Adresse.
      const game = own && (path === 'editor-spiel.html' || path === 'editor/ausgabe/werkstatt.html'); res.setHeader('Content-Security-Policy', game ? csp.replace("frame-ancestors 'none'", "frame-ancestors 'self'") : own ? `${csp}; frame-src 'self'` : csp); res.setHeader('X-Frame-Options', game ? 'SAMEORIGIN' : 'DENY');
    }
    // Eine Zeichnung darf zeichnen, mehr nicht: Direkt aufgerufen liefe ein Skript darin sonst unter der Adresse des Spiels.
    if (/\.svg$/i.test(path)) res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
    try { if (!shut && (path === '' || path === 'index.html') && d.releases?.()?.serveIndex(probe, req, res)) return; if (!shut && site.serve(path, req, res, /[?&]h=([\w-]+)/.exec(req.url ?? '')?.[1] ?? null, own)) return; } catch (e) { log.error('auslieferung', e); if (!res.headersSent) res.writeHead(500); res.end(); return; }
    // Nie zwischenspeichern: Eine Datei kann mit der nächsten Fassung entstehen.
    res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.writeHead(404).end('Hier ist nichts.');
  }
  /** Inhalt der laufenden Fassung und ihre Dateien */
  async function content(path: string, probe: boolean, req: IncomingMessage, res: ServerResponse) {
    try { if (await d.releases?.()?.serveFile(path.slice(CONTENT_ROOT.length), probe, req, res)) return; } catch (e) { log.error('inhalt ausliefern', e); if (res.headersSent) { res.destroy(); return; } } if (!res.destroyed) page(path, req, res, false, true);
  }
  /**
   * Testfassung: dieselbe Seite unter einem eigenen Ast, mit eigenem Inhalt und eigenen Spielständen. Nur für den Entwickler und wen er eingeladen hat; allen anderen antwortet der Dienst wie bei einer Seite, die es nicht gibt.
   * Aus einer Nachricht heraus schickt der Browser das Cookie nicht mit (SameSite=Strict). Ein Einladungslink ruft sich darum einmal selbst auf.
   */
  async function testers(path: string, query: URLSearchParams, req: IncomingMessage, res: ServerResponse) {
    const code = path === '' ? query.get('gast') : null, r = d.releases?.(), shut = () => { if (!res.destroyed && !res.headersSent) page(`${PROBE_ROOT}${path}`, req, res, false, true); };
    try {
      const { login } = await who(req);
      if (code !== null && /^[\w-]{24}$/.test(code)) {
        const wait = general.wait(sender(clientIp(req, config.proxies))); if (wait) return shut(); general.hit(sender(clientIp(req, config.proxies)));
        const say = (status: number, text: string, to?: string) => { const b = Buffer.from(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Testfassung</title>${to ? `<meta http-equiv="refresh" content="0;url=${to}">` : ''}<style>body{font:17px/1.6 system-ui;max-width:32em;margin:18vh auto;padding:0 1.2em;background:#17131f;color:#eee}a{color:#f0c674}</style><p>${text}`); res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"); res.setHeader('Content-Length', b.length); res.writeHead(status); res.end(req.method === 'HEAD' ? undefined : b); };
        if (!login) return query.has('da') ? say(200, `Melde dich erst im <a href="${config.base}">Spiel</a> mit deinem Konto an und öffne diesen Link dann noch einmal.`) : say(200, 'Einen Moment …', `?gast=${code}&amp;da=1`);
        return (await r?.accept(code, login)) ? say(200, 'Es geht los …', config.base + PROBE_ROOT) : say(404, 'Diese Einladung gilt nicht mehr. Lass dir eine neue schicken.');
      }
      if (!login || !(await r?.tester(login))) return shut(); if (res.destroyed) return; if (path.startsWith(CONTENT_ROOT)) return void content(path, true, req, res); if (isDevPath(path)) return shut(); page(path, req, res, false, false, true);
    } catch (e) { log.error('testfassung', e); shut(); }
  }
  /** Seite und Programm des Editors: nur mit gültiger Anmeldung des Entwicklers und am Rechner. Allen anderen antwortet der Dienst wie bei einer Datei, die es nicht gibt. */
  async function devOnly(path: string, req: IncomingMessage, res: ServerResponse) {
    let ok = false; try { const { login } = await who(req); ok = !!login && isDesk(deviceOf(req.headers['user-agent'])) && (await helper.devIs(login.accountId)); } catch (e) { log.error('editor', e); }
    if (!res.destroyed) page(path, req, res, ok, !ok);
  }
  // Offene Leitungen zählen mit (server/socket.ts, bis 500); der Rest bleibt für Seite und Spielstände.
  server.maxConnections = 1000; server.on('clientError', refuse);
  /** WebSocket: Pfad, Ursprung und Sitzung werden geprüft, bevor der Raumteil die Verbindung annimmt. */
  server.on('upgrade', async (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    socket.on('error', () => socket.destroy()); const deny = (s: string) => reject(socket, s);
    try {
      const p = locate(req.url, config.base), ip = clientIp(req, config.proxies), from = sender(ip); const probe = p.kind === 'path' && p.path === PROBE_ROOT + SOCKET_PATH; if (p.kind !== 'path' || (p.path !== SOCKET_PATH && !probe) || req.headers.upgrade?.toLowerCase() !== 'websocket') return deny('404 Not Found');
      if (!fromPage(req)) return deny('403 Forbidden'); if (general.wait(from)) return deny('429 Too Many Requests'); general.hit(from); const s = await who(req); if (!s.login) return deny('401 Unauthorized'); const l = probe ? await d.releases?.()?.tester(s.login) : s.login; if (!l) return deny('404 Not Found'); if (socket.destroyed) return; d.rooms().upgrade(req, socket, head, l, ip);
    } catch (e) { log.error('anmeldung raum', e); deny('500 Internal Server Error'); }
  });
  return server;
}
