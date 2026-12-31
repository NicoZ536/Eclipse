/** Lädt eine Modelldatei. Die Adressen tragen eine Prüfsumme, sie bleiben also im Zwischenspeicher, bis sich das Modell ändert. */
import { swaps } from '../../core/swap';
import * as make from './build';
import { decodeModel, decodeSteps, openModel, type MeshData } from './format';
import type { Steps } from '../figures/core/tables';

export interface ImportedModel { name: string; data: MeshData; /** Aufbau zu Figur, Gegenstand oder Requisite */ make: typeof make; /** Packt in Schritten aus, falls die Felder schon wieder freigegeben sind */ open?(): Steps; /** Die ausgepackten Felder gleich wieder loslassen */ close?(): void }

/** So lange (ms) bleiben ausgepackte Felder nach dem letzten Zugriff liegen, */ export const HOLD = 4000; /** … und wenn nach dem Laden noch niemand danach gefragt hat: Für spätere Gebiete kommen viele Dateien auf einmal */ const UNREAD = 1500, ROUND = 1000;
/** Ausgepackt, zuletzt gebraucht wann? */ const unpacked = new Map<StoredModel, number>(), /** seit dem Laden ungelesen */ unread = new WeakSet<StoredModel>(); let sweeping = false;
function sweep(): void {
  const now = performance.now(); for (const [m, at] of unpacked) if (now - at >= (unread.has(m) ? UNREAD : HOLD)) { unpacked.delete(m); m.close(); }
  sweeping = unpacked.size > 0; if (sweeping) setTimeout(sweep, ROUND);
}
/**
 * Ausgepackt belegt eine Datei das Sechsfache, gebraucht wird sie nur, solange daraus Netze entstehen. Danach bleibt allein die gepackte Fassung liegen; wer später noch einmal daraus baut,
 * packt sie wieder aus (im Mittel 1 bis 9 ms). Das Ergebnis ist dasselbe, und das Netz wird dafür nicht gebraucht.
 */
class StoredModel implements ImportedModel {
  readonly make = make; private held: MeshData | null = null;
  constructor(readonly name: string, private raw: ArrayBuffer | null) {}
  get data(): MeshData { this.held ??= decodeModel(this.raw!); this.touch(); return this.held; }
  /** Werkzeuge setzen eigene Felder ein; die Datei gilt dann nicht mehr */ set data(d: MeshData) { this.held = d; this.raw = null; }
  *open(): Steps { if (!this.held) { const d = yield* decodeSteps(this.raw!); this.held ??= d; } this.touch(); }
  close(): void { if (this.raw) this.held = null; }
  private touch(): void { if (!this.raw) return; unread.delete(this); unpacked.set(this, performance.now()); if (!sweeping) { sweeping = true; setTimeout(sweep, ROUND); } }
}
const URLS = import.meta.glob<string>('./data/*.bin', { query: '?url&no-inline', import: 'default', eager: true });

/** Feine Körper für Nahaufnahmen; nicht jede Figur hat einen */ const CLOSE = import.meta.glob<string>('./close/*.bin', { query: '?url&no-inline', import: 'default', eager: true });

export async function loadModel(name: string, /** Wartet gerade jemand darauf? */ wanted: () => boolean = () => true, /** Hat ein Helfer sie schon gelesen? */ known: () => boolean = () => false): Promise<ImportedModel> {
  const url = swaps.get(`models/${name}`) ?? URLS[`./data/${name}.bin`];
  if (!url) throw new Error(`Modelldatei ${name}.bin fehlt`);
  return read(name, url, wanted, known);
}
/** Der feine Körper; ohne eigene Datei der gewöhnliche */
export const loadClose = (name: string): Promise<ImportedModel> => { const url = swaps.has(`models/${name}`) ? undefined : CLOSE[`./close/${name}.bin`]; return url ? read(name, url) : loadModel(name); };
/** So lange (ms) wird am Stück gelesen */ const SPAN = 6;
async function read(name: string, url: string, wanted: () => boolean = () => true, known: () => boolean = () => false): Promise<ImportedModel> {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`Modelldatei ${name}: ${answer.status}`);
  const raw = await answer.arrayBuffer(), model = new StoredModel(name, raw); if (known()) return model;
  if (!wanted()) { openModel(raw); return model; } // vorsorglich geholt: Ist sie heil und ganz, wird sie erst ausgepackt, wenn jemand daraus baut
  const steps = model.open();
  for (let from = performance.now(); ; ) { const r = steps.next(); if (r.done) { unread.add(model); return model; } if (performance.now() - from > SPAN) { await new Promise((ok) => setTimeout(ok, 0)); from = performance.now(); } }
}
