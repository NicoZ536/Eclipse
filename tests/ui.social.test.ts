import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { addEventListener?: unknown }).addEventListener ??= () => {}; });
import '../src/sim/content';
import { QUICK_IDS, SOCIAL, type Busy, type Muster, type MusterMark, type PartyMember, type PartyState } from '../src/contracts/social';
import { LONG, ME, STAGES, friend, invite, line, makeSocial, me, member, partyOf, visitor } from '../src/ui/dev/fakeSocial';
import { chatOn, cleanText, crewEvents, crewText, hasListeners, inMission, inviteText, isMine, isQuick, leaveMission, offerFor, presentFriends, quickChannel, runOffer, secondsLeft, shorten, showsLine, signedIn, socialBadge, sortFriends, startChannel, talks, waitText } from '../src/ui/social/logic';
import { busyWith, hurryLabel, musterRows, musterTitle, showsMuster } from '../src/ui/social/boardlogic';
import { QUICK, QUICK_PAGES, REPORT, SORRY, clockText, placeText, sinceText, whereText } from '../src/ui/social/words';
import { nameRank } from '../src/ui/social/hudparts';
import { sector } from '../src/ui/social/wheel';
import { onShift, socialKey } from '../src/ui/social/parts';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { questText } from '../src/data/chapters';
import { badgeOf } from '../src/render/fx/rings';
import { mateColor, onlyUnderway, readParty } from '../src/ui/core/party';
import { deedsOf, ownFirst } from '../src/ui/screens/result';
import { GLYPHS } from '../src/ui/icons/glyphs';
import { repairProfile } from '../src/meta/saving/repair';
import { defaultSettings, newProfile } from '../src/meta/profile';

const NOW = Date.UTC(2026, 11, 23, 12);

