import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import { SOLID } from '../src/contracts/ids';
import { aimAhead, autoAim, dragAim, keepsLock, nearestToPoint, pickTarget, sightClear, tapTarget, woundedAlly, type TargetQuery } from '../src/input/targeting';
import { TargetTracker } from '../src/input/tracker';
import { touchLayout, TOUCH_IDS, roomTowards } from '../src/input/touch/layout';
import { PadReader, GAMEPAD_HELP } from '../src/input/gamepad';
import { fallenInReach, waitsForPeace } from '../src/input/touch/action';
import { readParty } from '../src/ui/core/party';
import { deadzone, toWorld, type Deck } from '../src/input/deck';
import { BTN } from '../src/contracts/sim';

const actor = (id: number, x: number, z: number, o: Partial<Actor> = {}): Actor => ({ id, x, z, facing: 0, radius: 0.45, team: 'foes', kind: 'enemy', hp: 100, stats: { maxHp: 100 }, statuses: [], elite: [], boss: null, dead: false, downed: false, ...o }) as unknown as Actor;
const hero = (o: Partial<Actor> = {}) => actor(1, 20, 20, { team: 'heroes', kind: 'player', ...o });
const open = (w = 40, h = 40) => ({ w, h, solid: new Uint8Array(w * h), fill: new Uint8Array(w * h) });
const q = (foes: Actor[], o: Partial<TargetQuery> = {}): TargetQuery => ({ actors: [hero(), ...foes], me: hero(), mode: 'smart', map: open(), dirX: 0, dirZ: 0, current: 0, ...o });
const wall = (fill: number) => { const m = open(); for (let x = 0; x < 40; x++) { m.solid[25 * 40 + x] = 1; m.fill[25 * 40 + x] = fill; } return m; };

describe('Zielwahl', () => {
  it('nächstes, schwächstes, Blickrichtung, manuell', () => {
    const near = actor(2, 20, 17), weak = actor(3, 26, 20, { hp: 10 }), front = actor(4, 20, 29); const l = [near, weak, front];
    expect(pickTarget(q(l, { mode: 'nearest' }))?.id).toBe(2); expect(pickTarget(q(l, { mode: 'weakest' }))?.id).toBe(3); expect(pickTarget(q(l, { mode: 'facing' }))?.id).toBe(4); expect(pickTarget(q(l, { mode: 'manual' }))).toBeNull();
  });
  it('schlau: Laufrichtung, Elite und angeschlagene Gegner zählen', () => {
    expect(pickTarget(q([actor(2, 20, 25), actor(3, 20, 15)], { dirX: 0, dirZ: -1 }))?.id).toBe(3);
    expect(pickTarget(q([actor(2, 24, 20), actor(3, 16, 20.0, { elite: ['swift'] })]))?.id).toBe(3); expect(pickTarget(q([actor(2, 24, 20), actor(3, 16, 20, { hp: 15 })]))?.id).toBe(3);
  });
  it('überspringt Tote, Unsichtbare, Verbündete und Fernes; Bosse gelten weiter', () => {
    expect(pickTarget(q([actor(2, 21, 20, { dead: true }), actor(3, 21, 21, { statuses: [{ id: 'invisible' }] as Actor['statuses'] }), actor(4, 22, 20, { team: 'heroes' }), actor(5, 20, 37)]))).toBeNull();
    expect(pickTarget(q([actor(5, 20, 38, { boss: { id: 'hollow_stag', phase: 1, phases: 3, transition: 0 } })]))?.id).toBe(5);
  });
  it('flackert bei fast gleichem Abstand nicht', () => {
    let current = 2, changes = 0; for (let i = 0; i < 60; i++) { const w = Math.sin(i) * 0.6, id = pickTarget(q([actor(2, 25 + w, 20), actor(3, 15 + w, 20)], { current, mode: 'nearest' }))!.id; if (id !== current) { changes++; current = id; } } expect(changes).toBe(0);
  });
  it('Sichtlinie: Mauern verdecken, Wasser nicht', () => {
    expect(sightClear(wall(SOLID.wall), [], 20, 20, 20, 30)).toBe(false); expect(sightClear(wall(SOLID.water), [], 20, 20, 20, 30)).toBe(true);
    expect(pickTarget(q([actor(2, 20, 30), actor(3, 20, 8)], { map: wall(SOLID.wall) }))?.id).toBe(3); expect(pickTarget(q([actor(2, 20, 30)], { map: wall(SOLID.wall) }))).toBeNull();
    expect(sightClear(open(), [{ id: 1, x: 20, z: 25, rot: 0, len: 6, closed: true, look: 'veil' }], 20, 20, 20, 30)).toBe(false);
  });
  it('Mauszeiger nimmt den nächsten Gegner im Umkreis', () => { const l = [actor(2, 10, 10), actor(3, 12.5, 10)]; expect(nearestToPoint(l, 'heroes', 11.9, 10)?.id).toBe(3); expect(nearestToPoint(l, 'heroes', 20, 10)).toBeNull(); });
  it('Zielpunkte: voraus, Reichweite, Heilung, gezogen', () => {
    expect(aimAhead(hero(), 1, 0)).toEqual({ x: 26, z: 20, targetId: 0 });
    const me = hero({ hp: 90 }), ally = actor(8, 23, 20, { team: 'heroes', kind: 'companion', hp: 30 }), far = actor(2, 20, 32), close = actor(3, 23, 20), base = q([ally, far, close]); base.actors = [me, ally, far, close]; base.me = me;
    expect(autoAim({ range: 8, aim: 'target', tags: ['heal'] }, me, far, false, base).targetId).toBe(8); expect(autoAim({ range: 4, aim: 'direction', tags: [] }, me, far, false, base).targetId).toBe(3); expect(autoAim({ range: 4, aim: 'direction', tags: [] }, me, far, true, base).targetId).toBe(2);
    expect(dragAim({ range: 10, aim: 'point', tags: [] }, me, 1, 0, 1, base)).toEqual({ x: 30, z: 20, targetId: 0 }); expect(dragAim({ range: 10, aim: 'point', tags: [] }, me, 1, 0, 0, base).x).toBeCloseTo(21.2); expect(dragAim({ range: 14, aim: 'target', tags: [] }, me, 0, 1, 0.5, base).targetId).toBe(2);
  });
});

