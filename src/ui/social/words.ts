/** Texte des Zusammenspiels: Schnellnachrichten, Aufenthaltsorte, Zeiten. Ohne DOM. */
import { asksDay } from '../../data/chain';
import type { ReportReason, SocialErrorCode, Whereabouts, QuickId } from '../../contracts/social';
import type { DifficultyId, RegionId } from '../../contracts/ids';
import { EARLY } from '../../meta/early';
import { questText } from '../../data/chapters';
import { Regions } from '../../sim/registry';
import { DIFFICULTY_NAME } from '../core/format';

const N = '\u00a0';
/** Übertragen wird nur die Kennung, jeder liest sie in der eigenen Sprache. `text` steht in der Sprechblase, `short` im Rad. */
export const QUICK: Record<QuickId, { text: string; short: string; icon: string }> = {
  help: { text: 'Hilfe!', short: 'Hilfe!', icon: 'warn' }, heal: { text: 'Ich brauche Heilung!', short: 'Heilung', icon: 'heart' }, wait: { text: 'Wartet kurz.', short: 'Wartet', icon: 'clock' }, go: { text: 'Los geht’s!', short: 'Los!', icon: 'arrow' },
  yes: { text: 'Ja!', short: 'Ja', icon: 'check' }, no: { text: 'Nein.', short: 'Nein', icon: 'close' }, here: { text: 'Hierher!', short: 'Hierher', icon: 'ping' }, thanks: { text: 'Danke!', short: 'Danke', icon: 'star' },
  hello: { text: 'Hallo!', short: 'Hallo', icon: 'hand' }, nice: { text: 'Stark gemacht!', short: 'Stark!', icon: 'crown' }, sorry: { text: 'Tut mir leid.', short: 'Pardon', icon: 'soulbind' }, bye: { text: 'Bis bald!', short: 'Bis bald', icon: 'door' },
  follow: { text: 'Folgt mir!', short: 'Folgt mir', icon: 'boots' }, boss: { text: 'Auf zum Boss!', short: 'Boss', icon: 'skull' }, loot: { text: 'Hier liegt Beute.', short: 'Beute', icon: 'chestbox' }, ready: { text: 'Bin bereit.', short: 'Bereit', icon: 'sword' },
};
/** Erst was im Kampf zählt, dann der Umgang. Oben beginnt das Rad, dann im Uhrzeigersinn. */
export const QUICK_PAGES: readonly (readonly QuickId[])[] = [['here', 'yes', 'go', 'heal', 'help', 'wait', 'no', 'thanks'], ['hello', 'nice', 'ready', 'loot', 'boss', 'follow', 'sorry', 'bye']];

export const regionName = (r: RegionId | null) => (r ? Regions.find(r)?.name ?? '' : '');
/** Mit Auftrag steht dessen Name an Stelle des Grades: Aufträge gibt es nur auf Wanderer. */
export const placeText = (r: RegionId | null, d: DifficultyId | null, quest?: string) => { if (quest === EARLY) return `${regionName(r)}, am frühen Morgen`; const t = asksDay(r ?? '', quest) ? 'Kette des Tages' : quest && questText(quest)?.name; return t ? `„${t}“, ${regionName(r)}` : [regionName(r), d ? DIFFICULTY_NAME[d] : ''].filter(Boolean).join(', '); };

/** „vor 5 min“, „gestern“, „vor 3 Tagen“; '' = unbekannt */
export function sinceText(at: number, now: number): string {
  if (!at) return ''; const m = Math.max(0, Math.floor((now - at) / 60_000)); if (m < 2) return 'gerade eben'; if (m < 60) return `vor ${m}${N}min`; const h = Math.floor(m / 60); if (h < 24) return `vor ${h}${N}Std.`;
  const d = Math.floor(h / 24); return d < 2 ? 'gestern' : d < 14 ? `vor ${d}${N}Tagen` : d < 60 ? `vor ${Math.floor(d / 7)}${N}Wochen` : 'vor langer Zeit';
}
/** Wo jemand gerade ist */
export function whereText(f: { where: Whereabouts; region: RegionId | null; near?: boolean; lastSeen?: number }, now: number): string {
  switch (f.where) { case 'hub': return f.near ? 'Bei dir in der Zuflucht' : 'In der Zuflucht'; case 'run': return f.region ? `Unterwegs: ${regionName(f.region)}` : 'In einer Mission'; case 'menu': return 'Auf dem Titelbild'; default: { const s = sinceText(f.lastSeen ?? 0, now); return s ? `Zuletzt da ${s}` : 'Nicht da'; } }
}
const two = (n: number) => String(n).padStart(2, '0');
/** „14:05“, an anderen Tagen „Mo 14:05“, sonst „3.12. 14:05“ */
export function clockText(at: number, now: number): string {
  const d = new Date(at), n = new Date(now), t = `${two(d.getHours())}:${two(d.getMinutes())}`; if (d.toDateString() === n.toDateString()) return t;
  return now - at < 6 * 86_400_000 ? `${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()]} ${t}` : `${d.getDate()}.${d.getMonth() + 1}. ${t}`;
}
export const REPORT: readonly { id: ReportReason; label: string }[] = [{ id: 'insult', label: 'Beleidigt andere' }, { id: 'spam', label: 'Schreibt Unsinn oder Werbung' }, { id: 'name', label: 'Trägt einen anstößigen Namen' }, { id: 'other', label: 'Etwas anderes' }];
/** Falls der Server einmal nur eine Kennung schickt */
export const SORRY: Record<SocialErrorCode, string> = {
  not_found: 'Diesen Namen gibt es nicht.', self: 'Das bist du selbst.', already: 'Das ist schon erledigt.', limit: 'Mehr geht gerade nicht.', blocked: 'Das geht gerade nicht.', offline: 'Ist gerade nicht da.', busy: 'Ist gerade beschäftigt.', party_full: 'Die Gruppe ist voll.',
  expired: 'Die Einladung ist abgelaufen.', not_allowed: 'Das geht gerade nicht.', muted: 'Du darfst gerade nicht schreiben.', too_fast: 'Nicht so schnell.', closed: 'Die Mission ist fast vorbei, niemand kommt mehr dazu.', server_full: 'Der Server ist gerade voll.',
};