describe('Freunde', () => {
  it('stehen nach Nähe, Abwesende nach ihrem letzten Besuch; wer in der Gruppe ist, steht bei ihr', () => {
    const list = [friend(1, { name: 'Weg', where: 'offline', lastSeen: 5 }), friend(2, { name: 'Lauf', where: 'run' }), friend(3, { name: 'Neu weg', where: 'offline', lastSeen: 9 }), friend(4, { name: 'Titel', where: 'menu' }), friend(5, { name: 'Hier', where: 'hub', near: true }), friend(6, { name: 'Zuflucht', where: 'hub', near: false }), friend(7, { name: 'Dabei', inParty: true, near: false })];
    expect(sortFriends(list).map((f) => f.name)).toEqual(['Hier', 'Zuflucht', 'Lauf', 'Titel', 'Neu weg', 'Weg']); expect(presentFriends(list)).toBe(5); expect(list[0]!.name, 'der Bestand bleibt unberührt').toBe('Weg');
  });
  it('bieten genau einen Knopf an, passend zur Lage', () => {
    const f = friend(0), full = partyOf([me(), member(1, 1), member(2, 2), member(3, 3)]); expect(offerFor(f, null, NOW)).toEqual({ kind: 'invite' }); expect(offerFor({ ...f, where: 'offline' }, null, NOW)).toEqual({ kind: 'none', why: '' }); expect(offerFor(f, full, NOW)).toEqual({ kind: 'none', why: 'Gruppe voll' });
    const sent = partyOf([me()], { invited: [{ id: f.id, name: f.name, until: NOW + 9 }] }); expect(offerFor(f, sent, NOW).kind).toBe('sent'); expect(offerFor(f, sent, NOW + 10).kind, 'abgelaufen: noch einmal').toBe('invite');
  });
  it('lassen in ihre Mission, solange sie offen ist', () => {
    const at = (door: 'open' | 'quiet' | 'full' | 'closed', own: Partial<PartyMember> = {}) => partyOf([me(own), member(1, 1, { inRun: true, where: 'run' })], { run: { region: 'woods', difficulty: 'veteran', owner: 'p1', solo: false, door } });
    expect(runOffer(at('open'))).toEqual({ kind: 'join' }); expect(runOffer(at('quiet')).kind, 'dort wird gekämpft: vormerken geht').toBe('join'); expect(runOffer(at('open', { joining: true })).kind).toBe('waits'); expect(runOffer(at('full'))).toEqual({ kind: 'none', why: 'Mission voll' }); expect(runOffer(at('closed'))).toEqual({ kind: 'none', why: 'Boss besiegt' }); expect(runOffer(at('open', { inRun: true })).kind).toBe('none'); expect(runOffer(null).kind).toBe('none');
    expect(offerFor({ id: 'p1' }, at('open'), NOW).kind).toBe('join'); expect(offerFor({ id: 'p1' }, partyOf([me(), member(1, 1)]), NOW)).toEqual({ kind: 'none', why: '' });
  });
  it('zählen auf der Taste alles, was wartet', () => { const s = makeSocial('einladung'); s.set({ state: { incoming: [friend(3)] }, unread: { near: 4, party: 2, friends: 3 } }); expect(socialBadge(s), 'Umgebung zählt nicht').toBe(8); expect(socialBadge(makeSocial())).toBe(0); STAGES.aufbruch!(s); expect(socialBadge(s)).toBe(9); });
  it('sagen, wo sie sind und wann sie zuletzt da waren', () => {
    expect(whereText(friend(0, { where: 'hub', near: true }), NOW)).toBe('Bei dir in der Zuflucht'); expect(whereText(friend(0, { where: 'run', region: 'woods' }), NOW)).toMatch(/^Unterwegs: .*Wälder/); expect(whereText(friend(0, { where: 'offline', lastSeen: 0 }), NOW)).toBe('Nicht da');
    const ago = (min: number) => sinceText(NOW - min * 60_000, NOW); expect([ago(0), ago(5), ago(180), ago(1500), ago(4 * 1440), ago(21 * 1440), ago(999 * 1440)]).toEqual(['gerade eben', 'vor 5\u00a0min', 'vor 3\u00a0Std.', 'gestern', 'vor 4\u00a0Tagen', 'vor 3\u00a0Wochen', 'vor langer Zeit']); expect(placeText(null, null)).toBe(''); expect(placeText('woods', 'veteran')).toMatch(/, Veteran$/); expect(placeText('woods', 'wanderer', 'woods_fog')).toBe(`„${questText('woods_fog')!.name}“, ${placeText('woods', null)}`); expect(placeText('woods', 'wanderer', 'kennt_diese_fassung_nicht')).toBe(placeText('woods', 'wanderer'));
  });
  it('geben gleichen Klassen in Gruppe, Mission, Ringen und Abrechnung dieselbe Farbe, wer auch hinsieht', () => {
    const cls = ['guardian', 'guardian', 'shade', 'guardian'] as const, tints = [0, 1, 0, 2] as const, all = cls.map((classId, i) => member(i, i, { hero: { name: 'Isolde', classId, level: 9 }, tint: tints[i] })), actors = cls.map((defId, i) => ({ id: i + 1, kind: 'player', defId, name: 'Isolde', tint: tints[i] || undefined })) as unknown as Actor[];
    const seen = all.map((own, k) => { const crew = { you: own.id, members: all }, rows = readParty(actors, k + 1, crew), deeds = deedsOf(all.map((m, i) => ({ slot: i, name: m.name, classId: cls[i]!, damage: 1, revives: 0, own: i === k, tint: tints[i] })));
      return all.map((m, i) => { const c = mateColor(crew, m.id); if (i === k) return null; const row = rows.find((r) => r.actor === actors[i])!; expect([row.name, row.color, deeds[i]!.color]).toEqual([m.name, c, c]); const ring = badgeOf(actors[i]!); if (tints[i]) expect(`#${ring!.getHexString(THREE.SRGBColorSpace)}`).toBe(c); else expect(ring).toBeNull(); return c; }); });
    for (const i of [1, 3]) expect(new Set(seen.map((l) => l[i]).filter(Boolean)).size, 'bei allen gleich').toBe(1); for (const l of seen) expect(new Set(l.filter(Boolean)).size, 'unter den Mitspielern verschieden').toBe(3);
  });
  it('in der Abrechnung steht die eigene Zeile oben, die übrigen nach Platz', () => {
    const l = deedsOf([0, 1, 2, 3].map((slot) => ({ slot, name: 'ABCD'[slot]!, classId: 'guardian' as const, damage: 1, revives: 0, own: slot === 3 }))); expect(ownFirst(l).map((d) => d.name).join('')).toBe('DABC');
  });
  it('zeichnen ihr Fenster nur neu, wenn sich darin etwas ändert', () => {
    const s = makeSocial('viele'); let n = 0; const off = onShift(s, () => socialKey(s), () => { n++; }); for (let i = 0; i < 20; i++) s.set({ visitors: [visitor(1, i, 0)], nearby: null, ping: i }); expect(n, 'Besucher laufen umher').toBe(0); s.invite('p0'); expect(n).toBe(1); s.invite('p0'); off(); s.leaveParty(); expect(n).toBeLessThanOrEqual(2);
  });
});

