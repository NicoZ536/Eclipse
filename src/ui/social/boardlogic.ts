/** Wartetafel des Aufbruchs: was darauf steht. Ohne DOM, damit es prüfbar bleibt. */
import type { Busy, Muster, MusterMark, PartyMember, PartyState } from '../../contracts/social';
import { names } from '../core/party';

const BUSY: Record<Busy, string> = { panel: 'hat ein Fenster offen', talk: 'ist im Gespräch', film: 'sieht einen Film', run: 'noch auf Mission' };
const MARK: Record<MusterMark, string> = { lead: 'bricht auf', ask: 'überlegt noch', yes: 'kommt mit', no: 'bleibt hier', lost: 'getrennt', load: 'lädt noch', here: 'ist da' };
/** Dieselben Stände für den eigenen Platz */
const OWN: Partial<Record<MusterMark, string>> = { lead: 'brichst auf', yes: 'kommst mit', load: 'lädst noch', here: 'bist da' };

export interface MusterRow { id: string; name: string; you: boolean; mark: MusterMark; text: string; member: PartyMember }
/** Zeilen in der Reihenfolge der Gruppe. Wen die Gruppe nicht mehr kennt, der steht nicht darauf. */
export function musterRows(m: Muster, party: PartyState | null): MusterRow[] {
  return (party?.members ?? []).flatMap((member) => {
    const at = m.members.find((x) => x.id === member.id); if (!at) return [];
    const you = member.id === party!.you, text = (you && OWN[at.mark]) || (at.mark === 'ask' && at.busy ? BUSY[at.busy] : MARK[at.mark]);
    return [{ id: member.id, name: you ? 'Du' : member.name, you, mark: at.mark, text, member }];
  });
}
/** Auf wen noch gewartet wird: Wer schweigt oder lädt. Getrennte hält die Tafel nur fest. */
export const awaited = (rows: readonly MusterRow[]) => rows.filter((r) => !r.you && (r.mark === 'ask' || r.mark === 'load'));
export const ownMark = (m: Muster | null | undefined, party: PartyState | null): MusterMark | null => m?.members.find((x) => x.id === party?.you)?.mark ?? null;

export function musterTitle(m: Muster, rows: readonly MusterRow[]): string {
  const l = awaited(rows).map((r) => r.name); if (!l.length) return m.phase === 'ask' && rows.some((r) => r.mark === 'lost') ? 'Einen Moment noch' : 'Gleich geht es los';
  if (m.phase === 'ask') return `Warte auf ${names(l)}`; if (rows.some((r) => r.you && r.mark === 'load')) return 'Es geht los'; return `${names(l)} ${l.length > 1 ? 'laden' : 'lädt'} noch`;
}
/** Knopf zum sofortigen Aufbruch; null, wenn ohnehin alle geantwortet haben */
export function hurryLabel(rows: readonly MusterRow[]): string | null {
  if (!rows.some((r) => !r.you && (r.mark === 'ask' || r.mark === 'lost'))) return null; return rows.some((r) => !r.you && r.mark === 'yes') ? 'Jetzt aufbrechen' : 'Allein aufbrechen';
}
/** Steht die Tafel gerade im Bild? Gefragte sehen stattdessen ihre Frage; wer in der Welt steht, sieht sie, solange andere noch laden. `film`: Deckt ein Film das Laden zu, hat die Tafel darüber nichts zu suchen. */
export function showsMuster(m: Muster | null | undefined, party: PartyState | null, film = false): m is Muster {
  const own = ownMark(m, party); if (!m || !own || (film && m.phase === 'load')) return false; return m.phase === 'ask' ? own === 'lead' || own === 'yes' : m.members.some((x) => x.mark === 'load');
}
/** Womit der Gefragte beschäftigt ist */
export const busyWith = (at: { film: boolean; run: boolean; panel: boolean; talk: boolean }): Busy | null => (at.film ? 'film' : at.run ? 'run' : at.panel ? 'panel' : at.talk ? 'talk' : null);
