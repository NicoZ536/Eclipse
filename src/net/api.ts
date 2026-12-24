import { SAVE_VERSION } from '../contracts/meta';
import { API_BASE, type ApiError, type ApiErrorCode, type ApiRoutes, type SaveBrief } from '../contracts/net';

/** Fehler der Konto-Schnittstelle; `offline` = Server nicht erreichbar oder keine brauchbare Antwort */
export class ApiFault extends Error {
  constructor(readonly code: ApiErrorCode, message: string, readonly retryAfter?: number, readonly server?: SaveBrief) { super(message); this.name = 'ApiFault'; }
}
export const OFFLINE = 'Der Spielserver ist nicht erreichbar. Dein Stand bleibt auf diesem Gerät.';
/** Alle Adressen gelten relativ zur Spielseite: Sie liegt meist in einem Unterpfad einer anderen Webseite. */
export const pageBase = (): string => { try { return new URL('.', document.baseURI).href; } catch { return new URL('.', location.href).href; } };
/** Ab hier lehnt der Browser Anfragen ab, die das Schließen der Seite überleben sollen; mit etwas Luft */ const KEEPALIVE = 60_000;

/** Packt mit dem Browser; null = kann er nicht (Safari vor 16.4) */
export async function gzip(text: string): Promise<Uint8Array<ArrayBuffer> | null> { if (typeof CompressionStream === 'undefined') return null; try { return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); } catch { return null; } }
export async function gunzip(bytes: Uint8Array<ArrayBuffer>, max: number): Promise<string> {
  const r = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), parts: Uint8Array[] = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > max) { void r.cancel(); throw new Error('Zu groß'); } parts.push(value); }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return new TextDecoder().decode(all);
}

type JsonKey = Exclude<keyof ApiRoutes, 'GET save' | 'PUT save' | 'POST save/keep'>;
export interface ApiClient {
  call<K extends JsonKey>(route: K, ...input: ApiRoutes[K]['in'] extends void ? [] : [ApiRoutes[K]['in']]): Promise<ApiRoutes[K]['out']>;
  load(rev?: number): Promise<{ rev: number; text: string }>;
  /** `leaving`: Die Seite wird gerade verdeckt oder geschlossen */ store(base: number, reason: 'client' | 'adopt' | 'resolve', text: string, leaving?: boolean): Promise<{ rev: number }>;
  keep(text: string): Promise<{ rev: number }>;
  /** Packt im Voraus: Beim Schließen ist dafür keine Zeit mehr. */ prepare(text: string): Promise<void>;
}
export function createApi(base: () => string = pageBase, send: typeof fetch = (...a) => fetch(...a), timeout = 20_000): ApiClient {
  async function ask(method: string, path: string, init: RequestInit = {}): Promise<Response> {
    // Die Frist zählt in Takten: Steht die Seite still (Start auf einem schwachen Gerät), zählt das als einer. Sonst verfiele eine Antwort, die längst da ist.
    let r: Response, left = 20; const stop = new AbortController(), t = setInterval(() => { if (--left <= 0) stop.abort(); }, timeout / 20);
    try { r = await send(new URL(API_BASE + path, base()), { ...init, method, cache: 'no-store', credentials: 'same-origin', signal: stop.signal }); } catch { clearInterval(t); throw new ApiFault('offline', OFFLINE); }
    try {
      if (r.ok) { if (r.status !== 204 && path !== 'save' && !path.startsWith('save?') && !/json/.test(r.headers.get('content-type') ?? '')) throw new ApiFault('offline', OFFLINE); // eine fremde Seite, etwa die alte ohne Server
        // Der Rumpf gehört noch zur Frist
        const b = await r.arrayBuffer(); return new Response(r.status === 204 ? null : b, { status: r.status, headers: r.headers }); }
      let e: Partial<ApiError> = {}; try { e = (await r.json()) as ApiError; } catch { /* Antwort des Webservers davor */ }
      throw typeof e?.error === 'string' && typeof e.message === 'string' ? new ApiFault(e.error, e.message, e.retryAfter, e.server) : new ApiFault('offline', OFFLINE);
    } catch (e) { throw e instanceof ApiFault ? e : new ApiFault('offline', OFFLINE); } finally { clearInterval(t); }
  }
  let ready: { text: string; bytes: Uint8Array<ArrayBuffer> } | null = null;
  async function upload(method: string, path: string, text: string, headers: Record<string, string>, leaving = false) {
    // Beim Schließen darf bis zum Absenden nichts mehr warten: vorab Gepacktes, sonst ungepackt, sofern es klein genug ist
    const raw = leaving && ready?.text !== text ? new TextEncoder().encode(text).byteLength : 0, packed = ready?.text === text ? ready.bytes : raw && raw < KEEPALIVE ? null : await gzip(text), size = packed?.byteLength ?? (raw || text.length); const r = await ask(method, path, { body: packed ?? text, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...(packed ? { 'Content-Encoding': 'gzip' } : {}), ...headers }, keepalive: leaving && size < KEEPALIVE }); return (await r.json()) as { rev: number };
  }
  return {
    async call(route, ...input) { const [method, path] = route.split(' ') as [string, string], get = method === 'GET' && input.length ? `?${new URLSearchParams(input[0] as unknown as Record<string, string>)}` : '', r = await ask(method, path + get, input.length && !get ? { body: JSON.stringify(input[0]), headers: { 'Content-Type': 'application/json' } } : {}); return (r.status === 204 ? undefined : await r.json()) as never; },
    // Manche Webserver hängen beim Packen etwas an die Fassung an (`"12-gzip"`)
    async load(rev) { const r = await ask('GET', rev === undefined ? 'save' : `save?rev=${rev}`), n = Number(/^(?:W\/)?"(\d+)/.exec(r.headers.get('etag') ?? '')?.[1]); if (!Number.isSafeInteger(n)) throw new ApiFault('offline', OFFLINE); return { rev: n, text: await r.text() }; },
    store: (base_, reason, text, leaving) => upload('PUT', 'save', text, { 'If-Match': `"${base_}"`, 'X-Save-Reason': reason, 'X-Save-Reads': String(SAVE_VERSION) }, leaving), keep: (text) => upload('POST', 'save/keep', text, {}),
    prepare: async (text) => { const bytes = await gzip(text); if (bytes) ready = { text, bytes }; },
  };
}
