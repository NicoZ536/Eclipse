import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join } from 'node:path';
import { pipeline } from 'node:stream';
import { filesOf, versionOf } from '../src/app/update';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream',
};
interface File { path: string; size: number; type: string; /** entsteht bei der ersten Anfrage, siehe `etagOf` */ etag?: string; cache: string; packed: { br?: number; gz?: number } }
/**
 * Prüfsumme des Inhalts, erst wenn jemand die Datei will. Beim Start gerechnet, läse der Dienst beide Fassungen der Seite ganz (über 200 MB): Das kostete jedes Mal Startzeit,
 * und das System rechnete den Lesespeicher der Dateien dem Dienst zu (`MemoryCurrent`), rund 90 MB mehr, seit die Modelle als Dateien dabei sind.
 */
const etagOf = (f: File): string => (f.etag ??= createHash('sha256').update(readFileSync(f.path)).digest('base64url').slice(0, 22));
/** Dateien mit Prüfsumme im Namen ändern sich nie */ const FOREVER = 'public, max-age=31536000, immutable', /** immer nachfragen; unverändert kostet nur eine kurze Antwort */ ASK = 'no-cache';

/** Schickt eine Datei von der Platte, mit Teilabrufen und vorab gepackten Fassungen. */
export function sendFile(req: IncomingMessage, res: ServerResponse, f: Pick<File, 'path' | 'size' | 'type' | 'packed'>, own: string, cache: string): void {
  const range = req.headers.range, accept = String(req.headers['accept-encoding'] ?? ''), pick = (['br', 'gz'] as const).find((k) => f.packed[k] !== undefined && new RegExp(`\\b${k === 'gz' ? 'gzip' : k}\\b(?!\\s*;\\s*q=0(?:\\.0*)?(?:,|$))`).test(accept));
  const way = range ? undefined : pick, etag = `"${own}${way ? `-${way}` : ''}"`; res.setHeader('Content-Type', f.type); res.setHeader('Cache-Control', cache); res.setHeader('ETag', etag); res.setHeader('Accept-Ranges', 'bytes'); if (f.packed.br !== undefined || f.packed.gz !== undefined) res.setHeader('Vary', 'Accept-Encoding');
  if (known(req, own)) { res.writeHead(304).end(); return; }
  let from = 0, to = f.size - 1, status = 200;
  // Ohne Teilabrufe spielt Safari keine Musik. If-Range nur mit genau dieser Kennung: Ein Stück der ungepackten Datei passt nicht an den Rest einer gepackten.
  if (range && (!req.headers['if-range'] || req.headers['if-range'] === `"${own}"`)) { const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim()); if (m && (m[1] || m[2])) {
    from = m[1] ? Number(m[1]) : Math.max(0, f.size - Number(m[2])); to = m[1] && m[2] ? Math.min(Number(m[2]), f.size - 1) : f.size - 1;
    if (from > to || from >= f.size) { res.setHeader('Content-Range', `bytes */${f.size}`); res.writeHead(416).end(); return; } status = 206; res.setHeader('Content-Range', `bytes ${from}-${to}/${f.size}`);
  } }
  if (way) res.setHeader('Content-Encoding', way === 'gz' ? 'gzip' : 'br'); const size = way ? f.packed[way]! : to - from + 1; res.setHeader('Content-Length', size); res.writeHead(status);
  if (req.method === 'HEAD' || !size) { res.end(); return; } pipeline(createReadStream(way ? `${f.path}.${way}` : f.path, way ? {} : { start: from, end: to }), res, () => {});
}
/** Hat der Browser genau diesen Inhalt schon? */
export const known = (req: IncomingMessage, own: string): boolean => !!req.headers['if-none-match']?.split(',').some((t) => t.trim().replace(/^W\//, '').replace(/^"|"$/g, '').replace(/-(br|gz|gzip)$/, '') === own);

/**
 * Die Spielseite. Beim Start wird jede Datei erfasst; ausgeliefert wird nur, was in dieser Liste steht. Ein Pfad führt so nie aus dem Ordner heraus.
 * Die Startseite wird immer nachgefragt: Darauf beruht die Selbstaktualisierung (`src/app/update.ts`).
 */
export class Site {
  private files = new Map<string, File>(); /** Kennung des Baus, wie sie auch der Browser aus seiner Startseite bildet */ readonly build: string; /** Prüfsummen eingebetteter Skripte für die Inhaltsregel */ readonly scripts: string[]; /** Text der Startseite */ readonly html: string;
  constructor(web: string, old: string[] = []) {
    /* Vorige Fassungen ganz, nicht nur assets/: Klänge tragen keine Prüfsumme und entfallen, sobald sich eine Sprechzeile ändert. Gleichnamiges ersetzt die neue Fassung. */ for (const o of old) if (existsSync(join(o, 'assets'))) this.scan(o, ''); if (!existsSync(join(web, 'index.html'))) throw new Error(`Die Spielseite fehlt: ${join(web, 'index.html')}`);
    this.scan(web, ''); const html = (this.html = readFileSync(join(web, 'index.html'), 'utf8')); this.files.set('', this.files.get('index.html')!); this.build = versionOf(filesOf(html)) || createHash('sha256').update(html).digest('hex').slice(0, 16);
    this.scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`);
  }
  private scan(dir: string, prefix: string) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue; const path = join(dir, e.name), key = prefix + e.name; if (e.isDirectory()) { this.scan(path, `${key}/`); continue; } if (!e.isFile() || /\.(br|gz)$/.test(e.name) || e.name.endsWith('.map')) continue;
      const packed: File['packed'] = {}; for (const [k, ext] of [['br', '.br'], ['gz', '.gz']] as const) if (existsSync(path + ext)) packed[k] = statSync(path + ext).size;
      this.files.set(key, { path, size: statSync(path).size, type: TYPES[extname(e.name).toLowerCase()] ?? 'application/octet-stream', cache: key.startsWith('assets/') && /-[\w-]{8,}\.\w+$/.test(e.name) ? FOREVER : ASK, packed });
    }
  }
  /** false = unbekannte Datei */
  /** `sum`: Prüfsumme aus der Adresse (`?h=`, src/audio/address.ts). Passt sie zum Inhalt, gilt die Antwort für immer. */
  serve(path: string, req: IncomingMessage, res: ServerResponse, sum: string | null = null, /** nur für ein Konto: jedes Mal nachfragen */ own_ = false): boolean {
    const f = this.files.get(path); if (!f) return false; const own = etagOf(f); sendFile(req, res, f, own, own_ ? 'private, no-cache' : sum && sum.length >= 6 && own.startsWith(sum) ? FOREVER : f.cache); return true;
  }
}
