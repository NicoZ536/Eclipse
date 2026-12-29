/** Regeln der Freundes- und Gruppenanzeige. Ohne DOM, damit sie prüfbar bleiben. */
import { QUICK_IDS, SOCIAL, type ChatChannel, type ChatLine, type Friend, type Invite, type PartyMember, type PartyState, type PlayerCard, type SocialApi, type SocialStatus } from '../../contracts/social';
import type { SettingsSave } from '../../contracts/meta';
import type { GameSession } from '../../contracts/app';
import { regionName } from './words';
import { names } from '../core/party';

export const serverNow = (s: Pick<SocialApi, 'now'>) => s.now?.() ?? Date.now();
/** Verbleibende Sekunden, nie negativ */
export const secondsLeft = (until: number, now: number) => Math.max(0, Math.ceil((until - now) / 1000));

// ---------------------------------------------------------------- Freunde
const NEAR_FIRST = (f: Friend) => (f.where === 'offline' ? 4 : f.near ? 0 : f.where === 'hub' ? 1 : f.where === 'run' ? 2 : 3);
/** Wer da ist, zuerst, davon die Nächsten; Abwesende nach dem letzten Besuch. Wer schon in der Gruppe ist, steht oben bei ihr. */
export const sortFriends = (list: readonly Friend[]) => list.filter((f) => !f.inParty).sort((a, b) => NEAR_FIRST(a) - NEAR_FIRST(b) || (a.where === 'offline' ? b.lastSeen - a.lastSeen : 0) || a.name.localeCompare(b.name, 'de'));
export const presentFriends = (list: readonly Friend[]) => list.filter((f) => f.where !== 'offline').length;

export type Offer = { kind: 'invite' } | /** Einladung läuft */ { kind: 'sent'; until: number } | /** steht in der Mission der Gruppe, du nicht */ { kind: 'join' } | /** Beitritt vorgemerkt */ { kind: 'waits' } | { kind: 'none'; why: string };
/** Der eine Knopf neben einem Spieler */
export function offerFor(who: { id: string; where?: Friend['where']; inParty?: boolean }, party: PartyState | null, now: number): Offer {
  if (who.inParty || party?.members.some((m) => m.id === who.id)) { const m = party?.members.find((x) => x.id === who.id); return m?.inRun ? runOffer(party) : { kind: 'none', why: '' }; }
  const sent = party?.invited.find((i) => i.id === who.id && i.until > now); if (sent) return { kind: 'sent', until: sent.until }; if (who.where === 'offline') return { kind: 'none', why: '' };
  if (party && party.members.length >= SOCIAL.partySize) return { kind: 'none', why: 'Gruppe voll' }; return { kind: 'invite' };
}
/** Kann ich in die laufende Mission meiner Gruppe? */
export function runOffer(party: PartyState | null): Offer {
  const run = party?.run, me = party?.members.find((m) => m.id === party.you); if (!run || !me || me.inRun) return { kind: 'none', why: '' }; if (me.joining) return { kind: 'waits' };
  return run.door === 'full' ? { kind: 'none', why: 'Mission voll' } : run.door === 'closed' ? { kind: 'none', why: 'Boss besiegt' } : { kind: 'join' };
}
/** Zahl an der Freunde-Taste: alles, was auf dich wartet */
export const socialBadge = (s: Pick<SocialApi, 'state' | 'invites' | 'unread' | 'embark'>) => s.state.incoming.length + s.invites.length + (s.embark ? 1 : 0) + s.unread.friends + s.unread.party;
/** Hört mich gerade jemand über „Umgebung“ oder „Gruppe“? */
export const hasListeners = (s: Pick<SocialApi, 'party' | 'visitors'>, others = false) => others || s.visitors.length > 0 || (s.party?.members.some((m) => m.id !== s.party!.you && m.online) ?? false);
/** Wohin eine Schnellnachricht geht: an alle in der Nähe, sonst an die Gruppe. In der Mission ist die Umgebung die Gruppe, die auch Wartende erreicht. */
export const quickChannel = (s: Pick<SocialApi, 'party' | 'visitors'>, inRun: boolean): 'near' | 'party' => (s.party && s.party.members.length > 1 && (inRun || !s.visitors.length) ? 'party' : 'near');
export const heroLine = (c: Pick<PlayerCard, 'hero'>, className: (id: string) => string) => (c.hero ? `${c.hero.name}, ${className(c.hero.classId)}, Level\u00a0${c.hero.level}` : '');

