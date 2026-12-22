import { describe, expect, it, vi } from 'vitest';
// core/tip meldet sich beim Laden am Fenster an; hier wird nur reine Logik geprüft.
vi.hoisted(() => { (globalThis as { addEventListener?: unknown }).addEventListener ??= () => {}; });
import '../src/sim/content';
import { defaultSettings } from '../src/meta/profile';
import { boonRank, digitIndex, giftSign, readOffer, speakerGlyph, splitBoonOptions, splitLabel, tight } from '../src/ui/panels/dialog';
import { abandonText, leaveText } from '../src/ui/panels/pause';
import { KEY_GROUPS, rebind } from '../src/ui/panels/settings/keys';
import { backupTime, importProblem, saveFileName, signalingProblem } from '../src/ui/panels/settings/vault';
import { TARGET_MODES } from '../src/ui/panels/settings/aim';
import { cleanCode, lobbyKey } from '../src/ui/screens/lobby';
import { countUp, unlockLines } from '../src/ui/screens/result';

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
  it('zeigt die Gabe als Zeichen, liest den Rang und hält Einheiten zusammen', () => { expect(['Wähle einen Segen.', '3 Eclipse-Splitter.', 'Etwas'].map(giftSign)).toEqual(['eclipse', 'shards', 'diamond']); expect(boonRank('Eidbrecher II')).toEqual({ name: 'Eidbrecher', rank: 2 }); expect(boonRank('Blutpreis')).toEqual({ name: 'Blutpreis', rank: 1 }); expect(tight('1,5 s, 30 % und 3 mal')).toBe('1,5\u00a0s, 30\u00a0% und 3 mal'); });
  it('trennt Segenkarten von Verzicht und Neuwurf', () => {
    const r = splitBoonOptions([{ id: 'b1', label: 'Glut', desc: 'x', icon: 'fire' }, { id: 'b2', label: 'Frost', desc: 'y' }, { id: 'reroll', label: 'Neu', desc: 'kostet' }, { id: 'close', label: 'Nein' }, { id: 'x', label: 'Weiter' }]);
    expect(r.cards.map((o) => o.id)).toEqual(['b1', 'b2']); expect(r.rest.map((o) => o.id)).toEqual(['reroll', 'close', 'x']);
  });
  it('kennt Sprecher und fällt sonst auf die Dialogart zurück', () => { expect(speakerGlyph('Brannoc', 'talk')).toBe('smithy'); expect(speakerGlyph('Der Händler ohne Gesicht', 'merchant')).toBe('market'); expect(speakerGlyph('Vision: Das Becken', 'talk')).toBe('eye'); expect(speakerGlyph(undefined, 'lore')).toBe('scroll'); expect(speakerGlyph('Unbekannt', 'talk')).toBe('person'); });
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
  it('prüft die Serveradresse', () => { expect(signalingProblem('', true)).toBeNull(); expect(signalingProblem('wss://a.de/peerjs', true)).toBeNull(); expect(signalingProblem('ws://localhost:9000', true)).toBeNull(); for (const u of ['a.de', 'https://a.de', 'ws://a.de']) expect(signalingProblem(u, true)).toBeTruthy(); expect(signalingProblem('ws://a.de', false)).toBeNull(); });
  it('übersetzt technische Lesefehler', () => { expect(importProblem('Unexpected token U in JSON')).toMatch(/keinen gültigen Spielstand/); expect(importProblem('Prüfsumme stimmt nicht.')).toBe('Prüfsumme stimmt nicht.'); expect(saveFileName(new Date(2026, 0, 5))).toBe('rogue-duo-eclipse-2026-01-05.txt'); });
});

describe('Rast', () => {
  it('nennt beim Abbruch den erhaltenen Anteil und die Folgen für das Duo', () => { expect(abandonText(0.424, 'solo')).toContain('42 %'); expect(abandonText(0.424, 'solo')).not.toContain('Mitspieler'); expect(abandonText(0.4, 'host')).toContain('Mitspieler'); });
  it('warnt vor dem Titel nur, wenn etwas verloren geht', () => { expect(leaveText('solo', false).danger).toBe(false); expect(leaveText('solo', true).text).toContain('verloren'); expect(leaveText('client', true).text).toContain('Begleiter'); expect(leaveText('client', true).text).not.toContain('gib sie'); expect(leaveText('host', false).danger).toBe(true); });
});

describe('Lobby und Ergebnis', () => {
  it('liest Codes aus Links, Nachrichten und Handschrift', () => { for (const t of ['https://x.github.io/Eclipse/?koop=GLUT42', ' glut 42 ', 'glut-42', 'Komm ans Feuer. Code: GLUT42', '?join=glut42']) expect(cleanCode(t)).toBe('GLUT42'); expect(cleanCode('AB')).toBe('AB'); });
  it('zeichnet bei neuem Ping nicht neu', () => { const l = { status: 'connected' as const, role: 'host' as const, code: 'A', link: '', error: null, ping: 10, players: [], manual: null }; expect(lobbyKey({ ...l, ping: 99 })).toBe(lobbyKey(l)); expect(lobbyKey({ ...l, error: 'x' })).not.toBe(lobbyKey(l)); });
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
