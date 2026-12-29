/** Welcher Film nach einem Lauf oder einem Gespräch folgt und wer darin vorkommt. Nach einem Lauf steht beides in dessen gemeinsamem Stand, darum sehen alle, die ihr Kapitel damit abschließen oder schon abgeschlossen haben, dasselbe. */
import type { GameSession } from '../contracts/app';
import { chapterFilm, filmFlag, type FilmCast, type FilmId, type LateFilmId } from '../contracts/film';
import type { ProfileSave } from '../contracts/meta';
import type { MapSpec } from '../contracts/sim';
import type { ClassId, RegionId } from '../contracts/ids';
import { pace } from '../data/pace';
import { filmLive, isLate } from '../film/live';
import { visiting } from '../meta/run';

export interface FilmDue { id: FilmId; cast: FilmCast; /** folgt unmittelbar darauf */ then?: FilmDue }
/** Merker, die noch nicht im Spielstand stehen: In einer gemeinsamen Mission ruht er. */ export type Seen = (id: LateFilmId) => boolean;
const never: Seen = () => false;
/** Freigegeben und in diesem Spielstand noch nicht gesehen? Die älteren Filme regeln das über ihren Anlass. */
export const filmFresh = (id: FilmId, story: ProfileSave['story'], seen: Seen = never): boolean => filmLive(id) && (!isLate(id) || (!story.flags[filmFlag(id)] && !seen(id)));
/** Filme, die auf ein Gespräch in der Zuflucht folgen: Merker des Gesprächs → Film. Sie gehören dem, der es geführt hat. */
export const TALK_FILM: Readonly<Record<string, FilmId>> = { talk_guest_lodge: 'j_open', talk_veyra_frostway: 'f_open' };
/** Film zu einem offenen Gespräch; dessen Kennung ist der Merker mit laufender Nummer */
export const talkFilm = (dialogId: string): FilmId | undefined => TALK_FILM[dialogId.replace(/_\d+$/, '')];
/** Die Gruppe dieser Welt nach Platz, allein mit dem Begleiter */
export function partyOf(s: GameSession): FilmCast | null {
  const heroes = s.state.actors.filter((a) => a.kind === 'player' && a.look).sort((a, b) => a.id - b.id); if (!heroes.length) return null;
  const [first, second, ...rest] = heroes.map((a) => ({ classId: a.defId as ClassId, look: { ...a.look! } })), mate = s.state.actors.find((a) => a.kind === 'companion' && a.look);
  return { hero: first!, mate: second ? { defId: second.classId, look: second.look } : mate ? { defId: mate.defId, look: { ...mate.look! } } : null, ...(rest.length ? { more: rest } : {}) };
}
/** Diese Filme erzählen den Morgen nach der Finsternis oder das Ende eines späteren Kapitels. Wer als Gast dabei war und selbst noch nicht so weit ist, sieht sie nicht. */
const AFTER: Partial<Record<FilmId, 'eclipse_heart' | 'light_keeper' | 'councilman' | 'fleet_captain'>> = { f_close: 'eclipse_heart', f_sands: 'light_keeper', u_close: 'councilman', m_close: 'eclipse_heart', n_close: 'fleet_captain' };
export const filmFits = (id: FilmId, story: ProfileSave['story']): boolean => { if (id === 'c_close') return !!story.flags.boss_chain_father; /* die Kette hat keinen Gebietsboss */ const boss = AFTER[id]; return !boss || story.bosses[boss] !== undefined; };
/** Kapitel nach dem Ende mit eigenem Schlussfilm */ const LATE_FILM: Partial<Record<string, FilmId>> = { lightsands: 'f_sands', mistsea: 'n_close', skychain: 'c_close', undercity: 'u_close' };
/** Diese Enden sieht man nach dem ersten Sieg auch dann, wenn er auf einer freien Expedition gelingt */ const ALWAYS: Partial<Record<string, FilmId>> = { frostcrown: 'f_close', morningland: 'm_close' };
/** Nach dem Boss eines Kapitels und nach dem ersten Sieg über Edda oder Albrecht. Freie Expeditionen und spätere Siege zeigen nichts. */
export function filmDue(s: GameSession | null): FilmDue | null {
  const run = s?.state.run; if (!run || run.phase !== 'victory') return null;
  const id = ALWAYS[run.regionId] ? (run.firstWin && (!run.quest || run.quest.step === 'boss') ? ALWAYS[run.regionId]! : null) : pace().chapters && run.quest?.step === 'boss' && run.quest.complete ? LATE_FILM[run.regionId] ?? chapterFilm(run.regionId) : null, cast = id && filmLive(id) && partyOf(s!); return id && cast ? { id, cast } : null;
}
/** Was nach diesem Ergebnis vor der Heimkehr läuft. Wer beim Boss nur mitgereist ist, sieht es erst nach seinem eigenen Bosskampf. */
export function resultFilm(p: ProfileSave, s: GameSession, seen: Seen = never): FilmDue | null {
  const { story } = p, f = visiting(p, s.state.run) ? null : filmDue(s); if (!f || !filmFits(f.id, story) || !filmFresh(f.id, story, seen)) return null;
  /* Maera geht zu Joren, bevor sie wieder im Hof steht. Hat sie davon schon erzählt, kommt der Film nicht mehr nach. */
  return f.id === 'k_sanctum' && filmFresh('s_joren', story, seen) && !story.flags.talk_maera_after_oracle ? { ...f, then: { id: 's_joren', cast: f.cast } } : f;
}
/** Aufbruch zum Boss eines Kapitels: Der Film deckt das Laden zu. */
export const DEPART_FILM: Partial<Record<RegionId, LateFilmId>> = { ashlands: 'b_ashlands', citadel: 'b_citadel', valtheris: 'b_valtheris', woods: 'b_woods' };
/** Nur im eigenen Bosskampf des Kapitels oder wenn man ihn schon kennt: Einem Mitreisenden, der noch nicht so weit ist, verriete er zu viel. */
export function departFilm(p: ProfileSave, spec: Pick<MapSpec, 'regionId' | 'difficulty' | 'quest'>, seen: Seen = never): LateFilmId | null {
  const id = DEPART_FILM[spec.regionId], q = spec.quest; return id && pace().chapters && q?.step === 'boss' && !q.chapter && filmFresh(id, p.story, seen) && !visiting(p, spec) ? id : null;
}
/** Rückkehr in die Zuflucht aus einem Lauf, auf den sonst kein Film folgt: im zweiten Kapitel die Kater. Danach bleibt er offen, solange es im Hof noch Nacht ist, damit ihn auch ältere Spielstände sehen. */
export function homeFilm(p: ProfileSave, s: GameSession | null, seen: Seen = never): LateFilmId | null {
  const b = p.story.bosses; return s && pace().chapters && s.state.run.phase !== 'hub' && b.hollow_stag !== undefined && b.eclipse_heart === undefined && filmFresh('h_kater', p.story, seen) ? 'h_kater' : null;
}
/** Darsteller eines gemeinsamen Aufbruchs, wie ihn der Server allen gleich ansagt: Die Welt selbst steht da noch nicht. */
export function castOfCrew(crew: readonly { classId: ClassId; look: FilmCast['hero']['look'] }[]): FilmCast | null {
  const [first, second, ...rest] = crew; return first ? { hero: first, mate: second ? { defId: second.classId, look: second.look } : null, ...(rest.length ? { more: rest } : {}) } : null;
}
