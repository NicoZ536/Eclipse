import type { DifficultyId, RegionId } from '../contracts/ids';
import { SOCIAL, type Busy, type Muster, type ChatChannel, type ChatLine, type Friend, type Invite, type PartyMember, type PartyState, type PlayerCard, type QuickId, type ReportReason, type SocialApi, type SocialClientMsg, type SocialErrorCode, type SocialEvents, type SocialServerMsg, type SocialState, type SocialStatus } from '../contracts/social';
import { FilmCrew } from './filmCrew';
import { Visitors } from './visitors';

/** Was das Zusammenspiel vom Spiel braucht */
export interface SocialHost {
  /** false = gerade keine Leitung */ send(m: SocialClientMsg): boolean; status(): SocialStatus; /** Seite älter als der Dienst */ stale?(): boolean; ping(): number; /** eigener Kontoname */ name(): string;
  /** Vor einer Zusage: Wer mitgeht, lässt seine eigene Mission enden und bringt seinen neuesten Stand mit. `then` läuft, sobald beides geschehen ist. false = geht gerade nicht, der Spieler weiß warum. */ follow(into: 'party' | 'run', then: () => void, /** Es ging doch nicht */ failed?: () => void): boolean;
  /** Eigene Mission der Gruppe verlassen, bevor die Gruppe verlassen wird */ quit(): void;
  /** Die Einstellung „Andere Spieler in der Zuflucht zeigen“ */ shows(): boolean;
  /** Merkzettel des Geräts */ store: Pick<Storage, 'getItem' | 'setItem'> | null;
}
type Mine = SocialClientMsg['t'];
/** Etwas, das hier schon gilt, bevor der Server geantwortet hat */
interface Guess { re: Mine; until: number; apply(s: SocialState): void }

const MUTED = 'rogue-duo-eclipse-stumm', /** Zeilen je Unterhaltung */ KEEP = SOCIAL.dmKeep * 2, /** so lange (ms) gilt eine Vorwegnahme ohne Antwort */ TRUST = 8000, /** so lange nach ihrer Frist bleibt eine Einladung stehen, falls die Uhren abweichen */ GRACE = 1500;
export const NO_LINE = 'Gerade fehlt die Verbindung zum Server. Einen Moment bitte.', OLD_PAGE = 'Es gibt eine neue Fassung. Geht ins Hauptmenü, dort lädt sie sich von selbst.';
const nobody = (): SocialState => ({ friends: [], incoming: [], outgoing: [], blocked: [] });
const without = <T extends { id: string }>(l: readonly T[], id: string) => l.filter((x) => x.id !== id);

/** Freunde, Gruppe, Einladungen, Besucher und Chat aus Sicht dieses Spielers. Kennt weder Leitung noch Welt; was der Server sagt, gilt immer. */
export class Social implements SocialApi {
  state = nobody(); party: PartyState | null = null; invites: Invite[] = []; embark: SocialApi['embark'] = null; muster: Muster | null = null; readonly guests = new Visitors(); muted: ReadonlySet<string>;
  private truth = nobody(); private crew: PartyState | null = null; private guesses: Guess[] = []; private joinWish: { v: boolean; until: number } | null = null; /** Wer auf eine Kampfpause bei mir wartet, solange die Gruppe davon noch nichts weiß */ private callers: string[] = [];
  /** Eigene Zusage, die der Server noch nicht bestätigt hat: Bis dahin steht sie hier schon auf der Tafel. */ private agreed = false;
  private log = new Map<string, ChatLine[]>(); private unseen = { near: 0, party: 0 }; private echoes: { id: string; key: string; quick: boolean; until: number }[] = []; private serial = 0; /** Vorgeschichte: läuft gerade, ganz geladen */ private past = new Map<string, 'asked' | 'all'>();
  private link: { done(url: string | null): void } | null = null; /** Uhr des Servers minus Uhr des Geräts */ private skew = 0; /** Der Server hat seine Uhr genannt */ private sure = false; private ls = new Map<string, Set<(e: never) => void>>();
  /** Filme, die mehrere zugleich sehen */ readonly films: FilmCrew = new FilmCrew({ send: (m) => this.h.send(m), shared: () => this.status === 'online' && this.mates.some((m) => m.online) });
  constructor(private h: SocialHost) { let ids: unknown = []; try { ids = JSON.parse(h.store?.getItem(MUTED) ?? '[]'); } catch { /* unlesbar: niemand stumm */ } this.muted = new Set(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : []); }

