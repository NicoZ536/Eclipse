/**
 * Steuerbarer Nachbau des Zusammenspiels für Tests und Entwicklungsseite (social.mjs). Kommt im ausgelieferten Bau nicht vor: Nichts aus src/ führt hierher.
 * Er antwortet wie der Server, nur sofort: Einladen legt eine Einladung an, Schreiben eine Zeile. `calls` nennt alles, was die Oberfläche verlangt hat.
 */
import type { Social } from '../../app/social';
import type { ChatChannel, ChatLine, Friend, Invite, PartyMember, PartyState, PlayerCard, QuickId, ReportReason, SocialApi, SocialEvents, SocialState, SocialStatus, Visitor } from '../../contracts/social';
import type { ClassId } from '../../contracts/ids';

export const ME = 'me', CLASSES: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'];
const NAMES = ['Mira', 'Torvald', 'Elowen', 'Nyx', 'Morwen', 'Bram', 'Ysolde', 'Kael', 'Runa', 'Finnian', 'Sigrid', 'Odo', 'Lioba', 'Tarek', 'Wiebke', 'Jorun', 'Maximilianus16xx', 'Hedda', 'Ansgar', 'Pia'];
export const LONG = 'WWWWWWWWWWWWWWWW';
export const card = (i: number, name = NAMES[i % NAMES.length]! + (i >= NAMES.length ? i : '')): PlayerCard => ({ id: `p${i}`, name, hero: { name: ['Aldric', 'Sable', 'Thessaly', 'Oriel'][i % 4]!, classId: CLASSES[i % 4]!, level: 3 + ((i * 7) % 38) } });
export const friend = (i: number, o: Partial<Friend> = {}): Friend => ({ ...card(i), where: (['hub', 'run', 'menu', 'offline', 'offline'] as const)[i % 5]!, region: i % 5 === 1 ? 'woods' : null, near: i % 5 === 0, inParty: false, lastSeen: Date.now() - i * 5_400_000, unread: 0, ...o });
export const member = (i: number, slot: number, o: Partial<PartyMember> = {}): PartyMember => ({ ...card(i), slot, tint: 0, online: true, where: 'hub', region: null, inRun: false, joining: false, ...o });
export const me = (o: Partial<PartyMember> = {}): PartyMember => ({ id: ME, name: 'Falk', hero: { name: 'Isolde', classId: 'guardian', level: 12 }, slot: 0, tint: 0, online: true, where: 'hub', region: null, inRun: false, joining: false, ...o });
export const partyOf = (members: PartyMember[], o: Partial<PartyState> = {}): PartyState => ({ id: 'g1', you: ME, lead: ME, members, run: null, invited: [], ...o });
export const visitor = (i: number, x: number, z: number, o: Partial<Visitor> = {}): Visitor => { const c = card(i); return { ...c, hero: c.hero!, look: { weapon: 'none', armorTier: i % 6, weaponTier: i % 6, tint: '#5a3fa0' }, tint: (i % 4) as Visitor['tint'], x, z, f: 0, friend: i % 5 === 0, inParty: false, ...o }; };
export const invite = (i: number, o: Partial<Invite> = {}): Invite => ({ id: `i${i}`, from: card(i), region: null, difficulty: null, until: Date.now() + 60_000, ...o });
export const line = (i: number, ch: ChatChannel, text: string, o: Partial<ChatLine> = {}): ChatLine => ({ id: `l${i}-${ch}-${Math.random().toString(36).slice(2, 7)}`, ch, from: { id: `p${i}`, name: card(i).name }, text, at: Date.now(), ...o });

