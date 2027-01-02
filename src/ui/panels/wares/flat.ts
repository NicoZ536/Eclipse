/**
 * Bild als PNG. Das Packen hielt den Hauptfaden je Bild 10 bis 40 ms an, und beim ersten Betreten der Zuflucht liefen zwei Dutzend davon mitten im Laden. Ein Helfer packt nebenher; gezeichnet wird hier, denn SVG lesen Helfer nicht.
 * Fehlen Helfer oder Leinwand ohne Seite (ältere Browser, Tests), packt die Seite selbst wie früher.
 */
interface Packer { worker: Worker; /** Antwort auf das Bild, das er gerade hat */ answer: ((b: Blob | null) => void) | null }
/** So lange (ms) ohne Arbeit endet der Helfer; so lange darf ein Bild brauchen */ const IDLE = 4000, PATIENCE = 8000;
let packer: Packer | null = null, off = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined', rest: ReturnType<typeof setTimeout> | undefined;
function end(broken = false): void { if (broken) off = true; const p = packer; packer = null; p?.worker.terminate(); p?.answer?.(null); }
function hire(): Packer {
  if (packer) return packer; const worker = new Worker(new URL('./flat.worker.ts', import.meta.url), { type: 'module' }), p: Packer = { worker, answer: null };
  worker.onmessage = ({ data }: MessageEvent<Blob | null>) => { const { answer } = p; p.answer = null; answer?.(data); }; worker.onerror = () => end(true); return (packer = p);
}
/** Aufrufe nacheinander: Der Helfer hat immer nur ein Bild */
async function aside(img: HTMLImageElement, size: number): Promise<Blob | null> {
  clearTimeout(rest); const p = hire(), c = new OffscreenCanvas(size, size), pen = c.getContext('2d'); if (!pen) return null; pen.drawImage(img, 0, 0, size, size); const picture = c.transferToImageBitmap();
  const late = setTimeout(() => end(true), PATIENCE); try { return await new Promise<Blob | null>((ok) => { p.answer = ok; p.worker.postMessage(picture, [picture]); }); } finally { clearTimeout(late); rest = setTimeout(end, IDLE); }
}
function here(img: HTMLImageElement, size: number): Promise<Blob | null> { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')!.drawImage(img, 0, 0, size, size); return new Promise((ok) => c.toBlob(ok)); }
export async function flatPicture(img: HTMLImageElement, size: number): Promise<Blob | null> {
  if (!off) { try { const b = await aside(img, size); if (b) return b; } catch { /* dann hier */ } off = true; } return here(img, size);
}
