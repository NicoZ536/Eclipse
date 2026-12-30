import { randomInt, randomBytes } from 'node:crypto';
import { DIFFICULTY_IDS, EXPEDITION_REGIONS, isOwnRegion, type CompanionId, type DifficultyId, type RegionId } from '../../src/contracts/ids';
import { LIMITS } from '../../src/contracts/net';
import { SOCIAL, type Busy, type Invite, type Muster, type MusterMark, type PartyState, type SocialClientMsg, type SocialErrorCode, type Tint, type Whereabouts } from '../../src/contracts/social';
import { asksDay } from '../../src/data/chain';
import { FREE } from '../../src/meta/chapters';
import { atDawn, taskOf, tasks, type RoomAccount } from '../rooms/backend';
import type { Hubs } from './Hubs';
import type { Limits } from './limits';
import { freeTint, type People, type Person } from './Person';
import type { Expedition, Expeditions, Tickets, Traveler } from './ports';
import { Reels } from './Reels';

type Reason = 'left' | 'removed' | 'timeout';
/** Wunsch, dazuzukommen: zu einer Mission auf dem Server oder zu jemandem, der noch allein spielt */
type Wish = { expedition: Expedition } | { owner: Person };
export interface Member { readonly p: Person; readonly slot: number; tint: Tint; readonly joinedAt: number; /** seit wann getrennt (ms), 0 = da */ lostAt: number; wish: Wish | null }
interface Embark { by: Person; region: RegionId; difficulty: DifficultyId; quest?: string; /** innere Uhr (ms) */ end: number; until: number; /** Antworten; null = schweigt noch */ asked: Map<Person, boolean | null>; /** womit ein Gefragter noch beschäftigt ist */ busy: Map<Person, Busy> }
/** Es geht los: Die Karte entsteht, danach lädt jedes Gerät. Die Tafel bleibt, bis alle in der Welt stehen. */
interface Going { e: Embark; who: Person[]; mission: Expedition | null; end: number }
export class Party {
  members: Member[] = []; lead!: Person; /** wen die Leitung entfernt hat: Ein Link bringt sie nicht zurück */ readonly barred = new Set<string>();
  embark: Embark | null = null; going: Going | null = null; /** wer welche Wartetafel zuletzt bekam */ readonly posted = new Map<Person, string>(); /** Der Server bereitet gerade eine Mission vor */ starting = false; /** wessen Mission angezeigt wird, solange er unterwegs ist */ host: Person | null = null; dirty = false; gone = false;
  constructor(readonly id: string) {}
  of(p: Person) { return this.members.find((m) => m.p === p) ?? null; }
}
interface Pending { id: string; from: Person; to: Person; end: number; until: number; /** Der Empfänger hat den Absender blockiert: Er erfährt nichts, und der Absender merkt es nicht */ silent: boolean }
interface Link { code: string; by: Person; /** Uhrzeit (ms) */ until: number; /** wer den Link schon geöffnet hat, während der Absender fort war */ waiting: Set<Person> }
interface Ticket { id: string; owner: Person; /** wem das Ticket angekündigt wurde */ who: string; /** seit wann der Browser übergibt (ms), 0 = noch nicht */ takenAt: number }
/** Gruppe oder Einladungslink über eine Erneuerung des Dienstes hinweg */
export type PartyRecord = { kind: 'party'; id: string; lead: string; members: { account: Pick<RoomAccount, 'id' | 'publicId' | 'name'>; slot: number; tint: Tint; characterId: string; companion: CompanionId; joinedAt: number }[]; barred: string[] } | { kind: 'link'; code: string; by: Pick<RoomAccount, 'id' | 'publicId' | 'name'>; until: number };

export interface PartyDeps { people: People; hubs: Hubs; limits: Limits; expeditions(): Expeditions; now(): number; /** Uhrzeit für Fristen, die der Browser anzeigt */ date(): number; log(text: string, e?: unknown): void; /** Kann er gerade keine gemeinsame Mission beginnen? Text für den Spieler, null = geht */ closed(p: Person): string | null; /** Gruppe, Ort oder Mission haben sich geändert */ touched(p: Person): void }

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', /** Einladungen, die zugleich auf jemanden warten dürfen */ WAITING = 10, /** Pause zwischen zwei Einladungen an dieselbe Person */ AGAIN = 15_000, /** so lange darf eine Übergabe dauern */ HANDOVER = 60_000, /** Pause nach einer gescheiterten */ RETRY = 10_000, /** so lange wartet ein Aufbruch auf jemanden, dessen Leitung eben abriss */ BLIP = 10_000, /** so lange zeigt die Tafel, wer noch lädt */ GATHER = 60_000;
const GONE: Record<Reason, (n: string) => string> = { left: (n) => `${n} hat die Gruppe verlassen.`, removed: (n) => `${n} wurde aus der Gruppe entfernt.`, timeout: (n) => `${n} ist nicht zurückgekehrt und hat die Gruppe verlassen.` };
/** Warum er nun doch allein aufbricht */
function goesAlone(e: Embark) {
  const l = [...e.asked], said = l.filter(([, v]) => v === false).map(([o]) => o.name), one = l.length === 1 ? l[0]! : null;
  if (one) return `${one[0].name} ${one[1] === false ? 'bleibt hier' : !one[0].online ? 'ist getrennt' : 'hat noch nicht geantwortet'}. Du brichst allein auf.`; if (!l.length) return 'Du brichst allein auf.'; return said.length === l.length ? 'Die anderen bleiben hier. Du brichst allein auf.' : 'Niemand hat zugesagt. Du brichst allein auf.';
}
export const isRegion = (v: unknown): v is RegionId => EXPEDITION_REGIONS.includes(v as RegionId) || isOwnRegion(v); export const isDifficulty = (v: unknown): v is DifficultyId => DIFFICULTY_IDS.includes(v as DifficultyId);

