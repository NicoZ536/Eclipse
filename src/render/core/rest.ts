/**
 * Netze, deren Zahlen gerade niemand liest, liegen gepackt im Speicher. Nach dem Hochladen braucht sie nur noch, wer nachmisst, und nach einem Kontextverlust Three.js; Gegner anderer Gebiete warten auf ihren Besuch.
 * Ein Helfer packt sie verlustfrei auf weniger als die Hälfte, erst danach geht das Original. Für alle anderen ändert sich nichts: Wer `array` liest, bekommt dieselben Zahlen. Sind sie gepackt, packt der Zugriff
 * sie auf der Stelle aus (einige ms); wer es vorher weiß, lässt sie mit `wake` nebenher auspacken. Ohne Helfer (Tests, Node, alte Browser) bleibt alles ausgepackt.
 */
import type * as THREE from 'three';
import { waitFor, type Steps } from '../figures/core/tables';
import { inflate } from './inflate';
import { RAW, ROWS, STEPS, loosen, type Lane } from './squeeze';

type Attr = THREE.BufferAttribute;
interface Napping { nap?: { of: Bed; i: number } }
/** So oft (ms) wird nachgesehen */ const LOOK = 2000, /** so viele Runden muss es still sein */ CALM = 2, /** ab so viel Byte lohnt es */ LEAST = 12_000, /** so lange (ms) wartet, wer auspacken lässt; danach geht es sofort */ PATIENCE = 2000, /** so lange (ms) bleibt der Helfer ohne Arbeit */ IDLE = 6000;
export interface RestJob { id: number; data: ArrayBuffer; pack: boolean; lanes: Lane[]; size: number }
export interface RestWorker { postMessage(m: unknown, move?: ArrayBuffer[]): void; terminate(): void; onmessage: ((e: { data: { id: number; data: ArrayBuffer | null; size: number } }) => void) | null; onerror: ((e: unknown) => void) | null }

/** Einige Felder, die zusammen ruhen und zusammen aufwachen */
class Bed {
  /** ausgepackt; null = nur gepackt da */ own: THREE.TypedArray[] | null; private packed: Uint8Array<ArrayBuffer> | null = null; /** Länge vor dem letzten Packschritt */ private mid = 0; readonly lanes: Lane[] = []; private versions: number[] = []; private readonly kinds: { make: new (b: ArrayBufferLike, o: number, l: number) => THREE.TypedArray; at: number; length: number }[] = []; readonly bytes: number;
  /** seit der letzten Runde gelesen */ used = true; calm = 0; /** bleibt ausgepackt */ held = false; /** Auftrag beim Helfer */ busy = false; /** jemand hat eigene Felder eingesetzt: ab da gewöhnliche Felder */ done = false;
  constructor(private readonly fields: Attr[]) {
    this.own = fields.map((a) => a.array); let at = 0; for (const [i, x] of this.own.entries()) { const wide = fields[i]!.itemSize * x.BYTES_PER_ELEMENT; this.lanes.push({ at, bytes: x.byteLength, wide, how: x instanceof Uint16Array ? STEPS : x.BYTES_PER_ELEMENT === 4 && wide > 4 ? ROWS : RAW }); this.kinds.push({ make: x.constructor as never, at, length: x.length }); at += (x.byteLength + 3) & ~3; } this.bytes = at;
    fields.forEach((a, i) => { (a as Napping).nap = { of: this, i }; Object.defineProperty(a, 'array', READ); });
  }
  sizeOf(i: number) { const k = this.kinds[i]!; return (i + 1 < this.kinds.length ? this.kinds[i + 1]!.at : this.bytes) - k.at; }
  read(i: number): THREE.TypedArray { this.used = true; if (!this.own) { rest.rushed++; rest.tell?.(this.fields[i]!, this.bytes); this.fill(loosen(inflate(this.packed!, this.mid), this.lanes, this.bytes).buffer); } return this.own![i]!; }
  /** Eigene Felder eingesetzt: Alle werden wieder gewöhnlich */
  leave(i: number, x: THREE.TypedArray) { this.read(i); this.own![i] = x; this.done = true; this.fields.forEach((a, k) => { delete (a as Napping).nap; Object.defineProperty(a, 'array', { value: this.own![k], writable: true, enumerable: true, configurable: true }); }); }
  private fill(b: ArrayBuffer) { this.own = this.kinds.map((k) => new k.make(b, k.at, k.length)); this.calm = 0; }
  private same() { return this.fields.every((a, i) => a.version === this.versions[i]); }
  /** Ruht schon lange genug; das Gepackte von früher gilt, solange niemand etwas geändert hat */
  settle(): boolean { if (!this.packed || !this.same()) { this.packed = null; return false; } this.own = null; return true; }
  copy(): ArrayBuffer { const out = new Uint8Array(this.bytes); this.versions = this.fields.map((a) => a.version); this.own!.forEach((x, i) => out.set(new Uint8Array(x.buffer, x.byteOffset, x.byteLength), this.kinds[i]!.at)); return out.buffer; }
  /** Antwort des Helfers */
  packedAs(b: ArrayBuffer, mid: number) { if (this.done || !this.same()) return; this.packed = new Uint8Array(b); this.mid = mid; if (!this.used && !this.held) this.own = null; }
  openedAs(b: ArrayBuffer) { if (!this.own && b.byteLength === this.bytes) { this.used = true; this.fill(b); } }
  give(): ArrayBuffer { return this.packed!.slice().buffer; }
}
/** Ein gemeinsames Paar für alle Felder: So behalten sie dieselbe innere Form, und Three.js liest sie so schnell wie zuvor */
const READ: PropertyDescriptor = { configurable: true, enumerable: true, get(this: Napping) { const n = this.nap!; return n.of.read(n.i); }, set(this: Napping, x: THREE.TypedArray) { const n = this.nap!; n.of.leave(n.i, x); } };

