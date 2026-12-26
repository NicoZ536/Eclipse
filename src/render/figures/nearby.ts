/**
 * Nahstufe der Figuren: Fährt die Kamera nah heran (Gespräch, Kamerafahrt), genügt das Netz der Spielwelt nicht mehr. Dann entsteht dasselbe Modell noch einmal mit allem,
 * was der Bauplan kennt (Lider, Nähte, Schnallen), und dem feinen Körper aus `imported/close/`. Gebaut wird in Schritten und schon, wenn der Held in die Nähe kommt (`prepare`);
 * eingewechselt wird es mit derselben Überblendung wie jede andere Stufe.
 */
import type { FigureModel } from './model';
import type { Steps } from './core/tables';

/** So viele Nahnetze bleiben höchstens stehen (je rund 3 MB); so lange (ms) gilt eines noch als benutzt */
const KEEP = 6, FRESH = 5000;
interface Order { m: FigureModel; make: () => Steps<FigureModel>; steps: Steps<FigureModel> | null; /** zuletzt verlangt */ at: number; failed: boolean }
const orders = new Map<FigureModel, Order>();

/** Meldet an, wie die Nahstufe eines Modells entsteht. Verlangt wird sie über `m.finer`. */
export function offerClose(m: FigureModel, make: () => Steps<FigureModel>): void {
  m.finer = () => {
    const o = orders.get(m);
    if (o) { o.at = performance.now(); return; }
    orders.set(m, { m, make, steps: null, at: performance.now(), failed: false });
  };
}
/** Ist die Nahstufe da? Auch ja, wenn es keine gibt oder sie nicht zu bauen war: Warten hülfe dann nicht. */
export const closeReady = (m: FigureModel): boolean => !m.finer || !!m.close || !!orders.get(m)?.failed;
/** Baut höchstens `ms` Millisekunden an der zuletzt verlangten Nahstufe weiter. */
export function buildClose(ms: number): void {
  let next: Order | null = null;
  for (const o of orders.values()) if (!o.m.close && !o.failed && (!next || o.at > next.at)) next = o;
  if (!next) return;
  const end = performance.now() + ms;
  try {
    next.steps ??= next.make();
    do {
      const r = next.steps.next();
      if (r.done) { finish(next, r.value); return; }
      if (r.value === 'wait') return;
    } while (performance.now() < end);
  } catch (e) { next.failed = true; next.steps = null; console.warn('Nahstufe fehlt:', next.m.key, e); }
}
function finish(o: Order, full: FigureModel): void {
  o.steps = null;
  // Das Skelett bleibt das der Spielfassung: Nur bei denselben Knochen passt das feine Netz darauf
  if (full.rig.names.join() !== o.m.rig.names.join()) { o.failed = true; full.geometry.dispose(); console.warn('Nahstufe hat andere Knochen:', o.m.key); return; }
  o.m.close = full.geometry;
  const old = [...orders.values()].filter((x) => x.m.close).sort((a, b) => a.at - b.at);
  for (const x of old.slice(0, Math.max(0, old.length - KEEP))) if (performance.now() - x.at > FRESH) forgetClose(x.m);
}
/** Gibt die Nahstufe eines Modells frei; bei Bedarf entsteht sie neu. */
export function forgetClose(m: FigureModel): void { orders.delete(m); m.close?.dispose(); m.close = undefined; }
