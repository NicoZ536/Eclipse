import type { Ctx } from '../../core/module';
import { h } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { CATS, type Entry } from './catalog';
import type { AssetPart } from './game';
import type { AssetStore } from './store';
import { drawWave, waves } from './waves';

const SIZE = 144;
/** Kleine Vorschaubilder: entstehen erst, wenn eine Kachel zu sehen ist; Modelle nacheinander, damit das Spiel nicht stockt. */
export class Thumbs {
  private have = new Map<string, HTMLCanvasElement>(); private queue: { key: string; e: Entry }[] = []; private busy = false; private bad = new Set<string>(); private wanted = new Map<string, Set<HTMLElement>>();
  constructor(private ctx: Ctx, private store: AssetStore) { ctx.game.bus.on('gone', () => { this.queue = []; this.busy = false; }); }
  private part() { return this.ctx.game.kit?.part<AssetPart>('assets') ?? null; }
  /** Nach dem Austausch eines Modells gilt sein altes Bild nicht mehr */ forget(key?: string) { if (key) { this.have.delete(key); this.bad.delete(key); } else { this.have.clear(); this.bad.clear(); } }
  url(e: Entry): string | undefined { if (e.shy) return undefined; if (e.own) return this.store.url(e.own); if (!e.path) return undefined; const swap = this.store.section.data.swaps[e.path]; if (swap?.startsWith('asset:')) return this.store.url(swap.slice(6)); return this.address(swap ?? e.path); }
  address(path: string): string | undefined { if (path.startsWith('public/')) return new URL(path.slice(7), document.baseURI).href; return this.part()?.address(path); }
  of(e: Entry): HTMLElement {
    const box = h('div.as-thumb'), sign = () => box.replaceChildren(icon(CATS[e.cat][1])), kind = e.own ? this.store.files[e.own]?.kind : null; if (e.shy) { box.append(icon('lock')); box.title = 'Private Aufnahme, gesperrt'; return box; }
    if (e.cat === 'image' || kind === 'image') { const u = this.url(e); if (u) { const img = h<HTMLImageElement>('img', { src: u, alt: '', loading: 'lazy', draggable: 'false' }); img.onerror = sign; box.append(img); } else sign(); return box; }
    if (e.cat === 'sound' || e.cat === 'music' || kind === 'sound') { const u = this.url(e), c = h<HTMLCanvasElement>('canvas.as-wave'); box.append(c); if (u) { const paint = () => { const w = waves.get(u); if (w && c.isConnected) drawWave(c, w, { gain: Math.min(10, 0.92 / Math.max(0.05, 10 ** (w.peak / 20))), colour: e.cat === 'music' ? '#e78fd0' : '#8fce86' }); }; if (waves.get(u)) requestAnimationFrame(paint); else setTimeout(() => { if (c.isConnected) waves.load(u).then(paint, sign); }, 150); } return box; }
    if (e.cat === 'font' || kind === 'font') { const u = this.url(e); box.append(h('span.as-font', 'Aa')); if (u) useFont(u).then((f) => { (box.firstChild as HTMLElement).style.fontFamily = `"${f}"`; }, sign); return box; }
    if (e.cat === 'symbol') { const g = this.part()?.glyph(e.sub); if (g) box.innerHTML = g; else sign(); return box; }
    if (e.key.startsWith('fx:') || e.cat === 'other') { box.append(icon(e.cat === 'other' ? 'folder' : 'effect')); return box; }
    const got = this.have.get(e.key); if (got) { box.append(copy(got)); return box; } sign(); if (this.bad.has(e.key)) return box; let s = this.wanted.get(e.key); if (!s) this.wanted.set(e.key, (s = new Set())); s.add(box); setTimeout(() => { if (box.isConnected && !this.have.has(e.key)) { if (!this.queue.some((q) => q.key === e.key)) this.queue.push({ key: e.key, e }); void this.pump(); } }, 180); return box;
  }
  private async pump(): Promise<void> {
    if (this.busy) return; this.busy = true; try { while (this.queue.length) {
      const { key, e } = this.queue.pop()!, want = [...(this.wanted.get(key) ?? [])].filter((b) => b.isConnected); if (!want.length) { this.wanted.delete(key); continue; } const p = this.part(); if (!p) break; let c: HTMLCanvasElement;
      try { if (e.cat === 'texture') { c = document.createElement('canvas'); p.drawTexture(e.sub, c, e.sub === 'detail' || e.sub.startsWith('ground/') ? 0 : -1); } else if (e.cat === 'particle') { c = document.createElement('canvas'); p.drawSprite(e.sub, c); } else if (e.subject) c = await p.thumb(e.own && this.store.files[e.own]?.ext === 'bin' ? { type: 'bin', url: this.store.url(e.own)! } : e.subject, SIZE); else throw new Error('ohne Bild'); } catch { this.bad.add(key); continue; }
      this.have.set(key, c); if (this.have.size > 500) this.have.delete(this.have.keys().next().value!); for (const b of this.wanted.get(key) ?? []) if (b.isConnected) b.replaceChildren(copy(c)); this.wanted.delete(key); await new Promise((r) => setTimeout(r, 30));
    } } finally { this.busy = false; }
  }
}
const copy = (c: HTMLCanvasElement) => { const n = h<HTMLCanvasElement>('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d')!.drawImage(c, 0, 0); return n; };
const fonts = new Map<string, Promise<string>>(); let nr = 0;
/** Macht eine Schriftdatei unter einem eigenen Namen im Editor nutzbar. */
export function useFont(url: string): Promise<string> { let p = fonts.get(url); if (!p) { const name = `vorschau-${++nr}`; fonts.set(url, (p = new FontFace(name, `url("${url}")`).load().then((f) => { document.fonts.add(f); return name; }))); } return p; }