describe('Gruppe bis vier', () => {
  const mate = (id: number, x: number, z: number, o: Partial<Actor> = {}) => actor(id, x, z, { team: 'heroes', kind: 'player', scale: 1, ...o });
  it('Heilung sucht den Verletztesten von allen, unabhängig von der Reihenfolge', () => {
    const me = mate(1, 20, 20, { hp: 80 }), a = mate(2, 22, 20, { hp: 50 }), b = mate(3, 18, 20, { hp: 49 }), c = mate(4, 20, 24, { hp: 70 }), down = mate(5, 21, 20, { hp: 0, downed: true }), soul = mate(6, 20, 21, { hp: 1, kind: 'summon' }), far = mate(7, 20, 39, { hp: 5 });
    for (const l of [[me, a, b, c, down, soul, far], [far, soul, down, c, b, a, me]]) expect(woundedAlly(l, me, 10).id).toBe(3);
    expect(woundedAlly([me, mate(2, 21, 20, { hp: 79 })], me, 10).id).toBe(1);
  });
  it('Heilung geht nicht an Mitspieler ohne Verbindung, auch nicht zu zweit und nicht unter dem Daumen', () => {
    const me = mate(1, 20, 20, { hp: 80 }), gone = mate(2, 22, 20, { hp: 10, away: true }), hurt = mate(3, 18, 20, { hp: 60 }), heal = { range: 10, aim: 'target' as const, tags: ['heal'] };
    expect(woundedAlly([me, gone, hurt], me, 10).id).toBe(3); expect(woundedAlly([me, gone], me, 10).id).toBe(1); expect(woundedAlly([me, { ...gone, away: false } as Actor, hurt], me, 10).id).toBe(2);
    expect(dragAim(heal, me, 1, 0, 1, q([], { actors: [me, gone, hurt], me })).targetId).toBe(1); expect(dragAim(heal, me, -1, 0, 1, q([], { actors: [me, gone, hurt], me })).targetId).toBe(3);
  });
  it('Antippen meint nie einen Verbündeten', () => {
    const me = mate(1, 0, 0), foe = actor(9, 100, 100, { scale: 1 }), friend = mate(2, 110, 100), at = (a: Actor) => ({ x: a.x, y: a.z, visible: true }), l = [me, friend, foe];
    expect(tapTarget(l, me, 112, 100, at)?.id).toBe(9); expect(tapTarget([me, friend], me, 112, 100, at)).toBeUndefined(); expect(tapTarget(l, me, 300, 300, at)).toBeNull(); expect(tapTarget([me, actor(9, 100, 100, { scale: 1, statuses: [{ id: 'invisible' }] as Actor['statuses'] })], me, 100, 100, at)).toBeNull();
  });
  it('Aufrichten gilt dem nächsten Gefallenen und springt unter dem Daumen nicht um', () => {
    const me = mate(1, 20, 20), a = mate(2, 21.5, 20, { downed: true }), b = mate(3, 18.9, 20, { downed: true }), c = mate(4, 25, 20, { downed: true }), party = readParty([me, a, b, c], 1, null), id = (last = 0, held = false) => fallenInReach(party, me, last, held)?.actor.id;
    expect(id()).toBe(3); expect(id(2)).toBe(3); expect(id(2, true)).toBe(2); b.x = 18.7; expect(id(2)).toBe(2); a.downed = false; expect(id(2, true)).toBe(3); b.dead = true; expect(id(3, true)).toBeUndefined();
  });
  it('Truhen und Rohstoffe warten auf das Ende des Kampfes im selben Raum', () => {
    const rooms = [{ id: 3, x: 20, z: 20, r: 8 }] as unknown as Parameters<typeof waitsForPeace>[2], i = (o: object = {}) => ({ kind: 'resource', roomId: 3, progress: 0, data: {}, ...o }) as Parameters<typeof waitsForPeace>[0], foe = actor(9, 24, 20);
    expect(waitsForPeace(i(), [foe], rooms)).toBe(true); expect(waitsForPeace(i(), [actor(9, 40, 20)], rooms)).toBe(false); expect(waitsForPeace(i({ kind: 'lever' }), [foe], rooms)).toBe(false); expect(waitsForPeace(i({ kind: 'campfire', data: { hub: true } }), [foe], rooms)).toBe(false); foe.dead = true; expect(waitsForPeace(i(), [foe], rooms)).toBe(false);
  });
});

