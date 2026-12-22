import { describe, expect, it, vi } from 'vitest';
// core/tip meldet sich beim Laden am Fenster an; hier wird nur reine Logik geprüft.
vi.hoisted(() => { (globalThis as { addEventListener?: unknown }).addEventListener ??= () => {}; });
import '../src/sim/content';
import { defaultSettings } from '../src/meta/profile';
import type { AppApi, GameSession, LobbyPlayer, LobbyState } from '../src/contracts/app';
import type { CharacterSave } from '../src/contracts/meta';
import { boonRank, digitIndex, giftSign, Lull, readOffer, speakerGlyph, splitBoonOptions, splitLabel } from '../src/ui/panels/dialog';
import { abandonText, crewSize, leaveText, restRole } from '../src/ui/panels/pause';
import { KEY_GROUPS, rebind } from '../src/ui/panels/settings/keys';
import { backupTime, importProblem } from '../src/ui/panels/settings/vault';
import { KEEP, inIphoneTab, markTip, saveFileName, storageNote, tipSeen, titleTip } from '../src/ui/panels/settings/keep';
import { TARGET_MODES } from '../src/ui/panels/settings/aim';
import { cleanCode, lobbyKey } from '../src/ui/screens/lobby';
import { allReady, canReady, leaveRoomText, roomHints, roomOpen, seatsOf, takenIn } from '../src/ui/screens/lobby/seats';
import { sortHeroes } from '../src/ui/screens/lobby/heroes';
import { countUp, endingOf, unlockLines } from '../src/ui/screens/result';
import { backTarget } from '../src/ui/screens/create';

describe('Dialoge', () => {
  it('liest Preis, Gabe und Hinderungsgrund aus den Sätzen der Ereignisse', () => {
    expect(readOffer('Preis: 45 Gold. Dafür: 1 Trank.')).toEqual({ gift: '1 Trank.', cost: '', price: { amount: 45, what: 'gold' }, why: '' });
    expect(readOffer('Preis: 8 % Höchstleben bis Laufende. Dafür: wähle einen Segen.')).toEqual({ gift: 'Wähle einen Segen.', cost: '8 % Höchstleben bis Laufende', price: null, why: '' });
    expect(readOffer('Lege 65 Gold in die Schale. Dafür: +24 % Rüstung. (du hast nur 60 Gold)', true)).toEqual({ gift: '+24 % Rüstung.', cost: '', price: { amount: 65, what: 'gold' }, why: 'Du hast nur 60 Gold.' });
    expect(readOffer('Preis: 1 Trank. Dafür bis Laufende: Fähigkeiten laden 8 % schneller.').gift).toBe('Fähigkeiten laden 8 % schneller bis Laufende.');
    expect(readOffer('Preis: 70 Gold. Kein Kampf, keine Truhe.').gift).toBe('Kein Kampf, keine Truhe.');
    for (const t of ['Sie folgt dir zu ihrem Grab (Der Wegschrein). Am Ziel: Segen.', 'Segen mit einem Rang mehr. Dafür bis Laufende: −15 % Höchstleben.', 'Kein Preis. Du erhältst 80 Erfahrung.']) expect(readOffer(t)).toEqual({ gift: t, cost: '', price: null, why: '' });
  });
  it('löst den Einsatz aus der Beschriftung und lässt andere Namen heil', () => {
    expect(splitLabel('Augen gleich: 30 Gold')).toEqual({ rest: 'Augen gleich', price: { amount: 30, what: 'gold' } }); expect(splitLabel('Truhe (1.450 Seelenessenz)').price).toEqual({ amount: 1450, what: 'essence' });
    for (const t of ['Gold statt Fleisch', 'Drei Splitter für etwas Haut', 'Ein Trank gegen einen Segen', '„Wir halten.“']) expect(splitLabel(t)).toEqual({ rest: t, price: null });
  });
  it('zeigt die Gabe als Zeichen und liest den Rang', () => { expect(['Wähle einen Segen.', '3 Eclipse-Splitter.', 'Etwas'].map(giftSign)).toEqual(['eclipse', 'shards', 'diamond']); expect(boonRank('Eidbrecher II')).toEqual({ name: 'Eidbrecher', rank: 2 }); expect(boonRank('Blutpreis')).toEqual({ name: 'Blutpreis', rank: 1 }); });
  it('trennt Segenkarten von Verzicht und Neuwurf', () => {
    const r = splitBoonOptions([{ id: 'b1', label: 'Glut', desc: 'x', icon: 'fire' }, { id: 'b2', label: 'Frost', desc: 'y' }, { id: 'reroll', label: 'Neu', desc: 'kostet' }, { id: 'close', label: 'Nein' }, { id: 'x', label: 'Weiter' }]);
    expect(r.cards.map((o) => o.id)).toEqual(['b1', 'b2']); expect(r.rest.map((o) => o.id)).toEqual(['reroll', 'close', 'x']);
  });
  it('kennt Sprecher und fällt sonst auf die Dialogart zurück', () => { expect(speakerGlyph('Brannoc', 'talk')).toBe('smithy'); expect(speakerGlyph('Der Händler ohne Gesicht', 'merchant')).toBe('market'); expect(speakerGlyph('Vision: Das Becken', 'talk')).toBe('eye'); expect(speakerGlyph(undefined, 'lore')).toBe('scroll'); expect(speakerGlyph('Unbekannt', 'talk')).toBe('person'); });
  it('wählt erst nach einer Ruhe, auch wenn jemand weitertippt', () => {
    const l = new Lull(0, 900, 500); for (let t = 100; t <= 3000; t += 180) { l.press(t); expect(l.accepts(t + 40)).toBe(false); }
    const last = 2980; expect(l.left(last + 100)).toBe(400); expect(l.left(last + 500)).toBe(0);
    l.press(last + 600); expect(l.accepts(last + 640)).toBe(true);
  });
  it('wertet einen Druck nicht, der vor der Freigabe begann', () => { const l = new Lull(0, 900, 500); l.press(850); expect(l.accepts(1600)).toBe(false); l.press(1700); expect(l.accepts(1700)).toBe(true); });
  it('bleibt frei, sobald es frei ist, und lässt ohne Eingabe nur die Mindestzeit warten', () => { const l = new Lull(0, 900, 500); expect(l.left(400)).toBe(500); expect(l.accepts(900)).toBe(true); l.hold(1000); expect(l.accepts(1010)).toBe(true); const g = new Lull(0, 900, 500); g.hold(890); expect(g.accepts(1300)).toBe(false); expect(g.accepts(1390)).toBe(true); });
  it('liest Zifferntasten', () => { expect(['Digit1', 'Numpad9', 'Digit0', 'KeyA'].map(digitIndex)).toEqual([0, 8, -1, -1]); });
});