describe('Einladung und Aufbruch', () => {
  it('nennt, wer ruft und wohin; gefragt wird nur, wenn etwas endet', () => {
    expect(inviteText(invite(0)).title).toBe('Mira lädt dich ein'); expect(inviteText(invite(0, { region: 'woods' })).sub).toMatch(/^Mission läuft: /); const world = (phase: string) => ({ state: { run: { phase } } }) as Parameters<typeof inMission>[0]; expect([inMission(null), inMission(world('hub')), inMission(world('active')), inMission(world('victory'))]).toEqual([false, false, true, false]);
    const q = leaveMission('Mira'); expect(q.text).toContain('Mira'); expect(q.text).toContain('endet deine Mission'); expect(q.text).toContain('behältst'); expect([secondsLeft(NOW + 1200, NOW), secondsLeft(NOW - 5, NOW)]).toEqual([2, 0]);
  });
  it('erklärt beiden Seiten das Warten auf eine Kampfpause', () => { expect(waitText({ kind: 'you', names: ['Mira', 'Nyx'] })).toBe('Du kommst zu Mira und Nyx, sobald dort keine Gegner mehr in Sicht sind.'); expect(waitText({ kind: 'others', names: ['Mira'] })).toBe('Mira kommt dazu, sobald keine Gegner mehr in Sicht sind.'); expect(waitText({ kind: 'others', names: ['Mira', 'Nyx'] })).toMatch(/^Mira und Nyx kommen/); expect(waitText({ kind: 'you', names: [] })).toMatch(/^Du kommst zu deiner Gruppe,/); });
  const crew = (members: PartyMember[], o: Partial<PartyState> = {}) => partyOf(members, o), told = (a: PartyState | null, b: PartyState | null) => crewEvents(a, b).map(crewText);
  it('nimmt Begrüßungen nicht mit auf die Abrechnung, Abschiede schon', () => {
    for (const names of [['Mira'], ['Mira', 'Nyx']]) { for (const kind of ['formed', 'entered'] as const) expect(onlyUnderway(crewText({ kind, names })), kind).toBe(true); for (const kind of ['left', 'lost', 'back', 'joined'] as const) expect(onlyUnderway(crewText({ kind, names })), kind).toBe(false); }
  });
  it('meldet jede Veränderung einmal und beim Namen', () => {
    const one = crew([me(), member(0, 1)]), two = crew([me(), member(0, 1), member(3, 2)]); expect(told(null, crew([me()])), 'nur eingeladen').toEqual([]); expect(told(null, two)).toEqual(['Du spielst jetzt mit Mira und Nyx.']); expect(told(one, two)).toEqual(['Nyx gehört jetzt zur Gruppe.']); expect(told(two, one)).toEqual(['Nyx hat die Gruppe verlassen.']); expect(told(one, null)).toEqual(['Die Gruppe hat sich aufgelöst.']); expect(told(one, one)).toEqual([]); expect(told(null, null)).toEqual([]);
    const gone = crew([me(), member(0, 1, { online: false })]); expect(told(one, gone)).toEqual(['Mira ist getrennt. Der Platz bleibt frei.']); expect(told(gone, one)).toEqual(['Mira ist wieder da.']); expect(told(one, crew([me(), member(3, 1)], { id: 'g2' })), 'neue Gruppe').toEqual(['Du spielst jetzt mit Nyx.']);
  });
  it('meldet Dazugekommene nur dem, der in der Mission steht', () => { const was = (own: boolean) => crew([me({ inRun: own }), member(0, 1)]), now = (own: boolean) => crew([me({ inRun: own }), member(0, 1, { inRun: true })]); expect(told(was(true), now(true))).toEqual(['Mira ist dazugekommen.']); expect(told(was(false), now(false))).toEqual([]); expect(told(was(false), now(true)), 'gemeinsamer Aufbruch').toEqual([]); });
  it('sagt, wenn die Gruppe auf mich hört', () => { const a = crew([me(), member(0, 1)], { lead: 'p0' }), b = crew([me()], { lead: ME }); expect(told(a, b)).toEqual(['Mira hat die Gruppe verlassen.', 'Die Gruppe hört jetzt auf dich.']); });
});