  get status() { return this.h.status(); } get outdated() { return this.status === 'offline' && !!this.h.stale?.(); } get ping() { return Math.round(this.h.ping()); } get instance() { return this.guests.instance; }
  get visitors() { return this.h.shows() ? this.guests.cards : NOBODY; } get nearby() { return this.h.shows() ? this.guests.nearby : null; }
  now() { return Date.now() + this.skew; }
  /** Eine Frist, die so nicht sein kann, verrät die Uhr des Servers: Sie hat gerade erst begonnen. Kennen wir seine Uhr, kann sie wirklich eben abgelaufen sein, aber nie länger dauern als vorgesehen. */
  private reckon(until: number, ttl: number) { const left = until - this.now(); if (left > (ttl + 5) * 1000 || (!this.sure && left <= 0)) this.skew = until - ttl * 1000 - Date.now(); }
  get me(): PartyMember | null { const p = this.party; return p?.members.find((m) => m.id === p.you) ?? null; } get mates(): PartyMember[] { const p = this.party; return p ? p.members.filter((m) => m.id !== p.you) : []; }
  get waiting(): SocialApi['waiting'] {
    const me = this.me, others = this.mates; if (me?.joining) { const there = others.filter((m) => m.inRun), host = others.filter((m) => m.id === this.party!.run?.owner); return { kind: 'you', names: (there.length ? there : host /* er spielt noch allein, der Server hat seine Mission noch nicht */).map((m) => m.name) }; }
    const names = this.callers.length ? this.callers : me?.inRun ? others.filter((m) => m.joining).map((m) => m.name) : []; return names.length ? { kind: 'others', names } : null;
  }
  get unread() { return { near: this.unseen.near, party: this.unseen.party, friends: this.state.friends.reduce((n, f) => n + (this.muted.has(f.id) ? 0 : f.unread), 0) }; }
  on<K extends keyof SocialEvents>(t: K, fn: (e: SocialEvents[K]) => void) { let s = this.ls.get(t); if (!s) this.ls.set(t, (s = new Set())); s.add(fn as never); return () => { s!.delete(fn as never); }; }
  private emit<K extends keyof SocialEvents>(t: K, e: SocialEvents[K]) { for (const f of [...(this.ls.get(t) ?? [])]) (f as unknown as (x: SocialEvents[K]) => void)(e); }
  changed() { this.films.changed(); this.emit('change', undefined); }
  private sorry(code: SocialErrorCode, message: string, re: string) { this.emit('sorry', { code, message, re }); }
  /** Sendet oder sagt, warum es nicht ging */
  private ask(m: SocialClientMsg): boolean { if (this.h.send(m)) return true; this.sorry('offline', this.status === 'guest' ? 'Melde dich an, um mit anderen zu spielen.' : this.outdated ? OLD_PAGE : NO_LINE, m.t); return false; }

