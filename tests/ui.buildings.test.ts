import { describe, expect, it } from 'vitest';
import { hero, item } from './meta.helpers';
import { EXPEDITION_REGIONS, RARITIES } from '../src/contracts/ids';
import type { SynergyDef } from '../src/contracts/defs';
import { exchangeYield } from '../src/meta/actions';
import { DIFFICULTY } from '../src/sim/world/director';
import { box, crossings, hatchLines, oval, smooth } from '../src/ui/panels/buildings/engrave';
import { constellation, leanAmount, links } from '../src/ui/panels/buildings/altar';
import { asPage, bestiary, collectLore, loreGroups, synergyCues, visions } from '../src/ui/panels/buildings/library';
import { difficultyNotes, judge, startRegion, twoLines } from '../src/ui/panels/buildings/travel';
import { legPoints, realmSvg, ROUTE, TALL, WIDE } from '../src/ui/panels/buildings/realm';
import { chainLength, finisher, lessons } from '../src/ui/panels/buildings/lessons';
import { INK } from '../src/ui/icons/engraving';
import { nightInk, vignetteSvg } from '../src/ui/panels/buildings/vignettes';
import { Classes } from '../src/sim/registry';
import { fitStep, fromTo, precious, someOf, toggleRarity } from '../src/ui/panels/buildings/goods';
import { fellows, travelText } from '../src/ui/panels/buildings/partner';
import type { Ui } from '../src/ui/core/ctx';

describe('Stichel', () => {
  it('hält jede Schraffurlinie innerhalb der Form', () => {
    const pts = [...hatchLines(oval(0, 0, 50, 30), { a: 37, s: 4 }).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1]!, +m[2]!]);
    expect(pts.length).toBeGreaterThan(40); for (const [x, y] of pts) expect((x! / 52) ** 2 + (y! / 32) ** 2).toBeLessThanOrEqual(1);
  });
  it('findet Schnittpunkte paarweise', () => { expect(crossings(box(0, 0, 10, 10), 5)).toEqual([0, 10]); expect(crossings(box(0, 0, 10, 10), 15)).toEqual([]); });
  it('führt Kurven durch ihre Stützpunkte', () => { const p = smooth([[0, 0], [10, 5], [20, 0]]); expect(p[0]).toEqual([0, 0]); expect(p).toContainEqual([10, 5]); expect(p.at(-1)).toEqual([20, 0]); });
});

