import { describe, expect, it } from 'vitest';
import type { LobbyPlayer, LobbyState } from '../src/contracts/app';
import { Regions } from '../src/sim/registry';
import '../src/data/regions';
import { lobbyKey } from '../src/ui/screens/lobby';
import { canGo, canKick, canReady, canSwap, isBarred, leaderKey, leaderNote, leaveRoomText, onRoomServer, plainError, plainNote, retryWay, roomHints, roomOpen, searching, seatState, traceOf, WHERE } from '../src/ui/screens/lobby/seats';
import { copyNote } from '../src/ui/panels/settings/vault';

const NAMES = ['Torvald', 'Nyx', 'Elowen', 'Morwen'], CLASSES = ['guardian', 'shade', 'arcanist', 'soulcaller'] as const;
/** Platz `slot`; geführt wird von Platz 0, solange nichts anderes dasteht */
const seat = (slot: number, o: Partial<LobbyPlayer> = {}): LobbyPlayer => ({ name: NAMES[slot]!, classId: CLASSES[slot]!, level: 5, ready: false, host: slot === 0, local: false, connected: true, slot, ...o });
const me = seat(0, { local: true });
/** Raum auf dem Spielserver, ich führe */
const room = (players: LobbyPlayer[], o: Partial<LobbyState> = {}) => ({ status: 'connected', role: 'host', code: 'GLUT42', link: '', error: null, ping: 0, manual: null, phase: 'lobby', players, ...o }) as LobbyState;
/** dieselbe Runde aus Sicht von Platz 1 */
const guest = (players: LobbyPlayer[], o: Partial<LobbyState> = {}) => room(players, { role: 'client', ...o });
const ready = { ready: true }, lost = { connected: false };

describe('Raumleitung', () => {
  it('bricht auf, sobald alle Anwesenden bereit sind; ihr eigener Zustand zählt nicht', () => {
    expect(canGo(room([me, seat(1), seat(2, ready)]))).toBe(false); expect(canGo(room([me, seat(1, ready), seat(2, ready)]))).toBe(true);
    expect(roomHints(room([me, seat(1), seat(2)]))).toEqual(['Warte auf Nyx und Elowen.']); expect(roomHints(room([me, seat(1, ready)]))).toEqual([]);
  });
  it('geht auch allein oder wenn nur Getrennte fehlen', () => {
    for (const status of ['waiting', 'connected'] as const) expect(canGo(room([me], { status }))).toBe(true);
    const gone = room([me, seat(1, lost), seat(2, lost)]); expect(canGo(gone)).toBe(true); expect(roomHints(gone)).toEqual(['Nyx und Elowen haben die Verbindung verloren. Die Plätze bleiben eine Weile frei.', 'Du kannst schon vorgehen.']);
    expect(canGo(room([me, seat(1, lost), seat(2)]))).toBe(false); expect(canGo(room([me, seat(1, lost), seat(2, ready)]))).toBe(true);
  });
  it('wartet, solange die eigene Verbindung sucht oder andere unterwegs sind', () => {
    expect(canGo(room([me, seat(1, ready)], { status: 'reconnecting' }))).toBe(false); expect(canGo(room([me], { status: 'opening' }))).toBe(false); expect(canGo(room([me], { phase: 'run' }))).toBe(false);
    // Die anderen sitzen schon in der Zuflucht: Hinein darf sie, ohne auf jemanden zu warten.
    expect(canGo(room([me, seat(1)], { phase: 'hub' }))).toBe(true);
  });
  it('gilt nur, wer laut Raum führt', () => { expect(canGo(guest([seat(0, ready), seat(1, { local: true, ready: true })]))).toBe(false); });
  it('räumt nur fremde Plätze und nie im Lauf', () => {
    const l = room([me, seat(1)]); expect(canKick(l, seat(1))).toBe(true); expect(canKick(l, seat(1, lost))).toBe(true); expect(canKick(l, me)).toBe(false); expect(canKick({ ...l, role: 'client' }, seat(1))).toBe(false); expect(canKick({ ...l, phase: 'run' }, seat(1))).toBe(false); expect(canKick({ ...l, status: 'reconnecting' }, seat(1))).toBe(false);
  });
});

