/** Welcher Film nach einem Lauf oder einem Gespräch folgt und wer darin vorkommt. Nach einem Lauf steht beides in dessen gemeinsamem Stand, darum sehen alle, die ihr Kapitel damit abschließen oder schon abgeschlossen haben, dasselbe. */
import type { GameSession } from '../contracts/app';
import { chapterFilm, type FilmCast, type FilmId } from '../contracts/film';
import type { ProfileSave } from '../contracts/meta';
import type { ClassId } from '../contracts/ids';
import { pace } from '../data/pace';

export interface FilmDue { id: FilmId; cast: FilmCast }
/** Filme, die auf ein Gespräch in der Zuflucht folgen: Merker des Gesprächs → Film. Sie gehören dem, der es geführt hat. */
export const TALK_FILM: Readonly<Record<string, FilmId>> = { talk_veyra_frostway: 'f_open' };
/** Film zu einem offenen Gespräch; dessen Kennung ist der Merker mit laufender Nummer */
export const talkFilm = (dialogId: string): FilmId | undefined => TALK_FILM[dialogId.replace(/_\d+$/, '')];
/** Die Gruppe dieser Welt nach Platz, allein mit dem Begleiter */
export function partyOf(s: GameSession): FilmCast | null {
  const heroes = s.state.actors.filter((a) => a.kind === 'player' && a.look).sort((a, b) => a.id - b.id); if (!heroes.length) return null;
  const [first, second, ...rest] = heroes.map((a) => ({ classId: a.defId as ClassId, look: { ...a.look! } })), mate = s.state.actors.find((a) => a.kind === 'companion' && a.look);
  return { hero: first!, mate: second ? { defId: second.classId, look: second.look } : mate ? { defId: mate.defId, look: { ...mate.look! } } : null, ...(rest.length ? { more: rest } : {}) };
}
/** Diese Filme erzählen den Morgen nach der Finsternis oder das Ende eines späteren Kapitels. Wer als Gast dabei war und selbst noch nicht so weit ist, sieht sie nicht. */
const AFTER: Partial<Record<FilmId, 'eclipse_heart' | 'light_keeper' | 'councilman'>> = { f_close: 'eclipse_heart', f_sands: 'light_keeper', u_close: 'councilman', m_close: 'eclipse_heart' };
export const filmFits = (id: FilmId, story: ProfileSave['story']): boolean => { const boss = AFTER[id]; return !boss || story.bosses[boss] !== undefined; };
/** Kapitel nach dem Ende mit eigenem Schlussfilm */ const LATE_FILM: Partial<Record<string, FilmId>> = { lightsands: 'f_sands', undercity: 'u_close' };
/** Diese Enden sieht man nach dem ersten Sieg auch dann, wenn er auf einer freien Expedition gelingt */ const ALWAYS: Partial<Record<string, FilmId>> = { frostcrown: 'f_close', morningland: 'm_close' };
/** Nach dem Boss eines Kapitels und nach dem ersten Sieg über Edda oder Albrecht. Freie Expeditionen und spätere Siege zeigen nichts. */
export function filmDue(s: GameSession | null): FilmDue | null {
  const run = s?.state.run; if (!run || run.phase !== 'victory') return null;
  const id = ALWAYS[run.regionId] ? (run.firstWin && (!run.quest || run.quest.step === 'boss') ? ALWAYS[run.regionId]! : null) : pace().chapters && run.quest?.step === 'boss' && run.quest.complete ? LATE_FILM[run.regionId] ?? chapterFilm(run.regionId) : null, cast = id && partyOf(s!); return id && cast ? { id, cast } : null;
}