describe('Reisekarte', () => {
  it('zeichnet offene Gebiete und lässt verschlossene weiß', () => {
    for (const l of [WIDE, TALL]) { const few = realmSvg(l, { open: ['woods'], beaten: [], target: 'woods' }), all = realmSvg(l, { open: EXPEDITION_REGIONS, beaten: [], target: 'citadel' }); expect(all.length).toBeGreaterThan(few.length * 1.5); expect(few + all).not.toMatch(/NaN|undefined/); expect(few.match(/class="march/g)).toHaveLength(1); expect(all.match(/class="march/g)).toHaveLength(5); }
  });
  it('hält Orte und Wege im Blatt', () => { for (const l of [WIDE, TALL]) for (const r of ROUTE) { const p = l.places[r]; expect(p.x).toBeGreaterThan(0); expect(p.y).toBeLessThan(l.h - 40); for (const [x, y] of legPoints(l, r)) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(l.w); expect(y).toBeLessThan(l.h); } } });
  it('schätzt Gefahr und Schwierigkeit ein', () => {
    expect([judge(10, 5), judge(6, 6), judge(3, 6), judge(1, 12)].map((x) => x.tone)).toEqual(['easy', 'fair', 'hard', 'deadly']);
    expect(difficultyNotes(DIFFICULTY.veteran)).toEqual(['+50 % Leben', '+35 % Schaden', '+50 % Beute']); expect(difficultyNotes(DIFFICULTY.wanderer)).toHaveLength(1);
    expect(twoLines('Die Ruinen von Valtheris')).toEqual(['Die Ruinen', 'von Valtheris']); expect(twoLines('Die Aschelande')).toHaveLength(1);
  });
  it('zeichnet jedes Gebiet auch für dunkle Tafeln', () => { for (const r of ROUTE) { const s = vignetteSvg(r, true); expect(s).not.toContain(INK); expect(s).not.toMatch(/NaN|undefined/); } expect(nightInk('fill="#44e6cf"')).toContain('#44e6cf'); expect(nightInk('#c4b48b55')).toMatch(/^#[0-9a-f]{6}55$/); });
  it('schlägt das erste unbezwungene Gebiet vor', () => { const { p } = hero(); expect(startRegion(p)).toBe('woods'); p.story.unlockedRegions.push('valtheris'); p.story.bosses.hollow_stag = 'wanderer'; expect(startRegion(p)).toBe('valtheris'); p.story.bosses.fallen_guardian = 'wanderer'; expect(startRegion(p)).toBe('valtheris'); });
});

describe('Heiligtum', () => {
  it('verteilt beliebig viele Lichter ohne Überschneidung', () => { for (const n of [0, 1, 5, 10, 16]) { const { outer } = constellation(n, 3); expect(outer).toHaveLength(n); outer.forEach((a, i) => outer.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(9))); } expect(links(1, 2)).toEqual({ ring: [], vow: [[0, 1]] }); });
  it('nimmt beim Tausch nur, was Ertrag bringt', () => { const { p } = hero({ rich: true }); for (const n of [1, 17, 100, 999, 12480]) { const y = exchangeYield(p, 'gold', 'essence', n), lean = leanAmount(p, 'gold', 'essence', n); expect(exchangeYield(p, 'gold', 'essence', lean)).toBe(y); if (y) expect(exchangeYield(p, 'gold', 'essence', lean - 1)).toBeLessThan(y); } });
});

describe('Archiv', () => {
  it('erkennt Aufzeichnungen in verschiedenen Formen', () => {
    const found = collectLore({ '../data/lore.ts': { LORE: [{ id: 'a', title: 'A', text: 'Eins\nund\n\nZwei', region: 'woods' }, { id: 'leer', title: 'x' }] }, '../data/story/x.ts': { REGION_TEXT: { woods: { text: 'kein Fund' } }, LORE_PAGES: { b: { name: 'B', pages: ['Drei'], regionId: 'citadel' } } }, '../data/lore/reg.ts': { Pages: { all: () => [{ id: 'c', text: 'Vier' }] } } });
    expect(found.map((x) => x.id)).toEqual(['a', 'b', 'c']); expect(found[0]).toMatchObject({ text: ['Eins\nund', 'Zwei'], region: 'woods' }); expect(found[1]).toMatchObject({ title: 'B', region: 'citadel' }); expect(asPage(null)).toBeNull();
  });
  it('zeigt gesehene Visionen entlang des Gesprächs', () => { const { p } = hero(), m = { x: { VISIONS: [{ id: 'v1', title: 'Vision: A', start: 'a', steps: { a: { text: 'Eins', options: [['Weiter', 'b'], ['Weg', 'close']] }, b: { text: 'Zwei', options: [['Ende']] } } }, { id: 'v2', start: 'a', steps: {} }] }, y: {} }; expect(visions(p, m)).toEqual([]); p.story.flags.v1 = 1; expect(visions(p, m)).toMatchObject([{ id: 'v1', text: ['Eins', 'Zwei'] }]);
    p.story.flags.story_ending_sunrise = 1; expect(visions(p, { e: { ENDING: { id: 'story_ending_sunrise', title: 'Das Ende', start: 'a', steps: { a: { text: 'Licht.' } } } }, ...m }).map((v) => v.id)).toEqual(['v1', 'story_ending_sunrise']); });
  it('zählt Funde je Region und übergeht Kennungen alter Spielstände', () => { const { p } = hero(); p.story.lore = ['a', 'fremd']; const g = loreGroups(p, [asPage({ id: 'a', text: 'x', region: 'woods' })!, asPage({ id: 'b', text: 'y', region: 'woods' })!]); expect(g.map((x) => [x.region, x.found.length, x.total])).toEqual([['woods', 1, 2]]); });
  it('übersetzt Synergien in Vorbereitung und Auslöser', () => { const s = { id: 'x', setup: { status: ['freeze'], zoneTag: 'pull' }, trigger: { heavy: true, tags: ['heavy', 'unbekannt_neu'] } } as unknown as SynergyDef, q = synergyCues(s); expect(q.setup).toHaveLength(2); expect(q.trigger.map((c) => c.word)).toEqual(['Schwerer Treffer', 'Unbekannt neu']); });
  it('verschweigt Bosse bis zu ihrem Fall', () => { const { p } = hero(), stag = () => bestiary(p).find((b) => b.def.id === 'hollow_stag')!; expect(stag().known).toBe(false); p.story.bosses.hollow_stag = 'wanderer'; expect(stag().known).toBe(true); expect(bestiary(p).some((b) => b.def.family === 'dummy')).toBe(false); });
});

describe('Schmiede, Händler, Training', () => {
  it('wählt Seltenheiten an und ab, nie Gesperrtes', () => { const a = item({ rarity: 'rare' }), b = item({ rarity: 'rare' }), l = { ...item({ rarity: 'rare' }), locked: true }, on = toggleRarity(new Set(), [a, b, l], 'rare'); expect([...on].sort()).toEqual([a.uid, b.uid].sort()); expect(toggleRarity(on, [a, b, l], 'rare').size).toBe(0); expect(toggleRarity(new Set([a.uid]), [a, b, l], 'rare').size).toBe(2); });
  it('fragt ab Episch nach', () => { expect(precious(RARITIES.map((rarity) => item({ rarity }))).map((i) => i.rarity)).toEqual(['epic', 'legendary', 'mythic']); });
  it('schützt auch hoch verstärkte Stücke', () => { expect(precious([{ ...item({ rarity: 'rare' }), upgrade: 8 }, { ...item({ rarity: 'rare' }), upgrade: 1 }])).toHaveLength(1); });
  it('kürzt Aufzählungen mit erkennbarem Ende', () => { expect(someOf(['A', 'B', 'C'], 2)).toBe('A, B, C'); expect(someOf(['A', 'B', 'C', 'D'], 2)).toBe('A, B und 2 weitere'); });
  it('wählt die kleinste Stufe, die passt', () => { const seen: number[] = []; expect(fitStep(4, (n) => { seen.push(n); return n >= 2; })).toBe(2); expect(seen).toEqual([0, 1, 2]); expect(fitStep(4, () => false)).toBe(4); });
  it('führt die Gruppe in fester Reihenfolge und nennt sie beim Namen', () => {
    const at = (...members: object[]) => fellows({ social: { party: { id: 'A', you: 'ich', members } } } as unknown as Parameters<typeof fellows>[0]), seat = (id: string, classId: string, slot: number, o: object = {}) => ({ id, name: id, hero: { name: `Held ${id}`, classId, level: 5 }, slot, tint: 0, online: true, inRun: false, ...o });
    const four = at(seat('ich', 'guardian', 0), seat('Morwen', 'shade', 3, { tint: 1 }), seat('Nyx', 'shade', 1), seat('Elowen', 'arcanist', 2, { online: false }));
    expect(four.map((f) => f.name)).toEqual(['Nyx', 'Elowen', 'Morwen']); expect(new Set(four.map((f) => f.color)).size, 'auch bei gleicher Klasse').toBe(3); expect(fellows({ social: { party: null } } as unknown as Parameters<typeof fellows>[0])).toEqual([]);
    expect(travelText(four)).toBe('Nyx und Morwen werden gefragt, ob sie mitkommen. Elowen ist gerade getrennt.'); expect(travelText(four.slice(0, 1))).toBe('Nyx bekommt die Frage, ob es gemeinsam losgeht.'); expect(travelText([])).toBe(''); expect(travelText(four.map((f) => ({ ...f, connected: false })))).toBe('Nyx, Elowen und Morwen sind gerade getrennt.');
    expect(travelText(at(seat('ich', 'guardian', 0), seat('Nyx', 'shade', 1), seat('Elowen', 'arcanist', 2, { inRun: true })))).toBe('Nyx bekommt die Frage, ob es gemeinsam losgeht. Elowen ist schon unterwegs.'); expect(travelText(at(seat('Nyx', 'shade', 1, { inRun: true, online: false })))).toBe('Nyx ist gerade getrennt.');
    expect(at(seat('ich', 'guardian', 0), { ...seat('Neu', 'shade', 1), hero: null })[0]).toMatchObject({ classId: null, level: 0 });
  });
  it('lehrt nur, was die Simulation hält', () => {
    const s = structuredClone(hero().p.settings); s.touch.attackHold = 'repeat'; const by = (id: string, others = 0) => lessons('guardian', 'hammer', 'touch', s, others).find((l) => l.id === id)!; expect(by('heavy').how).toBe('Vom Angriff wegstreichen'); expect(by('parry').text).not.toMatch(/Rote Flächen/); expect(by('dodge').text).toMatch(/halb so lang/);
    expect(by('syn').how).toBe('Zu zweit'); expect(by('syn', 2).how).toBe('Gemeinsam');
  });
  it('macht kleine Zuwächse sichtbar', () => { const [a, b] = fromTo('power', 14.02, 14.4); expect(a).not.toBe(b); expect(fromTo('critChance', 0.05, 0.05)[0]).toBe(fromTo('critChance', 0.05, 0.05)[1]); });
  it('erklärt jede Waffe auf jedem Gerät', () => { const s = hero().p.settings; for (const d of ['mouse', 'touch', 'gamepad'] as const) for (const c of Classes.all()) for (const w of c.weapons) for (const l of lessons(c.id, w.type, d, s)) { expect(l.how).toBeTruthy(); expect(l.text).not.toMatch(/undefined|NaN/); } expect(chainLength('gibt_es_nicht')).toBe(0); });
  it('kennt die echten Ketten', () => { expect(chainLength('daggers_l1')).toBe(4); expect(finisher('hammer_l1')).toBeGreaterThan(1.5); expect(finisher('staff_l1')).toBeNull(); expect(lessons('shade', 'daggers', 'touch', hero().p.settings).find((l) => l.id === 'heavy')!.title).toBe('Zwillingsfang'); });
});
