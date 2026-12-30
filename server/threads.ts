/**
 * Weitere Fäden des Dienstes: die Prüfung einer Fassung und die Hallen, in denen Missionen mit veröffentlichtem Inhalt laufen. Beide kommen und gehen im Betrieb.
 * Der Hauptfaden spricht mit dem Netz und gibt darum gleich nach dem Start das Recht ab, Fäden zu starten (deploy/schranke.mjs). Das übernimmt ein eigener kleiner Faden, der Werkmeister:
 * Er kennt genau diese zwei Programme, nimmt nur Aufträge des Hauptfadens an und fasst selbst nie Inhalt an.
 */
import { MessageChannel, type MessagePort, Worker } from 'node:worker_threads';

export type Work = 'pruefer' | 'halle';
/** Speicher je Faden (MB). Der ganze Dienst hat 576 MiB; gemessen in docs/debugging/engine-h2.md. */
export const HEAP: Readonly<Record<Work, { maxOldGenerationSizeMb: number; maxYoungGenerationSizeMb: number }>> = { pruefer: { maxOldGenerationSizeMb: 176, maxYoungGenerationSizeMb: 16 }, halle: { maxOldGenerationSizeMb: 144, maxYoungGenerationSizeMb: 16 } };
export interface Thread { port: MessagePort; /** beendet ihn sofort */ stop(): void; /** Er ist fort: Grund, oder null, wenn er enden sollte */ gone: Promise<string | null> }
export interface Threads { start(work: Work, data: unknown): Thread; close(): Promise<void> }
export type MasterMessage = { start: number; work: Work; data: unknown; port: MessagePort } | { stop: number };
/** Was ein Faden als `workerData` bekommt */ export interface Given<T = unknown> { data: T; port: MessagePort }

/** `file`: das gebaute Programm des Werkmeisters. `lost`: Er ist unerwartet fort, dann ist der Dienst nicht mehr ganz. */
export function masterThreads(file: URL, lost: (e: unknown) => void): Threads {
  const w = new Worker(file, { workerData: { meister: true }, resourceLimits: { maxOldGenerationSizeMb: 24, maxYoungGenerationSizeMb: 4 } }), open = new Map<number, (why: string | null) => void>(); let n = 0, closing = false;
  const dead = (e: unknown) => { for (const f of open.values()) f('Der Werkmeister ist fort.'); open.clear(); if (!closing) { closing = true; lost(e); } };
  w.on('error', dead); w.on('exit', (c) => dead(new Error(`Werkmeister beendet (${c})`))); w.on('message', (m: { gone: number; why: string | null }) => { open.get(m.gone)?.(m.why); open.delete(m.gone); });
  return {
    start(work, data) {
      const id = ++n, { port1, port2 } = new MessageChannel(); let ended = false; const gone = new Promise<string | null>((ok) => open.set(id, (why) => { port1.close(); ok(ended ? null : why); }));
      w.postMessage({ start: id, work, data, port: port2 } satisfies MasterMessage, [port2]); return { port: port1, gone, stop: () => { ended = true; w.postMessage({ stop: id } satisfies MasterMessage); } };
    },
    close: async () => { closing = true; await w.terminate(); },
  };
}
