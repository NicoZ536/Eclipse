import { describe, expect, it, vi } from 'vitest';
// core/tip meldet sich beim Laden am Fenster an; hier wird nur reine Logik geprüft.
vi.hoisted(() => { (globalThis as { addEventListener?: unknown }).addEventListener ??= () => {}; });
import '../src/sim/content';
import { MATE_COLORS } from '../src/data/mates';
import { defaultSettings } from '../src/meta/profile';
import type { AppApi, GameSession } from '../src/contracts/app';
import { boonRank, digitIndex, giftSign, Lull, readOffer, speakerGlyph, splitBoonOptions, splitLabel } from '../src/ui/panels/dialog';
import { abandonText, leaveText, restNote, restRole } from '../src/ui/panels/pause';
import { accompanied, worldNames, worldRests } from '../src/ui/core/room';
import { KEY_GROUPS, rebind } from '../src/ui/panels/settings/keys';
import { backupTime, copyNote, importProblem } from '../src/ui/panels/settings/vault';
import { KEEP, inIphoneTab, markTip, saveFileName, storageNote, tipSeen, titleTip } from '../src/ui/panels/settings/keep';
import { TARGET_MODES } from '../src/ui/panels/settings/aim';
import { BOOKING_PATIENCE, bookingOf, countUp, deedsOf, endingOf, footText, unlockLines } from '../src/ui/screens/result';
import { backTarget } from '../src/ui/screens/create';

