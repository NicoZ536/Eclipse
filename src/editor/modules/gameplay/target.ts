import type { ProfileSave } from '../../../contracts/meta';
import { invert } from '../../core/diff';
import type { Ctx } from '../../core/module';
import type { GameplayPart } from './game';
import type { HeroView, OpName, Section } from './game/ops';
import type { StatesPart } from '../states/game';
import { keep } from '../states/keep';
import { saidChange } from '../../core/naming';

/** Spielstand, an dem eine Ansicht arbeitet: der des laufenden Spiels oder eine Kopie im Spielstand-Editor */
export interface Target { /** läuft er gerade? */ readonly live: boolean; ready(): boolean; view(parts: readonly Section[]): HeroView; /** Eingriff mit Eintrag im Verlauf */ run(label: string, op: OpName, ...args: unknown[]): void; part(): GameplayPart; on(fn: () => void): () => void }
/** Baustein eines Fensters; `refresh` liest neu, ohne eine Eingabe zu stören */ export interface Pane { el: HTMLElement; refresh(): void }
export const partOf = (ctx: Ctx) => ctx.game.need().part<GameplayPart>('gameplay');

export function liveTarget(ctx: Ctx): Target & { tell(): void } {
  const ears = new Set<() => void>(), tell = () => { for (const f of [...ears]) f(); }, part = () => partOf(ctx);
  return {
    live: true, part, tell, ready: () => !!ctx.game.kit?.app.character, view: (p) => part().view(p), on: (f) => { ears.add(f); return () => void ears.delete(f); },
    run(label, op, ...args) { const l = part().edit(op, ...args); if (!l.length) return; const back = invert(l), go = (x: typeof l) => { part().patch(x); tell(); }; ctx.history.record({ label, scope: 'gameplay', kind: 'sandbox', values: saidChange('gameplay', l, null, null), redo: () => go(l), undo: () => go(back) }); tell(); },
  };
}
/** Spielstand als Dokument: Jede Änderung läuft über `write`, das sie ablegt. */
export function docTarget(ctx: Ctx, read: () => ProfileSave, write: (p: ProfileSave) => void): Target & { tell(): void } {
  const ears = new Set<() => void>(), tell = () => { for (const f of [...ears]) f(); }, part = () => partOf(ctx);
  return { live: false, part, tell, ready: () => !!ctx.game.kit && read().characters.length > 0, view: (p) => part().viewOf(read(), p), on: (f) => { ears.add(f); return () => void ears.delete(f); }, run(label, op, ...args) { const before = read(), after = part().editOf(before, op, ...args); if (JSON.stringify(before) === JSON.stringify(after)) return; const go = (p: ProfileSave) => { write(p); tell(); }; ctx.history.do({ label, scope: 'saves', kind: 'store', redo: () => go(after), undo: () => go(before) }); } };
}
/** Eingriff in die laufende Welt, dessen Folgen niemand einzeln zurücknehmen könnte: Rückgängig stellt die ganze Lage davor wieder her. */
export function whole<T>(ctx: Ctx, label: string, work: () => T): T {
  const states = () => ctx.game.need().part<StatesPart>('states'), before = keep(ctx, states().capture()), r = work(), after = keep(ctx, states().capture()); ctx.history.record({ label, scope: 'gameplay', kind: 'sandbox', undo: async () => { await states().restore(before()); }, redo: async () => { await states().restore(after()); } }); return r;
}
/** Zeichen des Spiels; der Text stammt aus dem eigenen Bestand */
export function glyph(svg: string, cls = ''): HTMLElement { const s = document.createElement('i'); s.className = `gp-ic ${cls}`; const d = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg'); if (d) s.append(d); return s; }
export const guard = (ctx: Ctx, f: () => unknown) => () => { try { const r = f(); if (r instanceof Promise) r.catch((e: Error) => ctx.log('error', e.message)); } catch (e) { ctx.log('error', e instanceof Error ? e.message : String(e)); } };
