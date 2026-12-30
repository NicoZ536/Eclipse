/** Bild, das bleibt: Licht, Wetter, Anzeigen, Dauerklang, Abblende, Kamera. Die Regeln merken es sich, damit auch bekommt, wer später dazustößt oder nach einer Unterbrechung wiederkommt. */
import type { SimEvent } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { type Outs, type Ref, stateOf } from './state';

type Shown = Extract<SimEvent, { type: 'script' }>;
export type Standing = 'loop' | 'light' | 'weather' | 'hud' | 'zoom' | 'fade';
/** So viel steht höchstens zugleich */ const MOST = 200;

export interface Show { name: string; data: Outs; x?: number; z?: number; v?: number; /** nur für diesen Spieler */ playerId?: number; actor?: Ref }
/** Bild, das die Geräte dieser Welt gerade zeigen. Nach dem Wiederherstellen einer Lage ist es ein anderes. Gehört nicht zum Stand, darum nicht in der Welt. */ const sent = new WeakMap<World, object>();
/** Zeigt etwas an oder ändert es */
export function show(w: World, what: Standing, o: Show): void {
  const home = stateOf(w), stage = (home.stage ??= {}); if (!sent.has(w)) sent.set(w, stage); const { actor, ...rest } = o, key = `${what}/${o.playerId ?? ''}/${o.name}`; if (!(key in stage) && Object.keys(stage).length >= MOST) throw new Error(`Mehr als ${MOST} Lichter, Anzeigen und Klänge zugleich sind nicht möglich.`);
  stage[key] = { what, ...rest, ...(actor ? { data: { ...o.data, follow: actor } } : {}) }; w.emit(told(stage[key]!));
}
/** Nimmt es weg; ohne Namen alles dieser Art */
export function hide(w: World, what: Standing, name?: string, playerId?: number): void {
  const { stage } = stateOf(w); if (!stage) return;
  for (const [key, s] of Object.entries(stage)) if (s.what === what && (name === undefined || s.name === name) && (playerId === undefined || s.playerId === playerId)) { delete stage[key]; w.emit({ type: 'script', what, name: s.name, ...(s.playerId === undefined ? {} : { playerId: s.playerId }) }); }
}
const told = (s: NonNullable<ReturnType<typeof stateOf>['stage']>[string]): Shown => { const { data, ...rest } = s, follow = typeof data?.follow === 'string' && data.follow.startsWith('a:') ? Number(data.follow.slice(2)) : undefined; return { type: 'script', ...rest, ...(data ? { data } : {}), ...(follow === undefined ? {} : { actorId: follow }) } as Shown; };
/** Reicht Neuen und Wiedergekehrten nach, was schon steht */
export function catchUpStage(w: World): void {
  const home = stateOf(w), old = sent.get(w); if (old !== home.stage) { if (old) w.emit({ type: 'script', what: 'reset', name: '' }); if (home.stage) sent.set(w, home.stage); else sent.delete(w); home.shownTo = []; }
  if (!home.stage || !Object.keys(home.stage).length) { if (home.shownTo) delete home.shownTo; return; }
  const here = w.players.filter((p) => !p.mem.absent).map((p) => p.id), had = home.shownTo; if (had && had.length === here.length && here.every((id) => had.includes(id))) return;
  if (had) for (const id of here) if (!had.includes(id)) for (const s of Object.values(home.stage)) if (s.playerId === undefined || s.playerId === id) w.emit({ ...told(s), playerId: id }); home.shownTo = here;
}
