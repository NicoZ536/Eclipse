import { COMPANION_IDS, isOwnRegion, type CompanionId } from '../../src/contracts/ids';
import { SOCIAL, type Busy, type Friend, type PlayerCard, type ReportReason, type SocialClientMsg, type SocialErrorCode, type SocialState } from '../../src/contracts/social';
import { nameKey } from '../auth/names';
import { atDawn, tasks, type Hero, type RoomAccount, type RoomBackend } from '../rooms/backend';
import type { Helper } from '../worker/jobs';
import type { OtherHero, Outcome } from '../worker/social';
import { Chat } from './Chat';
import { Hubs } from './Hubs';
import { Limits } from './limits';
import { Parties, type PartyRecord, isDifficulty, isRegion } from './Parties';
import { People, type Person, type Presence } from './Person';
import { publicName } from './words';
import type { Expedition, ExpeditionEvents, Expeditions, Line } from './ports';

/** Aufträge an die Datenbank, alle über den Helferfaden */
export type SocialStore = Pick<Helper, 'socialLoad' | 'socialSeen' | 'friendAsk' | 'friendAnswer' | 'friendDrop' | 'friendBlock' | 'dmSay' | 'dmHistory' | 'dmRead' | 'report'>;
export interface SocietyDeps { backend: RoomBackend; store: SocialStore; expeditions(): Expeditions; now(): number; /** Uhrzeit (ms) */ date(): number; log(text: string, e?: unknown): void; closed(p: Person): string | null; /** Adresse der Spielseite für Einladungslinks dieses Kontos */ page(accountId: string): string }

const BUSY: readonly Busy[] = ['panel', 'talk', 'film', 'run'];
const REASONS: readonly ReportReason[] = ['insult', 'spam', 'name', 'other'], /** Freundeslisten höchstens so oft (ms) */ CALM = 1000, /** Ruhe zwischen zwei Anfragen an dieselbe Person: gilt immer, auch wenn sie nie ankam */ ASK_AGAIN = 600_000, SLOW = 10_000, /** Ortsmeldungen bündeln (ms) */ FRAME = 1000 / SOCIAL.moveRate;
export const companion = (v: unknown): CompanionId => (COMPANION_IDS.includes(v as CompanionId) ? (v as CompanionId) : COMPANION_IDS[0]!);
export const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 64;
const FRIEND_TEXT: Partial<Record<SocialErrorCode, string>> = {
  not_found: 'Diese Person gibt es hier nicht mehr.', self: 'Das bist du selbst.', already: 'Ihr seid schon befreundet, oder deine Anfrage ist noch offen.', limit: 'Mehr geht gerade nicht: Eine der Listen ist voll.', blocked: 'Du hast diese Person blockiert. Hebe das zuerst auf.', too_fast: 'Warte ein paar Minuten, bevor du dieselbe Person noch einmal fragst.',
};

/** Wer ist da, wer kennt wen, wer spielt mit wem: das Zusammenspiel hinter der Leitung. Kennt weder Verbindungen noch HTTP. */
export class Society implements ExpeditionEvents {
  readonly people = new People(); readonly limits: Limits; readonly hubs: Hubs; readonly parties: Parties; readonly chat: Chat; private frame: ReturnType<typeof setTimeout> | null = null; private slowAt = 0; private over = false;
  constructor(private d: SocietyDeps) {
    this.limits = new Limits(d.now); this.hubs = new Hubs(d.now, () => { if (!this.frame && !this.over) (this.frame = setTimeout(() => { this.frame = null; try { this.hubs.flush(); } catch (e) { d.log('Ortsmeldungen', e); } }, FRAME)).unref?.(); }, (p) => this.touched(p));
    this.chat = new Chat({ people: this.people, limits: this.limits, now: d.now, date: d.date }); this.parties = new Parties({ people: this.people, hubs: this.hubs, limits: this.limits, expeditions: d.expeditions, now: d.now, date: d.date, log: d.log, closed: d.closed, touched: (p) => this.touched(p) });
  }

