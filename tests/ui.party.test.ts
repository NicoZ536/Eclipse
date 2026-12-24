import './packs.all';
import { tintOf } from '../src/data/tints';
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { PartyMember, PartyState } from '../src/contracts/social';
import { SOCIAL } from '../src/contracts/social';
import { MATE_COLORS, OWN_COLOR } from '../src/data/mates';
import { AbsenceClock, awayMates, mateColor, mates, memberFor, names, nearestFallen, readParty, roughly, watchedActor } from '../src/ui/core/party';
import { viewActor, watchActor } from '../src/render/stage';
import type { GameSession } from '../src/contracts/app';

const a = (id: number, kind: Actor['kind'], defId: string, o: Partial<Actor> = {}) => ({ id, kind, defId, x: id, z: 0, downed: false, dead: false, ...o }) as Actor;
/** Mitglied `id` auf Platz `slot`; ich bin immer `ich` */
const p = (id: string, classId: string, slot: number, o: Partial<PartyMember> = {}) => ({ id, name: `Konto ${id}`, hero: { name: `Held ${id}`, classId, level: 1 }, slot, tint: 0, online: true, where: 'run', region: null, inRun: true, joining: false, ...o }) as PartyMember;
const crew = (members: PartyMember[], id = 'A') => ({ id, you: 'ich', members }) as Pick<PartyState, 'id' | 'you' | 'members'>;
/** Farben nach OKLab: Helligkeit und Ton in einem Abstand, wie ihn das Auge sieht; `kind` rechnet eine Farbschwäche nach (Machado 2009, voll ausgeprägt). */
const CVD = { normal: [1, 0, 0, 0, 1, 0, 0, 0, 1], protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998], deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] };
function lab(hex: string, kind: keyof typeof CVD): [number, number, number] {
  const c = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), k = CVD[kind], [r, g, b] = [0, 3, 6].map((i) => Math.max(0, Math.min(1, k[i]! * c[0]! + k[i + 1]! * c[1]! + k[i + 2]! * c[2]!))) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const apart = (a: string, b: string, kind: keyof typeof CVD) => { const x = lab(a, kind), y = lab(b, kind); return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

describe('Gruppe', () => {
  it('zeigt allein den Begleiter in Türkis', () => { const g = readParty([a(1, 'player', 'guardian'), a(2, 'companion', 'c_healer'), a(3, 'enemy', 'lost')], 1, null); expect(g.map((m) => [m.glyph, m.human, m.color])).toEqual([['c_healer', false, MATE_COLORS[0]]]); });
  it('hält den einzigen Mitspieler türkis, gleich auf welchem Platz', () => { const l = crew([p('a', 'guardian', 0), p('ich', 'shade', 1)]); expect(readParty([a(1, 'player', 'guardian'), a(2, 'player', 'shade')], 2, l)[0]).toMatchObject({ glyph: 'guardian', color: MATE_COLORS[0] }); });
  it('ordnet drei Mitspieler nach Platz und unterscheidet sie', () => {
    const l = crew([p('ich', 'guardian', 0), p('a', 'shade', 3), p('b', 'arcanist', 1, { online: false }), p('c', 'soulcaller', 2)]), g = readParty([a(1, 'player', 'guardian'), a(2, 'player', 'shade'), a(3, 'player', 'arcanist'), a(4, 'player', 'soulcaller'), a(5, 'companion', 'c_healer')], 1, l);
    expect(g.map((m) => m.glyph)).toEqual(['arcanist', 'soulcaller', 'shade']); expect(new Set(g.map((m) => m.color)).size).toBe(3); expect(g[0]!.connected).toBe(false); expect(g.map((m) => m.name)).toEqual(['Konto b', 'Konto c', 'Konto a']);
  });
  it('hält gleiche Klassen an Farbsatz und Namen auseinander', () => {
    const l = crew([p('ich', 'shade', 0), p('a', 'shade', 1, { tint: 1 }), p('b', 'shade', 2, { tint: 2 }), p('c', 'shade', 3, { tint: 3 })]), g = readParty([a(1, 'player', 'shade'), a(2, 'player', 'shade', { tint: 3 }), a(3, 'player', 'shade', { tint: 1 }), a(4, 'player', 'shade', { tint: 2 })], 1, l);
    expect(g.map((m) => [m.name, m.color])).toEqual([1, 2, 3].map((t) => [`Konto ${'abc'[t - 1]}`, tintOf('shade', t)!.badge])); expect(memberFor(l, { defId: 'shade', tint: 0, name: 'x' }), 'mein eigener Farbsatz gehört keinem anderen').toBeUndefined();
  });
  it('trägt überall dieselbe Farbe: Fenster, Chat und Anzeige fragen dieselbe Stelle', () => { const l = crew([p('a', 'guardian', 0), p('ich', 'shade', 1), p('b', 'arcanist', 2)]); expect(mates(l).map((m) => mateColor(l, m.id))).toEqual([MATE_COLORS[0], MATE_COLORS[1]]); expect(mateColor(l, 'ich')).toBe('var(--gold)'); });
  it('unterscheidet die vier Farben auch bei Farbfehlsichtigkeit', () => {
    const all = [OWN_COLOR, ...MATE_COLORS]; for (const kind of Object.keys(CVD) as (keyof typeof CVD)[]) for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) expect(apart(all[i]!, all[k]!, kind), `${kind}: ${all[i]} und ${all[k]}`).toBeGreaterThan(kind === 'normal' ? 18 : 8.5);
    for (const c of MATE_COLORS) expect(apart(c, '#ff2f14', 'normal'), `${c} und Gefahrenrot`).toBeGreaterThan(17); expect(apart('#9dbdf0', '#cda4f4', 'deutan'), 'das frühere Paar').toBeLessThan(5);
  });
  it('verwendet das Feld wieder und kürzt es', () => { const out = readParty([a(1, 'player', 'guardian'), a(2, 'player', 'shade'), a(3, 'player', 'arcanist')], 1, null); expect(readParty([a(1, 'player', 'guardian'), a(3, 'player', 'arcanist')], 1, null, out)).toBe(out); expect(out).toHaveLength(1); });
  it('findet den nächsten Gefallenen, nicht den Toten', () => { const g = readParty([a(1, 'player', 'guardian'), a(2, 'player', 'shade', { downed: true, dead: true }), a(9, 'player', 'arcanist', { downed: true })], 1, null); expect(nearestFallen(g, 0, 0)?.glyph).toBe('arcanist'); expect(nearestFallen(g, 0, 0, 3)).toBeNull(); });
  it('zählt Namen auf', () => { expect(names(['Nyx'])).toBe('Nyx'); expect(names(['Nyx', 'Elowen', 'Morwen'])).toBe('Nyx, Elowen und Morwen'); });
  it('behält die Farben der Gruppe, auch wenn einer noch nicht in der Welt steht', () => {
    const l = crew([p('ich', 'guardian', 0), p('a', 'shade', 1, { inRun: false }), p('b', 'arcanist', 2)]), g = readParty([a(1, 'player', 'guardian'), a(3, 'player', 'arcanist')], 1, l);
    expect(g).toHaveLength(1); expect(g[0]!.color).toBe(MATE_COLORS[1]); expect(awayMates(l, g).map((x) => x.id)).toEqual(['a']); expect(awayMates(null, [])).toEqual([]);
  });
  it('sieht nach dem Tod, wen auch die Kamera zeigt', () => {
    const own = a(1, 'player', 'guardian', { dead: true }), list = [a(5, 'enemy', 'lost'), own, a(2, 'player', 'shade', { dead: true }), a(4, 'player', 'soulcaller'), a(3, 'player', 'arcanist')], same = () => expect(watchedActor(list, 1)).toBe(viewActor({ localId: 1, state: { actors: list } } as unknown as GameSession));
    same(); expect(watchedActor(list, 1)?.id).toBe(4); expect(watchedActor(list, 1, 3)?.id).toBe(3); expect(watchedActor(list, 1, 2)?.id).toBe(4); own.dead = false; same(); expect(watchedActor(list, 1, 3)?.id).toBe(1); own.dead = true; for (const x of list) x.dead = true; same();
  });
  it('Kamera folgt der Wahl der Oberfläche und fällt von selbst zurück', () => {
    const own = a(1, 'player', 'guardian', { dead: true }), list = [own, a(2, 'player', 'shade'), a(3, 'player', 'arcanist')], view = () => viewActor({ localId: 1, state: { actors: list } } as unknown as GameSession)?.id;
    try { for (const pick of [null, 3, 2, 99]) { watchActor(pick); expect(view()).toBe(watchedActor(list, 1, pick)?.id); } watchActor(3); expect(view()).toBe(3); list[2]!.dead = true; expect(view()).toBe(2); own.dead = false; expect(view()).toBe(1); } finally { watchActor(null); }
  });
  it('misst die Restzeit ab dem beobachteten Abbruch', () => {
    const c = new AbsenceClock(), gone = crew([p('a', 'shade', 1, { online: false })]), back = crew([p('a', 'shade', 1)]); expect(SOCIAL.partyGrace).toBe(180); c.watch(back, 5); c.watch(gone, 10); c.watch(gone, 40);
    expect(c.left('a', 40)).toBe(150); expect(c.left('b', 40)).toBe(0); expect(c.left('a', 400)).toBe(0);
    c.watch(back, 50); expect(c.left('a', 50)).toBe(0); c.watch(gone, 60); expect(c.left('a', 60)).toBe(180); c.watch({ ...gone, id: 'B' }, 100); expect(c.left('a', 100), 'andere Gruppe').toBe(0);
  });
  it('verspricht keine Zeit, wenn der Abbruch nicht miterlebt wurde', () => {
    const c = new AbsenceClock(), gone = crew([p('a', 'shade', 1, { online: false })]), back = crew([p('a', 'shade', 1)]), left = (t: number) => c.left('a', t);
    c.watch(gone, 10); c.watch(gone, 20); expect(left(20)).toBe(0); c.watch(back, 30); c.watch(gone, 40); expect(left(50)).toBe(170);
    c.watch(gone, 60, true); c.watch(gone, 90); expect(left(90)).toBe(130); // seine Uhr lief schon vor unserer eigenen Lücke
    c.watch(back, 100); c.watch(back, 110, true); c.watch(gone, 160); expect(left(160)).toBe(0); // er ging, während wir selbst fort waren
  });
  it('nennt Restzeiten grob', () => { expect(roughly(171)).toBe('3\u00a0min'); expect(roughly(88)).toBe('90\u00a0s'); expect(roughly(3)).toBe('10\u00a0s'); });
});
