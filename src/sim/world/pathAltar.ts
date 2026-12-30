/** Altar der vier Wege in der Zuflucht: öffnet sein Fenster, weist einmal auf sich hin und verwandelt die Figur im Leuchten. Regeln und Preis des Wechsels: meta/paths.ts. */
import { classKin } from '../../contracts/ids';
import type { ClassId, Element } from '../../contracts/ids';
import type { Actor, PlayerSetup } from '../../contracts/sim';
import type { World } from '../World';
import { InteractableHandlers } from '../registry';
import { story, storyOf } from './api';
import { pendingDialogs } from './dialogs';
import { hasNews } from './talk';

/** s, in denen sich das Licht sammelt; dann tauscht die Figur */ export const GATHER = 1.15;
/** s Ruhe in der Zuflucht, bis der eine Hinweis kommt */ const QUIET = 7;
/** Der Hinweis stand da · jemand hat den Altar schon einmal benutzt */ const TOLD = 'told_path_altar', USED = 'saw_path_altar';
/** Farbe der Verwandlung über ihr Element */ const GLEAM: Record<ClassId, Element> = { guardian: 'physical', shade: 'shadow', arcanist: 'arcane', soulcaller: 'spirit' };
/** Die erste Mission liegt hinter ihm; Stände von vor der Einführung erkennt man am Hirsch */ const played = (s: Set<string>) => s.has('prolog_done') || s.has('boss_hollow_stag');
/** Wer im ersten Rundgang noch wartet */ const TOUR = ['veyra', 'talla', 'brannoc'] as const;
interface Turn { setup: PlayerSetup; t: number }
interface PathMem { quiet: number }

/** Beginnt eine Verwandlung oder merkt sich, was währenddessen noch kommt. true = die Figur bleibt vorerst, wie sie ist */
export function holdTurn(w: World, a: Actor, setup: PlayerSetup, turn: boolean): boolean {
  const now = a.mem.turn as Turn | undefined; if (now) { now.setup = setup; return true; }
  if (!turn || w.state.run.phase !== 'hub' || setup.classId === a.setup!.classId) return false;
  a.mem.turn = { setup, t: GATHER } satisfies Turn; glow(w, a, 'path_gather', setup.classId); mark(w, setup.classId, true); return true;
}
const glow = (w: World, a: Actor, fx: string, id: ClassId) => w.emit({ type: 'fx', fx, x: a.x, z: a.z, r: 2.4, element: GLEAM[classKin(id)] });
const altarOf = (w: World) => w.state.interactables.find((i) => i.kind === 'path_altar');
/** Das Zeichen dessen, dem diese Zuflucht gehört, leuchtet */
function mark(w: World, path: ClassId, turn: boolean) { const i = altarOf(w); if (i && (i.data.path !== path || !!i.data.turn !== turn)) i.data = { ...i.data, path, turn }; }

export function tendPaths(w: World, dt: number) {
  const i = altarOf(w), p = w.players[0]; if (!i || !p) return; let turning = false;
  for (const a of w.players) {
    const t = a.mem.turn as Turn | undefined; if (!t) continue; turning = true; if ((t.t -= dt) > 0) continue;
    delete a.mem.turn; turning = false; w.updateSetup(a.id, t.setup); glow(w, a, 'path_turn', t.setup.classId);
  }
  if (!turning) mark(w, p.setup!.classId, false);
  const fresh = w.players.filter((x) => { const s = storyOf(w, x.id); return played(s) && !s.has(USED); }).map((x) => x.id), old = i.data.news as number[] | undefined; if ((old ?? []).join() !== fresh.join()) i.data = { ...i.data, news: fresh };
  // Einmal in Worten, sobald nach der Ankunft Ruhe ist
  const m = (w.mem.paths ??= { quiet: 0 }) as PathMem, known = storyOf(w, p.id); if (known.has(TOLD) || known.has(USED) || !played(known)) return;
  const touring = !known.has('boss_hollow_stag') && TOUR.some((id) => hasNews(w, p.id, id)); // Der erste Rundgang schickt ihn gerade zu Talla und Brannoc: ein Ziel nach dem anderen
  m.quiet = pendingDialogs(w) || turning || touring ? 0 : m.quiet + dt; if (m.quiet < QUIET) return;
  story(w, p.id, TOLD); w.toast(p.id, 'Am Weiher steht der Altar der vier Wege. Dort kannst du für 2.500 Gold deine Klasse wechseln.');
}
InteractableHandlers.add('path_altar', { use(w, _i, by) { if (by.mem.turn) return; story(w, by.id, USED); w.emit({ type: 'panel', playerId: by.id, panel: 'altar' }); } });