describe('Schnellchat', () => {
  it('kennt zu jeder Kennung Text, Kurzform und Zeichen, jede genau einmal im Rad', () => {
    expect(QUICK_PAGES.map((p) => p.length)).toEqual([8, 8]); expect(QUICK_PAGES.flat().sort()).toEqual([...QUICK_IDS].sort()); expect(Object.keys(QUICK).sort()).toEqual([...QUICK_IDS].sort()); for (const id of QUICK_IDS) { const q = QUICK[id]; expect(q.text.length, id).toBeGreaterThan(1); expect(q.short.length, id).toBeLessThanOrEqual(11); expect(GLYPHS[q.icon as keyof typeof GLYPHS], q.icon).toBeTruthy(); } expect(new Set(QUICK_IDS.map((id) => QUICK[id].icon)).size).toBe(QUICK_IDS.length);
  });
  it('wählt nach Richtung, oben beginnend im Uhrzeigersinn; die Mitte bricht ab', () => { const dirs = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const; expect(dirs.map(([x, y]) => sector(x * 90, y * 90, 8, 34))).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); expect(sector(20, 20, 8, 34)).toBe(-1); expect(sector(-9, -90, 8, 34), 'knapp links von oben').toBe(0); });
  it('geht dorthin, wo ihn jemand hört', () => {
    const s = makeSocial(); expect(hasListeners(s)).toBe(false); expect(hasListeners(s, true)).toBe(true); expect(quickChannel(s, false)).toBe('near'); s.set({ party: partyOf([me(), member(1, 1)]) }); expect(hasListeners(s)).toBe(true); expect([quickChannel(s, true), quickChannel(s, false)]).toEqual(['party', 'party']); s.set({ visitors: [visitor(2, 0, 0)] }); expect([quickChannel(s, true), quickChannel(s, false)]).toEqual(['party', 'near']);
    s.set({ visitors: [], party: partyOf([me(), member(1, 1, { online: false })]) }); expect(hasListeners(s)).toBe(false);
  });
});

describe('Wartetafel', () => {
  const party = partyOf([me(), member(1, 1), member(2, 2)]), muster = (marks: [string, MusterMark, Busy?][], o: Partial<Muster> = {}): Muster => ({ phase: 'ask', by: ME, region: 'woods', difficulty: 'wanderer', until: NOW, members: marks.map(([id, mark, busy]) => ({ id, mark, ...(busy ? { busy } : {}) })), ...o });
  const title = (m: Muster) => musterTitle(m, musterRows(m, party)), one = party.members[1]!.name, two = party.members[2]!.name;
  it('nennt, auf wen gewartet wird, und sagt zu jedem, wie er steht', () => {
    const m = muster([[ME, 'lead'], ['p1', 'ask', 'talk'], ['p2', 'yes']]); expect(title(m)).toBe(`Warte auf ${one}`); expect(musterRows(m, party).map((r) => [r.name, r.text])).toEqual([['Du', 'brichst auf'], [one, 'ist im Gespräch'], [two, 'kommt mit']]);
    expect(title(muster([[ME, 'lead'], ['p1', 'ask'], ['p2', 'ask']]))).toBe(`Warte auf ${one} und ${two}`); expect(title(muster([[ME, 'lead'], ['p1', 'lost'], ['p2', 'yes']]))).toBe('Einen Moment noch'); expect(title(muster([[ME, 'lead'], ['p1', 'yes'], ['p2', 'yes']]))).toBe('Gleich geht es los');
    expect(title(muster([[ME, 'here'], ['p1', 'load'], ['p2', 'here']], { phase: 'load' }))).toBe(`${one} lädt noch`); expect(title(muster([[ME, 'load'], ['p1', 'load']], { phase: 'load' })), 'wer selbst noch lädt, wartet auf niemanden').toBe('Es geht los'); expect(musterRows(muster([['fort', 'ask']]), party), 'wer die Gruppe verließ, fehlt').toEqual([]);
  });
  it('bietet den sofortigen Aufbruch nur an, solange jemand fehlt', () => { const go = (...x: [string, MusterMark][]) => hurryLabel(musterRows(muster([[ME, 'lead'], ...x]), party)); expect(go(['p1', 'ask'], ['p2', 'yes'])).toBe('Jetzt aufbrechen'); expect(go(['p1', 'ask'], ['p2', 'no'])).toBe('Allein aufbrechen'); expect(go(['p1', 'lost'], ['p2', 'yes'])).toBe('Jetzt aufbrechen'); expect(go(['p1', 'yes'], ['p2', 'yes'])).toBeNull(); });
  it('steht bei allen, die mitgehen; Gefragte sehen ihre Frage, und sind alle da, ist sie weg', () => {
    expect(showsMuster(muster([[ME, 'yes'], ['p1', 'lead']]), party)).toBe(true); expect(showsMuster(muster([[ME, 'ask'], ['p1', 'lead']]), party)).toBe(false); expect(showsMuster(muster([[ME, 'here'], ['p1', 'load']], { phase: 'load' }), party)).toBe(true); expect(showsMuster(muster([[ME, 'here'], ['p1', 'here']], { phase: 'load' }), party)).toBe(false); expect(showsMuster(muster([[ME, 'load'], ['p1', 'load']], { phase: 'load' }), party, true)).toBe(false); expect(showsMuster(muster([[ME, 'yes'], ['p1', 'lead']]), party, true)).toBe(true); expect([showsMuster(null, party), showsMuster(muster([[ME, 'yes']]), null)]).toEqual([false, false]);
  });
  it('nennt das Wichtigste, das jemanden aufhält', () => { const free = { film: false, run: false, panel: false, talk: false }; expect(busyWith(free)).toBeNull(); expect(busyWith({ ...free, run: true, talk: true })).toBe('run'); expect(busyWith({ ...free, panel: true, talk: true })).toBe('panel'); });
});

