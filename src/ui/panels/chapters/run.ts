/** Auftrag im Lauf und danach: Ziele auf der Karte, Kopfzeile, Stand des Kapitels im Ergebnis. Ohne Auftrag liefert alles nichts. */
import type { RegionId } from '../../../contracts/ids';
import type { ProfileSave, RunSummary } from '../../../contracts/meta';
import type { LevelMap, RunState } from '../../../contracts/sim';
import { questText } from '../../../data/chapters';
import { signOf } from '../../../data/chapters/kinds';
import { chapterView } from '../../../meta/chapters';
import { h, type Child } from '../../core/dom';
import { stageDots, stageLine } from './quests';

export const questTitle = (id: string): string => questText(id)?.name ?? 'Auftrag';
/** Ziel des Auftrags in diesem Raum */
export function markIn(run: Pick<RunState, 'quest'>, map: LevelMap, roomId: number): { done: boolean; icon: string; label: string } | null {
  const q = run.quest, r = q && map.rooms.find((o) => o.id === roomId), tag = r?.tags.find((t) => t.startsWith('mark:')), m = tag && q!.marks[Number(tag.slice(5))]; return m ? { done: m.done, icon: signOf(q!.kind, questText(q!.id)).icon, label: q!.what } : null;
}
/** Randspalte der Karte: Name des Auftrags und warum er nötig ist */
export function questLine(run: Pick<RunState, 'quest'>): Child[] {
  const t = run.quest && questText(run.quest.id); return t ? [h('b', t.name), h('p.map-why', t.why)] : [h('b', 'Auftrag')];
}
export const questHeading = (q: NonNullable<RunSummary['quest']>, ending: 'won' | 'lost' | 'cut'): string => (ending === 'cut' ? 'Verbindung abgerissen' : !q.complete ? 'Auftrag nicht erfüllt' : questText(q.id)?.kind === 'boss' ? questText(q.id)!.won || 'Geschafft!' : 'Auftrag erfüllt!');
/** Das Kapitel rückt weiter: Etappe geschafft oder sein Boss besiegt. Dafür gibt es einen eigenen Klang. */
export const movesOn = (q: RunSummary['quest']): boolean => !!q && (!!q.stageUp || (q.complete && questText(q.id)?.kind === 'boss'));
/** Was der Auftrag bewirkt hat: Die Meldung am Ziel sieht nur, wer nicht gleich durch das Portal geht. Beim Boss steht es schon in der Überschrift. */
export const questWord = (q: RunSummary['quest']): string | null => { const t = q?.complete ? questText(q.id) : undefined; return (t?.kind !== 'boss' && t?.won) || null; };
/** Wo das Kapitel jetzt steht */
export function chapterCard(p: ProfileSave, region: RegionId): HTMLElement | null {
  const v = chapterView(p, region); return v ? h('section.result-chapter', stageDots(v), h('p', v.done ? (region === 'citadel' ? 'Letztes Kapitel abgeschlossen. Die Sonne geht wieder auf!' : 'Kapitel abgeschlossen') : stageLine(v))) : null;
}