  // ------------------------------------------------------------ Verbindung
  /** Der Server hat uns begrüßt und schickt gleich alles neu. Chat und Vorgeschichte bleiben, was in der Lücke gesagt wurde, holt die Vorgeschichte nach. */
  greeted(now?: number) { if (typeof now === 'number' && Number.isFinite(now)) { this.skew = now - Date.now(); this.sure = true; } this.guesses = []; this.joinWish = null; this.callers = []; this.past.clear(); this.invites = []; this.embark = this.muster = null; this.agreed = false; this.films.again(); this.changed(); }
  /** Länger ohne Leitung: Wer gerade hier stand, ist nicht mehr zu sehen; Gruppe und Freunde bleiben als letzter Stand stehen. */
  lost() { this.guests.leave(); this.embark = this.muster = null; this.agreed = false; this.callers = []; this.joinWish = null; this.link?.done(null); this.changed(); }
  /** Anderes Konto oder abgemeldet: nichts davon gehört dem Nächsten. */
  forget() { this.lost(); this.truth = nobody(); this.state = nobody(); this.crew = this.party = null; this.invites = []; this.guesses = []; this.log.clear(); this.echoes = []; this.past.clear(); this.unseen = { near: 0, party: 0 }; this.skew = 0; this.sure = false; this.changed(); }
  /** Fristen; einmal je Bild */
  tick() {
    const now = this.now(), dev = Date.now(); let news = false; if (this.invites.some((i) => i.until + GRACE < now)) { this.invites = this.invites.filter((i) => i.until + GRACE >= now); news = true; } if (this.embark && this.embark.until + GRACE < now) { this.embark = null; news = true; } if (this.muster?.until && this.muster.until + 2 * GRACE < now) { this.muster = null; news = true; }
    if (this.party?.invited.some((i) => i.until < now)) { this.party = { ...this.party, invited: this.party.invited.filter((i) => i.until >= now) }; news = true; }
    if (this.guesses.some((g) => g.until < dev)) { this.guesses = this.guesses.filter((g) => g.until >= dev); this.derive(); news = true; } if (this.joinWish && this.joinWish.until < dev) { this.joinWish = null; this.derive(); news = true; }
    const old = this.echoes.filter((e) => e.until < dev); if (old.length) { for (const e of old) this.unsay(e); this.sorry('offline', 'Deine Nachricht kam nicht an.', 'chat'); news = true; } if (news) this.changed();
  }

  // ------------------------------------------------------------ Vom Server
  hear(m: SocialServerMsg) {
    switch (m.t) {
      case 'social': this.truth = m.state; this.guesses = this.guesses.filter((g) => alters(g, m.state)); this.derive(); break; // was der Server schon weiß, muss niemand mehr vorwegnehmen
      case 'party': { const was = this.crew?.id; this.crew = m.party; if (!m.party?.members.some((x) => x.joining)) this.callers = []; if (m.party?.id !== was) { this.log.delete('party'); this.unseen.party = 0; } const me = m.party?.members.find((x) => x.id === m.party!.you); if (this.joinWish && (me?.inRun /* bei Ruhe steht man sofort in der Welt, ohne je gewartet zu haben */ || this.joinWish.v === !!me?.joining || !m.party?.run)) this.joinWish = null; this.derive(); break; }
      case 'invited': this.reckon(m.invite.until, SOCIAL.inviteTtl); if (this.invites.some((i) => i.id === m.invite.id)) this.invites = this.invites.map((i) => (i.id === m.invite.id ? m.invite : i)); else { this.invites = [...this.invites, m.invite]; this.emit('invite', m.invite); } break;
      case 'invite.gone': this.invites = without(this.invites, m.id); break;
      case 'invite.link': this.link?.done(m.url); return;
      case 'embark': this.reckon(m.until, SOCIAL.embarkTtl); this.embark = { by: m.by, name: m.name, region: m.region, difficulty: m.difficulty, ...(m.quest ? { quest: m.quest } : {}), until: m.until }; break;
      case 'embark.gone': this.embark = null; this.agreed = false; break;
      case 'embark.muster': if (m.muster?.until) this.reckon(m.muster.until, SOCIAL.embarkTtl); this.muster = m.muster; if (m.muster?.phase === 'load') this.agreed = false; this.mark(); break;
      case 'film': return this.films.hear(m);
      case 'handover': this.callers = m.who; break;
      case 'handover.cancel': this.callers = []; break;
      case 'hub': this.guests.enter(m.instance, m.visitors); break; case 'hub.in': this.guests.add(m.visitor); break; case 'hub.out': this.guests.drop(m.n); break; case 'hub.move': this.guests.move(m.m); return;
      case 'chat': this.line(m.line); break;
      case 'chat.history': { const k = this.key('friend', m.peer), have = this.log.get(k) ?? [], ids = new Set(have.map((l) => l.id)); this.log.set(k, [...m.lines.filter((l) => !ids.has(l.id)), ...have].sort((a, b) => a.at - b.at).slice(-KEEP)); if (m.more) this.past.delete(m.peer); else this.past.set(m.peer, 'all'); break; }
      case 'sorry': this.refused(m); break;
    }
    this.changed();
  }
  private refused(m: Extract<SocialServerMsg, { t: 'sorry' }>) {
    if (m.re === 'invite.link') this.link?.done(null); if (m.re === 'chat' || m.re === 'quick') { const i = this.echoes.findIndex((e) => e.quick === (m.re === 'quick')); if (i >= 0) this.unsay(this.echoes[i]!); }
    if (m.re === 'join') this.joinWish = null; const g = this.guesses.findIndex((x) => x.re === m.re); if (g >= 0) this.guesses.splice(g, 1); if (m.re === 'chat.history') this.past.clear(); this.derive(); this.sorry(m.code, m.message, m.re);
  }
  /** Zuletzt gehörter Stand samt dem, was hier schon gilt */
  private derive() {
    const t = this.truth; this.state = t; if (this.guesses.length) { this.state = copyOf(t); for (const g of this.guesses) g.apply(this.state); }
    const p = this.crew, w = this.joinWish; this.party = p && w ? { ...p, members: p.members.map((m) => (m.id === p.you ? { ...m, joining: w.v } : m)) } : p;
  }
  private guess(re: Mine, apply: Guess['apply']) { this.guesses.push({ re, apply, until: Date.now() + TRUST }); this.derive(); this.changed(); }

