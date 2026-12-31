/** Packt und entpackt ruhende Netze neben dem Hauptfaden (beds.ts). `size`: Länge des Ausgepackten bzw. nach dem Packen die des Umgeordneten, beides braucht das Auspacken auf der Stelle. */
import { loosen, squeeze } from './squeeze';
import type { RestJob } from './beds';
const port = self as unknown as { onmessage: ((e: { data: RestJob }) => void) | null; postMessage(m: unknown, move: ArrayBuffer[]): void };
const run = async (b: Uint8Array<ArrayBuffer>, by: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(by)).arrayBuffer());
port.onmessage = async ({ data: { id, data, pack, lanes, size } }) => {
  try {
    if (pack) { const b = squeeze(new Uint8Array(data), lanes), out = (await run(b, new CompressionStream('deflate-raw'))).buffer; port.postMessage({ id, data: out, size: b.length }, [out]); }
    else { const out = loosen(await run(new Uint8Array(data), new DecompressionStream('deflate-raw')), lanes, size).buffer; port.postMessage({ id, data: out, size }, [out]); }
  } catch { port.postMessage({ id, data: null, size: 0 }, []); }
};