describe('Die Übrigen', () => {
  const own = seat(1, { local: true });
  it('sehen, auf wen sie warten', () => {
    expect(roomHints(guest([seat(0), own]))).toEqual(['Torvald führt euch ans Feuer, sobald alle bereit sind.']); expect(roomHints(guest([seat(0), { ...own, ready: true }, seat(2)]))).toEqual(['Warte auf Elowen.']);
    expect(roomHints(guest([seat(0), { ...own, ready: true }, seat(2, ready), seat(3, { ready: false, connected: false })]))[1]).toBe('Warte auf Torvald.'); expect(roomHints(guest([seat(0, lost), { ...own, ready: true }, seat(2, ready)]))).toHaveLength(1);
  });
  it('stoßen nach der Expedition dazu', () => {
    const run = (o: Partial<LobbyState>) => roomHints(guest([seat(0, { inWorld: true }), { ...own, inWorld: false }], { phase: 'run', ...o }));
    expect(run({ region: 'valtheris' })).toEqual(['Die anderen sind in den Ruinen von Valtheris. Du kommst dazu, sobald sie zurück sind.']); expect(run({ region: null })).toEqual(['Die anderen sind unterwegs. Du kommst dazu, sobald sie zurück sind.']); expect(run({})).toEqual(run({ region: null }));
  });
  it('kommen in die laufende Zuflucht nach', () => { expect(roomHints(guest([seat(0), own], { phase: 'hub' }))[0]).toContain('Melde dich bereit'); expect(roomHints(guest([seat(0), { ...own, ready: true }], { phase: 'hub' }))).toEqual(['Die anderen sitzen schon am Feuer.']); });
  it('kommen auch in die Zuflucht, wenn gerade niemand verbunden ist', () => {
    const l = guest([seat(0, lost), own], { phase: 'hub' }); expect(canReady(l)).toBe(true); expect(roomHints(l)[1]).toBe('Melde dich bereit, dann kommst du in die Zuflucht.'); expect(roomHints(guest([seat(0, lost), { ...own, ready: true }], { phase: 'hub' }))).toHaveLength(1);
    expect(canReady({ ...l, phase: 'lobby' }), 'vor dem Aufbruch wartet man').toBe(false); expect(canReady({ ...l, status: 'reconnecting' })).toBe(false); expect(canReady({ ...l, phase: undefined })).toBe(false);
  });
  it('wechseln den Wanderer nur außerhalb des Laufs', () => { const l = guest([seat(0), own]); expect(canSwap(l)).toBe(true); expect(canSwap({ ...l, phase: 'hub' })).toBe(true); expect(canSwap({ ...l, phase: undefined })).toBe(true); expect(canSwap({ ...l, phase: 'run' })).toBe(false); expect(canSwap({ ...l, phase: 'run', needClass: { taken: ['shade'] } })).toBe(true); });
  it('kennen jedes Gebiet bei seinem Namen', () => { for (const [id, text] of Object.entries(WHERE)) if (id !== 'hub') { const words = Regions.get(id as never).name.split(' ').slice(1).map((w) => w.slice(0, 5)); for (const w of words) expect(text, id).toContain(w); } });
});

