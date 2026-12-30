import { Worker, parentPort } from 'node:worker_threads';
import { HEAP, type MasterMessage, type Work } from './threads';

/** Der Werkmeister (./threads): startet und beendet Prüfer und Hallen, sonst nichts. */
const FILES: Readonly<Record<Work, string>> = { pruefer: './pruefer.mjs', halle: './halle.mjs' }, all = new Map<number, Worker>(), port = parentPort!;
port.on('message', (m: MasterMessage) => {
  if ('stop' in m) { void all.get(m.stop)?.terminate(); return; }
  const id = m.start, file = Object.hasOwn(FILES, m.work) ? FILES[m.work] : null; if (!file) return; let why: string | null = null;
  const w = new Worker(new URL(file, import.meta.url), { workerData: { data: m.data, port: m.port }, transferList: [m.port], resourceLimits: HEAP[m.work] }); all.set(id, w);
  w.on('error', (e: NodeJS.ErrnoException) => { why = e.code === 'ERR_WORKER_OUT_OF_MEMORY' ? 'speicher' : (e.stack ?? e.message).slice(0, 2000); }); w.on('exit', (c) => { all.delete(id); port.postMessage({ gone: id, why: why ?? (c ? `Ende mit ${c}` : null) }); });
});
