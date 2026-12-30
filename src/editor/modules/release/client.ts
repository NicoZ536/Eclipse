/** Gespräch mit dem Server beim Veröffentlichen. Der einzige Weg des Editors, der andere Spieler erreicht; jede Entscheidung fällt auf dem Server (docs/debugging/SICHERHEIT.md). */
import type { ReleaseDraft, ReleaseFile, ReleaseOverview } from '../../../contracts/release';
import { RemoteFault } from '../../core/docs';

/** wie server/api/release.ts */ const PART = 900_000;
export type Overview = ReleaseOverview & { checking: { id: number; done: number; of: number } | null };
export interface UploadFile extends ReleaseFile { bytes: Uint8Array<ArrayBuffer> }
export const shaOf = async (b: Uint8Array<ArrayBuffer>): Promise<string> => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('');
const pack = async (text: string) => new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());

export function releaseClient(base = new URL('api/dev/', document.baseURI).href, send: typeof fetch = (...a) => fetch(...a)) {
  async function ask<T>(method: string, path: string, body?: object | Uint8Array<ArrayBuffer>): Promise<T> {
    let r: Response; const raw = body instanceof Uint8Array; try { r = await send(new URL(path, base), { method, cache: 'no-store', credentials: 'same-origin', ...(body === undefined ? {} : { body: raw ? body : JSON.stringify(body), headers: { 'content-type': raw ? 'application/octet-stream' : 'application/json' } }) }); } catch { throw new RemoteFault(0, 'Der Server ist nicht erreichbar.'); }
    if (!r.ok) { const e = (await r.json().catch(() => null)) as { error?: string; message?: string } | null; throw new RemoteFault(r.status, e?.error === 'wrong_credentials' ? 'Das Passwort stimmt nicht.' : e?.message ?? `Der Server antwortet mit ${r.status}.`); } return (r.status === 204 ? undefined : await r.json()) as T;
  }
  /** Schickt Bytes in Stücken. Bricht die Leitung ab, geht es an der Stelle weiter, die der Server nennt. */
  async function upload(sha: string, bytes: Uint8Array<ArrayBuffer>, kind: 'file' | 'draft', step: (bytes: number) => void) {
    let at = 0, tries = 0; while (at < bytes.length) { let r: { next: number; done: boolean }; try { r = await ask('PUT', `release/part?kind=${kind}&sha=${sha}&at=${at}&size=${bytes.length}`, bytes.slice(at, at + PART)); } catch (e) { if (!(e instanceof RemoteFault) || (e.status !== 0 && e.status !== 503) || ++tries > 4) throw e; await new Promise((ok) => setTimeout(ok, 800 * tries)); continue; } if (r.next <= at && ++tries > 4) throw new Error('Die Übertragung kommt nicht voran.'); step(Math.max(0, r.next - at)); at = r.next; if (r.done) return; }
  }
  return {
    overview: () => ask<Overview>('GET', 'release'), content: (id: number) => ask<{ sections: Record<string, object>; files: ReleaseFile[] }>('GET', `release/content?id=${id}`),
    /** Lädt hoch, was dem Server fehlt, und reicht die Fassung ein. `progress` von 0 bis 1 */
    async submit(d: { name: string; lines: string[]; sections: Record<string, unknown>; files: UploadFile[] }, progress: (share: number) => void): Promise<number> {
      const missing = new Set<string>(); for (let i = 0; i < d.files.length; i += 100) for (const s of (await ask<{ missing: string[] }>('POST', 'release/missing', { shas: d.files.slice(i, i + 100).map((f) => f.sha) })).missing) missing.add(s);
      const draft = await pack(JSON.stringify({ name: '', lines: [], sections: d.sections, files: d.files.map(({ id, name, sha }) => ({ id, name, sha })) } satisfies ReleaseDraft)), sha = await shaOf(draft), todo = [...new Map(d.files.filter((f) => missing.has(f.sha)).map((f) => [f.sha, f])).values()], all = todo.reduce((n, f) => n + f.bytes.length, draft.length); let done = 0; const step = (n: number) => { done += n; progress(Math.min(1, done / all)); };
      for (const f of todo) try { await upload(f.sha, f.bytes, 'file', step); } catch (e) { throw e instanceof RemoteFault && e.status === 422 ? new RemoteFault(422, `„${f.name}“: ${e.message}`) : e; }
      await upload(sha, draft, 'draft', step); return (await ask<{ id: number }>('POST', 'release', { sha, name: d.name, lines: d.lines })).id;
    },
    text: (id: number, name: string, lines: string[]) => ask<void>('POST', 'release/text', { id, name, lines }), remove: (id: number) => ask<void>('DELETE', `release?id=${id}`),
    probe: (id: number | null) => ask<void>('POST', 'release/probe', { id }), guest: () => ask<{ url: string }>('POST', 'release/guest', {}), copySave: () => ask<{ copied: boolean }>('POST', 'release/copy', {}),
    publish: (id: number, password: string, at?: number) => ask<void>('POST', 'release/publish', { id, password, ...(at ? { at } : {}) }), back: (password: string) => ask<void>('POST', 'release/back', { password }), unplan: () => ask<void>('DELETE', 'release/plan'),
  };
}
export type ReleaseClient = ReturnType<typeof releaseClient>;