  // ------------------------------------------------------------ Kommen und gehen
  /** Leitung steht. Die Mission läuft sofort weiter; Freunde, Gruppe und Einladungen folgen, sobald die Datenbank geantwortet hat. */
  join(line: Line): { person: Person; ready: Promise<void> } {
    const p = this.people.ensure(line.account); p.line = line; p.quiet = false; const e = this.d.expeditions().of(p.id); if (e) { if (p.mission !== e) this.changed(e); this.resume(p); }
    return { person: p, ready: this.load(p).then(() => { if (p.line !== line) return; this.push(p); this.parties.recall(p); this.back(p); }) };
  }
  private resume(p: Person) { const e = p.mission; if (e && p.line && p.missionLine !== p.line) { p.missionLine = p.line; p.missionAt = this.d.now(); e.resume(p.id, p.line); } }
  private back(p: Person) { this.hubs.back(p); this.parties.back(p); this.touched(p); }
  /** Leitung fort. Alles, was auf ihn wartet, bleibt eine Weile stehen. */
  part(p: Person, line: Line) { if (p.line !== line) return; this.away(p, () => { p.line = null; if (p.where === 'hub') p.where = 'menu'; }); const at = this.d.date(); for (const n of p.friends) { const f = this.people.num(n)?.social?.friends.find((x) => x.id === p.num); if (f) f.lastSeen = at; } this.d.store.socialSeen(p.num).catch((e) => this.d.log('Zuletzt gesehen', e)); }
  private away(p: Person, how: () => void) { how(); if (p.mission && p.missionLine) { p.missionLine = null; p.mission.lost(p.id); } this.hubs.lost(p); this.parties.lost(p); this.touched(p); }
  /** Die Leitung steht, aber es kommt nichts mehr, und später wieder etwas */
  hush(p: Person, v: boolean) { if (p.quiet === v || !p.line) return; if (v) return this.away(p, () => { p.quiet = true; }); p.quiet = false; this.resume(p); if (p.where === 'hub' && !p.spot && p.hero) this.hubs.enter(p); this.back(p); }
  /** Konto gelöscht: Es verschwindet überall sofort. */
  forget(accountId: string) { const p = this.people.get(accountId); if (p) { p.line = null; this.hubs.leave(p); this.parties.forget(p); this.chat.forget(p); this.people.drop(p); } const n = Number(accountId); for (const o of this.people.all.values()) if (o.social && [...o.social.friends, ...o.social.incoming, ...o.social.outgoing, ...o.social.blocked].some((x) => x.id === n)) void this.reload(o); }
  mute(accountId: string, until: number) { const p = this.people.get(accountId); if (!p?.social) return; p.social.mutedUntil = until; if (until > this.d.date()) p.notice(`Du kannst bis ${new Date(until).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', dateStyle: 'short', timeStyle: 'short' })} Uhr nichts schreiben. Andere haben deine Nachrichten gemeldet.`, 'bad'); else p.notice('Du kannst wieder schreiben.', 'good'); }

