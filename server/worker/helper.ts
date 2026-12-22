import { Worker } from 'node:worker_threads';
import { Fault } from '../fault';
import { type Helper, type JobOptions, createJobs } from './jobs';

/** Aufträge im selben Faden, für Tests und die Steuerung ohne laufenden Dienst */
export function inlineHelper(o: JobOptions): Helper { const jobs = createJobs(o) as unknown as Record<string, (...a: unknown[]) => unknown>; return new Proxy({} as Helper, { get: (_t, k) => (k === 'then' ? undefined : async (...a: unknown[]) => jobs[String(k)]!(...a)) }); }
/** Aufträge in einem eigenen Faden. Stirbt er, meldet `lost`: Der Dienst beendet sich dann und wird neu gestartet. */
export async function threadHelper(file: URL, o: JobOptions, lost: (e: unknown) => void): Promise<Helper> {
  const w = new Worker(file, { workerData: o, resourceLimits: { maxOldGenerationSizeMb: 160 } }), open = new Map<number, { ok: (v: any) => void; no: (e: unknown) => void }>(); let n = 0, closing = false, dead: unknown = null;
  const fail = (e: unknown) => { dead ??= e ?? new Error('Helferfaden beendet'); for (const p of open.values()) p.no(e); open.clear(); if (!closing) lost(e); };
  await new Promise<void>((ok, no) => {
    open.set(0, { ok, no }); w.on('error', fail); w.on('exit', (c) => fail(new Error(`Helferfaden beendet (${c})`)));
    w.on('message', (m: { id: number; ok: boolean; value?: unknown; error?: string; fault?: ConstructorParameters<typeof Fault> | any }) => { const p = open.get(m.id); if (!p) return; open.delete(m.id); if (m.ok) p.ok(m.value); else p.no(m.fault ? new Fault(m.fault.status, m.fault.code, m.fault.message, m.fault.extra) : new Error(m.error)); });
  });
  return new Proxy({} as Helper, { get: (_t, k) => (k === 'then' ? undefined : (...args: unknown[]) => new Promise((ok, no) => { if (k === 'close') closing = true; if (dead) return k === 'close' ? ok(undefined) : no(dead); // ein toter Faden antwortet nie: sofort ablehnen, damit der Dienst zügig endet und neu startet
     const id = ++n; open.set(id, { ok, no }); w.postMessage({ id, job: String(k), args }); })) });
}