const browserWorker = (): RestWorker => new Worker(new URL('./rest.worker.ts', import.meta.url), { type: 'module' }) as unknown as RestWorker;
const jobs = new Map<number, { bed: Bed; pack: boolean }>(); let beds: WeakRef<Bed>[] = [], worker: RestWorker | null = null, count = 0, idle = 0, ticking = false;
/** Stellschrauben und Zähler für Tests und Werkzeuge: `rushed` = so oft musste auf der Stelle ausgepackt werden, `tell` nennt das Feld */
export const rest = { spawn: browserWorker as () => RestWorker, /** Während eine Karte entsteht, wird nur ausgepackt: Packen nähme dem Aufbau Rechenzeit weg */ hush: false, off: typeof Worker === 'undefined' || typeof CompressionStream === 'undefined', rushed: 0, tell: null as ((a: Attr, bytes: number) => void) | null, look, sizes: () => { let raw = 0, packed = 0, n = 0; for (const r of beds) { const b = r.deref(); if (!b) continue; n++; if (b.own) raw += b.bytes; else packed += b.bytes; } return { n, raw, packed }; } };

function post(bed: Bed, pack: boolean): boolean {
  if (rest.off) return false;
  if (!worker) { try { worker = rest.spawn(); } catch { rest.off = true; return false; } const w = worker; w.onmessage = ({ data: { id, data, size } }) => { const j = jobs.get(id); jobs.delete(id); if (j) { j.bed.busy = false; if (!data) { if (j.pack) j.bed.done = true; } else if (j.pack) j.bed.packedAs(data, size); else j.bed.openedAs(data); } idle = performance.now(); if (!jobs.size) next(); }; w.onerror = () => { rest.off = true; for (const j of jobs.values()) j.bed.busy = false; jobs.clear(); w.terminate(); worker = null; }; }
  const data = pack ? bed.copy() : bed.give(), id = ++count; bed.busy = true; jobs.set(id, { bed, pack }); worker.postMessage({ id, data, pack, lanes: bed.lanes, size: bed.bytes } satisfies RestJob, [data]); return true;
}
/** Das nächste Stück packen; immer nur eines, damit Eiliges nicht warten muss */
function next(): void { if (rest.hush) return; for (const r of beds) { const b = r.deref(); if (b && ripe(b) && !b.settle()) { post(b, true); return; } } }
const ripe = (b: Bed) => !!b.own && !b.used && !b.held && !b.done && !b.busy && b.calm >= CALM;
/** Eine Runde: Wer seit der letzten nicht gelesen wurde, darf bald ruhen */
function look(): void {
  let gone = false; for (const r of beds) { const b = r.deref(); if (!b || b.done) { gone = true; continue; } if (!b.own) continue; if (b.used) { b.used = false; b.calm = 0; } else b.calm++; }
  if (gone) beds = beds.filter((r) => { const b = r.deref(); return b && !b.done; }); if (!jobs.size) next();
  if (worker && !jobs.size && performance.now() - idle > IDLE) { worker.terminate(); worker = null; }
}
function tick(): void { look(); if (rest.off) ticking = false; else setTimeout(tick, LOOK); }

