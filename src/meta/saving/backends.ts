/** Ablageorte des Browsers. Ein Eintrag je Schlüssel; `commit` liest und schreibt in einem unteilbaren Schritt. */
export type Entries = Record<string, string>;
/** Änderungen: Text = setzen, null = löschen */
export type Changes = Record<string, string | null>;
export interface Backend { readonly name: 'indexeddb' | 'localstorage' | 'memory'; read(): Promise<Entries>; commit(plan: (now: Entries) => Changes): Promise<void> }

class TimeoutError extends Error {}
const within = <T>(p: Promise<T>, ms: number, what: string) => new Promise<T>((ok, no) => { const t = setTimeout(() => no(new TimeoutError(`${what}: Zeitüberschreitung`)), ms); p.then((v) => { clearTimeout(t); ok(v); }, (e) => { clearTimeout(t); no(e); }); });
/** Ort des Gaststands. Jedes Konto hat einen eigenen daneben, damit kein Stand in ein fremdes Konto gerät. */
const PLACE = 'rogue-duo-eclipse', STORE = 'saves', place = (owner: string | null) => (owner ? `${PLACE}:${owner}` : PLACE);

export function indexedDbBackend(timeout = 3000, owner: string | null = null): Backend {
  let db: Promise<IDBDatabase> | null = null, pauseUntil = 0;
  /** Antwortet der Browser gar nicht, ruht diese Ablage eine Minute, statt jeden Vorgang erneut warten zu lassen. */
  const connect = () => (Date.now() < pauseUntil ? Promise.reject(new Error('IndexedDB antwortet nicht')) : db ??= within(new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open(place(owner), 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
    r.onerror = () => no(r.error ?? new Error('IndexedDB nicht verfügbar'));
    r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); db = null; }; d.onclose = () => { db = null; }; ok(d); };
  }), timeout, 'IndexedDB').catch((e) => { db = null; if (e instanceof TimeoutError) pauseUntil = Date.now() + 60_000; throw e; }));
  /** Eine Transaktion; aufgelöst erst, wenn der Browser den Abschluss meldet. */
  const run = async (mode: IDBTransactionMode, work: (s: IDBObjectStore, entries: Entries) => void): Promise<Entries> => {
    const start = async () => { const d = await connect(); try { return d.transaction(STORE, mode, { durability: 'strict' }); } catch (e) { db = null; throw e; } };
    const tx = await start().catch(start); // Safari trennt Verbindungen im Hintergrund: einmal neu verbinden
    return within(new Promise<Entries>((ok, no) => {
      const out: Entries = {}, s = tx.objectStore(STORE), keys = s.getAllKeys(), values = s.getAll();
      values.onsuccess = () => { keys.result.forEach((k, i) => { if (typeof values.result[i] === 'string') out[String(k)] = values.result[i]; }); try { work(s, out); } catch (e) { tx.abort(); no(e); } };
      tx.oncomplete = () => ok(out); tx.onabort = tx.onerror = () => no(tx.error ?? new Error('Schreiben abgebrochen'));
    }), timeout * 2, 'IndexedDB');
  };
  return {
    name: 'indexeddb', read: () => run('readonly', () => {}),
    commit: async (plan) => { await run('readwrite', (s, now) => { for (const [k, v] of Object.entries(plan(now))) if (v === null) s.delete(k); else s.put(v, k); }); },
  };
}

export function localStorageBackend(ls: Storage, owner: string | null = null): Backend {
  const LS = `${place(owner)}:`;
  // Schlüssel mit weiterem Doppelpunkt gehören einem Konto, nicht dem Gast
  const read = (): Entries => { const o: Entries = {}; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k?.startsWith(LS) && !k.includes(':', LS.length)) o[k.slice(LS.length)] = ls.getItem(k)!; } return o; };
  // Bis zum ersten await synchron: Beim Schließen der Seite ist der Stand damit sicher abgelegt.
  return {
    name: 'localstorage', read: async () => read(),
    commit: async (plan) => {
      const now = read(), ch = Object.entries(plan(now)), write = (l: typeof ch) => { for (const [k, v] of l) if (v === null) ls.removeItem(LS + k); else ls.setItem(LS + k, v); };
      // Sicherungen zuerst, damit der alte Hauptstand nie ohne Kopie überschrieben wird
      const main = ch.filter(([k]) => k === 'main'), others = ch.filter(([k]) => k !== 'main');
      try { write(others); write(main); return; } catch { /* Platz fehlt: unten in kleinerem Umfang */ }
      // Ältere Sicherungen weichen, Kopien fremder oder beschädigter Stände nicht. Gelingt auch das nicht, bleibt alles wie zuvor.
      const undo = () => { for (const k of new Set([...Object.keys(now), ...ch.map(([k]) => k)])) { try { if (now[k] === undefined) ls.removeItem(LS + k); } catch { /* weiter */ } } for (const k in now) { try { ls.setItem(LS + k, now[k]!); } catch { /* weiter */ } } };
      try {
        for (const k of ['backup3', 'backup2', 'backup1']) ls.removeItem(LS + k); // Platz schaffen, backup1 folgt zuletzt
        write(others.filter(([k]) => !k.startsWith('backup'))); write(main);
      } catch (e) { undo(); throw e; }
      const recent = others.find(([k]) => k === 'backup1')?.[1] ?? now.backup1; if (recent) { try { ls.setItem(`${LS}backup1`, recent); } catch { /* ohne Sicherung, Hauptstand ist geschrieben */ } }
    },
  };
}
export function memoryBackend(entries: Entries = {}): Backend & { entries: Entries } {
  return { name: 'memory', entries, read: async () => ({ ...entries }), commit: async (plan) => { for (const [k, v] of Object.entries(plan({ ...entries }))) if (v === null) delete entries[k]; else entries[k] = v; } };
}
/** Entfernt den Stand eines Kontos von diesem Gerät. */
export async function forgetPlace(owner: string): Promise<void> {
  try { const LS = `${place(owner)}:`; for (const k of Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))) if (k?.startsWith(LS)) localStorage.removeItem(k); } catch { /* gesperrt */ }
  try { await within(new Promise<void>((ok) => { const r = indexedDB.deleteDatabase(place(owner)); r.onsuccess = r.onerror = r.onblocked = () => ok(); }), 3000, 'IndexedDB'); } catch { /* gesperrt */ }
}
/** Verfügbare Ablagen, beste zuerst. `owner` = öffentliche Kennung des Kontos, null = Gast. */
export function browserBackends(owner: string | null = null): Backend[] {
  const out: Backend[] = []; try { if (typeof indexedDB !== 'undefined' && indexedDB) out.push(indexedDbBackend(3000, owner)); } catch { /* Zugriff gesperrt */ }
  try { if (typeof localStorage !== 'undefined') { void localStorage.length; out.push(localStorageBackend(localStorage, owner)); } } catch { /* Zugriff gesperrt */ }
  return out;
}
