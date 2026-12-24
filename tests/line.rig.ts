import '../src/sim/content';
import { randomUUID } from 'node:crypto';
import type { CompanionId, DifficultyId, RegionId } from '../src/contracts/ids';
import type { RoomClientMsg, RoomServerMsg, RunReceipt } from '../src/contracts/net';
import { SOCIAL, type ChatLine, type Friend, type Handover, type PartyState, type PlayerCard, type SocialClientMsg, type SocialErrorCode, type SocialServerMsg, type Tint, type Visitor } from '../src/contracts/social';
import type { MapSpec } from '../src/contracts/sim';
import type { HostLink } from '../src/net/HostLink';
import type { Hero } from '../server/rooms/backend';
import { RoomWorld } from '../server/rooms/RoomWorld';
import { MemoryBackend, type MemoryAccount } from './rooms.memory';
import { settle, type Wire } from './wire';

/**
 * Nachbau der Gegenseite der einen Leitung, nur für Tests des Browsers: Freunde, Gruppe, Aufbruch, Übergabe, Zuflucht und Chat in Kurzform nach docs/ZUSAMMENSPIEL.md.
 * Die Missionen darin sind echte Welten des Spielservers (RoomWorld), Konten und Abrechnung kommen aus rooms.memory.ts.
 */
type Msg = RoomServerMsg | SocialServerMsg; type In = RoomClientMsg | SocialClientMsg;
export interface Seat { p: Person; hero: Hero; companion: CompanionId; link: HostLink; open: boolean; lostAt: number }
export class Person {
  wire: Wire | null = null; hero: Hero | null = null; companion: CompanionId = 'c_guardian'; where: 'menu' | 'hub' | 'run' = 'menu'; solo: { region: RegionId; difficulty: DifficultyId } | null = null; party: Party | null = null; slot = 0; tint: Tint = 0; mission: Mission | null = null; wish: Person | null = null;
  friends = new Set<Person>(); asking = new Set<Person>(); blocked = new Set<Person>(); unread = new Map<Person, number>(); n = 0; at = { x: 60, z: 60, f: 0 }; /** alles, was von ihm kam */ said: In[] = []; /** antwortet nicht mehr */ deaf = false;
  constructor(readonly acc: MemoryAccount) {}
  get id() { return this.acc.id; } get online() { return !!this.wire?.open; } get card(): PlayerCard { const s = this.hero?.setup; return { id: this.id, name: this.acc.name, hero: s ? { name: s.name, classId: s.classId, level: s.level } : null }; }
  send(m: Msg) { if (this.online && !this.deaf) this.wire!.sendReliable(JSON.stringify(m)); } sorry(code: SocialErrorCode, message: string, re: SocialClientMsg['t']) { this.send({ t: 'sorry', code, message, re }); }
  heard<T extends In['t']>(t: T) { return this.said.filter((m) => m.t === t) as Extract<In, { t: T }>[]; }
}
class Party { members: Person[] = []; lead!: Person; embark: { by: Person; region: RegionId; difficulty: DifficultyId; end: number; asked: Map<Person, boolean | null> } | null = null; constructor(readonly id: string) {} }
export class Mission { seats: Seat[] = []; waiting: Person[] = []; endedAt = 0; settling = false; gear = new Map<string, Set<string>>(); constructor(readonly runId: string, readonly host: RoomWorld, readonly region: RegionId, readonly difficulty: DifficultyId) {} get world() { return this.host.world; } of(p: Person) { return this.seats.find((s) => s.p === p); } }