type Bag = { [K in keyof SocialEvents]?: Set<(e: SocialEvents[K]) => void> };
type Data = Pick<SocialApi, 'status' | 'party' | 'invites' | 'embark' | 'muster' | 'visitors' | 'nearby' | 'instance' | 'waiting' | 'ping'>;
export class FakeSocial implements SocialApi {
  status: SocialStatus = 'online'; state: SocialState = { friends: [], incoming: [], outgoing: [], blocked: [] }; party: PartyState | null = null; invites: Invite[] = []; embark: SocialApi['embark'] = null; muster: SocialApi['muster'] = null; visitors: Visitor[] = []; nearby: Visitor | null = null; instance = 1;
  unread = { near: 0, party: 0, friends: 0 }; waiting: SocialApi['waiting'] = null; ping = 38; muted = new Set<string>(); calls: unknown[][] = []; /** nächste Aufträge scheitern mit diesem Text */ broken = ''; link: string | null = 'https://rogue-duo.example/?mit=K7QMXR';
  private subs: Bag = {}; private log = new Map<string, ChatLine[]>();
  /** Zustand setzen und melden */ set(d: Partial<Data> & { state?: Partial<SocialState>; unread?: Partial<FakeSocial['unread']> }) { const { state, unread, ...rest } = d; Object.assign(this, rest); if (state) this.state = { ...this.state, ...state }; if (unread) this.unread = { ...this.unread, ...unread }; this.emit('change', undefined); }
  emit<K extends keyof SocialEvents>(k: K, e: SocialEvents[K]) { for (const f of [...(this.subs[k] ?? [])]) (f as (x: SocialEvents[K]) => void)(e); }
  on<K extends keyof SocialEvents>(k: K, fn: (e: SocialEvents[K]) => void) { const s = ((this.subs[k] as Set<typeof fn> | undefined) ??= new Set() as never) as Set<typeof fn>; s.add(fn); return () => { s.delete(fn); }; }
  now() { return Date.now(); }
  private key(ch: ChatChannel, peer?: string) { return ch === 'friend' ? `f:${peer}` : ch; }
  lines(ch: ChatChannel, peer?: string) { return this.log.get(this.key(ch, peer)) ?? []; }
  /** Zeile kommt an, wie vom Server */
  hear(l: ChatLine, quiet = false) {
    const k = this.key(l.ch, l.peer), list = this.log.get(k) ?? []; this.log.set(k, [...list, l].slice(-100)); if (quiet) return; if (l.from.id !== ME) { if (l.ch === 'friend') { this.unread.friends++; this.state.friends = this.state.friends.map((f) => (f.id === l.peer ? { ...f, unread: f.unread + 1 } : f)); } else this.unread[l.ch]++; }
    this.emit('line', l); this.emit('change', undefined);
  }
  private ask(re: string, args: unknown[], fn: () => void) { this.calls.push([re, ...args]); if (this.broken) return this.emit('sorry', { code: 'not_allowed', message: this.broken, re }); fn(); this.emit('change', undefined); }
  private lists(fn: (s: SocialState) => void) { this.state = { friends: [...this.state.friends], incoming: [...this.state.incoming], outgoing: [...this.state.outgoing], blocked: [...this.state.blocked] }; fn(this.state); }
  private person(id: string): PlayerCard { return [...this.state.friends, ...this.visitors, ...this.state.incoming, ...this.state.outgoing, ...(this.party?.members ?? [])].find((p) => p.id === id) ?? { id, name: id, hero: null }; }
  addFriend(who: { id?: string; name?: string }) { this.ask('addFriend', [who], () => this.lists((s) => { s.outgoing.push(who.id ? this.person(who.id) : { id: `n:${who.name}`, name: who.name!, hero: null }); })); }
  answerFriend(id: string, yes: boolean) { this.ask('answerFriend', [id, yes], () => this.lists((s) => { const c = s.incoming.find((x) => x.id === id); s.incoming = s.incoming.filter((x) => x.id !== id); if (yes && c) s.friends.push({ ...friend(0), ...c, near: false }); })); }
  cancelRequest(id: string) { this.ask('cancelRequest', [id], () => this.lists((s) => { s.outgoing = s.outgoing.filter((x) => x.id !== id); })); }
  removeFriend(id: string) { this.ask('removeFriend', [id], () => this.lists((s) => { s.friends = s.friends.filter((x) => x.id !== id); })); }
  block(id: string, on: boolean) { this.ask('block', [id, on], () => this.lists((s) => { const p = this.person(id); s.blocked = s.blocked.filter((x) => x.id !== id); if (on) { s.blocked.push({ id, name: p.name }); s.friends = s.friends.filter((x) => x.id !== id); this.visitors = this.visitors.filter((x) => x.id !== id); if (this.nearby?.id === id) this.nearby = null; } })); }
  mute(id: string, on: boolean) { this.ask('mute', [id, on], () => { if (on) this.muted.add(id); else this.muted.delete(id); }); }
  report(id: string, reason: ReportReason) { this.ask('report', [id, reason], () => {}); }
  invite(id: string) { this.ask('invite', [id], () => { const p = this.party ?? partyOf([me()]); this.party = { ...p, invited: [...p.invited.filter((i) => i.id !== id), { id, name: this.person(id).name, until: Date.now() + 60_000 }] }; }); }
  answerInvite(id: string, yes: boolean) { this.ask('answerInvite', [id, yes], () => { const i = this.invites.find((x) => x.id === id); this.invites = this.invites.filter((x) => x.id !== id); if (yes && i) this.party = partyOf([member(+i.from.id.slice(1) || 1, 0), me({ slot: 1 })], { lead: i.from.id }); }); }
  async inviteLink() { this.calls.push(['inviteLink']); return this.link; }
  useLink(code: string) { this.ask('useLink', [code], () => {}); }
  leaveParty() { this.ask('leaveParty', [], () => { this.party = null; }); }
  removeMember(id: string) { this.ask('removeMember', [id], () => { if (this.party) this.party = { ...this.party, members: this.party.members.filter((m) => m.id !== id) }; }); }
  answerEmbark(yes: boolean) { this.ask('answerEmbark', [yes], () => { this.embark = null; }); }
  joinRun(v: boolean) { this.ask('joinRun', [v], () => { if (this.party) this.party = { ...this.party, members: this.party.members.map((m) => (m.id === ME ? { ...m, joining: v } : m)) }; this.waiting = v ? { kind: 'you', names: this.party?.members.filter((m) => m.inRun).map((m) => m.name) ?? [] } : null; }); }
  say(ch: ChatChannel, text: string, peer?: string) { this.ask('say', [ch, text, peer], () => this.hear({ id: `m${this.calls.length}`, ch, from: { id: ME, name: 'Falk' }, peer, text, at: Date.now() })); }
  quick(id: QuickId, ch: 'near' | 'party' = 'near') { this.ask('quick', [id, ch], () => this.hear({ id: `q${this.calls.length}`, ch, from: { id: ME, name: 'Falk' }, text: '', quick: id, at: Date.now() })); }
  markRead(ch: ChatChannel, peer?: string) { this.calls.push(['markRead', ch, peer]); if (ch !== 'friend') this.unread[ch] = 0; else this.state.friends = this.state.friends.map((f) => { if (f.id !== peer || !f.unread) return f; this.unread.friends = Math.max(0, this.unread.friends - f.unread); return { ...f, unread: 0 }; }); this.emit('change', undefined); }
  history(peer: string) { this.calls.push(['history', peer]); }
}