describe('Festgelegtes Ziel', () => {
  it('hält über andere Gegner hinweg und endet mit dem Tod', () => {
    const t = new TargetTracker(), a = actor(2, 22, 20), b = actor(3, 20, 26); t.update(q([a, b]), 0); expect(t.id).toBe(2);
    t.set(3); t.update(q([a, b]), 10); expect(t.id).toBe(3); b.dead = true; t.update(q([a, b]), 20); expect(t.id).toBe(2); expect(t.lockedId).toBe(0);
    expect(keepsLock(actor(3, 20, 45), hero())).toBe(false);
  });
  it('Taste schaltet durch und löst am Ende, langes Halten löst sofort', () => {
    const t = new TargetTracker(), foes = [actor(2, 22, 20), actor(3, 20, 26)], press = (at: number, len = 40) => { t.key(true, at); t.update(q(foes), at); t.key(false, at + len); t.update(q(foes), at + len); };
    press(100); expect(t.lockedId).toBe(2); press(500); expect(t.lockedId).toBe(3); press(900); expect(t.lockedId).toBe(0); press(1300); expect(t.lockedId).toBe(2); t.key(true, 9000); t.update(q(foes), 9000); t.update(q(foes), 9500); expect(t.lockedId).toBe(0);
  });
});

describe('Touch-Anordnung', () => {
  const SIZES: [string, number, number][] = [['iPhone quer', 844, 390], ['Pro Max quer', 932, 430], ['SE quer', 667, 375], ['iPhone hoch', 390, 844], ['SE hoch', 375, 667], ['Tablet', 1024, 768], ['Tablet hoch', 768, 1024]];
  const SAFE = [{ l: 0, r: 0, t: 0, b: 0 }, { l: 47, r: 47, t: 0, b: 21 }];
  for (const [name, w, h] of SIZES) for (const safe of SAFE) for (const mirrored of [false, true]) for (const scale of [0.7, 1, 1.5]) it(`${name} ${safe.l ? 'mit' : 'ohne'} Rand${mirrored ? ' gespiegelt' : ''} ×${scale}`, () => {
    const s = h > w && safe.l ? { l: 0, r: 0, t: 47, b: 28 } : safe, l = touchLayout({ w, h, safe: s, scale, offsetX: 0, offsetY: 0, mirrored }), b = TOUCH_IDS.map((id) => ({ id, ...l.buttons[id] }));
    for (const x of b) { expect(x.x - x.r, x.id).toBeGreaterThanOrEqual(s.l + 2); expect(x.x + x.r, x.id).toBeLessThanOrEqual(w - s.r - 2); expect(x.y + x.r, x.id).toBeLessThanOrEqual(h - s.b - 2); expect(x.y - x.r, x.id).toBeGreaterThanOrEqual(s.t + 30); if (scale >= 1) expect(x.r * 2 + 12, x.id).toBeGreaterThanOrEqual(44); }
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) expect(Math.hypot(b[i]!.x - b[j]!.x, b[i]!.y - b[j]!.y) - b[i]!.r - b[j]!.r, `${b[i]!.id}/${b[j]!.id}`).toBeGreaterThan(2);
    for (const x of b) expect(Math.hypot(x.x - l.stick.x, x.y - l.stick.y) - x.r - l.stick.r, 'Joystick/' + x.id).toBeGreaterThan(4);
    expect(l.stick.x - l.stick.r).toBeGreaterThanOrEqual(s.l); expect(l.stick.x + l.stick.r).toBeLessThanOrEqual(w - s.r); expect(l.pill.w).toBeGreaterThanOrEqual(150);
  });
  it('Weg bis zum Rand', () => { expect(roomTowards(100, 50, 1, 0, 200, 100, 0)).toBe(100); expect(roomTowards(100, 50, 0, -1, 200, 100, 0)).toBe(50); });
});

