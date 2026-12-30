import { swaps } from '../../core/swap';
import { forgetFigures } from '../../render/figures';
import { forgetImported, importedSettled } from '../../render/imported';
import { propCache } from '../../render/props';
import type { GameSession } from '../../contracts/app';
import type { LevelMap } from '../../contracts/sim';
import { packFiles } from '../files';
import type { Applied, Applier, ViewHost } from '../section';
import { type AssetsData, isPrivatePath, kindOfPath, shape } from '../shape/assets';
import { assetId, isAssetRef } from '../shape/sounds';

/** Bilder und Schriften, die der Bau umbenennt: Projektpfad → Adresse */
const BUILT: Record<string, string> = { ...import.meta.glob<string>('../../ui/panels/stations/portraits/*.webp', { eager: true, query: '?url', import: 'default' }), ...import.meta.glob<string>('../../ui/cursor/*.png', { eager: true, query: '?url&no-inline', import: 'default' }), ...import.meta.glob<string>('../../ui/fonts/*.woff2', { eager: true, query: '?url', import: 'default' }) };
const BINS = import.meta.glob<string>('../../render/imported/{data,close}/*.bin', { eager: true, query: '?url&no-inline', import: 'default' });
const root = () => `${import.meta.env?.BASE_URL ?? './'}`;
/** Adresse, unter der das Spiel eine Datei des Projekts lädt */
export function addressOfPath(path: string): string | undefined { if (isPrivatePath(path)) return undefined; if (path.startsWith('public/')) return root() + path.slice('public/'.length); const key = path.replace(/^src\//, '../../'); return BUILT[key] ?? BINS[key]; }
const stem = (path: string) => path.slice(path.lastIndexOf('/') + 1).replace(/\.\w+$/, '');

/** Tauscht Bilder überall: in Bildern des Dokuments, in Bildern, die ein Programm lädt, und in Stilregeln. */
class Pictures {
  /** Adresse im Spiel → Ersatz */ private map = new Map<string, string>(); private seen = new Map<Element, string>(); private rules: { style: CSSStyleDeclaration; prop: string; was: string; prio: string }[] = []; private watch: MutationObserver | null = null; private sheet: HTMLStyleElement | null = null;
  constructor(private doc: Document, private win: Window & typeof globalThis) {}
  private plain(u: string) { try { const x = new URL(u, this.doc.baseURI); return x.origin === 'null' || x.protocol === 'data:' ? u : x.origin + x.pathname; } catch { return u; } }
  private setter: PropertyDescriptor | null = null;
  set(images: Map<string, string>, fonts: Map<string, string>) {
    const next = new Map([...images].map(([from, to]) => [this.plain(from), to])), same = next.size === this.map.size && [...next].every(([k, v]) => this.map.get(k) === v); if (!same) { this.undo(); this.map = next; if (next.size) this.apply(); } this.fonts(fonts);
  }
  private undo() { this.watch?.disconnect(); this.watch = null; if (this.setter) { Object.defineProperty(this.win.HTMLImageElement.prototype, 'src', this.setter); this.setter = null; } for (const [el, was] of this.seen) el.setAttribute(el.localName === 'image' ? 'href' : 'src', was); this.seen.clear(); for (const r of this.rules.reverse()) r.style.setProperty(r.prop, r.was, r.prio); this.rules = []; }
  private one(el: Element) { const name = el.localName === 'image' ? 'href' : 'src', now = el.getAttribute(name); if (!now) return; const to = this.map.get(this.plain(now)); if (to && now !== to) { this.seen.set(el, now); el.setAttribute(name, to); } }
  private apply() {
    const all = (n: ParentNode) => { for (const el of n.querySelectorAll('img, image')) this.one(el); }; all(this.doc); this.watch = new this.win.MutationObserver((l) => { for (const m of l) { if (m.type === 'attributes') this.one(m.target as Element); else for (const n of m.addedNodes) if (n.nodeType === 1) { const e = n as Element; if (e.matches('img, image')) this.one(e); all(e); } } }); this.watch.observe(this.doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'href'] });
    // Bilder, die nur ein Programm hält (Karte, Schild, Symbole auf Zeichenflächen)
    const proto = this.win.HTMLImageElement.prototype, d = Object.getOwnPropertyDescriptor(proto, 'src'); if (d?.set) { this.setter = d; const self = this; Object.defineProperty(proto, 'src', { ...d, set(this: HTMLImageElement, v: string) { d.set!.call(this, self.map.get(self.plain(v)) ?? v); } }); }
    for (const s of this.doc.styleSheets) { try { this.walk(s.cssRules, s.href ?? this.doc.baseURI); } catch { /* fremdes Blatt */ } }
  }
  private walk(rules: CSSRuleList, base: string) { for (const r of rules) { const g = (r as CSSGroupingRule).cssRules, st = (r as CSSStyleRule).style; if (st) for (let i = 0; i < st.length; i++) { const prop = st[i]!, v = st.getPropertyValue(prop); if (!v.includes('url(')) continue; const to = v.replace(/url\((["']?)(.*?)\1\)/g, (all, _q, u: string) => { let abs = u; try { abs = new URL(u, base).href; } catch { /* bleibt */ } const x = this.map.get(this.plain(abs)); return x ? `url("${x}")` : all; }); if (to !== v) { this.rules.push({ style: st, prop, was: v, prio: st.getPropertyPriority(prop) }); st.setProperty(prop, to, st.getPropertyPriority(prop)); } } if (g) this.walk(g, base); } }
  /** Schriften: Dieselbe Angabe mit neuer Datei, später im Dokument, geht vor. */
  private fonts(fonts: Map<string, string>) {
    if (!fonts.size) { this.sheet?.remove(); this.sheet = null; return; } const want = new Map([...fonts].map(([from, to]) => [this.plain(from), to])), out: string[] = [], look = (rules: CSSRuleList, base: string) => { for (const r of rules) { if (r instanceof this.win.CSSFontFaceRule) { const src = r.style.getPropertyValue('src'), u = /url\((["']?)(.*?)\1\)/.exec(src)?.[2]; if (!u) continue; let abs = u; try { abs = new URL(u, base).href; } catch { /* bleibt */ } const to = want.get(this.plain(abs)); if (!to) continue; out.push(`@font-face{font-family:${r.style.getPropertyValue('font-family')};${['font-weight', 'font-style', 'unicode-range', 'font-stretch'].map((p) => [p, r.style.getPropertyValue(p)]).filter(([, v]) => v).map(([p, v]) => `${p}:${v}`).join(';')};font-display:block;src:url("${to}") format("woff2")}`); } } };
    for (const s of this.doc.styleSheets) { if (s.ownerNode === this.sheet) continue; try { look(s.cssRules, s.href ?? this.doc.baseURI); } catch { /* fremdes Blatt */ } } const text = [...new Set(out)].join('\n'); this.sheet ??= this.doc.head.appendChild(Object.assign(this.doc.createElement('style'), { id: 'paket-schriften' })); if (this.sheet.textContent !== text) this.sheet.textContent = text; if (this.sheet !== this.doc.head.lastElementChild) this.doc.head.append(this.sheet);
  }
}

interface Raised { map: LevelMap | null; raiseLevel(map: LevelMap | null, s?: GameSession): Generator<unknown, void>; rig: { focus: { x: number; z: number }; snap(x: number, z: number): void } }
/** Baut Umgebung und Figuren der laufenden Karte neu, in kleinen Schritten zwischen den Bildern. Die Welt selbst läuft weiter. */
export async function rebuildLevel(host: Pick<ViewHost, 'render' | 'app'>): Promise<void> {
  const r = host.render as unknown as Raised, { map } = r, s = host.app.session; if (!map || !s) return; const { x, z } = r.rig.focus, steps = r.raiseLevel(map, s); await new Promise<void>((ok, no) => { const go = () => { const from = performance.now(); try { while (performance.now() - from < 12) { const n = steps.next(); if (n.done) { r.rig.snap(x, z); ok(); return; } if (n.value === 'wait') break; } } catch (e) { no(e as Error); return; } setTimeout(go); }; go(); });
}
/** Vergisst gerechnete Modelle dieser Dateien und wartet, bis die neuen da sind. */
export async function reloadModels(names: readonly string[]): Promise<void> {
  if (!names.length) return; for (const n of names) forgetImported(n); forgetFigures(); for (const k of [...propCache.keys()]) if (names.some((n) => k.endsWith(`#${n}`))) propCache.delete(k); const until = performance.now() + 15_000; while (!names.every(importedSettled) && performance.now() < until) await new Promise((r) => setTimeout(r, 60));
}

export default {
  shape,
  mount(host): Applied<AssetsData> {
    const doc = host.ui.ownerDocument, pictures = new Pictures(doc, doc.defaultView as Window & typeof globalThis); let last: AssetsData = shape.empty(), models = new Map<string, string>(), work = Promise.resolve();
    const url = (to: string) => (isAssetRef(to) ? packFiles.get(assetId(to)) : addressOfPath(to));
    const set = (d: AssetsData) => {
      last = d; const images = new Map<string, string>(), fonts = new Map<string, string>(), bins = new Map<string, string>(); for (const [path, to] of Object.entries(d.swaps)) { const from = addressOfPath(path), by = url(to); if (!from || !by) continue; const kind = kindOfPath(path); if (kind === 'image') images.set(from, by); else if (kind === 'font') fonts.set(from, by); else if (kind === 'model') bins.set(stem(path), by); } pictures.set(images, fonts);
      const changed = [...new Set([...models.keys(), ...bins.keys()])].filter((n) => models.get(n) !== bins.get(n)); models = bins; if (!changed.length) return; for (const n of changed) { const to = bins.get(n); if (to) swaps.set(`models/${n}`, to); else swaps.delete(`models/${n}`); }
      work = work.then(async () => { await reloadModels(changed); if (host.world) await rebuildLevel(host); }).catch((e) => console.error('Modelle austauschen', e));
    };
    packFiles.on((id) => { if (Object.values(last.swaps).includes(`asset:${id}`)) set(last); }); return { set };
  },
} satisfies Applier<AssetsData>;