describe('Unterhaltung', () => {
  it('schickt ordentlichen Text hinaus und zerteilt kein Zeichen', () => { expect(cleanText('  Hallo \n  du  ')).toBe('Hallo du'); expect(cleanText('   ')).toBe(''); expect(cleanText('x'.repeat(500))).toHaveLength(SOCIAL.chatLength); const t = cleanText('x'.repeat(SOCIAL.chatLength - 1) + '🔥🔥'); expect(t).toBe('x'.repeat(SOCIAL.chatLength - 1)); expect(shorten('🔥'.repeat(9), 4)).toBe('🔥🔥🔥…'); expect(shorten('Wir gehen jetzt los', 14)).toBe('Wir gehen…'); });
  it('blendet Stumme aus und bei ausgeschaltetem Chat nur freien Text', () => { const say = line(1, 'near', 'Hallo'), q = line(1, 'near', '', { quick: 'hello' }), none = new Set<string>(); expect([showsLine(say, none, true), showsLine(say, none, false), showsLine(q, none, false), showsLine(q, new Set(['p1']), true)]).toEqual([true, false, true, false]); expect(isQuick({ quick: 'gibt_es_nicht' as never })).toBe(false); expect([chatOn({}), chatOn({ chat: true }), chatOn({ chat: false })]).toEqual([true, true, false]); });
  it('erkennt eigene Zeilen in und ohne Gruppe', () => { const l = { from: { id: ME, name: 'Falk' } }; expect(isMine(l, { you: ME }, null)).toBe(true); expect(isMine(l, null, 'Falk')).toBe(true); expect(isMine({ from: { id: 'p1', name: 'Mira' } }, { you: ME }, 'Falk')).toBe(false); expect(isMine(l, null, null)).toBe(false); });
  it('öffnet dort, wo etwas wartet oder jemand zuhört', () => { const s = makeSocial(); expect(startChannel(s, null)).toBe('near'); expect(startChannel(s, 'party'), 'keine Gruppe mehr').toBe('near'); s.set({ visitors: [visitor(1, 0, 0)] }); expect(startChannel(s, 'friend')).toBe('friend'); s.set({ party: partyOf([me(), member(1, 1)]) }); expect([startChannel(s, null), startChannel(s, 'near')]).toEqual(['party', 'near']); s.set({ unread: { near: 0, party: 1, friends: 0 } }); expect(startChannel(s, 'near')).toBe('party'); });
  it('ordnet Unterhaltungen: Ungelesenes, dann die jüngste Zeile, dann wer da ist', () => { const f = [friend(4), friend(0), friend(1), friend(2, { unread: 2 })], last: Record<string, number> = { p1: 50 }; expect(talks(f, (id) => (last[id] ? line(1, 'friend', 'x', { at: last[id]! }) : undefined)).map((x) => x.friend.id)).toEqual(['p2', 'p1', 'p0', 'p4']); });
  it('zeigt Zeiten knapp', () => { const now = new Date(2026, 11, 23, 14, 5).getTime(); expect(clockText(new Date(2026, 11, 23, 9, 3).getTime(), now)).toBe('09:03'); expect(clockText(new Date(2026, 11, 21, 9, 3).getTime(), now)).toBe('Mo 09:03'); expect(clockText(new Date(2026, 10, 3, 9, 3).getTime(), now)).toBe('3.11. 09:03'); });
  it('setzt fremden Text nur als Text ein', () => {
    for (const f of readdirSync('src/ui/social').filter((x) => x.endsWith('.ts'))) { const t = readFileSync(`src/ui/social/${f}`, 'utf8'); expect(t, f).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|setHtml|document\.write|createContextualFragment/); expect([...t.matchAll(/\bhtml: ([^ ,}]+)/g)].map((m) => m[1]), `${f}: nur feste Zeichnungen`).toEqual(f === 'notices.ts' ? ['progressRing()'] : []); }
  });
  it('gibt für jede Absage und jeden Meldegrund einen Satz', () => { for (const [k, v] of Object.entries(SORRY)) expect(v, k).toMatch(/[.!]$/); expect(new Set(REPORT.map((r) => r.id)).size).toBe(4); expect([signedIn('online'), signedIn('connecting'), signedIn('guest'), signedIn('offline')]).toEqual([true, true, false, false]); });
});