// ---------------------------------------------------------------- Einladung und Aufbruch
/** Läuft gerade etwas, das mit dem Annehmen endet? Allein in der Zuflucht nicht, dort ist alles gesichert. */
export const inMission = (s: Pick<GameSession, 'state'> | null) => !!s && s.state.run.phase === 'active';
export function inviteText(i: Pick<Invite, 'from' | 'region'>): { title: string; sub: string } { return { title: `${i.from.name} lädt dich ein`, sub: i.region ? `Mission läuft: ${regionName(i.region)}` : 'Zusammen spielen' }; }
export const leaveMission = (who: string) => ({ title: 'Deine Mission verlassen?', text: `Wenn du zu ${who} gehst, endet deine Mission. Erfahrung und Funde behältst du, von den Vorräten einen Teil.`, yes: 'Mitkommen', no: 'Hierbleiben' });
export function waitText(w: NonNullable<SocialApi['waiting']>): string {
  const n = w.names.length, all = names(w.names) ; if (w.kind === 'others') return `${all || 'Deine Gruppe'} ${n > 1 ? 'kommen' : 'kommt'} dazu, sobald keine Gegner mehr in Sicht sind.`;
  return `Du kommst zu ${all || 'deiner Gruppe'}, sobald dort keine Gegner mehr in Sicht sind.`;
}

// ---------------------------------------------------------------- Was sich in der Gruppe getan hat
export type CrewEvent = { kind: 'formed' | 'joined' | 'left' | 'lost' | 'back' | 'entered'; names: string[] } | { kind: 'ended' } | { kind: 'lead' };
/** Vergleicht zwei Stände. Der eigene Eintritt und das eigene Gehen melden sich einmal, nicht je Mitglied. */
export function crewEvents(was: PartyState | null, now: PartyState | null): CrewEvent[] {
  if (!now) return was ? [{ kind: 'ended' }] : []; const mates = (p: PartyState) => p.members.filter((m) => m.id !== p.you), out: CrewEvent[] = []; if (!was || was.id !== now.id) return mates(now).length ? [{ kind: 'formed', names: mates(now).map((m) => m.name) }] : [];
  const add = (kind: 'joined' | 'left' | 'lost' | 'back' | 'entered', list: PartyMember[]) => { if (list.length) out.push({ kind, names: list.map((m) => m.name) }); }, old = new Map(mates(was).map((m) => [m.id, m])), here = mates(now), known = here.filter((m) => old.has(m.id));
  add('joined', here.filter((m) => !old.has(m.id))); add('left', [...old.values()].filter((m) => !here.some((x) => x.id === m.id))); add('lost', known.filter((m) => old.get(m.id)!.online && !m.online)); add('back', known.filter((m) => !old.get(m.id)!.online && m.online));
  const me = now.members.find((m) => m.id === now.you), wasIn = was.members.find((m) => m.id === was.you)?.inRun; if (me?.inRun && wasIn) add('entered', known.filter((m) => m.inRun && !old.get(m.id)!.inRun));
  if (now.lead === now.you && was.lead !== was.you) out.push({ kind: 'lead' }); return out;
}
export function crewText(e: CrewEvent): string {
  if (e.kind === 'ended') return 'Die Gruppe hat sich aufgelöst.'; if (e.kind === 'lead') return 'Die Gruppe hört jetzt auf dich.'; const n = names(e.names), many = e.names.length > 1;
  switch (e.kind) { case 'formed': return `Du spielst jetzt mit ${n}.`; case 'joined': return `${n} ${many ? 'gehören' : 'gehört'} jetzt zur Gruppe.`; case 'left': return `${n} ${many ? 'haben' : 'hat'} die Gruppe verlassen.`; case 'lost': return `${n} ${many ? 'sind' : 'ist'} getrennt. Der Platz bleibt frei.`; case 'back': return `${n} ${many ? 'sind' : 'ist'} wieder da.`; default: return `${n} ${many ? 'sind' : 'ist'} dazugekommen.`; }
}

