import type { Editor } from '../editor';
import { clear, h } from '../../../ui/dom';
import { icon } from '../../../ui/icons';
import type { Card, CardTools, PoseSeat } from './contract';

/** Dateien der Karten und der Name, unter dem sie sich ausführen. Sobald eine Datei da ist, steht ihre Karte in der Spalte; hier ist nichts einzutragen. */
const HOME = { camera: 'cameraCard', cast: 'castCard', speak: 'speakCard', sound: 'soundCard', mood: 'moodCard' } as const;
const FILES = import.meta.glob<Record<string, unknown>>('./{camera,cast,speak,sound,mood}.ts', { eager: true });
/** Alle vorhandenen Karten in der Reihenfolge der Spalte. Prüfläufe legen beim Entwickeln eigene unter `__filmkarten` ab. */
export function cards(): Card[] {
  const test = import.meta.env?.DEV && typeof window !== 'undefined' ? (window as unknown as { __filmkarten?: Card[] }).__filmkarten : undefined;
  return test ?? (Object.keys(HOME) as Card['id'][]).flatMap((id) => { const c = FILES[`./${id}.ts`]?.[HOME[id]] as Card | undefined; return c ? [c] : []; });
}

const SEAT = import.meta.glob<{ poseSeat?: PoseSeat }>('../pose/index.ts', { eager: true });
/** „Figur bewegen“, sobald es das gibt. Prüfläufe legen beim Entwickeln ihren eigenen Platz unter `__filmbewegen` ab. */
export function poseSeat(): PoseSeat | null { const test = import.meta.env?.DEV && typeof window !== 'undefined' ? (window as unknown as { __filmbewegen?: PoseSeat }).__filmbewegen : undefined; return test ?? SEAT['../pose/index.ts']?.poseSeat ?? null; }

/** Rechte Spalte: Karten zum Auf- und Zuklappen. Ein Fehler in einer Karte lässt die übrigen stehen. */
export interface Column { readonly el: HTMLElement; /** baut die Karten für den offenen Film auf */ open(): void; close(): void; draw(): void; show(id: Card['id']): void }
export function column(ed: Editor, tools: CardTools): Column {
  interface Live { card: Card; el: HTMLElement; body: HTMLElement; head: HTMLElement; view: ReturnType<Card['mount']> | null }
  const el = h('div.fi-cards.ed-scroll'), folded = new Set<string>(); let live: Live[] = [];
  const build = (l: Live) => { if (l.view) return; try { l.view = l.card.mount(ed, l.body, tools); } catch (e) { clear(l.body, h('p.ed-bad', `Diese Karte ließ sich nicht aufbauen: ${e instanceof Error ? e.message : e}`)); l.view = { draw() {} }; } };
  const paint = (l: Live) => { const on = !folded.has(l.card.id); l.body.hidden = !on; l.head.setAttribute('aria-expanded', String(on)); if (!on) return; build(l); tools.go(() => l.view!.draw()); };
  const close = () => { for (const l of live) { try { l.view?.dispose?.(); } catch (e) { ed.ctx.log('warn', e instanceof Error ? e.message : String(e)); } } live = []; clear(el); };
  return {
    el, close,
    open() { close(); live = cards().map((card) => { const head = h('button.fi-card-head', { type: 'button', onclick: () => { if (!folded.delete(card.id)) folded.add(card.id); paint(l); } }, icon(card.icon), h('b', card.title), icon('down', 'turn')), body = h('div.fi-card-body'), l: Live = { card, head, body, view: null, el: h('section.fi-card', { 'data-card': card.id }, head, body) }; return l; }); clear(el, ...live.map((l) => l.el)); for (const l of live) paint(l); },
    draw() { for (const l of live) if (!folded.has(l.card.id)) paint(l); },
    show(id) { const l = live.find((x) => x.card.id === id); if (!l) return; folded.delete(id); paint(l); l.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); l.head.focus({ preventScroll: true }); },
  };
}