describe('Einstellungen', () => {
  const keys = defaultSettings().keys;
  it('tauscht belegte Tasten und verliert dabei keine Aktion', () => {
    const r = rebind(keys, 'ability1', 'KeyE'); expect(r.swapped).toBe('ability2'); expect(r.keys.ability1).toBe('KeyE'); expect(r.keys.ability2).toBe('KeyQ'); expect(new Set(Object.values(r.keys)).size).toBe(Object.keys(keys).length); expect(keys.ability1).toBe('KeyQ');
    expect(rebind(keys, 'dodge', 'KeyZ')).toMatchObject({ swapped: null, keys: { dodge: 'KeyZ' } }); expect(rebind(keys, 'dodge', 'Space')).toEqual({ swapped: null, keys });
  });
  it('bietet jede Aktion genau einmal zur Belegung an', () => { expect(KEY_GROUPS.flatMap((g) => g.actions).sort()).toEqual(Object.keys(keys).sort()); });
  it('erklärt jede Zielwahl', () => { expect(TARGET_MODES.map((m) => m.id)).toEqual(['smart', 'nearest', 'facing', 'weakest', 'manual']); });
  it('übersetzt technische Lesefehler', () => { expect(importProblem('Unexpected token U in JSON')).toMatch(/keinen gültigen Spielstand/); expect(importProblem('Prüfsumme stimmt nicht.')).toBe('Prüfsumme stimmt nicht.'); expect(saveFileName(new Date(2026, 0, 5))).toBe('rogue-duo-eclipse-2026-01-05.txt'); });
});