// ---------------------------------------------------------------- Chat
export const chatOn = (s: Pick<SettingsSave, 'chat'>) => s.chat !== false;
export const isQuick = (l: Pick<ChatLine, 'quick'>) => !!l.quick && (QUICK_IDS as readonly string[]).includes(l.quick);
/** Stummgeschaltetes und, bei ausgeschaltetem Chat, freier Text fallen weg; Schnellnachrichten bleiben. */
export const showsLine = (l: ChatLine, muted: ReadonlySet<string>, on: boolean) => !muted.has(l.from.id) && (on || isQuick(l));
/** Bin ich das? In einer Gruppe steht die eigene Kennung fest, sonst entscheidet der Kontoname, den es nur einmal gibt. */
export const isMine = (l: Pick<ChatLine, 'from'>, party: Pick<PartyState, 'you'> | null, account: string | null) => (party ? l.from.id === party.you : false) || (!!account && l.from.name === account);
/** So geht der Text hinaus: ohne Ränder und Umbrüche, höchstens `chatLength` Zeichen, ohne ein Emoji zu zerteilen. */
export function cleanText(raw: string): string { const t = raw.replace(/\s+/g, ' ').trim(); if (t.length <= SOCIAL.chatLength) return t; const cut = t.slice(0, SOCIAL.chatLength); return /[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut; }
/** Kurze Fassung für Blase und Einblendung */
export function shorten(text: string, most: number): string { const all = [...text]; if (all.length <= most) return text; const cut = all.slice(0, most - 1).join(''), space = cut.lastIndexOf(' '); return `${(space > most * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`; }
/** Unterhaltungen mit Freunden: Ungelesenes zuerst, dann die jüngste Zeile, dann wer da ist. */
export function talks(friends: readonly Friend[], last: (id: string) => ChatLine | undefined): { friend: Friend; last: ChatLine | undefined }[] {
  return friends.map((friend) => ({ friend, last: last(friend.id) })).sort((a, b) => Number(b.friend.unread > 0) - Number(a.friend.unread > 0) || (b.last?.at ?? 0) - (a.last?.at ?? 0) || NEAR_FIRST(a.friend) - NEAR_FIRST(b.friend) || a.friend.name.localeCompare(b.friend.name, 'de'));
}
export const CHANNEL: Record<ChatChannel, { label: string; icon: string }> = { near: { label: 'Umgebung', icon: 'eye' }, party: { label: 'Gruppe', icon: 'duo' }, friend: { label: 'Freunde', icon: 'heart' } };
/** Welcher Kanal beim Öffnen vorn steht: Ungelesenes, sonst wo mich jemand hört. */
export function startChannel(s: Pick<SocialApi, 'party' | 'visitors' | 'unread'>, last: ChatChannel | null): ChatChannel {
  if (s.unread.party) return 'party'; const group = (s.party?.members.length ?? 0) > 1; if (last && (last === 'friend' || (last === 'party' ? group : s.visitors.length > 0))) return last; if (group) return 'party'; if (s.visitors.length) return 'near'; return s.unread.friends ? 'friend' : 'near';
}
export const signedIn = (s: SocialStatus) => s === 'online' || s === 'connecting';