  // ------------------------------------------------------------ Freunde
  private person(id: string): PlayerCard | undefined { const s = this.state; for (const l of [s.friends, s.incoming, s.outgoing, this.guests.cards, this.party?.members ?? [], this.invites.map((i) => i.from)] as readonly PlayerCard[][]) { const p = l.find((x) => x.id === id); if (p) return { id: p.id, name: p.name, hero: p.hero }; } return undefined; }
  addFriend(who: { id?: string; name?: string }) {
    const name = who.name?.trim(); if (!who.id && !name) return; if (!this.ask({ t: 'friend', do: 'ask', ...(who.id ? { id: who.id } : { name }) })) return;
    const p = who.id ? this.person(who.id) : { id: `?${name}`, name: name!, hero: null }; if (p) this.guess('friend', (s) => { if (![...s.friends, ...s.outgoing].some((x) => x.id === p.id || x.name === p.name)) s.outgoing.push(p); });
  }
  answerFriend(id: string, yes: boolean) { const p = this.person(id); if (this.ask({ t: 'friend', do: yes ? 'accept' : 'decline', id })) this.guess('friend', (s) => { s.incoming = without(s.incoming, id); if (yes && p && !s.friends.some((f) => f.id === id)) s.friends.push(fresh(p)); }); }
  cancelRequest(id: string) { if (this.ask({ t: 'friend', do: 'cancel', id })) this.guess('friend', (s) => { s.outgoing = without(s.outgoing, id); }); }
  removeFriend(id: string) { if (this.ask({ t: 'friend', do: 'remove', id })) this.guess('friend', (s) => { s.friends = without(s.friends, id); }); }
  block(id: string, on: boolean) {
    const p = this.person(id); if (!this.ask({ t: 'friend', do: on ? 'block' : 'unblock', id })) return;
    this.guess('friend', (s) => { s.blocked = without(s.blocked, id); if (!on) return; s.blocked.push({ id, name: p?.name ?? '' }); s.friends = without(s.friends, id); s.incoming = without(s.incoming, id); s.outgoing = without(s.outgoing, id); });
  }
  mute(id: string, on: boolean) { const s = new Set(this.muted); if (on) s.add(id); else s.delete(id); this.muted = s; try { this.h.store?.setItem(MUTED, JSON.stringify([...s].slice(-500))); } catch { /* voll oder gesperrt: gilt bis zum Neuladen */ } this.changed(); }
  report(id: string, reason: ReportReason) { this.ask({ t: 'report', id, reason }); }