  // ------------------------------------------------------------ Freundesliste
  private async load(p: Person) { const s = await this.d.store.socialLoad(p.num); if (this.people.get(p.id) === p) p.setSocial(s); }
  private async reload(p: Person | null) { if (!p) return; const sight = () => JSON.stringify([p.social?.friends.map((f) => f.id), p.social?.blocked.map((b) => b.id)]), before = sight(); try { await this.load(p); } catch (e) { this.d.log('Freundesliste', e); return; } if (this.people.get(p.id) !== p) return; if (sight() !== before) this.hubs.review(p); this.push(p); }
  private state(p: Person): SocialState {
    const s = p.social!, hero = (o: OtherHero) => (o.hero ? { ...o.hero, name: publicName(o.hero.name) } : null), card = (o: OtherHero): PlayerCard => { const l = this.people.num(o.id); return l?.hero ? l.card : { id: o.publicId, name: o.name, hero: hero(o) }; };
    return {
      friends: s.friends.map((f): Friend => { const o = this.people.num(f.id), w = o ? this.parties.where(o) : { where: 'offline' as const, region: null }; return { ...card(f), ...w, near: !!o?.spot && o.spot.hub === p.spot?.hub, inParty: !!o?.party && o.party === p.party, lastSeen: f.lastSeen, unread: f.unread }; }),
      incoming: s.incoming.map((o) => ({ id: o.publicId, name: o.name, hero: hero(o) })), outgoing: s.outgoing.map((o) => ({ id: o.publicId, name: o.name, hero: hero(o) })), blocked: s.blocked.map((o) => ({ id: o.publicId, name: o.name })),
    };
  }
  private push(p: Person) { if (!p.social || !p.line) return; p.dirty = false; p.sentAt = this.d.now(); p.send({ t: 'social', state: this.state(p) }); }
  /** Ort, Gruppe oder Charakter haben sich geändert: Seine Freunde erfahren es gebündelt. */
  touched(p: Person) { p.dirty = true; for (const n of p.friends) { const o = this.people.num(n); if (o) o.dirty = true; } }

  // ------------------------------------------------------------ Wo er ist
  /** Neuer Stand oder anderer Charakter. Text = warum nicht */
  async hero(p: Person, characterId: string, who: CompanionId, rev: number): Promise<'no_save' | 'no_character' | null> {
    const h = this.stale(p, characterId, rev) ? await this.d.backend.hero(p.id, characterId, rev) : p.hero!; if (typeof h === 'string') return h; this.wear(p, h, who); return null;
  }
  stale(p: Person, characterId: string, rev: number) { return p.hero?.characterId !== characterId || rev > p.hero.rev; }
  private wear(p: Person, h: Hero, who: CompanionId) {
    const old = p.hero, cls = old?.setup.classId !== h.setup.classId, same = old === h && p.companion === who; p.setHero(h); p.companion = who; if (p.mission) { if (!same) p.mission.hero(p.id, h, who); return; } if (same) return; if (cls) this.parties.reclass(p); else this.parties.changed(p.party); const m = p.member, w = m?.wish; if (w && 'expedition' in w) w.expedition.hero(p.id, h, who, m.tint); /* wer wartet, spielt in der Zuflucht weiter */ this.hubs.refresh(p, cls); this.touched(p);
  }
  /** Wo er ist. Während einer Mission auf dem Server zählt allein diese; was er dann meldet, gilt danach. */
  place(p: Person, m: Presence) {
    if (p.mission) { p.later = m.where === 'run' ? null : m; return; } const there = m.where === 'run' && isRegion(m.region) && isDifficulty(m.difficulty) && (!isOwnRegion(m.region) || p.hero?.base.regions.includes(m.region)) ? { region: m.region, difficulty: m.difficulty } : null, quest = there ? tasks(p.hero, there.region, there.difficulty).find((q) => q.id === m.quest)?.id ?? (atDawn(p.hero, there.region, m.quest) ? m.quest : undefined) : undefined, run = there ? { ...there, ...(quest ? { quest } : {}) } : null, where = m.where === 'hub' ? 'hub' : run ? 'run' : 'menu';
    if (where === 'hub' && !p.hero) return; const same = p.where === where && p.solo?.region === run?.region && p.solo?.difficulty === run?.difficulty && p.solo?.quest === run?.quest; p.where = where; p.solo = run ? (same && p.solo ? p.solo : { ...run, since: this.d.now() }) : null; if (where === 'hub') this.hubs.enter(p); else this.hubs.leave(p); if (!same) this.touched(p); this.parties.placed(p);
  }