/** Gruppen: Einladen, Links, Aufbruch, Dazukommen, Tickets für die Übergabe einer allein begonnenen Mission. */
export class Parties implements Tickets {
  readonly all = new Set<Party>(); /** Mission → Anschluss, von dem aus sie begann */ readonly origins = new Map<Expedition, string>(); private invites = new Map<string, Pending>(); private links = new Map<string, Link>(); private tickets = new Map<Person, Ticket>(); private rest = new Map<Person, number>(); private serial = 0; /** gemeinsame Filme */ readonly reels: Reels;
  constructor(private d: PartyDeps) { this.reels = new Reels(d.now); }

  // ------------------------------------------------------------ Zustand
  /** Meldet die Gruppe an alle in ihr, mehrere Änderungen in einem Zug nur einmal. */
  changed(party: Party | null | undefined) {
    if (!party || party.dirty) return; party.dirty = true;
    queueMicrotask(() => { party.dirty = false; if (party.gone) return; const run = this.run(party), invited = this.invitedBy(party); for (const m of party.members) m.p.send({ t: 'party', party: this.state(party, m, run, invited) }); });
  }
  /** Was dieser Spieler von seiner Gruppe sieht, sofort: bei der Anmeldung */
  tell(p: Person) { const party = p.party, m = p.member; p.send({ t: 'party', party: party && m ? this.state(party, m, this.run(party), this.invitedBy(party)) : null }); }
  private invitedBy(party: Party): PartyState['invited'] { const l = new Map<string, PartyState['invited'][number]>(); for (const i of this.invites.values()) if (i.from.party === party) l.set(i.to.publicId, { id: i.to.publicId, name: i.to.name, until: i.until }); return [...l.values()]; }
  private state(party: Party, you: Member, run: PartyState['run'], invited: PartyState['invited']): PartyState {
    return { id: party.id, you: you.p.publicId, lead: party.lead.publicId, run, invited, members: party.members.map((m) => ({ ...m.p.card, slot: m.slot, tint: m.tint, online: m.p.online, ...this.where(m.p), inRun: !!m.p.mission, joining: !!m.wish })) };
  }
  where(p: Person): { where: Whereabouts; region: RegionId | null } { return p.mission ? { where: 'run', region: p.mission.region } : !p.online ? { where: 'offline', region: null } : { where: p.where, region: p.solo?.region ?? null }; }
  /** Mission der Gruppe auf dem Server */
  private expedition(party: Party) { const n = new Map<Expedition, number>(); for (const m of party.members) if (m.p.mission) n.set(m.p.mission, (n.get(m.p.mission) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; }
  /** Wer allein unterwegs ist und besucht werden kann: der bisherige, sonst die Leitung, sonst wer am längsten spielt */
  private host(party: Party): Person | null {
    const l = party.members.map((m) => m.p).filter((p) => p.solo && p.online && !p.mission); return (party.host = l.find((p) => p === party.host) ?? l.find((p) => p === party.lead) ?? l.sort((a, b) => a.solo!.since - b.solo!.since)[0] ?? null);
  }
  private run(party: Party): PartyState['run'] {
    const e = this.expedition(party); if (e) { const o = party.members.find((m) => m.p.id === e.members[0]) ?? party.members.find((m) => m.p.mission === e)!; return { region: e.region, difficulty: e.difficulty, ...(e.quest ? { quest: e.quest } : {}), owner: o.p.publicId, solo: false, door: e.door }; }
    const h = this.host(party); return h ? { region: h.solo!.region, difficulty: h.solo!.difficulty, ...(h.solo!.quest ? { quest: h.solo!.quest } : {}), owner: h.publicId, solo: true, door: this.tickets.has(h) ? 'quiet' : 'open' } : null;
  }

  // ------------------------------------------------------------ Einladen
  /** `target` ist geprüft: ein Freund oder jemand in derselben Zuflucht. */
  invite(p: Person, target: Person) {
    const no = (code: SocialErrorCode, text: string) => p.sorry(code, text, 'invite'); if (target === p) return no('self', 'Dich selbst brauchst du nicht einzuladen.');
    if (p.party && p.party === target.party) return no('already', `${target.name} ist schon in deiner Gruppe.`); if (p.party && p.party.members.length >= SOCIAL.partySize) return no('party_full', 'Deine Gruppe ist schon zu viert.');
    if (p.party?.barred.has(target.id) && p.party.lead !== p) return no('not_allowed', `${target.name} wurde aus eurer Gruppe entfernt. Nur die Gruppenleitung kann wieder einladen.`);
    if ([...this.invites.values()].some((i) => i.to === target && (i.from === p || (p.party && i.from.party === p.party)))) return no('already', `${target.name} hat schon eine Einladung von euch.`);
    if (!this.d.limits.once(`invite ${p.id} ${target.id}`, AGAIN)) return no('too_fast', `Warte einen Moment, bevor du ${target.name} noch einmal einlädst.`);
    const silent = p.apart(target) || [...this.invites.values()].filter((i) => i.to === target && !i.silent).length >= WAITING, i: Pending = { id: randomBytes(9).toString('base64url'), from: p, to: target, end: this.d.now() + SOCIAL.inviteTtl * 1000, until: this.d.date() + SOCIAL.inviteTtl * 1000, silent };
    this.invites.set(i.id, i); if (!silent) this.deliver(i); this.changed(p.party);
  }
  private deliver(i: Pending) { const w = this.where(i.from), run = i.from.mission ?? i.from.solo; i.to.send({ t: 'invited', invite: { id: i.id, from: i.from.card, region: w.where === 'run' ? w.region : null, difficulty: run?.difficulty ?? null, until: i.until } satisfies Invite }); }
  private withdraw(i: Pending) { this.invites.delete(i.id); if (!i.silent) i.to.send({ t: 'invite.gone', id: i.id }); this.changed(i.from.party); }
  answer(p: Person, id: string, yes: boolean) {
    const i = this.invites.get(id); if (!i || i.to !== p || i.silent) return yes ? p.sorry('expired', 'Diese Einladung gilt nicht mehr.', 'invite.answer') : undefined;
    this.withdraw(i); if (!yes) return i.from.notice(`${p.name} kommt gerade nicht mit.`); if (!i.from.party && !i.from.online) return p.sorry('offline', `${i.from.name} ist gerade nicht da.`, 'invite.answer');
    if (i.from.party && i.from.party.lead === i.from) i.from.party.barred.delete(p.id); this.enter(p, i.from, 'invite.answer');
  }
  link(p: Person, page: string) {
    let l = [...this.links.values()].find((x) => x.by === p && x.until - this.d.date() > (SOCIAL.linkTtl * 1000) / 2);
    if (!l) { let code = ''; while (!code || this.links.has(code)) code = Array.from({ length: LIMITS.codeLength }, () => ALPHABET[randomInt(ALPHABET.length)]).join(''); for (const [k, x] of this.links) if (x.by === p) this.links.delete(k); l = { code, by: p, until: this.d.date() + SOCIAL.linkTtl * 1000, waiting: new Set() }; this.links.set(code, l); }
    p.send({ t: 'invite.link', url: `${page}?mit=${l.code}`, until: l.until });
  }
  use(p: Person, raw: string) {
    const l = this.links.get(raw.toUpperCase()), no = (code: SocialErrorCode, text: string) => p.sorry(code, text, 'invite.use'); if (!l || l.until <= this.d.date() || l.by.probing !== p.probing) return no('expired', 'Dieser Einladungslink gilt nicht mehr. Lass dir einen neuen schicken.');
    if (l.by === p) return no('self', 'Das ist dein eigener Link. Schick ihn an jemanden, der mitspielen soll.'); if (p.apart(l.by)) return p.hasBlocked(l.by) ? no('blocked', `Du hast ${l.by.name} blockiert. Hebe das zuerst auf.`) : no('expired', 'Dieser Einladungslink gilt nicht mehr. Lass dir einen neuen schicken.');
    if (p.party && p.party === l.by.party) return no('already', 'Ihr seid schon in einer Gruppe.');
    // Wer den Link verschickt, steckt oft gerade im Messenger, und sein Browser schläft.
    if (!l.by.party && !l.by.online) { l.waiting.add(p); return no('offline', `${l.by.name} ist gerade nicht da. Kommt ${l.by.name} zurück, seid ihr sofort in einer Gruppe.`); } this.enter(p, l.by, 'invite.use');
  }
  /** Tritt der Gruppe des Einladenden bei; gibt es noch keine, entsteht sie jetzt. Läuft dort eine Mission, will er gleich dazu. Wer kam, sagt jedem seine eigene Anzeige. */
  private enter(p: Person, host: Person, re: 'invite.answer' | 'invite.use') {
    if (p.apart(host)) return p.sorry('expired', 'Diese Einladung gilt nicht mehr.', re); const have = host.party; if (have && have === p.party) return;
    if (have?.barred.has(p.id)) return p.sorry('not_allowed', 'Die Gruppenleitung hat dich aus dieser Gruppe entfernt.', re); if (have && have.members.length >= SOCIAL.partySize) return p.sorry('party_full', 'Diese Gruppe ist schon zu viert.', re);
    if (p.party) this.leave(p, 'left'); else this.quit(p); const party = have ?? this.found(host); this.add(party, p);
    if (host.mission || host.solo) this.want(p, host, re);
  }
  private found(lead: Person) { const party = new Party(randomBytes(9).toString('base64url')); party.lead = lead; this.all.add(party); this.add(party, lead); return party; }
  private add(party: Party, p: Person, r: { slot?: number; tint?: Tint; joinedAt?: number } = {}) {
    for (const l of this.links.values()) l.waiting.delete(p); // Wer jetzt eine Gruppe hat, wartet auf keinen Link mehr: Er risse ihn später aus ihr heraus.
    // Wer noch in einer Mission steht, behält dort Platz und Farbe; die Gruppe richtet sich danach.
    const keep = p.mission ? p.kept : null, slot = [r.slot ?? keep?.slot ?? -1, 0, 1, 2, 3].find((n) => n >= 0 && !party.members.some((m) => m.slot === n))!; if (keep) r = { ...r, tint: keep.tint };
    party.members.push({ p, slot, tint: r.tint ?? this.tint(party, p), joinedAt: r.joinedAt ?? this.d.now(), lostAt: p.online ? 0 : this.d.now(), wish: null }); party.members.sort((a, b) => a.slot - b.slot); p.party = party; this.moved(party); this.d.hubs.follow(p); this.askLate(p); this.post(party); this.changed(party);
  }
  private tint(party: Party, p: Person) { const cls = p.hero?.setup.classId; return freeTint(party.members.filter((m) => m.p !== p && m.p.hero?.setup.classId === cls).map((m) => m.tint)); }
  /** Zusammensetzung hat sich geändert: Farben und Hervorhebungen in der Zuflucht */
  private moved(party: Party, ...others: Person[]) { for (const p of [...party.members.map((m) => m.p), ...others]) { this.d.hubs.refresh(p); this.d.hubs.review(p); this.d.touched(p); } }
  /** Anderer Charakter: In der Mission bleibt der alte Farbsatz, sonst zählt der kleinste freie. */
  reclass(p: Person) { const m = p.member; if (m && !p.mission) { m.tint = this.tint(p.party!, p); } this.changed(p.party); }

  // ------------------------------------------------------------ Gehen
  leave(p: Person, why: Reason) {
    const party = p.party, m = p.member; if (!party || !m) return; this.reels.gone(p); this.unwish(m); this.quit(p); this.unembark(party, p); party.members.splice(party.members.indexOf(m), 1); p.party = null; p.send({ t: 'party', party: null });
    if (party.host === p) party.host = null; if (this.tickets.has(p) || party.members.some((o) => o.wish && 'owner' in o.wish && o.wish.owner === p)) this.forsake(p, `${p.name} hat die Gruppe verlassen.`);
    if (party.lead === p && party.members.length) { const l = [...party.members].sort((a, b) => a.joinedAt - b.joinedAt); party.lead = (l.find((x) => x.p.online) ?? l[0]!).p; } // den Wechsel melden die Geräte selbst
    /* Bleibt die Gruppe, zeigt der Browser den Weggang selbst an; sonst fehlte der Grund für ihr Ende */ if (party.members.length < 2) { for (const o of party.members) o.p.notice(GONE[why](p.name)); this.dissolve(party); } this.post(party); this.moved(party, p); this.changed(party);
  }
  private dissolve(party: Party) { this.reels.drop(party); if (party.embark) this.close(party); party.gone = true; this.post(party); this.all.delete(party); for (const m of party.members) { this.unwish(m); m.p.party = null; m.p.send({ t: 'party', party: null }); this.d.hubs.refresh(m.p); this.d.hubs.review(m.p); this.d.touched(m.p); if (this.tickets.has(m.p)) this.forsake(m.p, ''); } party.members = []; }
  /** Verlässt die Mission auf dem Server; verbucht wird dort, wie beim Abbrechen */
  private quit(p: Person) { const e = p.mission; if (!e) return; p.mission = null; p.where = 'menu'; e.leave(p.id); }
  remove(p: Person, publicId: string) {
    const party = p.party, no = (code: SocialErrorCode, text: string) => p.sorry(code, text, 'party.remove'); if (!party) return no('not_found', 'Du bist in keiner Gruppe.'); if (party.lead !== p) return no('not_allowed', 'Nur die Gruppenleitung kann jemanden entfernen.');
    const m = party.members.find((x) => x.p.publicId === publicId); if (!m) return no('not_found', 'Diese Person ist nicht in deiner Gruppe.'); if (m.p === p) return no('self', 'Dich selbst kannst du nicht entfernen. Verlasse stattdessen die Gruppe.');
    if (m.p.mission || party.starting) return no('busy', 'Während der gemeinsamen Mission geht das nicht.'); party.barred.add(m.p.id); const o = m.p; this.leave(o, 'removed'); o.notice('Die Gruppenleitung hat dich aus der Gruppe entfernt.', 'bad');
  }

  // ------------------------------------------------------------ Aufbruch
  /** Vom Portal. Will oder kann niemand mit, spielt er allein im Browser: `embark.gone` mit `alone`. */
  embark(p: Person, region: RegionId, difficulty: DifficultyId, quest?: string) {
    const party = p.party, alone = (text?: string) => { if (text) p.notice(text); p.send({ t: 'embark.gone', alone: true }); }; if (!party || !p.hero) return alone();
    if (p.mission) return; if (party.embark?.by === p) this.close(party); /* neu geladen und noch einmal gewählt: Das Neue gilt */ if (party.embark || party.starting) return p.sorry('busy', `${party.embark?.by.name ?? 'Deine Gruppe'} bricht gerade auf.`, 'embark');
    if (!p.hero.base.regions.includes(region) || !p.hero.base.difficulties.includes(difficulty)) return p.sorry('not_allowed', 'Dieses Gebiet oder dieser Grad ist für dich noch versiegelt.', 'embark'); if (this.expedition(party)) return alone('Deine Gruppe ist schon unterwegs.');
    const asked = party.members.filter((m) => m.p !== p && m.p.online && m.p.hero), shut = asked.length ? this.d.closed(p) : null; if (!asked.length || shut) return alone(shut ?? undefined);
    const open = tasks(p.hero, region, difficulty), day = asksDay(region, quest); if (day) difficulty = 'wanderer'; else if (quest !== FREE) quest = taskOf(open, quest)?.id ?? (atDawn(p.hero, region, quest) ? quest : undefined); // derselbe, den Expeditions.open wählt
    party.going = null; party.embark = { by: p, region, difficulty, quest, end: this.d.now() + SOCIAL.embarkTtl * 1000, until: this.d.date() + SOCIAL.embarkTtl * 1000, asked: new Map(asked.map((m) => [m.p, null])), busy: new Map() };
    for (const m of asked) this.ask(party.embark, m.p); this.post(party);
  }
  private ask(e: Embark, p: Person) { p.send({ t: 'embark', by: e.by.publicId, name: e.by.name, region: e.region, difficulty: e.difficulty, ...(e.quest ? { quest: e.quest } : {}), until: e.until }); }
  /** Fragt auch den, der erst jetzt kommt oder zurückkehrt. Wer schon geantwortet hat, wird nicht noch einmal gefragt. */
  private askLate(p: Person) { const e = p.party?.embark; if (!e || e.by === p || !p.online || !p.hero || typeof e.asked.get(p) === 'boolean') return; e.asked.set(p, null); this.ask(e, p); }
  reply(p: Person, yes: boolean) { const party = p.party, e = party?.embark; if (!e?.asked.has(p)) return yes ? p.sorry('expired', 'Der Aufbruch ist schon vorbei.', 'embark.answer') : undefined; e.asked.set(p, yes); e.busy.delete(p); this.settle(party!); this.post(party!); }
  /** Er sieht die Frage, steckt aber noch in etwas */
  occupied(p: Person, what: Busy | null) { const party = p.party, e = party?.embark; if (!e?.asked.has(p)) return; if (what) e.busy.set(p, what); else e.busy.delete(p); this.post(party!); }
  /** Wer aufbrechen wollte, bleibt doch */
  cancel(p: Person) { const party = p.party; if (party?.embark?.by === p) this.callOff(party, `${p.name} bricht doch nicht auf.`); else if (!party?.starting) p.send({ t: 'embark.gone', off: true }); }
  /** Er wartet nicht länger: mit denen, die zugesagt haben, sonst allein */
  hurry(p: Person) { const party = p.party; if (party?.embark?.by === p) this.go(party); }
  /** Müssen die anderen auf ihn noch warten? Wer eben erst getrennt wurde, bekommt etwas Zeit, zurückzukommen. */
  private pending(party: Party, p: Person, answer: boolean | null) { return answer !== false && (p.online ? answer === null : this.d.now() - (party.of(p)?.lostAt || this.d.now()) < BLIP); }
  /** Haben alle geantwortet, geht es sofort los. */
  private settle(party: Party) { const e = party.embark; if (e && e.by.online && ![...e.asked].some(([o, v]) => this.pending(party, o, v))) this.go(party); }
  private go(party: Party) { void this.depart(party).catch((x) => this.d.log('Aufbruch', x)); }
  private close(party: Party) { const e = party.embark; party.embark = null; if (e) for (const o of e.asked.keys()) o.send({ t: 'embark.gone' }); }
  /** Es wird nichts daraus: Alle bleiben, wo sie sind, und wissen, warum. */
  private callOff(party: Party, text: string) { const e = party.embark!; this.close(party); e.by.send({ t: 'embark.gone', off: true }); this.post(party); for (const [o, yes] of e.asked) if (yes !== false && o.party === party) o.notice(text); }
  /** Er verlässt die Gruppe, bevor es losging */
  private unembark(party: Party, p: Person) { const e = party.embark; if (!e) return; if (e.by === p) return this.callOff(party, `${p.name} hat die Gruppe verlassen. Der Aufbruch fällt aus.`); if (e.asked.delete(p)) { p.send({ t: 'embark.gone' }); this.settle(party); this.post(party); } }
  private async depart(party: Party) {
    const e = party.embark!; this.close(party); const lead = e.by, who = [...e.asked].filter(([o, yes]) => yes && o.online && o.party === party && !o.mission).map(([o]) => o), shut = who.length ? this.d.closed(lead) : null;
    const alone = (text: string) => { lead.notice(text); lead.send({ t: 'embark.gone', alone: true }); this.post(party); /* erst der Ausgang, dann ist die Tafel leer */ }, late = () => { for (const [o, yes] of e.asked) if (yes === null && o.party === party) o.notice(`${lead.name} ist schon aufgebrochen. Unter „Freunde“ kannst du noch dazukommen.`); };
    if (!who.length || shut) { late(); return alone(shut ?? goesAlone(e)); }
    for (const o of [lead, ...who]) { const m = o.member; if (m) this.unwish(m); } const first = lead.traveler(), rest = who.map((o) => o.traveler()).filter((t): t is Traveler => !!t); if (!first || !rest.length) return alone(goesAlone(e));
    party.starting = true; const going: Going = (party.going = { e, who: [lead, ...who], mission: null, end: this.d.now() + GATHER }); this.post(party);
    const r = await this.d.expeditions().open(first, rest, e.region, e.difficulty, e.quest).catch((x) => { this.d.log('Mission nicht begonnen', x); return 'Die Mission lässt sich gerade nicht starten. Versucht es noch einmal.'; }); party.starting = false;
    if (typeof r === 'string') { if (party.going === going) party.going = null; lead.sorry('busy', r, 'embark'); for (const o of who) o.notice(r, 'bad'); return this.post(party); } going.mission = r; late(); this.arrived(r); this.post(party);
  }

  // ------------------------------------------------------------ Wartetafel
  private muster(party: Party): { to: Person[]; muster: Muster } | null {
    const { embark: x, going: g } = party, e = x ?? g?.e; if (!e) return null; const head = { by: e.by.publicId, region: e.region, difficulty: e.difficulty, ...(e.quest ? { quest: e.quest } : {}) };
    if (x) {
      const mark = (p: Person): MusterMark | null => { if (p === x.by) return p.online ? 'lead' : 'lost'; const v = x.asked.get(p); return v === false ? 'no' : !p.online ? 'lost' : v === undefined ? null : v ? 'yes' : 'ask'; };
      const members = party.members.flatMap(({ p }) => { const m = mark(p), busy = m === 'ask' ? x.busy.get(p) ?? (p.solo ? 'run' as const : undefined) : undefined; return m ? [{ id: p.publicId, mark: m, ...(busy ? { busy } : {}) }] : []; });
      return { to: [x.by, ...[...x.asked].filter(([, v]) => v !== false).map(([o]) => o)], muster: { phase: 'ask', ...head, until: x.until, members } };
    }
    const to = g!.who.filter((p) => p.party === party && (!g!.mission || p.mission === g!.mission)); return { to, muster: { phase: 'load', ...head, until: 0, members: to.map((p) => ({ id: p.publicId, mark: !p.online ? 'lost' : g!.mission?.inside?.(p.id) ? 'here' : 'load' })) } };
  }
  /** Schickt die Tafel, wo sie sich geändert hat, und nimmt sie weg, wo sie nicht mehr gilt. */
  private post(party: Party) {
    const now = party.gone ? null : this.muster(party), json = now ? JSON.stringify(now.muster) : '', to = new Set(now?.to.filter((p) => p.online)); for (const p of [...party.posted.keys()]) if (!to.has(p)) { party.posted.delete(p); p.send({ t: 'embark.muster', muster: null }); }
    if (now) for (const p of to) if (party.posted.get(p) !== json) { party.posted.set(p, json); p.send({ t: 'embark.muster', muster: now.muster }); }
  }
  /** Fristen des Aufbruchs */
  private careEmbark(x: Party) {
    const now = this.d.now(), e = x.embark, g = x.going; if (e) { const lost = x.of(e.by)?.lostAt; if (!e.by.online && (e.end <= now || (lost && now - lost > BLIP))) this.callOff(x, `${e.by.name} ist getrennt. Der Aufbruch fällt aus.`); else if (e.end <= now) this.go(x); else this.settle(x); }
    if (g && (g.end <= now || (g.mission && g.who.every((p) => p.mission !== g.mission || !p.online || g.mission!.inside?.(p.id) !== false)))) { x.going = null; this.post(x); }
  }

  // ------------------------------------------------------------ Dazukommen
  want(p: Person, host: Person | null, re: SocialClientMsg['t'] = 'join') {
    const party = p.party, m = p.member, no = (code: SocialErrorCode, text: string) => p.sorry(code, text, re); if (!party || !m) return no('not_found', 'Du bist in keiner Gruppe.'); if (p.mission) return; if (!p.hero) return no('not_allowed', 'Wähle zuerst einen Wanderer.');
    const e = host?.mission ?? (host?.solo ? null : this.expedition(party)); if (e) {
      if (e.door === 'closed') return no('closed', 'Der Boss ist gefallen. Diese Mission ist gleich zu Ende.'); if (e.door === 'full') return no('party_full', 'In dieser Mission sind schon alle Plätze besetzt.'); if (m.wish && 'expedition' in m.wish && m.wish.expedition === e) return; this.unwish(m);
      const beside = host?.id ?? party.members.find((x) => x.p.mission === e)!.p.id; if (!e.join(p.traveler()!, beside)) return no('closed', 'In diese Mission kommt niemand mehr dazu.'); if (!e.members.includes(p.id)) m.wish = { expedition: e }; this.arrived(e); return this.changed(party);
    }
    const o = host?.solo ? host : this.host(party); if (!o || o === p) return no('closed', 'Gerade läuft keine Mission, zu der du dazukommen könntest.'); const shut = this.d.closed(o); if (shut) return no('busy', shut);
    this.unwish(m); m.wish = { owner: o }; party.host = o; this.sync(o); this.changed(party);
  }
  /** Wunsch zurückgenommen */
  unwish(m: Member) { const w = m.wish; if (!w) return; m.wish = null; if ('expedition' in w) w.expedition.unjoin(m.p.id); else this.sync(w.owner); this.changed(m.p.party); }
  private wanting(o: Person) { return (o.party?.members ?? []).filter((m) => m.wish && 'owner' in m.wish && m.wish.owner === o); }
  /** Gleicht das Ticket mit den Wünschen ab: neu, geändert oder zurückgenommen. Ein Ticket, das der Browser schon einlöst, bleibt. */
  private sync(o: Person, again = false) {
    const l = this.wanting(o).filter((m) => m.p.online), t = this.tickets.get(o); if (t?.takenAt) return;
    if (!l.length || !o.solo) { if (t) { this.tickets.delete(o); o.send({ t: 'handover.cancel', ticket: t.id }); this.changed(o.party); } return; } if (!t && (this.rest.get(o) ?? 0) > this.d.now()) return;
    const names = l.map((m) => m.p.name), who = names.join('\n'); if (t && t.who === who && !again) return; const n = t ?? { id: randomBytes(18).toString('base64url'), owner: o, who, takenAt: 0 }; n.who = who; this.tickets.set(o, n); o.send({ t: 'handover', ticket: n.id, who: names }); this.changed(o.party);
  }
  /** Seine Mission ist vorbei oder er ist fort: Wer dazuwollte, erfährt es. */
  private forsake(o: Person, text: string) { const l = this.wanting(o).length ? this.wanting(o) : [...this.all].flatMap((x) => x.members).filter((m) => m.wish && 'owner' in m.wish && m.wish.owner === o); for (const m of l) { m.wish = null; if (text) m.p.notice(text); this.changed(m.p.party); } const t = this.tickets.get(o); if (t) { this.tickets.delete(o); o.send({ t: 'handover.cancel', ticket: t.id }); } }
  take(id: string, accountId: string): { owner: Traveler; others: Traveler[] } | null {
    const o = this.d.people.get(accountId), t = o && this.tickets.get(o); if (!o || !t || t.id !== id || t.takenAt || !o.solo || o.mission || this.d.closed(o)) return null; const owner = o.traveler(), others = this.wanting(o).filter((m) => m.p.online && !m.p.mission).map((m) => m.p.traveler()).filter((x): x is Traveler => !!x); if (!owner || !others.length) return null;
    t.takenAt = this.d.now(); return { owner, others };
  }
  failed(id: string) { for (const [o, t] of this.tickets) if (t.id === id) { this.tickets.delete(o); this.rest.set(o, this.d.now() + RETRY); this.changed(o.party); } }

  // ------------------------------------------------------------ Meldungen der Mission
  /** Wer in der Welt steht, wartet nicht mehr und verlässt die Zuflucht. */
  arrived(e: Expedition) {
    const from = this.d.people.get(e.members[0] ?? '')?.account.from; if (from && !this.origins.has(e)) this.origins.set(e, from);
    const live = new Set(e.members), host = this.d.people.get(e.members[0] ?? ''), strays: Person[] = []; for (const id of live) {
      const p = this.d.people.get(id); if (!p || this.d.expeditions().of(id) !== e) continue; const m = p.member; if (p.mission !== e) { p.mission = e; p.missionAt = this.d.now(); p.where = 'run'; p.solo = null; p.later = null; this.tickets.delete(p); if (p.hero) e.hero(id, p.hero, p.companion); /* geändert, während die Welt entstand */ const stray = !!host && p !== host && (!p.party || p.party !== host.party), w = m?.wish; if (m) { if (w && 'expedition' in w && w.expedition !== e) { if (!stray) this.unwish(m); } else m.wish = null; p.kept = { slot: m.slot, tint: m.tint, classId: p.hero?.setup.classId }; } if (stray) strays.push(p); this.d.hubs.leave(p); this.d.touched(p); }
      const line = p.online ? p.line : null; if (p.missionLine !== line) { p.missionLine = line; if (line) e.resume(id, line); else e.lost(id); } this.changed(p.party);
    }
    // Wollte jemand noch dazu, während die Mission umzog, gilt sein Wunsch jetzt ihr. Wer gerade getrennt ist, wird bei der Rückkehr eingereiht (`back`).
    for (const id of live) { const o = this.d.people.get(id); if (o?.mission === e) for (const m of this.wanting(o)) if (!live.has(m.p.id) && m.p.online) { m.wish = null; this.want(m.p, o); this.changed(o.party); } }
    for (const p of strays) if (p.mission === e) this.quit(p); // verließ die Gruppe, während die Welt entstand
    for (const x of this.all) if (x.members.some((m) => m.wish && 'expedition' in m.wish && m.wish.expedition === e)) this.changed(x);
    if (host?.party?.going?.mission === e) this.post(host.party);
  }
  /** Sie kommen nicht mehr hinein und wissen es schon: Der Wunsch erlischt still. */
  turned(e: Expedition, who: string[]) { for (const x of this.all) for (const m of x.members) if (m.wish && 'expedition' in m.wish && m.wish.expedition === e && who.includes(m.p.id)) { m.wish = null; this.changed(x); } }
  /** Die Mission gibt es nicht mehr */
  over(e: Expedition) { this.origins.delete(e); for (const x of this.all) for (const m of x.members) if (m.wish && 'expedition' in m.wish && m.wish.expedition === e) { m.wish = null; m.p.notice('Die Mission ist zu Ende, bevor du dazukommen konntest.'); this.changed(x); } }
  /** Er hat gemeldet, wo er ist: Endete seine eigene Mission, wartet niemand mehr auf sie. */
  placed(p: Person) { if (!p.solo) { if (this.tickets.has(p) || this.wanting(p).length) this.forsake(p, `Die Mission von ${p.name} ist zu Ende.`); } else this.sync(p); this.changed(p.party); }

  // ------------------------------------------------------------ Trennung und Zeit
  lost(p: Person) {
    this.reels.gone(p); const m = p.member; if (m) { m.lostAt ||= this.d.now(); if (m.wish) { if ('expedition' in m.wish) m.wish.expedition.unjoin(p.id); else this.sync(m.wish.owner); } p.party!.posted.delete(p); this.post(p.party!); /* Er bekommt sie bei der Rückkehr neu */ }
    if (!p.line) for (const l of this.links.values()) l.waiting.delete(p); this.changed(p.party);
  }
  back(p: Person) {
    if (p.member) p.member.lostAt = 0; this.askLate(p); if (p.party) this.post(p.party); if (p.party && !p.party.posted.has(p)) p.send({ t: 'embark.muster', muster: null }); // sagt auch: Es läuft kein Aufbruch mehr
    const m = p.member; if (m) { m.lostAt = 0; const w = m.wish; if (w) { m.wish = null; if ('expedition' in w) { if (w.expedition.door !== 'closed') this.want(p, null); } else if (w.owner.solo || w.owner.mission) this.want(p, w.owner); } } if (p.solo) this.sync(p, true);
    for (const l of this.links.values()) if (l.by === p && l.waiting.size) { const who = [...l.waiting]; l.waiting.clear(); for (const o of who) if (o.online && (!p.party || o.party !== p.party)) this.enter(o, p, 'invite.use'); } this.changed(p.party);
  }
  /** Nach der Anmeldung: Gruppe, offene Einladungen und Fragen noch einmal */
  recall(p: Person) { this.tell(p); for (const i of this.invites.values()) if (i.to === p && !i.silent) this.deliver(i); }
  /** Blockiert: Was zwischen den beiden offen ist, endet, ohne dass der andere den Grund erfährt. */
  apart(p: Person, o: Person) { for (const i of [...this.invites.values()]) { if (i.from === p && i.to === o) this.withdraw(i); if (i.from === o && i.to === p && !i.silent) { p.send({ t: 'invite.gone', id: i.id }); i.silent = true; } } for (const l of this.links.values()) { if (l.by === p) l.waiting.delete(o); if (l.by === o) l.waiting.delete(p); } }
  care() {
    const now = this.d.now(), date = this.d.date(); for (const i of [...this.invites.values()]) if (i.end <= now) this.withdraw(i); for (const [k, l] of this.links) if (l.until <= date) this.links.delete(k); for (const [p, t] of this.rest) if (t <= now) { this.rest.delete(p); this.sync(p); }
    for (const [o, t] of [...this.tickets]) if (t.takenAt && now - t.takenAt > HANDOVER) this.failed(t.id);
    this.reels.care(); for (const x of [...this.all]) { this.careEmbark(x); for (const m of [...x.members]) if (m.lostAt && !m.p.mission && now - m.lostAt > SOCIAL.partyGrace * 1000) this.leave(m.p, 'timeout'); }
  }
  /** Wird dieser Spieler noch gebraucht, obwohl er nicht verbunden ist? */
  needs(p: Person) { if (p.party) return true; for (const i of this.invites.values()) if (i.from === p || i.to === p) return true; for (const l of this.links.values()) if (l.by === p) return true; return false; }
  /** Konto gelöscht */
  forget(p: Person) { this.leave(p, 'left'); this.quit(p); for (const i of [...this.invites.values()]) if (i.from === p || i.to === p) this.withdraw(i); for (const [k, l] of this.links) if (l.by === p) this.links.delete(k); else l.waiting.delete(p); this.tickets.delete(p); this.rest.delete(p); }

  // ------------------------------------------------------------ Erneuerung des Dienstes
  dump(): { code: string; data: PartyRecord }[] {
    const who = (p: Person) => ({ id: p.id, publicId: p.publicId, name: p.name });
    return [...[...this.all].map((x) => ({ code: `gruppe ${x.id}`, data: { kind: 'party' as const, id: x.id, lead: x.lead.id, barred: [...x.barred], members: x.members.map((m) => ({ account: who(m.p), slot: m.slot, tint: m.tint, characterId: m.p.hero?.characterId ?? '', companion: m.p.companion, joinedAt: m.joinedAt })) } })), ...[...this.links.values()].map((l) => ({ code: `link ${l.code}`, data: { kind: 'link' as const, code: l.code, by: who(l.by), until: l.until } }))];
  }
  /** `person` liefert den Spieler samt Charakter, oder null, wenn es das Konto nicht mehr gibt */
  async restore(list: PartyRecord[], person: (a: Pick<RoomAccount, 'id' | 'publicId' | 'name'>, characterId: string, companion: CompanionId) => Promise<Person | null>) {
    // Die Uhr begann mit dem Dienst neu; erhalten bleibt, wer vor wem da war.
    const late = Math.max(0, ...list.flatMap((r) => (r.kind === 'party' ? r.members.map((m) => m.joinedAt) : []))), shift = this.d.now() - late;
    for (const r of list) {
      if (r.kind === 'link') { const by = r.until > this.d.date() ? await person(r.by, '', 'c_guardian') : null; if (by) this.links.set(r.code, { code: r.code, by, until: r.until, waiting: new Set() }); continue; }
      const l = (await Promise.all(r.members.map(async (m) => ({ m, p: await person(m.account, m.characterId, m.companion) })))).filter((x): x is typeof x & { p: Person } => !!x.p && !x.p.party); if (l.length < 2) continue;
      const party = new Party(r.id); party.lead = (l.find((x) => x.p.id === r.lead) ?? l[0]!).p; this.all.add(party); for (const b of r.barred) party.barred.add(b); for (const { m, p } of l) this.add(party, p, { slot: m.slot, tint: m.tint, joinedAt: m.joinedAt + shift });
    }
  }
}