/** Fertige Lagen zum Durchsehen */
export const STAGES: Record<string, (s: FakeSocial) => void> = {
  leer: (s) => s.set({}),
  gast: (s) => s.set({ status: 'guest' }),
  getrennt: (s) => s.set({ status: 'offline', state: { friends: [friend(0)] } }),
  einer: (s) => s.set({ state: { friends: [friend(0)] } }),
  viele: (s) => { s.set({ state: { friends: Array.from({ length: 40 }, (_, i) => friend(i)), incoming: [card(41, 'Wulfgar'), card(42, LONG)], outgoing: [card(43, 'Alwine')], blocked: [{ id: 'b1', name: 'Stänker' }] } }); s.hear(line(0, 'friend', 'Kommst du heute Abend mit in die Zitadelle?', { peer: 'p0' })); s.hear(line(5, 'friend', 'Danke für gestern!', { peer: 'p5', at: Date.now() - 86_400_000 })); },
  gruppe: (s) => s.set({ party: partyOf([me(), member(1, 1, { tint: 0 }), member(4, 2, { tint: 1, where: 'run', region: 'woods' }), member(8, 3, { tint: 2, name: LONG, online: false, where: 'offline' })]), state: { friends: [friend(1, { inParty: true }), friend(0), friend(2), friend(5)] } }),
  mission: (s) => s.set({ party: partyOf([me(), member(1, 1, { inRun: true, where: 'run', region: 'woods' })], { run: { region: 'woods', difficulty: 'veteran', owner: 'p1', solo: true, door: 'quiet' } }), state: { friends: [friend(1, { inParty: true }), friend(0)] } }),
  einladung: (s) => s.set({ invites: [invite(0, { region: 'woods', difficulty: 'nightmare' }), invite(16)] }),
  /** längster Auftrag mit längstem Gebiet: nichts davon darf fehlen */ aufbruchLang: (s) => { STAGES.gruppe!(s); s.set({ embark: { by: 'p1', name: 'Torvald', region: 'undercity', difficulty: 'wanderer', quest: 'cellar_crier', until: Date.now() + 20_000 } }); },
  aufbruch: (s) => { STAGES.gruppe!(s); s.set({ embark: { by: 'p1', name: 'Torvald', region: 'citadel', difficulty: 'veteran', until: Date.now() + 20_000 } }); },
  tafel: (s) => { STAGES.gruppe!(s); s.set({ muster: { phase: 'ask', by: ME, region: 'woods', difficulty: 'wanderer', until: Date.now() + 38_000, members: [{ id: ME, mark: 'lead' }, { id: 'p1', mark: 'yes' }, { id: 'p4', mark: 'ask', busy: 'talk' }, { id: 'p8', mark: 'lost' }] } }); },
  besuch: (s) => { const v = Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, r = 1.6 + i * 0.55; return visitor(i, Math.cos(a) * r, Math.sin(a) * r, { ...(i === 3 ? { name: LONG } : {}), inParty: i === 1 }); }); s.set({ visitors: v, nearby: v[0]!, state: { friends: [friend(0), friend(5), friend(10)] } }); },
  fehler: (s) => { STAGES.einer!(s); s.broken = 'Mira spielt gerade mit jemand anderem.'; s.link = null; },
};
export const makeSocial = (stage = 'leer') => { const s = new FakeSocial(); STAGES[stage]?.(s); return s; };
/** Der Nachbau steht vor dem echten `Social`: Was nur das Spiel braucht (Takt, Figuren der Besucher), beantwortet weiter das echte. */
export function behind(real: Social, fake: FakeSocial) {
  fake.on('change', () => real.guests.enter(1, fake.visitors.map((v, i) => ({ n: i + 1, ...v }))));
  return new Proxy(fake, { get(t, k) { const o = (k in t ? t : real) as unknown as Record<PropertyKey, unknown>, v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }, set(t, k, v) { (t as unknown as Record<PropertyKey, unknown>)[k] = v; return true; } });
}