  // ------------------------------------------------------------ Meldungen der Mission
  changed(e: Expedition) { const in_ = new Set(e.members); for (const p of [...this.people.all.values()]) if (p.mission === e && !in_.has(p.id)) this.home(p); this.parties.arrived(e); }
  turned(e: Expedition, who: string[]) { this.parties.turned(e, who); }
  ended(e: Expedition) { for (const p of [...this.people.all.values()]) if (p.mission === e) this.home(p); this.parties.over(e); }
  /** Nach der Mission steht jeder wieder in seiner eigenen Zuflucht; die Gruppe bleibt. */
  private home(p: Person) { const was = p.kept?.classId; p.mission = null; p.missionLine = null; p.kept = null; if (was && p.hero && p.hero.setup.classId !== was) this.parties.reclass(p); p.where = 'menu'; const l = p.later; p.later = null; const m = p.member; if (m && !p.online) m.lostAt = this.d.now(); if (l) this.place(p, l); this.touched(p); this.parties.changed(p.party); }

  // ------------------------------------------------------------ Wünsche
  /** Was nichts Neues beginnt oder den Platz in der Gruppe betrifft, in der Reihenfolge der Mission */
  play(p: Person, m: SocialClientMsg) {
    const rush = (re: SocialClientMsg['t']) => p.sorry('too_fast', 'Nicht so schnell. Warte einen Moment.', re);
    switch (m.t) {
      case 'invite.answer': return isId(m.id) ? this.parties.answer(p, m.id, m.yes === true) : undefined;
      case 'invite.use': return !this.limits.take('party', p.id) ? rush(m.t) : this.parties.use(p, typeof m.code === 'string' ? m.code.slice(0, 16) : '');
      case 'party.leave': return this.parties.leave(p, 'left');
      case 'party.remove': return isId(m.id) ? this.parties.remove(p, m.id) : undefined;
      case 'embark': return !isRegion(m.region) || !isDifficulty(m.difficulty) ? undefined : this.limits.take('embark', p.id) ? this.parties.embark(p, m.region, m.difficulty, typeof m.quest === 'string' ? m.quest : undefined) : rush(m.t);
      case 'embark.answer': return this.parties.reply(p, m.yes === true);
      case 'embark.cancel': return this.parties.cancel(p);
      case 'embark.now': return this.parties.hurry(p);
      case 'embark.busy': return this.parties.occupied(p, BUSY.find((b) => b === m.what) ?? null);
      case 'film': return this.parties.reels.tell(p, m);
      case 'join': { const me = p.member; return m.v !== true ? (me ? this.parties.unwish(me) : undefined) : this.limits.take('party', p.id) ? this.parties.want(p, null) : rush(m.t); }
    }
  }
  /** Freunde, Einladungen, Chat: läuft neben der Mission her */
  async talk(p: Person, m: SocialClientMsg): Promise<void> {
    const rush = (re: SocialClientMsg['t']) => p.sorry('too_fast', 'Nicht so schnell. Warte einen Moment.', re);
    switch (m.t) {
      case 'friend': return this.friend(p, m);
      case 'invite': return !isId(m.id) ? undefined : this.limits.take('invite', p.id) ? this.invite(p, m.id) : rush(m.t);
      case 'invite.link': return this.limits.take('link', p.id) ? this.parties.link(p, this.d.page(p.id)) : rush(m.t);
      case 'chat': if (m.ch === 'near' || m.ch === 'party') return this.chat.say(p, m.ch, m.text); return m.ch === 'friend' && isId(m.to) ? this.write(p, m.to, m.text) : undefined;
      case 'quick': return this.chat.quick(p, m.ch, m.id);
      case 'chat.read': { const f = isId(m.peer) ? p.social?.friends.find((x) => x.publicId === m.peer) : null; if (!f?.unread) return; f.unread = 0; p.dirty = true; return this.d.store.dmRead(p.num, f.publicId); }
      case 'chat.history': {
        if (!isId(m.peer)) return; if (!this.limits.take('history', p.id)) return rush(m.t); const h = await this.d.store.dmHistory(p.num, m.peer, typeof m.before === 'number' && Number.isFinite(m.before) ? Math.floor(m.before) : undefined); if (!h) return p.sorry('not_found', 'Ihr seid nicht befreundet.', m.t);
        return p.send({ t: 'chat.history', peer: h.other.publicId, lines: h.lines.map((l) => Chat.friend(p, p.num, h.other, l)), more: h.more });
      }
      case 'report': {
        if (!isId(m.id) || !REASONS.includes(m.reason)) return; if (!this.limits.take('report', p.id)) return rush(m.t); const r = await this.d.store.report(p.num, m.id, m.reason, this.chat.evidence(p.num, m.id));
        return r.ok ? p.notice('Danke, deine Meldung ist angekommen.', 'good') : p.sorry(r.code, r.code === 'self' ? 'Dich selbst kannst du nicht melden.' : r.code === 'too_fast' ? 'Du hast heute schon viel gemeldet. Morgen geht es wieder.' : 'Diese Person gibt es hier nicht mehr.', m.t);
      }
    }
  }
  /** Freunde überall, Fremde nur in derselben Zuflucht oder Mission. Sonst dieselbe Antwort wie bei einer Kennung, die es nicht gibt. */
  private invite(p: Person, id: string) {
    const o = this.people.public(id), f = p.social?.friends.some((x) => x.publicId === id); if (o && p.hasBlocked(o)) return p.sorry('blocked', FRIEND_TEXT.blocked!, 'invite'); if (o === p) return p.sorry('self', 'Dich selbst brauchst du nicht einzuladen.', 'invite');
    if (f && !o?.online) return p.sorry('offline', 'Gerade nicht online. Schreib eine Nachricht, sie wartet dort.', 'invite'); const near = !!o && ((!!o.spot && o.spot.hub === p.spot?.hub) || (!!o.mission && o.mission === p.mission) || (!!o.party && o.party === p.party)); if (!o || (!f && !near) || !o.online) return p.sorry('not_found', 'Diese Person ist nicht mehr hier.', 'invite'); this.parties.invite(p, o);
  }
  private async write(p: Person, id: string, raw: unknown) {
    const f = p.social?.friends.find((x) => x.publicId === id); if (!f) return p.sorry('not_found', 'Ihr seid nicht befreundet.', 'chat'); const c = this.chat.check(p, raw, id); if (!c) return; if ('code' in c) return p.sorry(c.code, c.message, 'chat');
    const r = await this.d.store.dmSay(p.num, id, c.text); if (!r.ok) return p.sorry(r.code, 'Ihr seid nicht befreundet.', 'chat'); p.send({ t: 'chat', line: Chat.friend(p, p.num, r.other, r.line) });
    const o = this.people.num(r.other.id), mine = o?.social?.friends.find((x) => x.id === p.num); if (!o || !mine) return; mine.unread++; o.dirty = true; o.send({ t: 'chat', line: Chat.friend(o, o.num, p, r.line) });
  }
  private async friend(p: Person, m: Extract<SocialClientMsg, { t: 'friend' }>) {
    const no = (code: SocialErrorCode, text = FRIEND_TEXT[code] ?? 'Das geht gerade nicht.') => p.sorry(code, text, 'friend'), s = this.d.store, rush = () => no('too_fast', 'Nicht so schnell. Warte einen Moment.'); let r: Outcome;
    if (m.do === 'ask') {
      const by = isId(m.id) ? { id: m.id } : typeof m.name === 'string' && m.name.trim() && m.name.length <= 40 ? { name: m.name.trim() } : null; if (!by) return; if (!this.limits.take('ask', p.id)) return rush();
      if (by.name !== undefined && !this.limits.has('miss', p.id)) return no('too_fast', 'Zu viele unbekannte Namen. Versuche es in ein paar Minuten noch einmal.');
      // Die Wartezeit gilt nach jeder angenommenen Anfrage, ob sie den anderen erreicht hat oder nicht: So verrät sie nichts. Wer selbst gefragt wurde, darf sofort zusagen.
      const pair = (x: string) => `ask ${p.id} ${x}`, key = by.id ?? nameKey(by.name!), is = (x: { publicId: string; name: string }) => (by.id ? x.publicId === by.id : nameKey(x.name) === key); if (this.limits.resting(pair(key)) && !p.social!.incoming.some(is)) return no(p.social!.outgoing.some(is) ? 'already' : 'too_fast');
      r = await s.friendAsk(p.num, by); if (r.ok) for (const x of [r.other.publicId, nameKey(r.other.name)]) this.limits.rest(pair(x), ASK_AGAIN);
      if (!r.ok) { if (r.code === 'not_found' && by.name !== undefined) this.limits.take('miss', p.id); return no(r.code, r.code === 'not_found' && by.name !== undefined ? 'Diesen Namen gibt es nicht. Gemeint ist der Kontoname, nicht der Wanderer.' : undefined); }
      p.notice(r.friends ? `Du und ${r.other.name} seid jetzt Freunde.` : `Deine Anfrage an ${r.other.name} ist unterwegs.`, 'good');
    } else {
      if (!isId(m.id)) return; if (!this.limits.take('friend', p.id)) return rush(); const o = this.people.public(m.id);
      switch (m.do) {
        case 'accept': case 'decline': r = await s.friendAnswer(p.num, m.id, m.do === 'accept'); break; case 'cancel': case 'remove': r = await s.friendDrop(p.num, m.id, m.do); break; case 'block': case 'unblock': r = await s.friendBlock(p.num, m.id, m.do === 'block'); if (r.ok && m.do === 'block' && o) this.parties.apart(p, o); break; default: return;
      }
      if (!r.ok) { await this.reload(p); return no(r.code); } if (r.friends) p.notice(`Du und ${r.other.name} seid jetzt Freunde.`, 'good');
    }
    const o = this.people.num(r.other.id); await this.reload(p); if (!o) return; const had = o.social?.incoming.some((x) => x.id === p.num), knew = o.friends.has(p.num); await this.reload(o); if (!o.social) return; if (!knew && o.friends.has(p.num)) o.notice(`Du und ${p.name} seid jetzt Freunde.`, 'good'); else if (!had && o.social.incoming.some((x) => x.id === p.num)) o.notice(`${p.name} möchte mit dir befreundet sein.`);
  }