describe('Gamepad', () => {
  const deck = () => { const log: string[] = []; const d = { enabled: true, settings: null, used: () => {}, button: (b: number, _s: string, on: boolean) => log.push(`${b}${on ? '+' : '-'}`), menu: (a: string) => log.push(a), lock: (v: boolean) => log.push('lock' + v), ping: () => log.push('ping') }; return { d: d as unknown as Deck & { enabled: boolean }, log }; };
  const pad = (down: number[], axes = [0, 0, 0, 0]) => ({ axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })) });
  it('LB schaltet auf Fähigkeiten um; Loslassen gilt der ursprünglichen Aktion', () => {
    const { d, log } = deck(), r = new PadReader(d); r.read(pad([4])); r.read(pad([4, 2])); r.read(pad([2])); r.read(pad([])); r.read(pad([2])); expect(log).toEqual([`${BTN.a1}+`, `${BTN.a1}-`, `${BTN.attack}+`]);
  });
  it('aus dem Menü gehaltene Knöpfe bleiben bis zum Loslassen stumm', () => {
    const { d, log } = deck(), r = new PadReader(d); d.enabled = false; r.read(pad([1])); d.enabled = true; r.read(pad([1])); r.read(pad([1])); expect(log).toEqual([]); r.read(pad([])); r.read(pad([1])); expect(log).toEqual([`${BTN.interact}+`]);
    r.mute(); r.read(pad([1])); r.read(pad([])); r.read(pad([9])); expect(log).toEqual([`${BTN.interact}+`, 'menu']);
    const fresh = deck(), r2 = new PadReader(fresh.d); r2.mute(pad([1])); r2.read(pad([1])); expect(fresh.log).toEqual([]);
  });
  it('Sticks: Totzone, Zielen; LB macht aus dem rechten Stick nur den Zoom, nie eine Drehung', () => {
    const { d } = deck(), r = new PadReader(d); r.read(pad([], [0.1, 0.05, 0, 0])); expect(r.move.len).toBe(0); r.read(pad([], [0, -1, 1, 0])); expect(r.move.y).toBeCloseTo(1); expect(r.aim.x).toBeCloseTo(1); r.read(pad([4], [0, 0, 1, 0])); expect(r.aim.len).toBe(0); expect(r.zoom).toBe(0); r.read(pad([4], [0, 0, 0.1, -1])); expect(r.zoom).toBeCloseTo(1, 1); r.read(pad([], [0, 0, 0, -1])); expect(r.zoom).toBe(0);
    expect(GAMEPAD_HELP.length).toBeGreaterThan(12); expect(GAMEPAD_HELP.some((g) => /dreh/i.test(g.text))).toBe(false);
  });
  it('Kameraraum → Welt: vorwärts ist die Blickrichtung der Kamera', () => { const y = 0.7, f = toWorld(0, 1, y), r = toWorld(1, 0, y); expect(f.x).toBeCloseTo(Math.sin(y)); expect(f.z).toBeCloseTo(Math.cos(y)); expect(r.x).toBeCloseTo(-Math.cos(y)); expect(r.z).toBeCloseTo(Math.sin(y)); expect(deadzone(2, 0).len).toBe(1); });
});