describe('Namen in der Zuflucht', () => {
  it('bekommen Platz nach Wichtigkeit: Ansprechbarer, Gruppe, Freunde, dann die Nächsten', () => { const v = (id: string, o = {}) => ({ id, inParty: false, friend: false, ...o }), r = (x: ReturnType<typeof v>, d: number) => nameRank(x, 'n', d); const order = [r(v('n'), 2), r(v('g', { inParty: true, friend: true }), 40), r(v('f', { friend: true }), 60), r(v('a'), 1), r(v('b'), 9)]; expect([...order].sort((a, b) => a - b)).toEqual(order); expect(new Set(order).size).toBe(5); expect(r(v('a'), 4.1), 'kleine Schritte ändern die Reihenfolge nicht').toBe(r(v('a'), 4.9)); });
});

describe('Tasten und Einstellungen', () => {
  it('sind frei belegbar und stehen auch in alten Ständen bereit, ohne jemandem eine Taste wegzunehmen', () => {
    const d = defaultSettings(); expect([d.keys.friends, d.keys.chat, d.keys.quickchat]).toEqual(['KeyO', 'Enter', 'KeyX']); expect(new Set(Object.values(d.keys)).size).toBe(Object.keys(d.keys).length);
    const { friends: _f, chat: _c, quickchat: _q, ...old } = d.keys, s = repairProfile({ ...newProfile(), settings: { ...d, keys: { ...old, map: 'KeyX' } } }).profile.settings; expect(s.keys.map).toBe('KeyX'); expect(s.keys.quickchat).not.toBe('KeyX'); expect(s.keys.friends).toBe('KeyO');
  });
});

describe('Nachbau', () => {
  it('deckt jede Lage ab, die geprüft werden soll', () => {
    expect(makeSocial('leer').state.friends).toHaveLength(0); expect(makeSocial('einer').state.friends).toHaveLength(1); expect(makeSocial('viele').state.friends).toHaveLength(40); expect(makeSocial('gruppe').party!.members).toHaveLength(SOCIAL.partySize); const b = makeSocial('besuch'); expect(b.visitors).toHaveLength(SOCIAL.hubSize - 1); expect(b.visitors.some((v) => v.name === LONG)).toBe(true);
    const f = makeSocial('fehler'), said: string[] = []; f.on('sorry', (e) => said.push(e.message)); f.invite('p0'); expect(said).toHaveLength(1); expect(f.party).toBeNull();
  });
  it('gehört nicht in den Bau: Nichts aus dem Spiel führt zu ihm', () => { const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'dev' ? [] : walk(`${d}/${e.name}`)) : e.name.endsWith('.ts') ? [`${d}/${e.name}`] : [])); for (const f of walk('src')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/fakeSocial|socialplugin/); });
});