type Many = Iterable<THREE.BufferGeometry | null | undefined>;
const fieldsOf = (g: THREE.BufferGeometry): Attr[] => [...Object.values(g.attributes), ...(g.index ? [g.index] : [])] as Attr[];
/** Diese Netze dürfen ruhen, gemeinsam. Nur für Netze, die nach dem Bau niemand mehr ändert; was schon ruhen darf, bleibt in seiner Gruppe. */
export function layDown(list: Many, held = false): void {
  if (rest.off) return; const all = new Set<Attr>(); for (const g of list) if (g) for (const a of fieldsOf(g)) if (!(a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute && !(a as Napping).nap) all.add(a);
  let n = 0; for (const a of all) n += a.array.byteLength; if (n < LEAST) return;
  const b = new Bed([...all]); b.held = held; beds.push(new WeakRef(b)); if (!ticking) { ticking = true; setTimeout(tick, LOOK); }
}
const bedsOf = (list: Many): Set<Bed> => { const out = new Set<Bed>(); for (const g of list) if (g) { for (const k in g.attributes) { const n = (g.attributes[k] as Napping).nap; if (n) out.add(n.of); } const n = (g.index as Napping | null)?.nap; if (n) out.add(n.of); } return out; };
/** Sind Felder davon gerade nur gepackt da? */ export const asleep = (g: THREE.BufferGeometry): boolean => { for (const b of bedsOf([g])) if (!b.own) return true; return false; };
/** Nebenher auspacken lassen */ export function wake(list: Many): void { for (const b of bedsOf(list)) { b.used = true; if (!b.own && !b.busy) post(b, false); } }
/** … und darauf warten; am Stück gebaut (`finishSteps`) packt erst der Zugriff aus */
export function* wakeSteps(list: Many): Steps { const all = bedsOf(list); let some = false; for (const b of all) { b.used = true; if (!b.own) { some = true; if (!b.busy) post(b, false); } } if (some) yield* waitFor(() => { for (const b of all) if (!b.own && b.busy) return false; return true; }, PATIENCE); }
/** Bleibt ausgepackt, solange es gilt: Modelle der Karte, auf der man gerade steht */ export function hold(list: Many, on: boolean): void { for (const b of bedsOf(list)) b.held = on; }
/** Damit ist jetzt sicher niemand mehr beschäftigt: gleich packen statt erst nach einer Weile */ export function restNow(list: Many): void { for (const b of bedsOf(list)) if (b.own && !b.held) { b.used = false; b.calm = CALM; } if (!jobs.size) next(); }
/** Größe eines Felds in Byte, ohne es zu wecken */ export const bytesOf = (a: object): number => { const n = (a as Napping).nap; return n ? n.of.sizeOf(n.i) : ((a as { array?: ArrayBufferView }).array?.byteLength ?? 0); };