describe('Rast', () => {
  it('nennt beim Abbruch den erhaltenen Anteil und die Folgen für das Duo', () => { expect(abandonText(0.424, 'solo')).toContain('42\u00a0%'); expect(abandonText(0.424, 'solo')).not.toContain('Mitspieler'); expect(abandonText(0.4, 'host')).toContain('Mitspieler'); });
  it('sagt beim Weg zum Titel, was wirklich geschieht: abgerechnet wird wie beim Aufgeben', () => {
    expect(leaveText('solo', false)).toMatchObject({ danger: false, yes: 'Zum Titel' }); expect(leaveText('solo', true, 0.424)).toMatchObject({ danger: true, title: 'Zum Titel zurück?' });
    for (const r of ['solo', 'host', 'client'] as const) { const t = leaveText(r, true, 0.424).text; expect(t).toContain('alle Erfahrung'); expect(t).toContain('42\u00a0%'); expect(t).not.toMatch(/nicht abgerechnet|verloren/); }
    expect(leaveText('client', true, 0.4).text).toContain('Begleiter'); expect(leaveText('host', false).danger).toBe(true); expect(leaveText('open', false).text).toContain('Raum schließt'); expect(leaveText('joining', false).yes).toBe('Verlassen');
  });
  it('spricht zu mehreren anders als zu zweit', () => {
    expect(abandonText(0.4, 'host', 3)).toContain('deine Mitspieler'); expect(leaveText('host', true, 0.4, 2)).toMatchObject({ title: 'Die Gruppe verlassen?' }); expect(leaveText('client', false, null, 2).text).toContain('Die anderen'); expect(leaveText('client', false).title).toBe('Das Duo verlassen?');
    const s = { state: { actors: [{ kind: 'player' }, { kind: 'player' }, { kind: 'foe' }] } } as unknown as GameSession; expect(crewSize(s, { players: [] })).toBe(1); expect(crewSize(s, { players: [me, nyx, elowen] })).toBe(2); expect(crewSize(null, { players: [] })).toBe(0);
  });
  it('nennt einen Lauf ohne jeden Fortschritt keine Niederlage', () => { expect(abandonText(null, 'solo')).toContain('nicht als Niederlage'); expect(abandonText(null, 'solo')).not.toContain('gescheitert'); });
  it('richtet sich nach dem Mitspieler, nicht nach der Rolle', () => {
    const world = (role: 'solo' | 'host' | 'client', n: number) => ({ role, state: { actors: [...Array.from({ length: n }, () => ({ kind: 'player' })), { kind: 'companion' }] } }) as unknown as GameSession, room = (o: object) => ({ role: null, status: 'offline', players: [], ...o }) as unknown as LobbyState;
    expect(restRole(world('solo', 1), room({}))).toBe('solo'); expect(restRole(world('host', 2), room({ role: 'host', status: 'reconnecting' }))).toBe('host'); expect(restRole(world('client', 2), room({ role: 'client' }))).toBe('client');
    expect(restRole(world('host', 1), room({ role: 'host', status: 'waiting', players: [{ local: true }] }))).toBe('open'); expect(restRole(world('host', 1), room({ role: 'host', status: 'offline' }))).toBe('solo'); expect(restRole(world('host', 1), room({ role: 'host', status: 'connected', players: [{ local: true }, { local: false }] }))).toBe('joining');
  });
});

