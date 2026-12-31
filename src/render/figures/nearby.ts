/**
 * Nahstufe der Figuren: Fährt die Kamera nah heran (Gespräch, Kamerafahrt), genügt das Netz der Spielwelt nicht mehr. Dann entsteht dasselbe Modell noch einmal mit allem,
 * was der Bauplan kennt (Lider, Nähte, Schnallen), und dem feinen Körper aus `imported/close/`. Gebaut wird in Schritten und schon, wenn der Held in die Nähe kommt (`prepare`);
 * eingewechselt wird es mit derselben Überblendung wie jede andere Stufe.
 */
import type * as THREE from 'three';
import { layDown, wake } from '../core/rest';
import type { FigureModel } from './model';
import type { Steps } from './core/tables';

/** So viele Nahnetze bleiben höchstens stehen (je rund 3 MB); so lange (ms) gilt eines noch als benutzt */
const KEEP = 6, FRESH = 5000;
interface Order { m: FigureModel; make: () => Steps<FigureModel>; steps: Steps<FigureModel> | null; /** gebaut, aber noch unterwegs zur Grafikkarte */ full: THREE.BufferGeometry | null; /** zuletzt verlangt */ at: number; /** zuletzt von einer Kamera, die schon heranfährt */ now: number; failed: boolean }
const orders = new Map<FigureModel, Order>();

/** Meldet an, wie die Nahstufe eines Modells entsteht. Verlangt wird sie über `m.finer`. */
export function offerClose(m: FigureModel, make: () => Steps<FigureModel>): void {
  m.finer = (now) => {
    const o = orders.get(m), at = performance.now(); if (!m.close) wake([m.solid]); /* vertritt die Nahstufe, bis sie steht */
    if (o) { o.at = at; if (now) o.now = at; return; }
    orders.set(m, { m, make, steps: null, full: null, at, now: now ? at : -Infinity, failed: false });
  };
}
/** Ist die Nahstufe da? Auch ja, wenn es keine gibt oder sie nicht zu bauen war: Warten hülfe dann nicht. */
export const closeReady = (m: FigureModel): boolean => !m.finer || !!m.close || !!orders.get(m)?.failed;
/** Baut höchstens `ms` Millisekunden an der zuletzt verlangten Nahstufe weiter. `bring` schafft das fertige Netz auf die Grafikkarte und sagt, wann es dort ist; erst dann gilt es. Bis eine Kamera heranfährt, bleibt es im Hauptspeicher: Vorsorglich hochgeladen belegten die Bewohner der Zuflucht 15 MB mehr. */
export function buildClose(ms: number, bring?: (g: THREE.BufferGeometry) => boolean, /** Ist dafür in diesem Bild Zeit? Gefragt wird nur, wenn es etwas zu tun gibt */ may: () => boolean = () => true): void {
  let next: Order | null = null;
  for (const o of orders.values()) if (!o.m.close && !o.failed && (!o.full || !bring || seen(o)) && (!next || o.at > next.at)) next = o;
  if (!next || !may()) return;
  if (next.full) { if (!bring || bring(next.full)) finish(next, next.full); return; }
  const end = performance.now() + ms;
  try {
    next.steps ??= next.make();
    do {
      const r = next.steps.next();
      if (r.done) { if (fits(next, r.value) && (!bring || (seen(next) && bring(next.full!)))) finish(next, next.full!); return; }
      if (r.value === 'wait') return;
    } while (performance.now() < end);
  } catch (e) { next.failed = true; next.steps = null; console.warn('Nahstufe fehlt:', next.m.key, e); }
}
/** Das Fertige übernehmen, wenn es passt */
function fits(o: Order, full: FigureModel): boolean {
  o.steps = null;
  // Das Skelett bleibt das der Spielfassung: Nur bei denselben Knochen passt das feine Netz darauf
  if (full.rig.names.join() !== o.m.rig.names.join()) { o.failed = true; full.geometry.dispose(); console.warn('Nahstufe hat andere Knochen:', o.m.key); return false; }
  o.full = full.geometry; layDown([o.full]); tidyUp(); return true;
}
function finish(o: Order, g: THREE.BufferGeometry): void {
  o.full = null; o.m.close = g; tidyUp();
}
/** Eine Kamera fährt gerade auf diese Figur zu */ const seen = (o: Order) => performance.now() - o.now < FRESH;
/** Nur die zuletzt gebrauchten bleiben */
function tidyUp(): void {
  const old = [...orders.values()].filter((x) => x.m.close || x.full).sort((a, b) => a.at - b.at);
  for (const x of old.slice(0, Math.max(0, old.length - KEEP))) if (performance.now() - x.at > FRESH) forgetClose(x.m);
}
/** Gibt die Nahstufe eines Modells frei; bei Bedarf entsteht sie neu. */
export function forgetClose(m: FigureModel): void { orders.get(m)?.full?.dispose(); orders.delete(m); m.close?.dispose(); m.close = undefined; }
