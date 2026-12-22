import { parentPort, workerData } from 'node:worker_threads';
import { Fault } from '../fault';
import { type JobOptions, createJobs } from './jobs';

/** Helferfaden: Auftrag `{id, job, args}` → Antwort `{id, ok}` */
const port = parentPort!, jobs = createJobs(workerData as JobOptions) as Record<string, (...a: unknown[]) => unknown>;
port.on('message', async (m: { id: number; job: string; args: unknown[] }) => {
  try { port.postMessage({ id: m.id, ok: true, value: await jobs[m.job]!(...m.args) }); if (m.job === 'close') port.close(); }
  catch (e) { port.postMessage(e instanceof Fault ? { id: m.id, ok: false, fault: { status: e.status, code: e.code, message: e.message, extra: e.extra } } : { id: m.id, ok: false, error: e instanceof Error ? (e.stack ?? e.message) : String(e) }); }
});
port.postMessage({ id: 0, ok: true });
