/** Helfer von `./flat.ts`: packt ein fertig gezeichnetes Bild als PNG */
const port = self as unknown as { onmessage: ((e: MessageEvent<ImageBitmap>) => void) | null; postMessage(m: Blob | null): void };
port.onmessage = async ({ data }) => {
  try { const c = new OffscreenCanvas(data.width, data.height); c.getContext('2d')!.drawImage(data, 0, 0); data.close(); port.postMessage(await c.convertToBlob()); } catch { port.postMessage(null); }
};
