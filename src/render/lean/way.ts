/** Der sparsame Weg zur Grafik (stateTrim.ts, uniformPack.ts) zum An- und Abstellen. Eigene Datei: Der Titel lädt sie nicht. */
import { lane, tuned } from '../core/context';
import { trimState } from './stateTrim';
import { packUniforms } from './uniformPack';

/** Programme, die auf ihren ursprünglichen Text zurückfielen */ export const failed = new Set<string>();
let undo: (() => void) | null = null;
export const leanOn = () => !!undo;
/** Vor Three.js einrichten: am neuen Kontext oder solange er verloren ist */
export function fit(ctx: WebGL2RenderingContext) { const a = trimState(ctx), b = packUniforms(ctx, (name) => failed.add(name)); undo = () => { b(); a(); }; }
/** Alle Umleitungen vom Kontext nehmen, auch die aus context.ts: Der Renderer setzt seine nach dem Wiederherstellen neu */
export function strip(ctx: WebGL2RenderingContext) { undo?.(); undo = null; for (const k of Object.keys(ctx)) delete (ctx as unknown as Record<string, unknown>)[k]; tuned.delete(ctx); }

const LONGEST = 8000;
const heard = (c: EventTarget, name: string) => new Promise<boolean>((ok) => { const t = setTimeout(() => ok(false), LONGEST); c.addEventListener(name, () => { clearTimeout(t); setTimeout(() => ok(true), 50); }, { once: true }); });
/**
 * Weg mitten im Spiel wechseln: den Kontext abgeben und zurückholen, wie es iOS bei Speichernot tut. Danach entstehen alle Programme neu, und beide Wege zeichnen dieselbe Szene. false: Das Gerät kann es nicht oder gibt das Bild nicht zurück.
 */
export async function takeWay(on: boolean): Promise<boolean> {
  const { ctx } = lane, ext = ctx?.getExtension('WEBGL_lose_context'); if (!ctx || !ext || ctx.isContextLost()) return false; const canvas = ctx.canvas as HTMLCanvasElement;
  const gone = heard(canvas, 'webglcontextlost'); ext.loseContext(); if (!(await gone)) return false; strip(ctx); if (on) fit(ctx);
  const back = heard(canvas, 'webglcontextrestored'); ext.restoreContext(); return back;
}
