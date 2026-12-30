import type { Applied, Applier, ViewHost } from '../section';
import { type InterfaceData, type TextMatcher, type UiPart, matcher, shape, toCss, within } from '../shape/interface';
import type { Actor } from '../../contracts/sim';
import type { AppEvents } from '../../contracts/app';
import { xpForLevel } from '../../meta/actions';

/** Höchstabstand (ms), in dem angezeigte Werte nachziehen */ const VALUE_MS = 100;
const TEXTS = ['placeholder', 'aria-label', 'title'] as const;
interface Changed { was: string; put: string }

const meOf = (host: ViewHost): Actor | undefined => { const s = host.app.session; return s?.state.actors.find((a) => a.id === s.localId); };
/** Liest Werte des laufenden Spiels (shape/interface: VALUES) für eigene Elemente und Fenster */
export function readerOf(host: ViewHost, fps: () => number = () => 0): (id: string) => { text: string; k: number } {
  const part = (v: number, max: number) => ({ text: String(Math.max(0, Math.round(v))), k: max > 0 ? Math.min(1, Math.max(0, v / max)) : 0 }), plain = (v: string | number) => ({ text: String(v), k: 0 });
  return (id: string): { text: string; k: number } => {
    const s = host.app.session, a = meOf(host), c = host.app.character; switch (id) {
      case 'hp': return part(a?.hp ?? 0, a?.stats.maxHp ?? 1); case 'energy': return part(a?.energy ?? 0, a?.stats.maxEnergy ?? 100); case 'stamina': return part(a?.stamina ?? 0, a?.stats.maxStamina ?? 100); case 'ult': return part(a?.ult ?? 0, 100); case 'shield': return part(a?.shield ?? 0, a?.stats.maxHp ?? 1);
      case 'xp': return c ? part(c.xp, xpForLevel(c.level)) : plain(0); case 'bosshp': { const b = s?.state.actors.find((x) => x.team === 'foes' && !x.dead && (x.boss || x.midboss || x.id === s.state.run.bossId)); return b ? part(b.hp, b.stats.maxHp) : plain('–'); } case 'mate': { const b = s?.state.actors.find((x) => x.kind === 'companion' && x.ownerId === s.localId); return b ? part(b.hp, b.stats.maxHp) : plain('–'); }
      case 'potions': return plain(a?.potions ?? 0); case 'level': return plain(a?.level ?? c?.level ?? 1); case 'gold': return plain(host.app.profile.resources?.gold ?? 0); case 'kills': return plain(s?.state.run.loot[s.localId]?.kills ?? 0); case 'foes': return plain(a && s ? s.state.actors.filter((x) => x.team === 'foes' && !x.dead && Math.hypot(x.x - a.x, x.z - a.z) < 18).length : 0);
      case 'time': { const t = Math.floor(s?.state.time ?? 0); return plain(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`); } case 'name': return plain(c?.name ?? ''); case 'region': { const r = s?.map.regionId; return plain(!r ? '' : host.registry.Regions.find(r)?.name ?? (r === 'hub' ? 'Zuflucht' : r)); } case 'fps': return plain(Math.round(fps())); default: return plain('');
    }
  };
}
/** Führt Befehle des Spiels aus (shape/interface: ACTIONS) */
export function actsOf(host: ViewHost): (id: string) => void {
  const emit = <K extends keyof AppEvents>(type: K, e: AppEvents[K]) => (host.app as unknown as { emit(t: K, e: AppEvents[K]): void }).emit(type, e);
  return (id: string) => {
    const { app, render } = host; if (id.startsWith('panel:')) { const p = id.slice(6); if (app.screen === 'game' || p === 'settings' || p === 'guide' || p === 'news') emit('panel', p as AppEvents['panel']); return; } const a = meOf(host);
    if (id === 'zoomIn') render.zoomCamera(-0.15); else if (id === 'zoomOut') render.zoomCamera(0.15); else if (id === 'ping' && a) app.command({ cmd: 'ping', x: a.x + Math.sin(a.facing) * 3, z: a.z + Math.cos(a.facing) * 3 }); else if (id === 'hub' && app.screen === 'game') app.returnToHub(); else if (id === 'title') app.quitToTitle(); else if (id === 'hints') app.updateSettings((s) => { s.hints = s.hints === false; }); else if (id === 'contrast') app.updateSettings((s) => { s.highContrast = !s.highContrast; }); else if (id === 'mute') app.updateSettings((s) => { s.muted = !s.muted; });
  };
}

/** Wortlaut des Spiels zu einem gerade ersetzten Text, je Umgebung */ export const originals = new WeakMap<object, (n: Text) => string>();
/** Aussehen, Texte und eigene Elemente der Spieloberfläche. Gestaltung ist ein Stylesheet; beobachtet wird die Oberfläche nur, wenn es Texte oder eigene Elemente gibt. */
export default {
  shape,
  mount(host: ViewHost): Applied<InterfaceData> {
    const doc = host.ui.ownerDocument, root = host.ui, sheet = doc.createElement('style'); sheet.dataset.pack = 'interface'; let data: Readonly<InterfaceData> = shape.empty(), watcher: MutationObserver | null = null, off: (() => void) | null = null, swaps: { sel: string; match: TextMatcher }[] = [], lastValues = 0, frames = 0, fps = 60, since = 0;
    const nodes = new Map<Text, Changed>(), attrs = new Map<Element, Map<string, Changed>>(), made = new Map<string, HTMLElement>(), stale = new Set<string>();

    // ---- Texte
    const swapOf = (now: string, el: Element | null): string | null => { if (!now.trim()) return null; for (const s of swaps) { if (s.sel && !el?.closest(within(s.sel))) continue; const to = s.match(now); if (to !== null && to !== now) return to; } return null; };
    const textNode = (n: Text) => { const had = nodes.get(n), was = had && n.data === had.put ? had.was : n.data, to = swapOf(was, n.parentElement); if (to === null) { if (had) { if (n.data === had.put) n.data = had.was; nodes.delete(n); } return; } nodes.set(n, { was, put: to }); if (n.data !== to) n.data = to; };
    const element = (e: Element) => { for (const a of TEXTS) { const now = e.getAttribute(a); if (now === null) continue; const had = attrs.get(e)?.get(a), was = had && now === had.put ? had.was : now, to = swapOf(was, e); if (to === null) { if (had) { if (now === had.put) e.setAttribute(a, had.was); attrs.get(e)!.delete(a); } continue; } let l = attrs.get(e); if (!l) attrs.set(e, (l = new Map())); l.set(a, { was, put: to }); if (now !== to) e.setAttribute(a, to); } };
    const walk = (n: Node) => { if (n.nodeType === 3) { textNode(n as Text); return; } if (n.nodeType !== 1) return; const w = doc.createTreeWalker(n, 5 /* Elemente und Texte */); for (let x: Node | null = n; x; x = w.nextNode()) if (x.nodeType === 3) textNode(x as Text); else element(x as Element); };
    const forget = () => { for (const n of nodes.keys()) if (!n.isConnected) nodes.delete(n); for (const e of attrs.keys()) if (!e.isConnected) attrs.delete(e); };

    // ---- Eigene Elemente
    const read = readerOf(host, () => fps), act = actsOf(host);
    const build = (id: string, p: UiPart): HTMLElement | null => {
      const el = doc.createElement(p.kind === 'button' ? 'button' : 'div'); el.dataset.pack = id;
      if (p.kind === 'copy') { const src = p.of ? [...root.querySelectorAll(within(p.of))].find((e) => !e.closest('[data-pack]')) : null; if (!src) return null; const c = src.cloneNode(true) as HTMLElement; for (const e of [c, ...c.querySelectorAll('[id]')]) e.removeAttribute('id'); c.dataset.pack = id; c.dataset.packOf = ''; c.style.pointerEvents = 'auto'; c.addEventListener('click', (e) => { const path: number[] = []; for (let n = e.target as Element; n !== c && n.parentElement; n = n.parentElement) path.unshift([...n.parentElement.children].indexOf(n)); let to: Element | undefined = [...root.querySelectorAll(within(p.of!))].find((x) => !x.closest('[data-pack]')); for (const i of path) to = to?.children[i] ?? to; e.stopPropagation(); (to as HTMLElement | undefined)?.click(); }); return c; }
      el.className = `pack-part pack-${p.kind}`; if (p.kind === 'button') { (el as HTMLButtonElement).type = 'button'; el.classList.add('btn'); el.addEventListener('click', () => { if (p.action) act(p.action); }); }
      if (p.kind === 'image') { const i = doc.createElement('img'); i.alt = ''; i.draggable = false; const src = p.image ? data.images[p.image] : null; if (src) i.src = src.url; el.append(i); } else if (p.kind === 'bar') { el.append(doc.createElement('i'), doc.createElement('span')); } else el.textContent = p.text ?? ''; return el;
    };
    const place = () => { for (const [id, p] of Object.entries(data.parts)) { let el = made.get(id); if (el && stale.delete(id)) { el.remove(); el = undefined; } const into = root.matches(p.into) || p.into === '#ui' ? root : [...root.querySelectorAll(within(p.into))].find((e) => !e.closest('[data-pack]')); if (!into) { if (el) { el.remove(); made.delete(id); } continue; } if (!el) { const n = build(id, p); if (!n) continue; made.set(id, (el = n)); } if (el.parentElement !== into) { into.append(el); shown.delete(id); } } };
    const shown = new Map<string, string>();
    const values = () => { for (const [id, p] of Object.entries(data.parts)) { const el = made.get(id); if (!el?.isConnected || !p.value || p.kind === 'copy' || p.kind === 'image') continue; const v = read(p.value), key = `${v.text}/${v.k.toFixed(3)}`; if (shown.get(id) === key) continue; shown.set(id, key); if (p.kind === 'bar') { (el.firstChild as HTMLElement).style.transform = `scaleX(${v.k.toFixed(3)})`; (el.lastChild as HTMLElement).textContent = (p.text ?? '{wert}').replaceAll('{wert}', v.text); } else el.textContent = (p.text ?? '{wert}').replaceAll('{wert}', v.text); } };

    // ---- Beobachten
    let owed = false; const soon = () => { if (owed) return; owed = true; queueMicrotask(() => { owed = false; place(); watcher?.takeRecords(); }); };
    const saw = (l: MutationRecord[]) => {
      let built = false; const copies = Object.entries(data.parts).filter(([, p]) => p.kind === 'copy');
      for (const r of l) { const at = r.target as Node, own = (at.nodeType === 1 ? (at as Element) : at.parentElement)?.closest('[data-pack]'); if (r.type === 'characterData') { if (swaps.length) textNode(at as Text); } else if (r.type === 'attributes') { if (swaps.length) element(at as Element); } else { if (swaps.length) for (const n of r.addedNodes) walk(n); if (!own) built = true; } if (!own && copies.length) for (const [id, p] of copies) if ((at.nodeType === 1 ? (at as Element) : at.parentElement)?.closest(within(p.of!))) { stale.add(id); built = true; } }
      if (built && Object.keys(data.parts).length) soon(); if (nodes.size > 400) forget(); watcher!.takeRecords();
    };
    const frame = () => { const now = performance.now(); frames++; if (now - since > 1000) { fps = (frames * 1000) / (now - since); frames = 0; since = now; } if (now - lastValues < VALUE_MS) return; lastValues = now; values(); };
    originals.set(host, (n) => { const c = nodes.get(n); return c && n.data === c.put ? c.was : n.data; });
    return {
      set(d) {
        data = d; const css = toCss(d), parts = Object.keys(d.parts).length > 0; sheet.textContent = css + (parts ? BASE : ''); if (sheet.textContent && !sheet.isConnected) doc.head.append(sheet); else if (!sheet.textContent) sheet.remove(); swaps = Object.values(d.texts).filter((t) => t.to !== t.from).map((t) => ({ sel: t.sel, match: matcher(t) }));
        watcher?.disconnect(); for (const el of made.values()) el.remove(); made.clear(); shown.clear(); stale.clear();
        for (const [n, c] of nodes) if (n.data === c.put) n.data = c.was; nodes.clear(); for (const [e, l] of attrs) for (const [a, c] of l) if (e.getAttribute(a) === c.put) e.setAttribute(a, c.was); attrs.clear();
        if (swaps.length) walk(root); if (parts) { place(); values(); } if (swaps.length || parts) { watcher ??= new MutationObserver(saw); watcher.observe(root, { childList: true, subtree: true, characterData: true, ...(swaps.length ? { attributes: true, attributeFilter: [...TEXTS] } : {}) }); } else watcher = null;
        const live = Object.values(d.parts).some((p) => p.value); if (live && !off) off = host.on('frame', frame); else if (!live && off) { off(); off = null; }
      },
    };
  },
} satisfies Applier<InterfaceData>;
/** Grundform eigener Elemente; alles davon lässt sich überschreiben */
const BASE = `
.pack-part{pointer-events:auto;box-sizing:border-box}.pack-text{font:700 1rem/1.3 var(--text);color:var(--moon);-webkit-text-stroke:3px #0b0a10;paint-order:stroke fill;white-space:pre-line}
.pack-image img{display:block;width:100%;height:100%;object-fit:contain}.pack-bar{position:relative;width:12rem;height:1.2rem;border:1px solid var(--line);background:#0b0a10b8;overflow:hidden;color:var(--moon)}.pack-bar i{position:absolute;inset:0;background:currentColor;transform-origin:0 50%;opacity:.75}.pack-bar span{position:absolute;inset:0;display:grid;place-items:center;font:700 .85rem/1 var(--text);color:var(--moon);-webkit-text-stroke:3px #0b0a10;paint-order:stroke fill}`;
