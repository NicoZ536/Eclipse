import type { CompanionId } from '../../../contracts/ids';
import type { ItemInstance, ProfileSave } from '../../../contracts/meta';
import { type Change, diff, invert, patch } from '../../core/diff';
import type { Kit } from '../../game/kit';
import { type BaseEntry, type Choices, type ItemView, type Order, bases, choices, forge, iconOf, setList, viewItem } from './game/forge';
import { CHEATS, LIMITS, Live } from './game/live';
import { type HeroView, type OpName, type Section, apply, look } from './game/ops';

export interface Turn { undo(): void; redo(): void; /** Hat sich etwas geändert? */ changed: boolean }
/** Spielteil `gameplay`: Eingriffe in den Wanderer, seinen Stand und die laufende Welt. Auch der Spielstand-Editor rechnet damit. */
export interface GameplayPart {
  readonly live: Live; readonly cheats: typeof CHEATS; readonly limits: typeof LIMITS;
  /** Spielstand des Sandkastens ansehen und ändern */ view(parts: readonly Section[]): HeroView; edit(op: OpName, ...args: unknown[]): Turn;
  /** dasselbe an einem beliebigen Spielstand; verändert den übergebenen nicht */ viewOf(p: ProfileSave, parts: readonly Section[]): HeroView; editOf(p: ProfileSave, op: OpName, ...args: unknown[]): ProfileSave;
  bases(): BaseEntry[]; icon(base: string): string; sets(): { id: string; name: string; pieces: number }[]; sample(o: Order): ItemView; describe(it: ItemInstance): ItemView; choices(it: ItemInstance): Choices;
  /** Begleiter wechseln: gilt im Spielstand und sofort in der Welt */ companion(id: CompanionId): Turn;
}
interface AppInner { profile: ProfileSave; dirty: boolean; touch(): void; rebuildHub(why?: 'build' | 'mate'): void }

export default (kit: Kit): GameplayPart => {
  const app = () => kit.app as unknown as AppInner, live = new Live(() => { if (!kit.world) throw new Error('Dafür muss eine Szene laufen. Starte oben eine.'); return kit.world; }, () => kit.session?.localId ?? -1);
  kit.on('before', (w) => live.before(w)); let at = 0; kit.on('after', (w) => { live.after(w, w.state.time - at < 1 && w.state.time > at ? w.state.time - at : 1 / 60); at = w.state.time; });
  let list: BaseEntry[] | null = null; const icons = new Map<string, string>();
  /** Was die Welt vom Stand wissen muss: Werte und Aussehen sofort, Gebäude durch Neuaufbau der Zuflucht */
  const settle = (l: Change[]) => { app().touch(); if (l.some((c) => c.path[0] === 'hub' && c.path[1] === 'buildings') && kit.world?.state.run.phase === 'hub') app().rebuildHub(); };
  const turn = (l: Change[]): Turn => { const go = (x: Change[]) => { patch(app().profile, x); settle(x); }; return { changed: l.length > 0, redo: () => go(l), undo: () => go(invert(l)) }; };
  return {
    live, cheats: CHEATS, limits: LIMITS, view: (parts) => look(app().profile, parts), viewOf: look,
    edit(op, ...args) { const p = app().profile, before = structuredClone(p); try { apply(p, op, args); } catch (e) { patch(p, diff(p, before)); throw e; } const l = diff(before, p); if (l.length) settle(l); return turn(structuredClone(l)); },
    editOf(p, op, ...args) { const c = structuredClone(p); apply(c, op, args); return c; },
    bases: () => (list ??= bases()), icon: (id) => { let s = icons.get(id); if (s === undefined) { const b = (list ??= bases()).find((x) => x.id === id); icons.set(id, (s = b ? iconOf({ slot: b.slot, baseId: b.id }) : '')); } return s; }, sets: setList, sample: (o) => { const c = kit.app.character; return viewItem(forge({ classId: c?.classId, level: c?.level, seed: 7, ...o }), c ?? undefined); }, describe: (it) => viewItem(it, kit.app.character ?? undefined), choices,
    companion(id) { const old = app().profile.settings.companion, was = live.read()?.companion, go = (x: CompanionId, here: CompanionId | null | undefined) => { app().profile.settings.companion = x; app().touch(); if (kit.world && here !== undefined) live.companion(here); }; go(id, kit.world ? id : undefined); return { changed: old !== id || was !== id, redo: () => go(id, kit.world ? id : undefined), undo: () => go(old, kit.world ? was ?? null : undefined) }; },
  };
};