const who = (o: Partial<LobbyPlayer>): LobbyPlayer => ({ name: 'Nyx', classId: 'shade', level: 5, ready: false, host: false, local: false, connected: true, ...o });
const me = who({ name: 'Torvald', classId: 'guardian', local: true, host: true, slot: 0 }), nyx = who({ slot: 1 }), elowen = who({ name: 'Elowen', classId: 'arcanist', slot: 2 }), morwen = who({ name: 'Morwen', classId: 'soulcaller', slot: 3 });
const roomOf = (players: LobbyPlayer[], o: Partial<LobbyState> = {}) => ({ role: 'host', status: 'connected', code: 'GLUT42', players, ...o }) as LobbyState;
describe('Raum für vier', () => {
  it('setzt jeden auf seinen festen Platz und färbt Mitspieler der Reihe nach', () => {
    const s = seatsOf([morwen, me, elowen]); expect(s.map((x) => x.player?.name)).toEqual(['Torvald', undefined, 'Elowen', 'Morwen']); expect(s[0]!.own).toBe(true); expect(s[2]!.color).toBe('#44e6cf'); expect(s[3]!.color).toBe('#9dbdf0');
    const g = seatsOf([{ ...me, host: false, slot: undefined }, who({ host: true })]); expect(g.map((x) => x.player?.name)).toEqual(['Nyx', 'Torvald', undefined, undefined]); expect(seatsOf([{ ...me }, { ...nyx, slot: 0 }]).filter((x) => x.player).length).toBe(2);
  });
  it('sagt für zwei bis vier Spieler, worauf gewartet wird', () => {
    expect(roomHints(roomOf([me, nyx]))).toEqual(['Seid ihr beide bereit, geht es von selbst weiter.']); expect(roomHints(roomOf([me, nyx, elowen]))[0]).toContain('Sind alle bereit');
    expect(roomHints(roomOf([{ ...me, ready: true }, nyx, elowen, { ...morwen, ready: true }]))[0]).toBe('Warte auf Nyx und Elowen. Dann geht es von selbst weiter.');
    expect(roomHints(roomOf([{ ...me, ready: true }, { ...nyx, ready: true }, { ...elowen, connected: false }]))).toEqual(['Elowen hat die Verbindung verloren. Der Platz bleibt eine Weile frei.']);
    expect(roomHints(roomOf([me], { status: 'waiting' }))[0]).toContain('vorgehen'); expect(roomHints(roomOf([me, nyx], { status: 'reconnecting', role: 'client' }))).toHaveLength(1);
  });
  it('bricht erst auf, wenn alle Anwesenden bereit sind', () => {
    const r = { ...me, ready: true }, n = { ...nyx, ready: true }; expect(allReady(roomOf([r, n]))).toBe(true); expect(allReady(roomOf([r, n, elowen]))).toBe(false); expect(allReady(roomOf([r]))).toBe(false); expect(allReady(roomOf([r, n, { ...elowen, connected: false }]))).toBe(true);
    expect(canReady(roomOf([me]))).toBe(false); expect(canReady(roomOf([me, nyx]))).toBe(true); expect(canReady(roomOf([me, nyx], { status: 'reconnecting' }))).toBe(false);
  });
  it('lädt weiter ein, bis alle Plätze besetzt sind', () => { expect(roomOpen(roomOf([me, nyx, elowen]))).toBe(true); expect(roomOpen(roomOf([me, nyx, elowen, morwen]))).toBe(false); expect(roomOpen(roomOf([me], { status: 'failed' }))).toBe(false); expect(roomOpen(roomOf([me], { code: '' }))).toBe(false); });
  it('kennt vergebene Klassen und stellt wählbare Wanderer nach vorn', () => {
    expect(takenIn(roomOf([me, nyx]))).toEqual(['shade']); expect(takenIn(roomOf([me], { needClass: { taken: ['guardian'] } }))).toEqual(['guardian']);
    const c = (id: string, classId: string, level: number) => ({ id, classId, level }) as CharacterSave; expect(sortHeroes([c('a', 'shade', 9), c('b', 'arcanist', 2), c('c', 'guardian', 4)], ['shade']).map((x) => x.id)).toEqual(['c', 'b', 'a']);
  });
  it('fragt vor dem Verlassen nur, wenn es jemanden betrifft', () => { expect(leaveRoomText(roomOf([me]))).toBeNull(); expect(leaveRoomText(roomOf([me, nyx]))).toContain('führt Nyx'); expect(leaveRoomText(roomOf([me, nyx, elowen]))).toContain('einer der anderen'); expect(leaveRoomText(roomOf([me, nyx], { role: 'client' }))).toContain('Code'); });
});

