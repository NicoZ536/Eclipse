import { workerData } from 'node:worker_threads';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { ContentFile, ReleaseFile } from '../../src/contracts/release';
import type { Given } from '../threads';
import type { Verdict } from './store';
import { type StoredFile, checkDraft, readDraft } from './check';

/** Prüfauftrag: entweder ein eingereichter Entwurf oder, nach einem Programm-Update, der gespeicherte Inhalt */
export interface CheckJob { draft: Uint8Array | null; body: Uint8Array | null; files: ReleaseFile[]; stored: [string, StoredFile][]; play?: number }
export type CheckReply = { done: number; of: number } | { verdict: Verdict };
export function runCheck(j: CheckJob, tick?: (done: number, of: number) => void, now?: () => number): Verdict {
  try {
    const d = j.draft ? readDraft(j.draft) : { name: '', lines: [], sections: (JSON.parse(gunzipSync(j.body!).toString('utf8')) as ContentFile).sections as Record<string, unknown>, files: j.files }, r = checkDraft(d, new Map(j.stored), { play: j.play, tick, now });
    return { sum: r.sum, body: r.text ? gzipSync(r.text, { level: 9 }) : null, findings: r.findings, counts: r.counts, files: r.files, bytes: r.bytes, maps: r.maps };
  } catch (e) { return { sum: '', body: null, findings: [{ level: 'error', text: e instanceof Error ? e.message.slice(0, 600) : String(e) }], counts: {}, files: [], bytes: 0, maps: [] }; }
}
/** Als eigener Faden: eine Prüfung, dann ist er fertig */
if (workerData?.port) { const { data, port } = workerData as Given<CheckJob>; port.postMessage({ verdict: runCheck(data, (done, of) => port.postMessage({ done, of } satisfies CheckReply), () => performance.now()) } satisfies CheckReply); port.close(); }
