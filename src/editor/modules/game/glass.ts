import type { PanelView } from '../../core/module';
import { h } from '../../ui/dom';
import { patiently } from '../../core/patience';
import type { Workshop } from './game/werkstatt';

/** Rahmen einer inneren Seite, der fest über seinem Platz im Fenster liegt. Beim Umordnen der Fenster hängte der Browser ihn sonst um und lüde ihn neu. */
export class Glass {
  private frame: HTMLIFrameElement | null = null; private box = h('div.ed-stage.gm-glass'); private ready: Promise<Workshop> | null = null; private place: HTMLElement | null = null; private view: PanelView | null = null;
  constructor(private title: string) {}
  get element(): HTMLElement { return this.box; } get window(): Window | null { return this.frame?.contentWindow ?? null; }
  /** Lädt die Seite beim ersten Gebrauch */
  open(): Promise<Workshop> {
    return (this.ready ??= (async () => { const f = h<HTMLIFrameElement>('iframe', { title: this.title, allow: 'autoplay; fullscreen; gamepad', src: new URL('editor/ausgabe/werkstatt.html', document.baseURI).href }); this.frame = f; this.box.append(f); document.getElementById('editor')!.append(this.box); this.lay(); await patiently({ done: () => !!f.contentWindow?.werkstatt, sign: () => f.contentDocument?.readyState ?? '', still: 30_000, every: 30, why: 'Die Werkstatt für eigene Spiele meldet sich nicht.' }); return f.contentWindow!.werkstatt!; })().catch((e) => { this.ready = null; this.frame?.remove(); throw e; }));
  }
  mount(place: HTMLElement, view: PanelView) { this.place = place; this.view = view; let raf = 0; const loop = () => { raf = requestAnimationFrame(loop); this.lay(); }; loop(); view.tidy.add(() => { cancelAnimationFrame(raf); this.place = this.view = null; this.lay(); }); }
  private last = '';
  private lay() {
    const p = this.place, on = !!p?.isConnected && !!this.view?.visible, r = on ? p!.getBoundingClientRect() : null, own = p?.closest('.ed-body')?.getBoundingClientRect(), key = r ? [r.left, r.top, r.width, r.height, own?.bottom, own?.right, !!p!.closest('.ed-float')].join() : ''; if (key === this.last) return; this.last = key; const s = this.box.style;
    if (!r) { /* `display: none` hält auch die Bildschleife der inneren Seite an */ s.display = 'none'; return; } const w = Math.max(0, Math.min(r.right, own?.right ?? r.right) - r.left), hh = Math.max(0, Math.min(r.bottom, own?.bottom ?? r.bottom) - r.top); Object.assign(s, { display: 'block', visibility: 'visible', left: `${r.left}px`, top: `${r.top}px`, width: `${w}px`, height: `${hh}px`, zIndex: p!.closest('.ed-float') ? '30' : '1' }); if (this.frame) { this.frame.style.width = '100%'; this.frame.style.height = '100%'; }
  }
}
