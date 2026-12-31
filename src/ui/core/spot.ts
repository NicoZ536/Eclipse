/**
 * Platz für Meldungen über offenen Fenstern: Sie dürfen weder Schrift noch Knöpfe verdecken. Gemessen wird, was wirklich im Bild steht,
 * denn wo Luft ist, hängt von Fenster, Schriftgröße und Bildschirm ab. Am liebsten steht die Meldung oben in der Mitte.
 */
export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Shape { w: number; h: number }
/** `hard`: Schrift und Knöpfe. `soft`: Bilder und Rollbereiche, dort steht sie nur, wenn sonst nichts frei ist. */
export interface Scene { areas: readonly Box[]; hard: readonly Box[]; soft: readonly Box[] }
export interface Spot { shape: number; x: number; y: number; /** verdeckte Fläche in Quadratpunkten, 0 = nichts */ over: number }

const AIR = 3, STEP = 6, shared = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
/** Bester Platz für eine der Formen (breiteste zuerst). Ist nirgends alles frei, der mit der kleinsten verdeckten Fläche. */
export function findSpot(shapes: readonly Shape[], { areas, hard, soft }: Scene): Spot | null {
  let best: Spot | null = null, least = Infinity; const main = areas[0]; if (!main) return null; const mid = (main.x0 + main.x1) / 2;
  shapes.forEach(({ w, h }, shape) => {
    for (const a of areas) {
      const width = a.x1 - a.x0 - w, height = a.y1 - a.y0 - h; if (width < 0 || height < 0) continue;
      for (let y = 0; ; y = Math.min(height, y + STEP)) {
        for (let x = 0; ; x = Math.min(width, x + STEP)) {
          const at: Box = { x0: a.x0 + x, y0: a.y0 + y, x1: a.x0 + x + w, y1: a.y0 + y + h }, wide: Box = { x0: at.x0 - AIR, y0: at.y0 - AIR + 1, x1: at.x1 + AIR, y1: at.y1 + AIR - 1 };
          let cost = Math.abs((at.x0 + at.x1) / 2 - mid) * 0.25 + (at.y0 - main.y0) * 0.6 + shape * 25;
          if (cost < least) { let over = 0; for (const q of hard) if ((over += shared(wide, q)) * 10 + cost >= least) break; cost += over * 10; for (const q of soft) if ((cost += (shared(at, q) / (w * h)) * 300) >= least) break; if (cost < least) { least = cost; best = { shape, x: at.x0, y: at.y0, over }; } }
          if (x >= width) break;
        }
        if (y >= height) break;
      }
    }
  });
  return best;
}

/** Steht an dieser Stelle weder Schrift noch Knopf? */
export const isFree = (at: Box, { hard }: Scene): boolean => hard.every((q) => !shared(at, q));

const box = (r: DOMRect): Box => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
const crop = (a: Box, b: Box): Box => ({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
/** Was in diesen Ebenen zu sehen ist, je Rollbereich auf seinen Ausschnitt beschnitten */
export function readScene(layers: readonly Element[], areas: Box[]): Scene {
  const hard: Box[] = [], soft: Box[] = [], range = document.createRange();
  const visit = (e: Element, view: Box) => {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (s.display === 'none' || +s.opacity < 0.05) return;
    const mine = crop(box(r), view), seen = s.visibility !== 'hidden' && mine.x1 - mine.x0 > 2 && mine.y1 - mine.y0 > 2, clips = s.overflowX !== 'visible' || s.overflowY !== 'visible';
    if (clips && !seen) return; if (seen && e.matches('.scroll')) soft.push(mine);
    if (e.matches('img,canvas,video,svg')) { if (seen) (r.width * r.height < 3600 ? hard : soft).push(mine); return; }
    if (seen && e.matches('button,input,select,textarea,a,[role=slider],[role=switch]')) { hard.push(mine); return; }
    const inner = clips ? mine : view;
    for (const n of e.childNodes) if (n.nodeType === 1) visit(n as Element, inner); else if (seen && n.nodeType === 3 && n.textContent!.trim()) { range.selectNodeContents(n); for (const q of range.getClientRects()) { const c = crop(box(q), inner); if (c.x1 - c.x0 > 2 && c.y1 - c.y0 > 2) hard.push(c); } }
  };
  const all = areas.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })); for (const l of layers) visit(l, all); return { areas, hard, soft };
}
