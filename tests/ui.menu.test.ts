import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { describe, expect, it, vi } from 'vitest';
// core/tip meldet sich beim Laden am Fenster an; hier wird nur reine Logik geprüft.
vi.hoisted(() => { (globalThis as { addEventListener?: unknown }).addEventListener ??= () => {}; });
import '../src/sim/content';
import type { AccountStatus } from '../src/contracts/app';
import { tipText, titleTip } from '../src/ui/panels/settings/keep';
import { menuEntries, type MenuState } from '../src/ui/screens/title';
import { newCharacter, newProfile } from '../src/meta/profile';
import { activate, startWorld } from '../src/meta/worlds';
import { deleteText, lastPlayed, shareLine, storyLine } from '../src/ui/screens/stand';
import { signShown } from '../src/ui/updateSign';

const HERO = { name: 'Morgendämmerung', classId: 'soulcaller', level: 100 } as const, ALL: AccountStatus[] = ['checking', 'unavailable', 'guest', 'active', 'expired'];
const state = (p: Partial<MenuState> = {}): MenuState => ({ hero: null, count: 0, invite: null, status: 'guest', app: false, ...p }), ids = (p?: Partial<MenuState>) => { const m = menuEntries(state(p)); return [m.big.map((e) => e.id), m.small.map((e) => e.id)]; };