export function lineServer(backend = new MemoryBackend()) {
  let t = 1000, frame = 0, serial = 0, session = 0; const T0 = 1_700_000_000_000, people = new Map<string, Person>(), missions: Mission[] = [], errors: string[] = [], invites = new Map<string, { from: Person; to: Person; end: number }>(), tickets = new Map<string, { owner: Person; state: 'open' | 'taken' | 'done'; runId?: string }>(), links = new Map<string, Person>(), dms: ChatLine[] = [], bookings: Promise<unknown>[] = [];
  const cfg = { draining: false, build: '', /** Übergaben: Fehler statt Annahme */ refuse: null as string | null, /** Antwort auf die Übergabe geht verloren */ mute: false, /** hält neue Missionen an */ hold: null as Promise<void> | null, /** Regel für die Ruhe, bis jemand dazukommt */ calm: () => true, autoTicket: true };
  const date = () => T0 + t, person = (a: MemoryAccount) => { let p = people.get(a.id); if (!p) people.set(a.id, (p = new Person(a))); return p; }, tintFor = (p: Person, l: Person[]): Tint => { const used = l.filter((o) => o !== p && o.hero?.setup.classId === p.hero?.setup.classId).map((o) => o.tint); return ([0, 1, 2, 3] as Tint[]).find((x) => !used.includes(x)) ?? 0; };
  // ---- Freunde
  const friend = (p: Person, o: Person): Friend => ({ ...o.card, where: !o.online ? 'offline' : o.mission ? 'run' : o.where, region: o.mission?.region ?? o.solo?.region ?? null, near: !!p.n && !!o.n, inParty: !!p.party && p.party === o.party, lastSeen: 0, unread: p.unread.get(o) ?? 0 });
  const social = (p: Person) => p.send({ t: 'social', state: { friends: [...p.friends].map((o) => friend(p, o)), incoming: [...people.values()].filter((o) => o.asking.has(p)).map((o) => o.card), outgoing: [...p.asking].map((o) => o.card), blocked: [...p.blocked].map((o) => ({ id: o.id, name: o.acc.name })) } });
  function befriend(p: Person, m: Extract<SocialClientMsg, { t: 'friend' }>) {
    const o = [...people.values()].find((x) => x.id === m.id || (m.do === 'ask' && x.acc.name === m.name)); if (!o) return p.sorry('not_found', 'Diesen Namen gibt es nicht.', 'friend'); const join = () => { p.asking.delete(o); o.asking.delete(p); p.friends.add(o); o.friends.add(p); };
    if (m.do === 'ask') { if (p.friends.has(o)) return p.sorry('already', 'Ihr seid schon befreundet.', 'friend'); if (o.asking.has(p)) join(); else p.asking.add(o); } else if (m.do === 'accept') join(); else if (m.do === 'decline') o.asking.delete(p); else if (m.do === 'cancel') p.asking.delete(o); else if (m.do === 'unblock') p.blocked.delete(o); else { p.friends.delete(o); o.friends.delete(p); if (m.do === 'block') p.blocked.add(o); }
    social(p); social(o);
  }
  // ---- Gruppe
  const runOf = (x: Party): PartyState['run'] => { const e = x.members.map((m) => m.mission).find(Boolean); if (e) return { region: e.region, difficulty: e.difficulty, owner: e.seats[0]?.p.id ?? '', solo: false, door: e.world.state.run.bossDown ? 'closed' : e.waiting.length ? 'quiet' : 'open' }; const o = x.members.find((m) => m.solo && m.online); return o ? { ...o.solo!, owner: o.id, solo: true, door: 'open' } : null; };
  const told = (x: Party | null) => { if (x) for (const p of x.members) p.send({ t: 'party', party: { id: x.id, you: p.id, lead: x.lead.id, run: runOf(x), invited: [...invites.values()].filter((i) => i.from.party === x).map((i) => ({ id: i.to.id, name: i.to.acc.name, until: T0 + i.end })), members: x.members.map((m) => ({ ...m.card, slot: m.slot, tint: m.tint, online: m.online, where: m.mission ? 'run' : m.online ? m.where : 'offline', region: m.mission?.region ?? m.solo?.region ?? null, inRun: !!m.mission, joining: !!m.wish })) } }); };
  function add(x: Party, p: Person) { p.party = x; p.slot = [0, 1, 2, 3].find((n) => !x.members.some((m) => m.slot === n))!; p.tint = tintFor(p, x.members); x.members.push(p); if (p.n) hub(p); }
  function enter(p: Person, host: Person) {
    if (p.party) leave(p); if (p.mission) quit(p); let x = host.party; if (!x) { x = new Party(randomUUID()); x.lead = host; add(x, host); } if (x.members.length >= 4) return p.sorry('party_full', 'Diese Gruppe ist schon zu viert.', 'invite.answer'); add(x, p); if (host.mission || host.solo) want(p, host); told(x);
  }
  function leave(p: Person) { const x = p.party; if (!x) return; if (p.mission) quit(p); unwish(p); x.members = x.members.filter((m) => m !== p); p.party = null; p.tint = 0; p.send({ t: 'party', party: null }); if (x.lead === p) x.lead = x.members[0]!; if (x.members.length < 2) for (const m of x.members.splice(0)) { m.party = null; unwish(m); m.send({ t: 'party', party: null }); } told(x); }
  // ---- Dazukommen und Übergabe
  const waitingFor = (o: Person) => (o.party?.members ?? []).filter((m) => m.wish === o && m.online);
  function want(p: Person, host: Person | null) { const o = host ?? p.party?.members.find((m) => m !== p && (m.mission || m.solo)); if (!o) return p.sorry('closed', 'Gerade läuft keine Mission.', 'join'); p.wish = o; if (o.mission) o.mission.waiting.push(p); else offer(o); told(p.party); }
  function unwish(p: Person) { const o = p.wish; if (!o) return; p.wish = null; for (const m of missions) m.waiting = m.waiting.filter((x) => x !== p); if (!waitingFor(o).length) for (const [id, k] of tickets) if (k.owner === o && k.state === 'open') { tickets.delete(id); o.send({ t: 'handover.cancel', ticket: id }); } told(p.party); }
  function offer(o: Person) { const l = waitingFor(o); if (!l.length || !o.solo || [...tickets.values()].some((k) => k.owner === o && k.state === 'taken')) return; let id = [...tickets].find(([, k]) => k.owner === o && k.state === 'open')?.[0]; if (!id) tickets.set((id = `karte-${++serial}`), { owner: o, state: 'open' }); o.send({ t: 'handover', ticket: id, who: l.map((m) => m.acc.name) }); }
  /** `POST expedition` */
  async function adopt(acc: MemoryAccount, h: Handover): Promise<{ ok: true; runId: string } | { ok: false; code: string; message: string }> {
    const o = person(acc), k = tickets.get(h.ticket), no = (code: string) => { tickets.delete(h.ticket); if (cfg.autoTicket) offer(o); return { ok: false as const, code, message: 'nein' }; }; adoptions.push(structuredClone(h)); if (!k || k.owner !== o || k.state !== 'open') return { ok: false, code: 'not_found', message: 'abgelaufen' }; if (backend.profile(o.id)!.lastRun === h.openRun) return no('save_conflict'); if (cfg.refuse) return no(cfg.refuse);
    k.state = 'taken'; await cfg.hold; const r = await begin([o], h.spec.regionId, h.spec.difficulty, h.spec.seed, h); k.state = 'done'; k.runId = r.runId; for (const m of o.party?.members ?? []) if (m.wish === o) r.waiting.push(m); told(o.party); return cfg.mute ? { ok: false, code: 'offline', message: 'weg' } : { ok: true, runId: r.runId };
  }
  const adoptions: Handover[] = [], known = (ticket: string) => tickets.get(ticket)?.state === 'done';
  // ---- Mission
  async function begin(who: Person[], region: RegionId, difficulty: DifficultyId, seed: number, h?: Handover, from?: RegionId): Promise<Mission> {
    const spec: MapSpec = { regionId: region, seed, difficulty, buildings: { ...who[0]!.hero!.base.buildings }, ...(from ? { tunnel: { from } } : {}) }, runId = randomUUID(), { map } = await backend.map(spec); await backend.openRun({ runId, region, difficulty, seed, startedAt: date(), players: who.map((p) => ({ accountId: p.id, characterId: p.hero!.characterId })) });
    const e = new Mission(runId, new RoomWorld(++session, spec, map), region, difficulty), w = e.world; missions.push(e); if (h) { w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); w.state.run.cleared = [...h.run.cleared]; w.state.run.time = w.state.time = h.run.time; }
    for (const p of who) seat(e, p); if (h) { const s = e.seats[0]!, a = s.link.player; a.x = a.px = h.hero.x; a.z = a.pz = h.hero.z; a.facing = a.pf = h.hero.f; a.hp = h.hero.hp; w.state.run.loot[a.id] = structuredClone(h.loot); } return e;
  }
  function seat(e: Mission, p: Person, beside?: Seat) {
    const link = e.host.add(p.hero!.setup), s: Seat = { p, hero: p.hero!, companion: p.companion, link, open: true, lostAt: 0 }; link.player.tint = p.tint; if (beside) { const at = e.world.freeSpot(beside.link.player.x, beside.link.player.z, 1); link.player.x = link.player.px = at.x; link.player.z = link.player.pz = at.z; } e.seats.push(s); e.gear.set(p.id, new Set(p.hero!.gear.all)); p.mission = e; p.solo = null; p.wish = null; p.where = 'run'; if (p.n) unhub(p); balance(e); show(s, e);
  }
  const balance = (e: Mission) => e.host.companion(e.seats.length === 1 ? e.seats[0]!.link : null, e.seats[0]?.companion ?? 'c_guardian'), show = (s: Seat, e: Mission) => { if (!s.p.online) return; s.link.attach(s.p.wire!); s.p.send({ t: 'start', session: e.host.session, spec: e.world.state.spec, playerId: s.link.player.id }); };
  const book = (e: Mission, s: Seat, phase?: 'failed' | 'lost') => { if (!s.open) return Promise.resolve(null); s.open = false; const r = s.link.result(), job = backend.bookRun(e.runId, s.p.id, phase && !e.host.over ? { ...r, phase } : r); bookings.push(job); return job; };
  function quit(p: Person, phase: 'failed' | 'lost' = 'failed') { const e = p.mission, s = e?.of(p); if (!e || !s) return; const b = book(e, s, phase); e.seats = e.seats.filter((x) => x !== s); p.mission = null; p.where = 'menu'; e.host.remove(s.link); void b.then((r) => { if (r) p.send({ t: 'booked', receipt: r as RunReceipt }); }); if (e.seats.length) balance(e); else over(e); told(p.party); }
  const over = (e: Mission) => { const i = missions.indexOf(e); if (i >= 0) missions.splice(i, 1); for (const p of e.waiting) { p.wish = null; p.send({ t: 'notice', text: 'Die Mission ist zu Ende, bevor du dazukommen konntest.', tone: 'info' }); told(p.party); } };
  async function finish(e: Mission) { e.settling = true; for (const s of e.seats) { const r = await book(e, s); s.p.mission = null; s.p.where = 'menu'; if (r) s.p.send({ t: 'booked', receipt: r }); } over(e); for (const s of e.seats) told(s.p.party); /* durch den Gang */ const { phase, onward } = e.world.state.run, who = e.seats.map((s) => s.p); if (phase !== 'victory' || !onward) return; if (cfg.draining) { for (const p of who) p.send({ t: 'stay' }); return; } for (const p of who) p.hero = (await backend.hero(p.id, p.hero!.characterId)) as Hero; await begin(who, onward, e.difficulty, 1000 + ++serial, undefined, e.region); told(who[0]!.party); }
  // ---- Zuflucht
  const inHub = () => [...people.values()].filter((p) => p.n), visitor = (v: Person, p: Person): Visitor & { n: number } => ({ ...p.card, hero: p.card.hero!, look: p.hero!.setup.look, tint: p.tint, ...p.at, n: p.n, friend: v.friends.has(p), inParty: !!v.party && v.party === p.party }), hub = (p: Person) => { for (const o of inHub()) if (o !== p) o.send({ t: 'hub.in', visitor: visitor(o, p) }); p.send({ t: 'hub', instance: 1, you: p.n, tint: p.tint, visitors: inHub().filter((o) => o !== p).map((o) => visitor(p, o)) }); }, unhub = (p: Person) => { const n = p.n; p.n = 0; for (const o of inHub()) o.send({ t: 'hub.out', n }); };
  async function hero(p: Person, characterId: string, companion: CompanionId, rev = 0) { const h = await backend.hero(p.id, characterId, rev); if (typeof h === 'string') return; const s = p.mission?.of(p), own = p.mission?.gear.get(p.id); if (s && (h.characterId !== s.hero.characterId || (p.mission!.world.lootOf(s.link.player.id).items.length && h.gear.worn.some((g) => !own!.has(g))))) return; /* trägt etwas, das er weder mitbrachte noch dort anlegte */ p.hero = h; p.companion = companion; if (s) { s.hero = h; p.mission!.world.updateSetup(s.link.player.id, h.setup); } if (p.n) hub(p); told(p.party); }
  // ---- Aufbruch
  function answered(x: Party) { const e = x.embark; if (!e || [...e.asked.values()].some((v) => v === null)) return; void depart(x); }
  async function depart(x: Party) { const e = x.embark!; x.embark = null; for (const o of e.asked.keys()) o.send({ t: 'embark.gone' }); const who = [...e.asked].filter(([o, v]) => v && o.online && !o.mission).map(([o]) => o); if (!who.length) return e.by.send({ t: 'embark.gone', alone: true }); await cfg.hold; await begin([e.by, ...who], e.region, e.difficulty, 1000 + ++serial); told(x); }
  // ---- Leitung
  async function hear(p: Person, m: In) {
    p.said.push(m); if (p.deaf) return; const e = p.mission, s = e?.of(p);
    switch (m.t) {
      case 'hello': if (cfg.build && m.build !== cfg.build) return p.send({ t: 'refuse', code: 'outdated', message: 'Es gibt eine neue Fassung.' }); p.send({ t: 'welcome', build: cfg.build, accountId: p.id, draining: cfg.draining, seated: !!e, now: date() }); if (s) { s.lostAt = 0; show(s, e!); } social(p); told(p.party); if (!p.party) p.send({ t: 'party', party: null }); for (const [id, i] of invites) if (i.to === p) invited(id, i); if (p.solo) offer(p); return;
      case 'ping': return p.send({ t: 'pong', at: m.at }); case 'entered': if (s && s.link.session === m.session) s.link.entered = true; return; case 'cmd': return s && e!.world.command(s.link.player.id, m.c as never); case 'leave': return quit(p);
      case 'hero': return hero(p, m.characterId, m.companion, m.rev);
      case 'wear': { if (!s) return; const loot = e!.world.lootOf(s.link.player.id), item = loot.items.find((i) => i.uid === m.uid), no = (message: string, stale = false) => p.send({ t: 'worn', uid: m.uid, ok: false, message, ...(stale ? { stale } : null) }); if (!item) return no('Diesen Fund hast du nicht bei dir.'); if (loot.claimed?.includes(m.uid)) return p.send({ t: 'worn', uid: m.uid, ok: true, rev: s.hero.rev }); const r = await backend.wear(e!.runId, p.id, { item: structuredClone(item), slot: m.slot, rev: m.rev }, { ...s.link.result(), phase: 'lost' }); if ('stale' in r) return no('Dein Stand wird abgeglichen.', true); if ('error' in r) return no(r.error); loot.claimed = [...(loot.claimed ?? []), m.uid]; for (const g of r.hero.gear.all) if (g.startsWith(`${m.uid}:`)) e!.gear.get(p.id)!.add(g); s.hero = p.hero = r.hero; e!.world.updateSetup(s.link.player.id, r.hero.setup); return p.send({ t: 'worn', uid: m.uid, ok: true, rev: r.hero.rev }); }
      case 'presence': { if (e) return; if (p.hero?.characterId !== m.characterId || m.where !== 'menu') { const h = await backend.hero(p.id, m.characterId); if (typeof h !== 'string') p.hero = h; } p.companion = m.companion; p.where = m.where; p.solo = m.where === 'run' ? { region: m.region!, difficulty: m.difficulty! } : null; if (m.where === 'hub' && p.hero) { p.n ||= [...Array(17).keys()].slice(1).find((n) => !inHub().some((o) => o.n === n))!; if (!p.party) p.tint = tintFor(p, inHub()); hub(p); } else if (p.n) unhub(p); if (!p.solo) { for (const o of waitingFor(p)) o.wish = null; for (const [id, k] of tickets) if (k.owner === p && k.state === 'open') { tickets.delete(id); p.send({ t: 'handover.cancel', ticket: id }); } } else offer(p); return told(p.party); }
      case 'move': p.at = { x: m.x, z: m.z, f: m.f }; for (const o of inHub()) if (o !== p) o.send({ t: 'hub.move', m: [[p.n, Math.round(m.x * 100), Math.round(m.z * 100), Math.round(m.f * 100)]] }); return;
      case 'friend': return befriend(p, m);
      case 'invite': { const o = people.get(m.id); if (!o?.online) return p.sorry('offline', 'Gerade nicht online.', 'invite'); const id = `ruf-${++serial}`, i = { from: p, to: o, end: t + SOCIAL.inviteTtl * 1000 }; invites.set(id, i); invited(id, i); return told(p.party); }
      case 'invite.answer': { const i = invites.get(m.id); if (!i) return p.sorry('expired', 'Diese Einladung gilt nicht mehr.', 'invite.answer'); invites.delete(m.id); p.send({ t: 'invite.gone', id: m.id }); if (m.yes) enter(p, i.from); else told(i.from.party); return; }
      case 'invite.link': { const code = `CODE${++serial}`; links.set(code, p); return p.send({ t: 'invite.link', url: `https://spiel.example/Eclipse/?mit=${code}`, until: date() + 3.6e6 }); } case 'invite.use': { const o = links.get(m.code); return o === p ? p.sorry('self', 'Das ist dein eigener Link.', 'invite.use') : o && o.party && o.party === p.party ? p.sorry('already', 'Ihr seid schon in einer Gruppe.', 'invite.use') : o ? enter(p, o) : p.sorry('expired', 'Dieser Einladungslink gilt nicht mehr.', 'invite.use'); }
      case 'party.leave': return leave(p); case 'party.remove': { const o = p.party?.members.find((x) => x.id === m.id); if (!o || p.party!.lead !== p) return p.sorry('not_allowed', 'Nur die Gruppenleitung kann jemanden entfernen.', 'party.remove'); if (o.mission) return p.sorry('busy', 'Während der gemeinsamen Mission geht das nicht.', 'party.remove'); return leave(o); }
      case 'embark': { const x = p.party, asked = x?.members.filter((o) => o !== p && o.online && o.hero && !o.mission) ?? []; if (!x || !asked.length) return p.send({ t: 'embark.gone', alone: true }); if (x.embark) return p.sorry('busy', `${x.embark.by.acc.name} bricht gerade auf.`, 'embark'); x.embark = { by: p, region: m.region, difficulty: m.difficulty, end: t + SOCIAL.embarkTtl * 1000, asked: new Map(asked.map((o) => [o, null])) }; for (const o of asked) o.send({ t: 'embark', by: p.id, name: p.acc.name, region: m.region, difficulty: m.difficulty, until: T0 + x.embark.end }); return; }
      case 'embark.answer': { const x = p.party; if (!x?.embark?.asked.has(p)) return m.yes ? p.sorry('expired', 'Der Aufbruch ist schon vorbei.', 'embark.answer') : undefined; x.embark.asked.set(p, m.yes); return answered(x); }
      case 'join': return 'v' in m && m.v ? want(p, null) : unwish(p);
      case 'chat': { if (/schimpf/i.test(m.text)) return p.sorry('muted', 'So bitte nicht.', 'chat'); const l: ChatLine = { id: `z${++serial}`, ch: m.ch, from: { id: p.id, name: p.acc.name }, text: m.text, at: date() }; if (m.ch !== 'friend') { for (const o of m.ch === 'party' ? p.party?.members ?? [] : inHub()) o.send({ t: 'chat', line: l }); return; } const o = people.get(m.to!)!; dms.push(l); p.send({ t: 'chat', line: { ...l, peer: o.id } }); o.unread.set(p, (o.unread.get(p) ?? 0) + 1); return o.send({ t: 'chat', line: { ...l, peer: p.id } }); }
      case 'quick': { const l: ChatLine = { id: `z${++serial}`, ch: m.ch, from: { id: p.id, name: p.acc.name }, text: '', quick: m.id, at: date() }; for (const o of m.ch === 'party' ? p.party?.members ?? [] : inHub()) o.send({ t: 'chat', line: l }); return; }
      case 'chat.read': { const o = people.get(m.peer); if (o) p.unread.delete(o); return; } case 'chat.history': { const l = dms.filter((x) => m.before === undefined || x.at < m.before).map((x) => ({ ...x, peer: m.peer })); return p.send({ t: 'chat.history', peer: m.peer, lines: l.slice(-20), more: l.length > 20 }); }
    }
  }
  const invited = (id: string, i: { from: Person; to: Person; end: number }) => { const r = i.from.mission ?? i.from.solo; i.to.send({ t: 'invited', invite: { id, from: i.from.card, region: r?.region ?? null, difficulty: r?.difficulty ?? null, until: T0 + i.end } }); };
  function accept(far: Wire, acc: MemoryAccount) {
    const p = person(acc), old = p.wire; if (old?.open) { p.send({ t: 'left', reason: 'replaced', message: 'Du spielst jetzt in einem anderen Fenster.' }); old.onClose = null; old.close(); } p.wire = far; let lane = Promise.resolve(); // der Reihe nach, wie beim Dienst
    far.onReliable = (x) => { const m = JSON.parse(x) as In; lane = lane.then(() => hear(p, m)).catch((e) => void errors.push(`${m.t} ${(e as Error).stack}`)); }; far.onFast = (b) => p.mission?.of(p)?.link.receive(b);
    far.onClose = () => { if (p.wire !== far) return; const s = p.mission?.of(p); if (s) { s.link.detach(); s.lostAt = t; } if (p.n) unhub(p); told(p.party); };
  }
  function step() { for (const e of [...missions]) { if (e.settling || !e.seats.some((s) => s.link.connected)) continue; try { e.host.step(); } catch (x) { errors.push(String((x as Error).stack)); } } }
  function care() {
    for (const [id, i] of invites) if (i.end <= t) { invites.delete(id); i.to.send({ t: 'invite.gone', id }); told(i.from.party); }
    for (const p of people.values()) if (p.party?.embark && p.party.embark.end <= t) { const x = p.party; for (const [o, v] of x.embark!.asked) if (v === null) x.embark!.asked.set(o, false); answered(x); }
    for (const e of [...missions]) { if (e.settling) continue; if (e.host.over) { e.endedAt ||= t; if (t - e.endedAt >= 4000) void finish(e); continue; } for (const s of [...e.seats]) if (s.lostAt && t - s.lostAt > 180_000) quit(s.p, 'lost'); if (e.waiting.length && cfg.calm()) for (const p of e.waiting.splice(0)) { void backend.openRun; const run = backend.runs.get(e.runId)!; run.entries.set(p.id, { characterId: p.hero!.characterId, checkpoint: null, receipt: null, seen: false }); seat(e, p, e.seats[0]); told(p.party); } }
  }
  return {
    backend, errors, people, missions, cfg, tickets, links, adoptions, dms, accept, adopt, known, person, now: () => t, date, mission: () => missions[0]!, world: () => missions[0]!.world,
    async run(sec: number, each?: () => void) { for (let i = 0; i < Math.round(sec * 60); i++) { t += 1000 / 60; step(); if (++frame % 15 === 0) { care(); await settle(); } each?.(); } await settle(); },
    /** überspringt Zeit ohne Simulation */ async skip(sec: number) { for (let i = 0; i < Math.ceil(sec / 5); i++) { t += 5000; care(); await settle(); } },
  };
}
export type LineServer = ReturnType<typeof lineServer>;
