import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { addEventListener?: unknown }).addEventListener ??= () => {}; });
import '../src/sim/content';
import { LATEST_NOTE, PATCH_NOTES as RECENT, olderNotes, unreadNotes } from '../src/data/patchnotes';
import { trueHeight, type Glass } from '../src/input/viewport';
import { defaultSettings, newProfile } from '../src/meta/profile';
import { newsDue, noteDate, noteTitle } from '../src/ui/panels/news';

const PATCH_NOTES = [...RECENT, ...(await olderNotes.whole())];

describe('Patchnotes', () => {
  it('stehen lückenlos mit der neuesten zuerst und bleiben kurz', () => {
    PATCH_NOTES.forEach((n, i) => {
      expect(n.nr).toBe(PATCH_NOTES.length - i); expect(n.date).toMatch(/^\d{4}-\d\d-\d\d$/); if (i) expect(n.date <= PATCH_NOTES[i - 1]!.date).toBe(true);
      expect(n.lines.length).toBeGreaterThan(0); expect(n.lines.length).toBeLessThanOrEqual(5); for (const l of n.lines) { expect(l.length).toBeLessThanOrEqual(95); expect(l).toMatch(/[.!?]$/); }
    });
    expect(RECENT.length).toBeLessThanOrEqual(8); /* der Rest lädt nicht mit dem Titel */ expect(noteDate('2026-03-05')).toBe('5. März 2026');
  });
  it('zeigen nach einem Update nur, was dazukam', () => {
    expect(unreadNotes(LATEST_NOTE)).toEqual([]); expect(unreadNotes(LATEST_NOTE - 2).map((n) => n.nr)).toEqual([LATEST_NOTE, LATEST_NOTE - 1]);
    const long = LATEST_NOTE - RECENT.length - 2; expect([...unreadNotes(long), ...unreadNotes(long, olderNotes.now!)].map((n) => n.nr).at(-1)).toBe(long + 1); expect(unreadNotes(undefined, olderNotes.now!)).toEqual([]);
    expect(unreadNotes(undefined).map((n) => n.nr)).toEqual([LATEST_NOTE]); expect(newProfile().settings.notesSeen).toBe(LATEST_NOTE); expect(defaultSettings().notesSeen).toBeUndefined();
  });
  it('gehen nur auf dem ruhigen Titelbild von selbst auf', () => {
    const app = (p: object = {}, notesSeen?: number) => ({ screen: 'title', session: null, settings: { ...defaultSettings(), notesSeen }, account: { state: { status: 'guest', choice: null } }, system: {}, uiBusy: () => false, ...p }) as unknown as Parameters<typeof newsDue>[0];
    expect(newsDue(app({ prolog: { filming: true } }), false)).toBe(false); expect(newsDue(app({ prolog: { filming: false } }), false)).toBe(true); expect(newsDue(app({ profile: { characters: [] } }), false)).toBe(false); expect(newsDue(app({ profile: { characters: [{}] } }), false)).toBe(true); // nie über dem Film, nie vor dem ersten Wanderer
    expect(newsDue(app(), false)).toBe(true); expect(newsDue(app({}, LATEST_NOTE), false)).toBe(false); expect(newsDue(app(), true)).toBe(false);
    for (const p of [{ screen: 'game' }, { screen: 'lobby' }, { uiBusy: () => true }, { account: { state: { status: 'checking', choice: null } } }, { account: { state: { status: 'active', choice: {} } } }, { system: { lost: true } }]) expect(newsDue(app(p), false)).toBe(false);
  });
});

describe('Höhe der Spielfläche auf dem iPhone', () => {
  const g = (p: Partial<Glass>): Glass => ({ app: true, ios: true, w: 393, h: 852, screenW: 393, screenH: 852, ...p });
  it('gilt nach dem Bildschirm, wenn iOS unten etwas abzieht, hochkant und quer', () => {
    expect(trueHeight(g({ h: 793 }))).toBe(852); expect(trueHeight(g({ w: 852, h: 372 }))).toBe(393); expect(trueHeight(g({ w: 852, h: 334 }))).toBe(393);
  });
  it('bleibt die gemeldete, wenn sie stimmt oder etwas anderes dahintersteckt', () => {
    expect(trueHeight(g({}))).toBeNull(); expect(trueHeight(g({ w: 852, h: 393 }))).toBeNull(); /* Tastatur */ expect(trueHeight(g({ h: 520 }))).toBeNull(); /* Safari mit Leisten */ expect(trueHeight(g({ app: false, h: 745 }))).toBeNull();
    /* anderes Gerät */ expect(trueHeight(g({ ios: false, h: 793 }))).toBeNull(); /* geteiltes iPad */ expect(trueHeight(g({ w: 507, h: 980, screenW: 820, screenH: 1180 }))).toBeNull();
  });
});

describe('Überschrift eines Updates', () => {
  it('eine Testfassung nennt die Nummer, unter der sie erscheinen wird', () => { const mark = { nr: 85.99, probe: 'a', will: 85.01 }; expect(noteTitle(85.99, mark)).toBe('Testfassung zu Update 85,01'); expect(noteTitle(85, mark)).toBe('Update 85'); expect(noteTitle(85.01, { nr: 85.01 })).toBe('Update 85,01'); expect(noteTitle(85.01, null)).toBe('Update 85,01'); });
});