  // ------------------------------------------------------------ Gruppe
  invite(id: string) {
    if (!this.ask({ t: 'invite', id })) return; const p = this.crew, name = this.person(id)?.name; if (!p || !name || p.invited.some((i) => i.id === id)) return;
    this.party = { ...this.party!, invited: [...p.invited, { id, name, until: this.now() + SOCIAL.inviteTtl * 1000 }] }; this.changed();
  }
  answerInvite(id: string, yes: boolean) {
    const i = this.invites.find((x) => x.id === id); if (!i) return; if (this.status !== 'online') return void this.ask({ t: 'invite.answer', id, yes }); const send = () => { this.ask({ t: 'invite.answer', id, yes }); };
    if (!yes) send(); else if (!this.h.follow(i.region ? 'run' : 'party', send)) return; this.invites = without(this.invites, id); this.changed();
  }
  inviteLink(): Promise<string | null> {
    this.link?.done(null); if (!this.ask({ t: 'invite.link' })) return Promise.resolve(null);
    return new Promise((ok) => { const w = { done: (url: string | null) => { if (this.link !== w) return; this.link = null; clearTimeout(late); ok(url); } }, late = setTimeout(() => w.done(null), TRUST); this.link = w; });
  }
  /** Eingelöst wird über das Spiel: Ohne Konto, Leitung oder Wanderer wartet der Code. */ useLink(code: string) { this.redeem(code); } redeem: (code: string) => void = () => {};
  leaveParty() { if (!this.party) return; this.h.quit(); if (!this.ask({ t: 'party.leave' })) return; this.crew = null; this.joinWish = null; this.derive(); this.changed(); }
  removeMember(id: string) { if (this.ask({ t: 'party.remove', id }) && this.party) { this.party = { ...this.party, members: without(this.party.members, id) }; this.changed(); } }
  /** Zusagen, absagen, oder eine Zusage zurücknehmen */
  answerEmbark(yes: boolean) {
    if (!this.embark && !(this.muster?.phase === 'ask' && !yes)) return; const send = () => { if (!yes || this.agreed) this.ask({ t: 'embark.answer', yes }); };
    if (yes) { this.agreed = true; if (!this.h.follow('run', send, () => { this.agreed = false; this.h.send({ t: 'embark.answer', yes: false }); })) { this.agreed = false; return; } this.mark(); } else { this.agreed = false; this.muster = null; send(); }
    this.embark = null; this.changed();
  }
  /** Trägt die eigene Zusage ein, bis der Server sie nennt */
  private mark() { const m = this.muster, you = this.crew?.you; if (!this.agreed || m?.phase !== 'ask') return; if (m.members.some((x) => x.id === you && x.mark === 'yes')) { this.agreed = false; return; } this.muster = { ...m, members: m.members.map((x) => (x.id === you ? { id: x.id, mark: 'yes' } : x)) }; }
  embarkBusy(what: Busy | null) { this.h.send({ t: 'embark.busy', what }); }
  /** Eigener Aufbruch: Die Tafel steht sofort, der Server führt sie fort. */
  callCrew(region: RegionId, difficulty: DifficultyId, quest?: string) {
    const p = this.party; if (!p) return; this.muster = { phase: 'ask', by: p.you, region, difficulty, ...(quest ? { quest } : {}), until: this.now() + SOCIAL.embarkTtl * 1000, members: p.members.map((m) => ({ id: m.id, mark: m.id === p.you ? 'lead' : m.online ? 'ask' : 'lost' })) }; this.changed();
  }
  /** Der eigene Aufbruch ist abgesagt oder geht allein weiter */
  dropCrew() { if (this.muster?.phase === 'ask' && this.muster.by === this.crew?.you) this.muster = null; }
  joinRun(v: boolean) { if (v && this.me?.inRun) return; /* steht schon darin: Ein verspäteter Tipp darf ihn nicht hinauswerfen */ const wish = (w: typeof this.joinWish) => { this.joinWish = w; this.derive(); this.changed(); }, go = () => { wish(this.ask({ t: 'join', v }) ? { v, until: Date.now() + TRUST } : null); }; if (!v) go(); else if (this.h.follow('run', go)) wish({ v, until: Date.now() + 2 * TRUST }); }