describe('Dialoge', () => {
  it('liest Preis, Gabe und Hinderungsgrund aus den Sätzen der Ereignisse', () => {
    expect(readOffer('Preis: 45 Gold. Dafür: 1 Trank.')).toEqual({ gift: '1 Trank.', cost: '', price: { amount: 45, what: 'gold' }, why: '' });
    expect(readOffer('Preis: 8 % Höchstleben bis Laufende. Dafür: wähle einen Segen.')).toEqual({ gift: 'Wähle einen Segen.', cost: '8 % Höchstleben bis Laufende', price: null, why: '' });
    expect(readOffer('Lege 65 Gold in die Schale. Dafür: +24 % Rüstung. (du hast nur 60 Gold)', true)).toEqual({ gift: '+24 % Rüstung.', cost: '', price: { amount: 65, what: 'gold' }, why: 'Du hast nur 60 Gold.' });
    expect(readOffer('Preis: 1 Trank. Dafür bis Laufende: Fähigkeiten laden 8 % schneller.').gift).toBe('Fähigkeiten laden 8 % schneller bis Laufende.');
    expect(readOffer('Preis: 70 Gold. Kein Kampf, aber auch keine Truhe.').gift).toBe('Kein Kampf, aber auch keine Truhe.');
    for (const t of ['Sie folgt dir zu ihrem Grab (Der Wegschrein). Am Ziel: Segen.', 'Segen mit einem Rang mehr. Dafür bis Laufende: −15 % Höchstleben.', 'Kein Preis. Du erhältst 80 Erfahrung.']) expect(readOffer(t)).toEqual({ gift: t, cost: '', price: null, why: '' });
  });
  it('löst den Einsatz aus der Beschriftung und lässt andere Namen heil', () => {
    expect(splitLabel('Gerade Zahl: 30 Gold')).toEqual({ rest: 'Gerade Zahl', price: { amount: 30, what: 'gold' } }); expect(splitLabel('Truhe (1.450 Seelenessenz)').price).toEqual({ amount: 1450, what: 'essence' });
    for (const t of ['Mit Gold bezahlen', 'Drei Splitter für etwas Haut', 'Ein Trank gegen einen Segen', '„Wir halten.“']) expect(splitLabel(t)).toEqual({ rest: t, price: null });
  });
  it('zeigt die Gabe als Zeichen und liest den Rang', () => { expect(['Wähle einen Segen.', '3 Eclipse-Splitter.', 'Etwas'].map(giftSign)).toEqual(['eclipse', 'shards', 'diamond']); expect(boonRank('Eidbrecher II')).toEqual({ name: 'Eidbrecher', rank: 2 }); expect(boonRank('Blutpreis')).toEqual({ name: 'Blutpreis', rank: 1 }); });
  it('trennt Segenkarten von Verzicht und Neuwurf', () => {
    const r = splitBoonOptions([{ id: 'b1', label: 'Glut', desc: 'x', icon: 'fire' }, { id: 'b2', label: 'Frost', desc: 'y' }, { id: 'reroll', label: 'Neu', desc: 'kostet' }, { id: 'close', label: 'Nein' }, { id: 'x', label: 'Weiter' }]);
    expect(r.cards.map((o) => o.id)).toEqual(['b1', 'b2']); expect(r.rest.map((o) => o.id)).toEqual(['reroll', 'close', 'x']);
  });
  it('kennt Sprecher und fällt sonst auf die Dialogart zurück', () => { expect(speakerGlyph('Brannoc', 'talk')).toBe('smithy'); expect(speakerGlyph('Nesrin', 'talk')).toBe('lighthouse'); expect(speakerGlyph('Der Händler ohne Gesicht', 'merchant')).toBe('market'); expect(speakerGlyph('Vision: Das Becken', 'talk')).toBe('eye'); expect(speakerGlyph(undefined, 'lore')).toBe('scroll'); expect(speakerGlyph('Unbekannt', 'talk')).toBe('person'); });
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

/** Welt mit `n` Menschen (ich zuerst) und einem Begleiter. Auf dem Spielserver heißt jede Sitzung `client`. */
const world = (role: 'solo' | 'host' | 'client', n: number) => ({ role, localId: 1, state: { actors: [...['guardian', 'shade', 'arcanist', 'soulcaller'].slice(0, n).map((defId, i) => ({ id: i + 1, kind: 'player', defId, name: ['Torvald', 'Nyx', 'Elowen', 'Morwen'][i] })), { id: 9, kind: 'companion', defId: 'lyra', name: 'Lyra' }] } }) as unknown as GameSession;
/** Gruppe mit mir und den genannten anderen */
const group = (...ids: string[]) => ({ id: 'A', you: 'ich', members: ['ich', ...ids].map((id, slot) => ({ id, name: id, slot, online: true })) }) as unknown as Parameters<typeof restRole>[1];
const ROLES = ['solo', 'group', 'with'] as const;
describe('Rast', () => {
  it('nennt beim Abbruch den erhaltenen Anteil und was er für andere heißt', () => {
    for (const r of ['solo', 'group'] as const) { const t = abandonText(0.424, r, ['Nyx']); expect(t).toContain('42\u00a0%'); expect(t).toContain('gescheitert'); expect(t).not.toContain('Nyx'); }
    const one = abandonText(0.424, 'with', ['Nyx']), many = abandonText(0.424, 'with', ['Nyx', 'Elowen']); expect(one).toContain('Für dich endet die Expedition hier.'); expect(one).toContain('42\u00a0%'); expect(one).toContain('Nyx spielt mit einem Begleiter weiter.'); expect(many).toContain('Nyx und Elowen spielen ohne dich weiter.');
  });
  it('sagt beim Weg zum Titel, was wirklich geschieht: abgerechnet wird wie beim Aufgeben', () => {
    expect(leaveText('solo', false)).toMatchObject({ danger: false, yes: 'Zum Titel', text: 'Dein Fortschritt ist gesichert.' }); expect(leaveText('solo', true, 0.424)).toMatchObject({ danger: true, title: 'Zum Titel zurück?' });
    for (const r of ROLES) { const t = leaveText(r, true, 0.424, ['Nyx']).text; expect(t).toContain('die ganze Erfahrung'); expect(t).toContain('42\u00a0%'); expect(t).not.toMatch(/nicht abgerechnet|verloren/); }
  });
  it('löst mit dem Weg zum Titel keine Gruppe auf', () => { expect(leaveText('solo', false).text).not.toContain('Gruppe'); for (const r of ['group', 'with'] as const) for (const inRun of [true, false]) expect(leaveText(r, inRun, null, ['Nyx']).text).toContain('Du bleibst in der Gruppe.'); expect(leaveText('with', true, 0.4, ['Nyx']).text).toContain('Nyx spielt mit einem Begleiter weiter.'); expect(leaveText('group', true, 0.4, ['Nyx']).text).not.toContain('Nyx'); });
  it('kündigt den Abbruch nur denen an, die in dieser Welt stehen', () => { const s = world('client', 2); expect(worldNames(s)).toEqual(['Nyx']); expect(abandonText(0.4, 'with', worldNames(s))).not.toContain('Elowen'); expect(worldNames(null)).toEqual([]); });
  it('kennt weder Raum noch Leitung', () => { for (const r of ROLES) for (const inRun of [true, false]) for (const n of [[], ['Nyx'], ['Nyx', 'Elowen']]) for (const share of [null, 0.4]) expect(leaveText(r, inRun, share, n).text + abandonText(share, r, n) + restNote(!inRun)).not.toMatch(/Host|Gastgeber|\bGast\b|\bRaum|Leitung|Code|undefined/); });
  it('nennt einen Lauf ohne jeden Fortschritt keine Niederlage', () => { for (const r of ROLES) { expect(abandonText(null, r)).toContain('nicht als Niederlage'); expect(abandonText(null, r)).not.toContain('gescheitert'); } });
  it('richtet sich nach den Menschen in der Welt, nicht nach dem Ort der Simulation', () => {
    expect(restRole(world('solo', 1), null)).toBe('solo'); expect(restRole(world('client', 1), group())).toBe('solo'); expect(restRole(world('solo', 1), group('Nyx'))).toBe('group'); for (const role of ['host', 'client'] as const) expect(restRole(world(role, 2), group('Nyx'))).toBe('with'); expect(restRole(null, group('Nyx'))).toBe('group');
    expect([accompanied(world('solo', 1)), accompanied(world('client', 2)), accompanied(null)]).toEqual([false, true, false]);
  });
  it('lässt nur die eigene Welt ohne weitere Menschen ruhen und sagt sonst, dass sie weiterläuft', () => { expect([world('solo', 1), world('host', 1), world('host', 2), world('client', 1), world('client', 3), null].map(worldRests)).toEqual([true, true, false, false, false, false]); expect([restNote(true), restNote(false)]).toEqual(['', 'Die Welt läuft weiter.']); });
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

describe('Ergebnis', () => {
  it('kennt neben Sieg und Niederlage die abgerissene Verbindung', () => { expect([{ victory: true }, { victory: false }, { victory: false, disconnected: true }].map(endingOf)).toEqual(['won', 'lost', 'cut']); });
  it('führt aus der Erschaffung dorthin zurück, woher man kam', () => { expect(backTarget(true, 'title', 2)).toBe('game'); expect(backTarget(false, 'select', 2)).toBe('select'); expect(backTarget(false, 'title', 2)).toBe('title'); expect(backTarget(false, 'select', 0)).toBe('title');  });
  it('zählt genau auf den Endwert', () => { expect(countUp(1240, 0)).toBe(0); expect(countUp(1240, 1)).toBe(1240); expect(countUp(1240, 0.5)).toBeGreaterThan(620); expect(countUp(7, 0.99)).toBeLessThanOrEqual(7); });
  it('wiederholt nichts, was schon groß zu sehen ist', () => { const unlocked = ['Level 8 erreicht', 'Neues Gebiet: X', 'Ziel erreicht: Y', 'Gepäck voll: 2 Funde zerlegt']; expect(unlockLines({ unlocked, levelsGained: 1, goals: ['g'], autoSalvaged: 2 })).toEqual(['Neues Gebiet: X']); expect(unlockLines({ unlocked, levelsGained: 0 })).toEqual(unlocked); });
});

describe('Abrechnung vom Server', () => {
  it('wartet höchstens zehn Sekunden und nur bei Mehrspielerläufen', () => { expect(BOOKING_PATIENCE).toBe(10); expect([bookingOf(true, 0), bookingOf(true, 9.9), bookingOf(true, 10), bookingOf(false, 0)]).toEqual(['writing', 'writing', 'late', 'none']); });
  it('zählt weitere Abrechnungen und lässt niemanden mehr auf andere warten', () => { expect(footText(2)).toBe('Noch 2 Auswertungen warten.'); expect(footText(1)).toBe('Noch eine Auswertung wartet.'); expect(footText(0)).toBe(''); });
  it('stellt die Gruppe nach Platz auf, mich in Gold', () => {
    const p = (slot: number, own = false) => ({ slot, own, name: 'n' + slot, classId: 'shade' as const, damage: slot, revives: 0 }), d = deedsOf([p(3), p(1, true), p(0)]);
    expect(d.map((x) => x.name)).toEqual(['n0', 'n1', 'n3']); expect(d.map((x) => x.color)).toEqual([MATE_COLORS[0], 'var(--gold)', MATE_COLORS[1]]); expect(deedsOf([p(0, true)])).toEqual([]); expect(deedsOf(undefined)).toEqual([]);
  });
});

describe('Frühere Spielstände', () => {
  it('nennt den Zeitpunkt so, wie man ihn sagen würde', () => {
    const now = new Date(2026, 11, 22, 8, 0);
    expect(backupTime(new Date(2026, 11, 22, 7, 5).getTime(), now)).toBe('heute, 7:05');
    expect(backupTime(new Date(2026, 11, 21, 23, 59).getTime(), now)).toBe('gestern, 23:59');
    expect(backupTime(new Date(2026, 10, 3, 12, 0).getTime(), now)).toBe('3.11.2026, 12:00');
  });
});

describe('Spielstand sichern', () => {
  it('sagt nur Gästen, dass alles auf diesem Gerät liegt', () => {
    for (const s of ['guest', 'expired', 'unavailable'] as const) expect(copyNote(s)).toContain('nur auf diesem Gerät');
    for (const s of ['active', 'checking'] as const) expect(copyNote(s)).not.toContain('nur auf diesem Gerät');
  });
});
