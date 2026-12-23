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
import { BRANCH, legPoints, marchTo, PLACES, realmSvg, ROUTE, TALL, WIDE } from '../src/ui/panels/buildings/realm';
import { chainLength, finisher, lessons } from '../src/ui/panels/buildings/lessons';
import { INK } from '../src/ui/icons/engraving';
import { nightInk, vignetteSvg } from '../src/ui/panels/buildings/vignettes';
import { Classes } from '../src/sim/registry';
import { fitStep, fromTo, precious, someOf, toggleRarity } from '../src/ui/panels/buildings/goods';
import { chooserText, fellows, holder, inCoop, isGuest, onServer, restText, travelText, withOthers } from '../src/ui/panels/buildings/partner';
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
  it('hält Orte und Wege im Blatt', () => { for (const l of [WIDE, TALL]) for (const r of PLACES) { const p = l.places[r]; expect(p.x).toBeGreaterThan(0); expect(p.y).toBeLessThan(l.h - 40); for (const [x, y] of legPoints(l, r)) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(l.w); expect(y).toBeLessThan(l.h); } } });
  it('schätzt Gefahr und Schwierigkeit ein', () => {
    expect([judge(10, 5), judge(6, 6), judge(3, 6), judge(1, 12)].map((x) => x.tone)).toEqual(['easy', 'fair', 'hard', 'deadly']);
    expect(difficultyNotes(DIFFICULTY.veteran)).toEqual(['+50 % Leben', '+35 % Schaden', '+50 % Beute']); expect(difficultyNotes(DIFFICULTY.wanderer)).toHaveLength(1);
    expect(twoLines('Die Ruinen von Valtheris')).toEqual(['Die Ruinen', 'von Valtheris']); expect(twoLines('Die Aschelande')).toHaveLength(1);
  });
  it('führt Nebengebiete als Abzweig: Der Zug zur Frostkrone geht über die Aschelande, nicht über die Zitadelle', () => {
    expect(PLACES).toHaveLength(EXPEDITION_REGIONS.length + 1); expect(ROUTE).not.toContain('frostcrown'); expect(BRANCH.frostcrown).toBe('ashlands'); expect(marchTo('frostcrown')).toEqual(['woods', 'valtheris', 'sanctum', 'ashlands', 'frostcrown']); expect(marchTo('citadel')).toEqual(ROUTE.slice(1));
    for (const l of [WIDE, TALL]) { const leg = legPoints(l, 'frostcrown'), a = l.places.ashlands; expect(Math.hypot(leg[0]![0] - a.x, leg[0]![1] - a.y)).toBeLessThan(85); expect(realmSvg(l, { open: EXPEDITION_REGIONS, beaten: [], target: 'frostcrown' }).match(/class="march/g)).toHaveLength(5); }
  });
  it('setzt Ansichten und Namen so, dass sich nichts überdeckt', () => {
    // halbe Breite und Höhe der Zeichnung
    const size: Record<string, [number, number]> = { hub: [54, 82], woods: [104, 132], valtheris: [100, 122], sanctum: [94, 136], ashlands: [104, 156], citadel: [98, 122], frostcrown: [86, 148] };
    for (const l of [WIDE, TALL]) { const rect = PLACES.map((r) => { const p = l.places[r], [w, h] = size[r]!; return { r, x0: p.x - w! * p.k, x1: p.x + w! * p.k, y0: p.y - h! * p.k, y1: p.y + 8 }; }); rect.forEach((a, i) => rect.slice(i + 1).forEach((b) => { const over = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), high = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); expect(Math.min(over, high), `${a.r} und ${b.r}, ${l.w}`).toBeLessThan(4); }));
      // Namen auf dem kleinsten Telefon, wo sie im Verhältnis am breitesten sind: halbe Breite, Höhe samt Stufe
      const name: Record<string, [number, number]> = { hub: [98, 22], woods: [104, 72], valtheris: [92, 72], sanctum: [107, 72], ashlands: [104, 48], citadel: [95, 72], frostcrown: [112, 52] }, k = l === WIDE ? 1 : 0.87;
      const label = PLACES.map((r) => { const p = l.places[r], [w, h] = name[r]!, y = p.y + (r === 'hub' ? 14 : 26); return { r, x0: p.x - w! * k, x1: p.x + w! * k, y0: y, y1: y + h! * k }; });
      const hit = (a: (typeof label)[number], b: (typeof label)[number]) => Math.min(Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
      label.forEach((a, i) => { for (const b of label.slice(i + 1)) expect(hit(a, b), `Namen ${a.r} und ${b.r}, ${l.w}`).toBeLessThan(3); for (const b of rect) if (b.r !== a.r) expect(hit(a, b), `Name ${a.r} auf ${b.r}, ${l.w}`).toBeLessThan(12); }); }
  });
  it('zeichnet jedes Gebiet auch für dunkle Tafeln', () => { for (const r of PLACES) { const s = vignetteSvg(r, true); expect(s).not.toContain(INK); expect(s).not.toMatch(/NaN|undefined/); } expect(nightInk('fill="#44e6cf"')).toContain('#44e6cf'); expect(nightInk('#c4b48b55')).toMatch(/^#[0-9a-f]{6}55$/); });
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
  it('unterscheidet offenen Raum, Mitspieler und Führung in beiden Welten', () => {
    type At = { session?: string | null; role?: string | null; status?: string; players?: object[]; phase?: string }; const me = { local: true, name: 'Ich', classId: 'guardian' }, nyx = { local: false, name: 'Nyx', classId: 'shade', host: true, connected: true };
    const at = ({ session = 'solo', role = null, status = 'connected', players = [me], phase }: At) => { const ui = { app: { session: session && { role: session, localId: 1, state: { actors: [{ kind: 'player', id: 1 }] } }, lobby: { role, status, players, phase } } } as unknown as Ui; return [inCoop(ui), withOthers(ui), isGuest(ui), onServer(ui)]; };
    expect(at({ role: null, status: 'offline', players: [] })).toEqual([false, false, false, false]);
    // Direktverbindung: allein im offenen Raum bleibt der Begleiter wählbar, mit Gast nicht
    expect(at({ session: 'host', role: 'host', status: 'waiting' })).toEqual([true, false, false, false]); expect(at({ session: 'host', role: 'host', players: [me, nyx] })).toEqual([true, true, false, false]); expect(at({ session: 'client', role: 'client', players: [] })).toEqual([true, true, true, false]); expect(at({ role: 'client', status: 'failed', players: [me] })[0]).toBe(false);
    // Spielserver: jede Sitzung heißt client, geführt wird trotzdem
    expect(at({ session: 'client', role: 'host', phase: 'hub' })).toEqual([true, false, false, true]); expect(at({ session: 'client', role: 'host', players: [me, nyx], phase: 'hub' })).toEqual([true, true, false, true]); expect(at({ session: 'client', role: 'client', players: [me, nyx], phase: 'hub' })).toEqual([true, true, true, true]);
    const says = (players: object[]) => chooserText({ app: { session: null, lobby: { role: 'client', players } } } as unknown as Ui); expect(says([me, nyx])).toBe('Nyx wählt das Ziel.'); expect(says([])).toBe('Die Raumleitung wählt das Ziel.');
  });
  it('führt die Gruppe in fester Reihenfolge und nennt sie beim Namen', () => {
    const seat = (name: string, classId: string, slot: number, connected = true) => ({ name, classId, slot, connected, level: 5, ready: true, host: !slot, local: name === 'Ich' }), body = (id: number, defId: string, name: string) => ({ id, kind: 'player', defId, name, level: 5 });
    const app = (players: object[], actors: object[]) => ({ lobby: { players }, session: { localId: 1, state: { actors } } }) as unknown as Parameters<typeof fellows>[0], own = body(1, 'guardian', 'Ich');
    const four = fellows(app([seat('Ich', 'guardian', 0), seat('Nyx', 'shade', 1), seat('Elowen', 'arcanist', 2, false), seat('Morwen', 'soulcaller', 3)], [own, body(4, 'soulcaller', 'Morwen'), body(3, 'arcanist', 'Elowen'), body(2, 'shade', 'Nyx')]));
    expect(four.map((f) => f.name)).toEqual(['Nyx', 'Elowen', 'Morwen']); expect(new Set(four.map((f) => f.color)).size).toBe(3); expect(holder(four, 'arcanist')?.name).toBe('Elowen'); expect(holder(four, 'guardian')).toBeUndefined();
    expect(travelText(four)).toBe('Nyx und Morwen reisen mit dir. Elowen ist gerade getrennt.'); expect(travelText(four.slice(0, 1))).toBe('Nyx reist mit dir.'); expect(travelText([])).toBe('Dein Partner reist mit dir.'); expect(travelText(four.map((f) => ({ ...f, connected: false })))).toBe('Nyx, Elowen und Morwen sind gerade getrennt.');
    // Wer in der Lobby sitzt, aber noch nicht in der Welt steht, zählt mit
    expect(fellows(app([seat('Ich', 'guardian', 0), seat('Nyx', 'shade', 1)], [own])).map((f) => f.name)).toEqual(['Nyx']); expect(restText(1)).toMatch(/Zu zweit/); expect(restText(3)).toMatch(/Gruppe/);
  });
  it('zählt nur Anwesende zur Reise und behält die Platzfarben', () => {
    const seat = (name: string, classId: string, slot: number, o: object = {}) => ({ name, classId, slot, connected: true, level: 5, ready: true, host: !slot, local: name === 'Ich', ...o }), at = (o: object) => fellows({ lobby: { players: [seat('Ich', 'guardian', 0), seat('Nyx', 'shade', 1), seat('Elowen', 'arcanist', 2, o)] }, session: { localId: 1, state: { actors: [{ id: 1, kind: 'player', defId: 'guardian', name: 'Ich', level: 5 }, { id: 2, kind: 'player', defId: 'shade', name: 'Nyx', level: 5 }] } } } as unknown as Parameters<typeof fellows>[0]);
    expect(travelText(at({ inWorld: false }))).toBe('Nyx reist mit dir. Elowen ist noch nicht am Feuer.'); expect(travelText(at({ inWorld: false }).slice(1))).toBe('Elowen ist noch nicht am Feuer.'); expect(at({ inWorld: false })[1]!.color).toBe('#9dbdf0');
    expect(travelText(at({})), 'ohne Angabe wie bisher').toBe('Nyx und Elowen reisen mit dir.'); expect(travelText(at({ inWorld: false, connected: false }))).toBe('Nyx reist mit dir. Elowen ist gerade getrennt.');
  });
  it('lehrt nur, was die Simulation hält', () => {
    const s = structuredClone(hero().p.settings); s.touch.attackHold = 'repeat'; const by = (id: string, others = 0) => lessons('guardian', 'hammer', 'touch', s, others).find((l) => l.id === id)!; expect(by('heavy').how).toBe('Vom Angriff wegstreichen'); expect(by('parry').text).not.toMatch(/Rote Flächen/); expect(by('dodge').text).toMatch(/halb so lang/);
    expect(by('syn').how).toBe('Zu zweit'); expect(by('syn', 2).how).toBe('Gemeinsam');
  });
  it('macht kleine Zuwächse sichtbar', () => { const [a, b] = fromTo('power', 14.02, 14.4); expect(a).not.toBe(b); expect(fromTo('critChance', 0.05, 0.05)[0]).toBe(fromTo('critChance', 0.05, 0.05)[1]); });
  it('erklärt jede Waffe auf jedem Gerät', () => { const s = hero().p.settings; for (const d of ['mouse', 'touch', 'gamepad'] as const) for (const c of Classes.all()) for (const w of c.weapons) for (const l of lessons(c.id, w.type, d, s)) { expect(l.how).toBeTruthy(); expect(l.text).not.toMatch(/undefined|NaN/); } expect(chainLength('gibt_es_nicht')).toBe(0); });
  it('kennt die echten Ketten', () => { expect(chainLength('daggers_l1')).toBe(4); expect(finisher('hammer_l1')).toBeGreaterThan(1.5); expect(finisher('staff_l1')).toBeNull(); expect(lessons('shade', 'daggers', 'touch', hero().p.settings).find((l) => l.id === 'heavy')!.title).toBe('Zwillingsfang'); });
});