describe('Warten auf eine verwaiste Expedition', () => {
  const wait = (...others: LobbyPlayer[]) => roomHints(guest([...others, seat(3, { local: true, inWorld: false })], { phase: 'run', region: 'woods' }));
  it('sagt, dass es gleich weitergeht, statt auf Getrennte zu vertrösten', () => {
    expect(wait(seat(0, { inWorld: true, ...lost }))).toEqual(['Torvald hat unterwegs die Verbindung verloren.', 'Kommt Torvald nicht gleich zurück, endet die Expedition und es geht hier weiter.']);
    expect(wait(seat(0, { inWorld: true, ...lost }), seat(1, { inWorld: true, ...lost }), seat(2, { inWorld: false }))).toEqual(['Torvald und Nyx haben unterwegs die Verbindung verloren.', 'Kommt niemand gleich zurück, endet die Expedition und es geht hier weiter.']);
    expect(wait(seat(0, { inWorld: true, ...lost }), seat(1, { inWorld: true }))[0]).toContain('Die anderen sind in den Verlorenen Wäldern.');
  });
});

describe('Zustand des Raums', () => {
  it('nennt je Platz, was bekannt ist, und sonst nichts', () => {
    const on = { phase: 'lobby' as const }, run = { phase: 'run' as const }; expect([seat(1), seat(1, ready), seat(1, lost), seat(0), seat(0, ready)].map((p) => seatState(p, on))).toEqual(['waits', 'ready', 'lost', 'leads', 'ready']);
    expect(seatState(seat(1, { inWorld: true }), run)).toBe('away'); expect(seatState(seat(1, { inWorld: false }), run)).toBe('waits'); expect(seatState(seat(1), run)).toBe('waits'); expect(seatState(seat(1, { inWorld: true, connected: false }), run)).toBe('lost'); expect(seatState(seat(1, { inWorld: true }), on)).toBe('waits');
  });
  it('meldet einen Leitungswechsel einmal, nie beim Betreten', () => {
    const a = room([me, seat(1)]), b = room([{ ...me, host: false }, seat(1, { host: true })]); expect(leaderNote(null, a)).toBeNull(); expect(leaderNote(leaderKey(a), a)).toBeNull(); expect(leaderNote(leaderKey(a), b)).toBe('Nyx leitet jetzt den Raum.'); expect(leaderNote(leaderKey(b), b)).toBeNull(); expect(leaderNote(leaderKey(b), a)).toBe('Du leitest jetzt den Raum.');
    expect(leaderNote(leaderKey(a), { ...b, code: 'ASCHE7' })).toBeNull(); expect(leaderNote(leaderKey(a), room([]))).toBeNull();
    expect(leaderNote(leaderKey(a), room([{ ...me, name: 'Isolde', classId: 'soulcaller' }, seat(1)])), 'anderer Wanderer auf demselben Platz').toBeNull();
  });
  it('sucht nach einer Unterbrechung von selbst und lädt währenddessen niemanden ein', () => {
    const l = room([me, seat(1)], { status: 'reconnecting' }); expect(searching(l)).toBe(true); expect(roomHints(l)).toEqual(['Das Spiel verbindet dich von selbst wieder. Dein Platz bleibt frei.']); expect(roomOpen(l)).toBe(false); expect(canReady(l)).toBe(false);
  });
  it('behauptet beim Verbinden nichts', () => { expect(roomHints(guest([seat(1, { local: true })], { status: 'connecting', phase: null }))).toEqual([]); });
  it('zeichnet neu, wenn sich Phase, Gebiet oder Erneuerung ändern', () => { const l = room([me]); for (const o of [{ phase: 'run' as const }, { region: 'woods' as const }, { draining: true }]) expect(lobbyKey({ ...l, ...o })).not.toBe(lobbyKey(l)); expect(lobbyKey({ ...l, ping: 80 })).toBe(lobbyKey(l)); });
  it('überlebt den Weggang der Raumleitung nur auf dem Server', () => { const l = room([me, seat(1)]); expect(leaveRoomText(l)).toMatch(/^Nyx übernimmt die Raumleitung\. Mit demselben Code/); expect(leaveRoomText(room([me, seat(1), seat(2)]))).toMatch(/^Ein anderer übernimmt/); expect(leaveRoomText(room([me, seat(1, lost), seat(2)]))).toMatch(/^Elowen übernimmt/); expect(leaveRoomText(room([me, seat(1, lost)]))).toBe('Mit demselben Code kommst du zurück, solange ein Platz frei ist.'); expect(leaveRoomText({ ...l, phase: undefined })).toContain('schließt er sich auch für Nyx'); expect(leaveRoomText(room([me]))).toBeNull(); });
  it('bietet Gewiesenen keinen neuen Versuch an', () => { const l = room([], { status: 'failed', role: null, code: '' }); expect(isBarred({ ...l, refusal: 'barred' })).toBe(true); expect(isBarred(l)).toBe(false); expect(isBarred({ ...l, refusal: 'room_full' })).toBe(false); expect(isBarred({ ...l, status: 'offline', refusal: 'barred' })).toBe(false); });
  it('findet nach einem Fehlschlag den Weg zurück', () => {
    const none = { role: null, code: '', phase: null }, via = (l: LobbyState) => retryWay(traceOf(traceOf(null, l), none)), g = guest([seat(1, { local: true })]);
    expect(retryWay(traceOf(null, none))).toBeNull(); expect(via(g)).toEqual({ join: 'GLUT42' }); expect(via({ ...g, phase: undefined })).toEqual({ join: 'GLUT42' }); expect(via(room([me])), 'der Raum besteht auf dem Server weiter').toEqual({ join: 'GLUT42' });
    expect(via(room([me], { phase: undefined })), 'Direktverbindung: neu öffnen').toBe('host'); expect(via(room([me], { code: '' }))).toBe('host'); expect(retryWay(traceOf(traceOf(null, room([me])), room([me], { phase: null })))).toEqual({ join: 'GLUT42' });
  });
});