  // ------------------------------------------------------------ Zeit
  /** Alle 250 ms */
  care() {
    const now = this.d.now(); this.hubs.care(); this.parties.care(); if (now - this.slowAt > SLOW) { this.slowAt = now; this.limits.care(); this.chat.care(); }
    for (const p of [...this.people.all.values()]) { if (p.dirty && now - p.sentAt >= CALM) this.push(p); if (!p.line && !p.spot && !p.mission && !this.parties.needs(p)) this.people.drop(p); }
  }
  dump() { return this.parties.dump(); }
  /** Gruppen und Links nach einer Erneuerung. Wer binnen der Frist zurückkommt, findet alles vor. */
  async restore(list: PartyRecord[]) {
    await this.parties.restore(list, async (a: Pick<RoomAccount, 'id' | 'publicId' | 'name'>, characterId, who) => {
      if (!isId(a?.id)) return null; const p = this.people.ensure({ ...a, session: '' }); if (!p.social) await this.load(p); if (characterId && !p.hero) { const h = await this.d.backend.hero(p.id, characterId).catch(() => 'no_save' as const); if (typeof h !== 'string') { p.setHero(h); p.companion = companion(who); } } return p;
    });
  }
  close() { this.over = true; if (this.frame) clearTimeout(this.frame); this.frame = null; }
}