  // ------------------------------------------------------------ Chat
  private key(ch: ChatChannel, peer?: string) { return ch === 'friend' ? `friend:${peer ?? ''}` : ch; }
  lines(ch: ChatChannel, peer?: string): readonly ChatLine[] { const l = this.log.get(this.key(ch, peer)) ?? []; return this.muted.size && l.some((x) => this.muted.has(x.from.id)) ? l.filter((x) => !this.muted.has(x.from.id)) : l; }
  private put(l: ChatLine) { const k = this.key(l.ch, l.peer); this.log.set(k, [...(this.log.get(k) ?? []), l].slice(-KEEP)); }
  private mine(l: ChatLine) { return l.from.id === this.party?.you || l.from.name === this.h.name(); }
  private line(l: ChatLine) {
    const k = this.key(l.ch, l.peer); if (this.log.get(k)?.some((x) => x.id === l.id)) return;
    if (this.mine(l)) { const e = this.echoes.find((x) => x.key === k && x.quick === !!l.quick); if (e) { this.echoes = this.echoes.filter((x) => x !== e); this.log.set(k, this.log.get(k)!.map((x) => (x.id === e.id ? l : x))); return; } this.put(l); return; } // die eigene Zeile steht schon da, jetzt gefiltert und mit ihrer Kennung
    this.put(l); if (this.muted.has(l.from.id)) return; if (l.ch !== 'friend') this.unseen[l.ch]++; else this.friend(l.peer ?? l.from.id, (f) => ({ ...f, unread: f.unread + 1 })); this.emit('line', l);
  }
  private friend(id: string, fn: (f: Friend) => Friend) { this.truth = { ...this.truth, friends: this.truth.friends.map((f) => (f.id === id ? fn(f) : f)) }; this.derive(); }
  private unsay(e: { id: string; key: string }) { this.echoes = this.echoes.filter((x) => x.id !== e.id); this.log.set(e.key, (this.log.get(e.key) ?? []).filter((l) => l.id !== e.id)); }
  private echo(ch: ChatChannel, peer: string | undefined, text: string, quick?: QuickId) {
    const l: ChatLine = { id: `lokal-${++this.serial}`, ch, from: { id: this.party?.you ?? '', name: this.h.name() }, ...(peer ? { peer } : {}), text, ...(quick ? { quick } : {}), at: this.now() }; this.echoes.push({ id: l.id, key: this.key(ch, peer), quick: !!quick, until: Date.now() + TRUST }); this.put(l); this.emit('line', l); this.changed();
  }
  say(ch: ChatChannel, text: string, peer?: string) { const t = [...text.replace(/\s+/g, ' ').trim()].slice(0, SOCIAL.chatLength).join(''); if (!t || (ch === 'friend' && !peer)) return; if (this.ask({ t: 'chat', ch, ...(ch === 'friend' ? { to: peer } : {}), text: t })) this.echo(ch, ch === 'friend' ? peer : undefined, t); }
  quick(id: QuickId, ch: 'near' | 'party' = 'near') { if (this.ask({ t: 'quick', ch, id })) this.echo(ch, undefined, '', id); }
  markRead(ch: ChatChannel, peer?: string) {
    if (ch !== 'friend') { if (!this.unseen[ch]) return; this.unseen[ch] = 0; return this.changed(); } if (!peer || !this.state.friends.some((f) => f.id === peer && f.unread)) return;
    this.h.send({ t: 'chat.read', peer }); this.friend(peer, (f) => ({ ...f, unread: 0 })); this.changed();
  }
  history(peer: string) { if (this.past.has(peer)) return; const first = this.lines('friend', peer).find((l) => !l.id.startsWith('lokal-')); if (this.h.send({ t: 'chat.history', peer, ...(first ? { before: first.at } : {}) })) this.past.set(peer, 'asked'); }
}
const copyOf = (t: SocialState): SocialState => ({ friends: [...t.friends], incoming: [...t.incoming], outgoing: [...t.outgoing], blocked: [...t.blocked] }), marks = (s: SocialState) => [s.friends, s.incoming, s.outgoing, s.blocked].map((l) => l.map((x) => x.id).sort().join()).join('|');
const alters = (g: Guess, t: SocialState) => { const s = copyOf(t); g.apply(s); return marks(s) !== marks(t); };
const NOBODY: SocialApi['visitors'] = [];
const fresh = (p: PlayerCard): Friend => ({ ...p, where: 'menu', region: null, near: false, inParty: false, lastSeen: 0, unread: 0 });