describe('Alte Direktverbindung', () => {
  const plain = (p: LobbyPlayer) => { const { slot: _slot, ...rest } = p; return rest as LobbyPlayer; }, direct = (players: LobbyPlayer[], o: Partial<LobbyState> = {}) => room(players.map(plain), { phase: undefined, ...o });
  it('lässt die Raumleitung vorgehen, während der Gast getrennt ist', () => { const l = direct([me, seat(1, lost)], { status: 'reconnecting' }); expect(searching(l)).toBe(false); expect(canGo(l)).toBe(true); expect(roomHints(l)[1]).toBe('Du kannst schon vorgehen.'); });
  it('wartet auf den Gast und kennt weder Platzmenü noch Leitungswechsel', () => { const l = direct([me, seat(1)]); expect(canGo(l)).toBe(false); expect(canGo(direct([me, seat(1, ready)]))).toBe(true); expect(canKick(l, l.players[1]!)).toBe(false); expect(leaderKey(l)).toBeNull(); });
  it('wechselt den Wanderer selbst; nur der Spielserver wird gefragt', () => { expect(onRoomServer(direct([me]))).toBe(false); expect(onRoomServer(room([me]))).toBe(true); expect(onRoomServer({ phase: null, needClass: { taken: ['guardian'] } })).toBe(true); });
  it('übersetzt technische Meldungen, andere bleiben stehen', () => {
    for (const t of ['Der Vermittlungsserver ist nicht erreichbar.', 'x Ihr könnt euch auch ohne Server per Kopiertext verbinden.']) { expect(plainError(t)).not.toMatch(/Vermittlung|Kopiertext/); expect(plainNote(t)).not.toMatch(/Vermittlung|Kopiertext/); }
    expect(plainError('Der Raum ist voll.')).toBe('Der Raum ist voll.'); expect(plainError(null)).toBeTruthy(); expect(plainNote(null)).toBeNull();
  });
});

describe('Spielstand sichern', () => {
  it('sagt nur Gästen, dass alles auf diesem Gerät liegt', () => { for (const s of ['guest', 'expired', 'unavailable'] as const) expect(copyNote(s)).toContain('nur auf diesem Gerät'); for (const s of ['active', 'checking'] as const) expect(copyNote(s)).not.toContain('nur auf diesem Gerät'); });
});
