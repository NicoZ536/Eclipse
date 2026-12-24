/** Welcher Film nach einem Lauf folgt und wer darin vorkommt. Beides steht im gemeinsamen Lauf, darum sehen alle, die ihr Kapitel damit abschließen oder schon abgeschlossen haben, dasselbe. */
import type { GameSession } from '../contracts/app';
import { chapterFilm, type FilmCast, type FilmId } from '../contracts/film';
import type { ClassId } from '../contracts/ids';
import { pace } from '../data/pace';

export interface FilmDue { id: FilmId; cast: FilmCast }
/** Fällig nach dem Boss eines Kapitels. Freie Expeditionen und spätere Siege haben diesen Auftrag nicht, dort läuft nichts. */
export function filmDue(s: GameSession | null): FilmDue | null {
  const run = s?.state.run; if (!pace().chapters || !run || run.phase !== 'victory' || run.quest?.step !== 'boss' || !run.quest.complete) return null;
  const id = chapterFilm(run.regionId), heroes = s!.state.actors.filter((a) => a.kind === 'player' && a.look).sort((a, b) => a.id - b.id); if (!id || !heroes.length) return null;
  const [first, second, ...rest] = heroes.map((a) => ({ classId: a.defId as ClassId, look: { ...a.look! } })), mate = s!.state.actors.find((a) => a.kind === 'companion' && a.look);
  return { id, cast: { hero: first!, mate: second ? { defId: second.classId, look: second.look } : mate ? { defId: mate.defId, look: { ...mate.look! } } : null, ...(rest.length ? { more: rest } : {}) } };
}
