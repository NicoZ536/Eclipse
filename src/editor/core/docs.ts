import { type DevDoc, type DevDocKind, type DevInfo } from '../../contracts/dev';
import type { SaveVersion } from '../../contracts/net';

/** Ablage der Editor-Dokumente: sofort im Browser, dazu auf dem Server, sofern erreichbar. Nichts davon berührt Spielstände. */
export interface LocalDoc { id: string; kind: DevDocKind; name: string; /** ms */ savedAt: number; /** Fassung auf dem Server, auf der dieser Stand beruht; 0 = dort noch nicht */ base: number; /** seit dem letzten Hochladen geändert */ dirty: boolean; /** gespeichert, als der Server nicht erreichbar war: wird nachgereicht */ wait?: boolean; body: unknown }
export type DocHead = Omit<LocalDoc, 'body'> & { /** nur auf dem Server */ remote?: boolean };
/** Auf dem Server liegt ein neuerer Stand als der, auf dem die Änderung beruht. */
export class DocConflict extends Error { constructor(readonly id: string) { super('Dieses Dokument wurde in einem anderen Fenster geändert.'); this.name = 'DocConflict'; } }

export interface Shelf { get(id: string): Promise<LocalDoc | null>; put(d: LocalDoc): Promise<void>; drop(id: string): Promise<void>; all(): Promise<LocalDoc[]> }
export function memoryShelf(): Shelf { const m = new Map<string, LocalDoc>(); return { get: async (id) => structuredClone(m.get(id) ?? null), put: async (d) => { m.set(d.id, structuredClone(d)); }, drop: async (id) => { m.delete(id); }, all: async () => [...m.values()].map((d) => structuredClone(d)) }; }
export function browserShelf(name = 'eclipse-editor'): Shelf {
  let db: Promise<IDBDatabase> | null = null;
  const open = () => (db ??= new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' }); r.onsuccess = () => { r.result.onclose = () => { db = null; }; ok(r.result); }; r.onerror = () => { db = null; no(r.error); }; }));
  const run = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => { const tx = (await open()).transaction('docs', mode); return new Promise((ok, no) => { const r = f(tx.objectStore('docs')); tx.oncomplete = () => ok(r.result); tx.onabort = tx.onerror = () => no(tx.error ?? new Error('Schreiben abgebrochen')); }); };
  return { get: async (id) => (await run('readonly', (s) => s.get(id) as IDBRequest<LocalDoc | undefined>)) ?? null, put: async (d) => { await run('readwrite', (s) => s.put(d)); }, drop: async (id) => { await run('readwrite', (s) => s.delete(id)); }, all: () => run('readonly', (s) => s.getAll() as IDBRequest<LocalDoc[]>) };
}

export interface Remote { info(): Promise<DevInfo>; list(): Promise<DevDoc[]>; revs(id: string): Promise<DevDoc[]>; read(id: string, rev?: number): Promise<{ rev: number; body: unknown }>; put(id: string, base: number, kind: DevDocKind, name: string, body: unknown): Promise<DevDoc>; drop(id: string): Promise<void>; /** Fassungen des echten Spielstands; nur lesen, einen schreibenden Weg gibt es nicht */ saves(): Promise<SaveVersion[]>; /** eine Fassung samt Hülle, unverändert */ save(rev: number): Promise<string> }
export class RemoteFault extends Error { constructor(readonly status: number, message: string) { super(message); this.name = 'RemoteFault'; } }
export function serverRemote(base = new URL('api/', document.baseURI).href, send: typeof fetch = (...a) => fetch(...a)): Remote {
  const ask = async (method: string, path: string, init: RequestInit = {}, type = /json/) => {
    let r: Response; try { r = await send(new URL(path, base), { ...init, method, cache: 'no-store', credentials: 'same-origin' }); } catch { throw new RemoteFault(0, 'Der Server ist nicht erreichbar.'); }
    if (!r.ok || (r.status !== 204 && !type.test(r.headers.get('content-type') ?? ''))) { const e = (await r.json().catch(() => null)) as { message?: string } | null; throw new RemoteFault(r.ok ? 0 : r.status, e?.message ?? `Der Server antwortet mit ${r.status}.`); } return r;
  };
  const key = (id: string) => encodeURIComponent(id);
  return {
    info: async () => (await ask('GET', 'dev')).json(), list: async () => (await ask('GET', 'dev/docs')).json(), revs: async (id) => (await ask('GET', `dev/docs?id=${key(id)}`)).json(),
    read: async (id, rev) => { const r = await ask('GET', `dev/doc?id=${key(id)}${rev ? `&rev=${rev}` : ''}`); return { rev: Number(/"(\d+)/.exec(r.headers.get('etag') ?? '')?.[1] ?? 0), body: await r.json() }; },
    put: async (id, base_, kind, name, body) => { const packed = await new Response(new Blob([JSON.stringify(body)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); return (await ask('PUT', `dev/doc?id=${key(id)}&kind=${kind}`, { body: packed, headers: { 'content-type': 'application/json', 'content-encoding': 'gzip', 'if-match': `"${base_}"`, 'x-doc-name': encodeURIComponent(name) } })).json(); },
    drop: async (id) => { await ask('DELETE', `dev/doc?id=${key(id)}`); },
    saves: async () => (await ask('GET', 'dev/saves')).json(), save: async (rev) => (await ask('GET', `dev/save?rev=${rev}`, {}, /text\/plain/)).text(),
  };
}

export const newDocId = (kind: DevDocKind) => `${kind}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
/** Speichert lokal und gleicht mit dem Server ab. Ohne Server arbeitet alles örtlich weiter. */
export class Docs {
  /** null = kein Server (Entwicklungsbetrieb oder unterbrochen) */
  constructor(private shelf: Shelf, readonly remote: Remote | null) {}
  /** Wie oft ein Dokument schon gelöscht wurde und welche gerade fort sind: Eine Sicherung, die beim Löschen noch unterwegs war, darf es nicht wieder anlegen. */
  private cuts = new Map<string, number>(); private gone = new Set<string>();
  /** Merkt sich den Augenblick; das Ergebnis sagt später, ob das Dokument inzwischen gelöscht wurde. */
  private watch(id: string): () => boolean { const was = this.cuts.get(id); return () => this.cuts.get(id) !== was; }
  async list(kind?: DevDocKind): Promise<DocHead[]> {
    const cuts = new Map(this.cuts), mine = await this.shelf.all(), out = new Map<string, DocHead>(mine.map(({ body: _b, ...h }) => [h.id, h])); let far: DevDoc[] = []; try { far = (await this.remote?.list()) ?? []; } catch { /* dann eben nur die örtlichen */ }
    for (const d of far) { const h = out.get(d.id); if (!h || (!h.dirty && h.base < d.rev)) out.set(d.id, { id: d.id, kind: d.kind, name: d.name, savedAt: d.savedAt, base: d.rev, dirty: false, remote: true }); }
    /* Was während der Abfrage gelöscht wurde, steht noch in der Antwort */ return [...out.values()].filter((d) => (!kind || d.kind === kind) && !(this.gone.has(d.id) && this.cuts.get(d.id) !== cuts.get(d.id))).sort((a, b) => b.savedAt - a.savedAt);
  }
  /** Neuester Stand. Örtliche, noch nicht hochgeladene Änderungen gehen vor. */
  async read<T>(id: string): Promise<{ head: DocHead; body: T } | null> {
    const cut = this.watch(id), have = await this.shelf.get(id); if (have?.dirty || !this.remote) return have && { head: have, body: have.body as T };
    try { const d = (await this.remote.revs(id))[0]; if (!d) return have && { head: have, body: have.body as T }; if (have && have.base === d.rev) return { head: have, body: have.body as T }; const { rev, body } = await this.remote.read(id), doc: LocalDoc = { id, kind: d.kind, name: d.name, savedAt: d.savedAt, base: rev, dirty: false, body }; if (!cut()) await this.shelf.put(doc); return { head: doc, body: body as T }; } catch { return have && { head: have, body: have.body as T }; }
  }
  private rows = new Map<string, Promise<unknown>>();
  /** Nacheinander je Dokument: `hier` für Lesen und Schreiben in der Ablage, `dort` für das Hochladen. Sonst schriebe eine Selbstsicherung die alte Fassungsnummer zurück, während das Hochladen sie gerade erhöht, und das nächste Speichern geriete in Konflikt mit sich selbst. */
  private inRow<R>(where: 'hier' | 'dort', id: string, work: () => Promise<R>): Promise<R> { /* Löschen beginnt eine neue Reihe: Was danach kommt, wartet nicht auf Hinfälliges */ const key = `${where}/${this.cuts.get(id) ?? 0}/${id}`, run = (this.rows.get(key) ?? Promise.resolve()).then(work, work), end = run.then(() => {}, () => {}); this.rows.set(key, end); void end.then(() => { if (this.rows.get(key) === end) this.rows.delete(key); }); return run; }
  /** Erst örtlich, dann auf den Server. Ein Konflikt ändert nichts und muss vom Aufrufer entschieden werden (`force` = der eigene Stand gilt). */
  async save(id: string, kind: DevDocKind, name: string, body: unknown, o: { /** nur örtlich */ local?: boolean; force?: boolean } = {}): Promise<DocHead> {
    const cut = this.watch(id); this.gone.delete(id); /** Inzwischen gelöscht: wegräumen, was diese Sicherung wieder angelegt hat, außer jemand hat es selbst zurückgeholt. */
    const lost = async (far: boolean) => { if (!cut()) return false; if (this.gone.has(id)) { if (far) await this.remote!.drop(id).catch(() => {}); await this.shelf.drop(id); } return true; };
    const doc: LocalDoc = { id, kind, name, savedAt: Date.now(), base: 0, dirty: true, body };
    if (!(await this.inRow('hier', id, async () => { const have = await this.shelf.get(id); doc.base = have?.base ?? 0; if (have?.wait) doc.wait = true; if (await lost(false)) return false; await this.shelf.put(doc); return !(await lost(false)); })) || o.local || !this.remote) return doc;
    return this.inRow('dort', id, () => this.upload(doc, lost, !!o.force));
  }
  private async upload(doc: LocalDoc, lost: (far: boolean) => Promise<boolean>, force: boolean): Promise<DocHead> {
    const { id, kind, name, body } = doc, remote = this.remote!; /* ein früheres Hochladen kann die Fassung inzwischen erhöht haben */ doc.base = (await this.shelf.get(id))?.base ?? doc.base;
    if (force) { const top = await remote.revs(id).catch(() => []); doc.base = top[0]?.rev ?? 0; }
    try { if (await lost(false)) return doc; const d = await remote.put(id, doc.base, kind, name, body); if (await lost(true)) return doc; doc.base = d.rev; doc.dirty = false; delete doc.wait;
      // Wer inzwischen örtlich gesichert hat (Selbstsicherung), behält seinen Stand; offen ist er nur, wenn er sich wirklich unterscheidet. Der Rückgabewert meint diese Fassung, und die liegt auf dem Server.
      await this.inRow('hier', id, async () => { const now = await this.shelf.get(id), later = !!now && JSON.stringify(now.body) !== JSON.stringify(body); await this.shelf.put(later ? { ...now!, base: d.rev, dirty: true, wait: false } : doc); }); return doc; }
    catch (e) { if (e instanceof RemoteFault && e.status === 409) throw new DocConflict(id); if (e instanceof RemoteFault && e.status === 0) { await this.inRow('hier', id, async () => { const now = await this.shelf.get(id); if (now) await this.shelf.put({ ...now, wait: true }); }); return doc; } throw e; }
  }
  /** Holt den Serverstand und verwirft den örtlichen. */
  async takeRemote<T>(id: string): Promise<{ head: DocHead; body: T } | null> { const d = await this.shelf.get(id); if (d) await this.shelf.put({ ...d, dirty: false, base: -1 }); return this.read<T>(id); }
  async remove(id: string): Promise<void> { this.cuts.set(id, (this.cuts.get(id) ?? 0) + 1); this.gone.add(id); if (this.remote) { try { await this.remote.drop(id); } catch (e) { if (!(e instanceof RemoteFault) || (e.status !== 404 && e.status !== 0)) { this.gone.delete(id); throw e; } } } await this.shelf.drop(id); }
  revisions(id: string): Promise<DevDoc[]> { return this.remote ? this.remote.revs(id) : Promise.resolve([]); }
  revision(id: string, rev: number): Promise<unknown> { if (!this.remote) return Promise.reject(new Error('Ältere Fassungen liegen nur auf dem Server.')); return this.remote.read(id, rev).then((r) => r.body); }
}
