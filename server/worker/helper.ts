import { type Helper, type JobOptions, createJobs } from './jobs';

export { threadHelper } from './thread';
/** Aufträge im selben Faden, für Tests und die Steuerung ohne laufenden Dienst */
export function inlineHelper(o: JobOptions): Helper { const jobs = createJobs(o) as unknown as Record<string, (...a: unknown[]) => unknown>; return new Proxy({} as Helper, { get: (_t, k) => (k === 'then' ? undefined : async (...a: unknown[]) => jobs[String(k)]!(...a)) }); }
