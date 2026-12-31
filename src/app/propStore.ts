/**
 * Vorrat fertiger Requisiten auf dem Gerät, nur im Requisitenhelfer. Ein Gebiet zu bauen kostet einige Sekunden Rechenzeit, und bei jedem Besuch entstehen fast dieselben Modelle: Die Karte würfelt, wo etwas steht, nicht wie es aussieht.
 * Was einmal gebaut ist, liegt darum gepackt in IndexedDB und kommt beim nächsten Mal in rund 0,2 s zurück, auch nach Tagen. Es sind dieselben Zahlen, Byte für Byte.
 * Der Vorrat gilt nur für genau diesen Programmstand, und den nennt die Startdatei des Helfers: Sie führt alle übrigen Teile beim Namen, auch die nachgeladenen, und jeder Name trägt die Prüfsumme seines Inhalts samt der Namen darin.
 * Ändert sich ein Bauplan, eine Modelldatei oder eine Farbe, heißt also auch sie anders. Der Name dieses Teils hier genügt nicht, es bindet nicht alles ein (tests/vorrat.stand.test.ts). Fehlt der Vorrat, ist er voll oder verboten, wird gebaut wie immer.
 */
import type { PackedProp } from '../render/props/pack';

/** Eine Lieferung: Beschreibung der Modelle, ihre Zahlen am Stück und gepackt */ interface Crate { list: unknown; bytes: number; data: Uint8Array<ArrayBuffer>; count: number }
/** Zahlenfeld in der Beschreibung */ interface Lane { lane: string; at: number; n: number }
const DB = 'rd-requisiten', STORE = 'lieferungen', /** so viele Gebiete liegen höchstens, die zuletzt gebrauchten; je 10 bis 20 MB */ AREAS = 5, /** so viele Modelle eines Gebiets, danach beginnt es von vorn */ MOST = 480, /** Umfang einer Lieferung, ausgepackt */ CRATE = 6e6;
const KINDS = { Float32Array, Uint8Array, Uint16Array, Uint32Array, Int32Array, Int8Array, Int16Array } as const;
type View = InstanceType<(typeof KINDS)[keyof typeof KINDS]>;

/** Ein Modell im Vorrat; `get` packt seine Zahlen aus */ export interface Stored { keeps?: boolean; get(): PackedProp }
/** Prüfsumme dieses Programmstands; '' beim Entwickeln: dann gibt es keinen Vorrat */
export const standOf = (url: string): string => /-([\w-]{8})\.js(?:\?|$)/.exec(url)?.[1] ?? '';
/** Trennt Zahlenfelder und Beschreibung. Ein Feld, das mehrere benutzen, steht nur einmal da. */
export function takeApart(value: unknown): { list: unknown; bytes: number; views: [View, number][] } {
  const known = new Map<View, Lane>(), views: [View, number][] = []; let bytes = 0;
  const walk = (v: unknown): unknown => {
    if (ArrayBuffer.isView(v)) { const a = v as View; let l = known.get(a); if (!l) { known.set(a, (l = { lane: a.constructor.name, at: bytes, n: a.length })); if (!(l.lane in KINDS)) throw new Error(`Vorrat: unbekanntes Feld ${l.lane}`); views.push([a, bytes]); bytes += (a.byteLength + 7) & ~7; } return l; }
    if (Array.isArray(v)) return v.map(walk); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])); return v;
  };
  const list = walk(value); return { list, bytes, views };
}
export function putTogether<T>(list: unknown, all: ArrayBuffer): T {
  const known = new Map<number, View>(), walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk); if (!v || typeof v !== 'object') return v; const l = v as Lane;
    if (typeof l.lane === 'string') { let a = known.get(l.at); if (!a) { const Kind = KINDS[l.lane as keyof typeof KINDS]; known.set(l.at, (a = new Kind(all.slice(l.at, l.at + l.n * Kind.BYTES_PER_ELEMENT)))); } return a; }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
  }; return walk(list) as T;
}
const unpacked = (b: Uint8Array<ArrayBuffer>) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
/** Packt die Felder hintereinander, jedes an seinem Platz. Sie laufen einzeln hinein: Erst alles zusammenzukopieren kostete in der Spitze rund 70 MB mehr. */
async function packed(views: readonly [View, number][], bytes: number): Promise<Uint8Array<ArrayBuffer>> {
  const by = new CompressionStream('deflate-raw'), out = new Response(by.readable).arrayBuffer(), to = by.writable.getWriter(); out.catch(() => {}); /* der Fehler kommt schon beim Schreiben */ let at = 0;
  const gap = async (end: number) => { if (end > at) await to.write(new Uint8Array(end - at)); at = end; };
  for (const [v, start] of views) { await gap(start); if (v.byteLength) await to.write(new Uint8Array(v.buffer as ArrayBuffer, v.byteOffset, v.byteLength)); at += v.byteLength; }
  await gap(bytes); await to.close(); return new Uint8Array(await out);
}
const asked = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
/** So lange (ms) darf die Datenbank schweigen: In Safari antwortet sie manchmal nie, etwa nach dem Aufwachen. Dann wird gebaut. */ const PATIENCE = 2500;
const soon = <T>(p: Promise<T>): Promise<T> => { let late: ReturnType<typeof setTimeout>; return Promise.race([p, new Promise<never>((_, no) => { late = setTimeout(() => no(new Error('Vorrat: keine Antwort')), PATIENCE); })]).finally(() => clearTimeout(late)); };
/** Spielstand und Vorrat teilen sich den Platz, den der Browser dieser Seite gibt. So viel (Byte) bleibt darum immer frei. */ const SPARE = 1e8;
async function roomFor(bytes: number): Promise<boolean> { try { const { quota, usage } = await navigator.storage.estimate(); return quota === undefined || usage === undefined || quota - usage - bytes > SPARE; } catch { return true; /* Browser ohne Auskunft */ } }
const ended = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });

export class PropStore {
  private constructor(private db: IDBDatabase, private stand: string) {}
  static async open(stand = standOf((globalThis as { location?: Location }).location?.href ?? '')): Promise<PropStore | null> {
    if (!stand || typeof indexedDB === 'undefined' || typeof CompressionStream === 'undefined') return null;
    try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore(STORE); }; return new PropStore(await soon(asked(r)), stand); } catch { return null; }
  }
  /** Schlüssel: Stand, Fach (Gebiet und Stufe, `areaOf` in ./props), Zeitpunkt der Lieferung */ private shelfOf(area: string) { return IDBKeyRange.bound([this.stand, area], [this.stand, area, []]); }
  /** Alles aus diesem Fach; leer, wenn etwas nicht stimmt */
  async read(area: string): Promise<Map<string, Stored>> {
    const out = new Map<string, Stored>();
    try {
      const crates = await soon(asked(this.db.transaction(STORE).objectStore(STORE).getAll(this.shelfOf(area)))) as Crate[], full = await soon(Promise.all(crates.map((c) => unpacked(c.data))));
      crates.forEach((c, i) => { if (full[i]!.byteLength !== c.bytes) throw new Error('Vorrat: unvollständig'); for (const p of c.list as PackedProp[]) out.set(p.key, { ...(p.keeps === undefined ? {} : { keeps: p.keeps }), get: () => putTogether<PackedProp>(p, full[i]!) }); });
    } catch { out.clear(); } return out;
  }
  /** Gibt allen Platz her */
  async clear(): Promise<void> { try { const t = this.db.transaction(STORE, 'readwrite'), done = ended(t); t.objectStore(STORE).clear(); await done; } catch { /* dann eben nicht */ } }
  /** Legt Neues dazu und räumt auf: fremde Programmstände, zu lange nicht gebrauchte Gebiete. Reicht der Platz nicht, geht der ganze Vorrat: Der Spielstand hat Vorrang. */
  async write(area: string, fresh: readonly PackedProp[], all: readonly PackedProp[], had: number): Promise<void> { try { await this.put(area, fresh, all, had); } catch (e) { await this.clear(); throw e; } }
  private async put(area: string, fresh: readonly PackedProp[], /** alles, was diese Karte brauchte: gilt, wenn das Fach überliefe */ all: readonly PackedProp[], /** so viele lagen schon da */ had: number): Promise<void> {
    const over = had + fresh.length > MOST, props = over ? all : fresh;
    const crates: Crate[] = []; for (let i = 0; i < props.length; ) {
      const some: PackedProp[] = []; let size = 0; while (i < props.length && size < CRATE) { const p = props[i++]!; some.push(p); size += takeApart(p).bytes; }
      const { list, bytes, views } = takeApart(some); crates.push({ list, bytes, count: some.length, data: await packed(views, bytes) });
    }
    if (!(await roomFor(crates.reduce((n, c) => n + c.data.byteLength, 0)))) throw new Error('Vorrat: zu wenig Platz');
    const t = this.db.transaction(STORE, 'readwrite'), s = t.objectStore(STORE), done = ended(t); done.catch(() => {}); /* auch wenn schon vorher etwas wirft */ const now = Date.now(); if (over) s.delete(this.shelfOf(area)); crates.forEach((c, i) => s.put(c, [this.stand, area, now + i / 1000]));
    const keys = await asked(s.getAllKeys()) as [string, string, number][], last = new Map<string, number>(); for (const [stand, a, at] of keys) if (stand === this.stand) last.set(a, Math.max(last.get(a) ?? 0, at)); last.set(area, Infinity); for (const a of last.keys()) if (a.startsWith('hub')) last.set(a, Infinity); // dorthin geht es immer wieder
    const keep = new Set([...last].sort((a, b) => b[1] - a[1]).slice(0, AREAS).map((a) => a[0])); for (const k of keys) if (k[0] !== this.stand || !keep.has(k[1])) s.delete(k); await done;
  }
}