describe('Aufbewahrung und iPhone', () => {
  const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
  it('erkennt nur den Tab von Safari auf dem iPhone', () => { expect(inIphoneTab({ ua: SAFARI, app: false })).toBe(true); expect(inIphoneTab({ ua: SAFARI, app: true })).toBe(false); expect(inIphoneTab({ ua: SAFARI.replace('Version/18.1', 'CriOS/130.0'), app: false })).toBe(false); expect(inIphoneTab({ ua: 'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15', app: false })).toBe(false); });
  it('zeigt höchstens einen Hinweis, hochkant zuerst das Drehen, und jeden nur einmal', () => {
    const at = (tall: boolean, seen: string[], iphoneTab = true, hints = true) => titleTip({ tall, iphoneTab, hints, seen: (id) => seen.includes(id) }); expect(at(true, [])).toBe('tip_turn'); expect(at(true, ['tip_turn'])).toBe('tip_install'); expect(at(false, [])).toBe('tip_install'); expect(at(false, ['tip_install'])).toBeNull(); expect(at(false, [], false)).toBeNull(); expect(at(true, [], true, false)).toBeNull();
  });
  it('merkt gelesene Hinweise neben denen des Kampfes', () => { const settings = { ...defaultSettings(), seenHints: ['move'] }; const app = { settings, updateSettings: (fn: (s: typeof settings) => void) => fn(settings) } as unknown as AppApi; markTip(app, 'tip_keep'); markTip(app, 'tip_keep'); expect(settings.seenHints).toEqual(['move', 'tip_keep']); expect(tipSeen(app, 'tip_keep')).toBe(true); });
  it('warnt passend zur Auskunft des Browsers', () => { expect(storageNote({ persistence: 'granted', mayExpire: true })).toBe(KEEP.expires); expect(storageNote({ persistence: 'denied', mayExpire: false })).toBe(KEEP.tight); expect(storageNote({ persistence: 'unknown', mayExpire: false })).toBeNull(); expect(storageNote(null)).toBeNull(); });
});

describe('Lobby und Ergebnis', () => {
  it('liest Codes aus Links, Nachrichten und Handschrift', () => { for (const t of ['https://x.github.io/Eclipse/?koop=GLUT42', ' glut 42 ', 'glut-42', 'Komm ans Feuer. Code: GLUT42', '?join=glut42']) expect(cleanCode(t)).toBe('GLUT42'); expect(cleanCode('AB')).toBe('AB'); });
  it('zeichnet bei neuem Ping nicht neu', () => { const l = { status: 'connected' as const, role: 'host' as const, code: 'A', link: '', error: null, ping: 10, players: [], manual: null }; expect(lobbyKey({ ...l, ping: 99 })).toBe(lobbyKey(l)); for (const o of [{ error: 'x' }, { note: 'y' }, { needClass: { taken: ['shade' as const] } }]) expect(lobbyKey({ ...l, ...o })).not.toBe(lobbyKey(l)); });
  it('kennt neben Sieg und Niederlage die abgerissene Verbindung', () => { expect([{ victory: true }, { victory: false }, { victory: false, disconnected: true }].map(endingOf)).toEqual(['won', 'lost', 'cut']); });
  it('führt aus der Erschaffung dorthin zurück, woher man kam', () => { expect(backTarget(true, 'title', 2)).toBe('game'); expect(backTarget(false, 'select', 2)).toBe('select'); expect(backTarget(false, 'title', 2)).toBe('title'); expect(backTarget(false, 'select', 0)).toBe('title'); expect(backTarget(false, 'coop', 0)).toBe('title'); expect(backTarget(false, 'lobby', 2)).toBe('lobby'); });
  it('zählt genau auf den Endwert', () => { expect(countUp(1240, 0)).toBe(0); expect(countUp(1240, 1)).toBe(1240); expect(countUp(1240, 0.5)).toBeGreaterThan(620); expect(countUp(7, 0.99)).toBeLessThanOrEqual(7); });
  it('wiederholt nichts, was schon groß zu sehen ist', () => { const unlocked = ['Level 8 erreicht', 'Neue Region: X', 'Ziel erreicht: Y', 'Gepäck voll: 2 Funde zerlegt']; expect(unlockLines({ unlocked, levelsGained: 1, goals: ['g'], autoSalvaged: 2 })).toEqual(['Neue Region: X']); expect(unlockLines({ unlocked, levelsGained: 0 })).toEqual(unlocked); });
});

describe('Frühere Spielstände', () => {
  it('nennt den Zeitpunkt so, wie man ihn sagen würde', () => {
    const now = new Date(2026, 11, 22, 8, 0);
    expect(backupTime(new Date(2026, 11, 22, 7, 5).getTime(), now)).toBe('heute, 7:05');
    expect(backupTime(new Date(2026, 11, 21, 23, 59).getTime(), now)).toBe('gestern, 23:59');
    expect(backupTime(new Date(2026, 10, 3, 12, 0).getTime(), now)).toBe('3.11.2026, 12:00');
  });
});
