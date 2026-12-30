/** Bilder von Figuren und Gegenständen für Auswahllisten. Sie entstehen nacheinander, sobald sie zu sehen sind, und bleiben für die Sitzung. */
import type { Ctx } from '../core/module';
import { h } from './dom';
import { icon } from './icons';

interface Studio { thumb(s: { type: 'figure' | 'prop'; id: string }, size?: number): Promise<HTMLCanvasElement> }
/** null = lässt sich nicht aufnehmen */
const done = new Map<string, HTMLCanvasElement | null>(), wait: { run(): Promise<void> }[] = []; let busy = false;
async function pump() { if (busy) return; busy = true; try { /* zuletzt Verlangtes zuerst: Wer schon weitergesucht hat, wartet nicht auf Bilder, die er nicht mehr sieht */ for (let x = wait.pop(); x; x = wait.pop()) { await x.run().catch(() => {}); await new Promise((r) => setTimeout(r, 25)); } } finally { busy = false; } }
/** Bis das Bild da ist, und wo es keines gibt, steht ein Zeichen */
export function portrait(ctx: Ctx, type: 'figure' | 'prop', id: string, sign: string): HTMLElement {
  const key = `${type}:${id}`, box = h('span.fk-face', icon(sign)), show = (c: HTMLCanvasElement) => { const n = h<HTMLCanvasElement>('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d')!.drawImage(c, 0, 0); box.replaceChildren(n); }, have = done.get(key); if (have) { show(have); return box; } if (have === null || !id) return box;
  const seen = new IntersectionObserver((l) => { if (!l.some((e) => e.isIntersecting)) return; seen.disconnect(); wait.push({ async run() { const got = done.get(key); if (got) { show(got); return; } if (!box.isConnected || got === null) return; try { const c = await ctx.game.need().part<Studio>('assets').thumb({ type, id }, 144); done.set(key, c); show(c); } catch { done.set(key, null); } } }); void pump(); }); seen.observe(box); return box;
}