describe('Hauptmenü', () => {
  it('zeigt ohne und mit Wanderer genau das, was etwas bewirkt', () => {
    expect(ids()).toEqual([['new', 'friends'], ['settings', 'guide']]); expect(ids({ hero: HERO, count: 1 })).toEqual([['resume', 'new', 'friends'], ['heroes', 'settings', 'guide']]);
    expect(ids({ hero: HERO, count: 2, invite: 'GLUT42', status: 'active' })[0]).toEqual(['invite', 'resume', 'new']); expect(ids({ app: true })[0]).toContain('load'); expect(ids({ app: true, hero: HERO, count: 1 })[0]).not.toContain('load');
  });
  it('hebt in jeder Lage genau einen Eintrag hervor und hält unten eine einzige Zeile', () => {
    for (const status of ALL) for (const invite of [null, 'GLUT42']) for (const hero of [null, HERO]) for (const app of [false, true]) {
      const m = menuEntries(state({ status, invite, hero, count: hero ? 1 : 0, app })); expect(m.big.filter((e) => e.main)).toHaveLength(1); expect(m.small.length).toBeGreaterThanOrEqual(2); expect(m.small.length).toBeLessThanOrEqual(3); expect(m.big.length).toBeLessThanOrEqual(3);
    }
  });
  it('sperrt Freunde ohne Spielserver mit Grund und verschweigt dann die Einladung', () => {
    const m = menuEntries(state({ status: 'unavailable', invite: 'GLUT42' })), c = m.big.find((e) => e.id === 'friends')!; expect(c.closed).toBe(true); expect(c.sub).toMatch(/nicht erreichbar/); expect(m.big.some((e) => e.id === 'invite')).toBe(false);
  });
  it('sagt am Eintrag Freunde, was dort wartet und wer da ist', () => {
    const f = (o: Partial<Parameters<typeof menuEntries>[0]>) => menuEntries(state({ status: 'active', ...o })).big.find((e) => e.id === 'friends')!; expect(f({}).sub).toBe('Einladen und zusammen spielen'); expect(f({ present: 1 }).sub).toBe('1 Freund ist da'); expect(f({ present: 7 }).sub).toBe('7 Freunde sind da');
    expect(f({ present: 7, waiting: 2 })).toMatchObject({ sub: 'Es gibt Neues für dich', count: 2 }); for (const e of menuEntries(state({ status: 'active', hero: HERO, count: 1 })).big) expect(`${e.label} ${e.sub}`).not.toMatch(/Raum|Code|Lobby/);
  });
  it('trennt Namen und Angaben, damit nur der Name gekürzt wird und das Level nie umbricht', () => { const e = menuEntries(state({ hero: HERO, count: 1 })).big[0]!; expect(e.hero).toBe('Morgendämmerung'); expect(e.sub).toBe('Seelenrufer · Level\u00a0100'); });
});
describe('Spielstände in Worten', () => {
  const p = newProfile(), [a, b, c] = [newCharacter('Mira', 'guardian'), newCharacter('Tor', 'shade'), newCharacter('Nyx', 'arcanist')]; p.characters.push(a, b); p.activeCharacter = a.id; p.story.bosses = { hollow_stag: 'wanderer', fallen_guardian: 'veteran' }; startWorld(p, c); activate(p, c.id);
  it('nennt den Fortschritt je Spielstand', () => { expect([a, b, c].map((x) => storyLine(p, x))).toEqual([`2\u00a0von\u00a0${EXPEDITION_REGIONS.filter((r) => r !== 'skychain').length}\u00a0Bossen`, `2\u00a0von\u00a0${EXPEDITION_REGIONS.filter((r) => r !== 'skychain').length}\u00a0Bossen`, 'Am Anfang']); });
  it('sagt, wann zuletzt gespielt wurde, und behauptet nichts über ältere Stände', () => { expect(lastPlayed(c, 9e5)).toBe('noch nie'); expect(lastPlayed({ ...a, playTime: 50 }, 9e5)).toBeNull(); expect(lastPlayed({ ...a, playedAt: 6e5 }, 9e5)).toBe('vor 5\u00a0Minuten'); });
  it('warnt beim Löschen genau vor dem, was verloren geht', () => {
    expect(shareLine(p, a)).toContain('mit Tor.'); expect(shareLine(p, c)).toBeNull(); expect(deleteText(p, a)).toMatch(/Zuflucht, Vorräte und Geschichte bleiben, weil Tor sie auch nutzt\./); expect(deleteText(p, c)).toMatch(/Dieser Spielstand wird endgültig gelöscht: Nyx .*dazu Zuflucht, Vorräte und Geschichte\. Deine anderen Spielstände bleiben\.$/);
    const lone = newProfile(); lone.characters.push(a); expect(deleteText(lone, a)).not.toMatch(/bleiben/);
  });
});
describe('Hinweise auf dem Titel', () => {
  const tip = (p: Partial<Parameters<typeof titleTip>[0]> = {}) => titleTip({ iphoneTab: true, tall: false, hints: true, seen: () => false, status: 'guest', ...p });
  it('nennt höchstens einen, hochkant zuerst das Drehen', () => { expect(tip({ tall: true })).toBe('tip_turn'); expect(tip()).toBe('tip_install'); expect(tip({ hints: false })).toBeNull(); expect(tip({ seen: () => true })).toBeNull(); expect(tip({ iphoneTab: false })).toBeNull(); });
  it('wartet, bis feststeht, wo der Stand liegt', () => { expect(tip({ status: 'checking' })).toBeNull(); expect(tip({ status: 'expired' })).toBeNull(); });
  it('bietet das Kopieren nur Gästen mit Wanderer an', () => { expect(tipText('tip_install', 'active', true).copy).toBe(false); expect(tipText('tip_install', 'guest', true).copy).toBe(true); expect(tipText('tip_install', 'guest', false).copy).toBe(false); expect(tipText('tip_turn', 'guest', true).copy).toBe(false); });
  it('bleibt kurz: höchstens zwei Sätze, die auf dem Telefon quer je eine Zeile füllen', () => { for (const status of ALL) for (const hero of [true, false]) for (const id of ['tip_install', 'tip_turn'] as const) { const { lines } = tipText(id, status, hero); expect(lines.length).toBeLessThanOrEqual(2); for (const l of lines) expect(l.length).toBeLessThanOrEqual(58); } });
  it('kopiert vor dem Umzug auch dann, wenn sich niemand anmelden kann', () => { const t = tipText('tip_install', 'unavailable', true); expect(t.copy).toBe(true); expect(t.lines.join(' ')).not.toMatch(/anmelden/); });
});
it('Update-Hinweis steht nur, wo seine Ansage stimmt', () => { expect(signShown('loading', 'title')).toBe(true); expect(signShown('loading', 'select')).toBe(false); expect(signShown('available', 'game')).toBe(true); expect(signShown('available', 'title')).toBe(false); });
