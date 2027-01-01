import { afterEach, describe, expect, it } from 'vitest';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { LANDS, packCells, readCells } from '../src/data/lands';
import { newProfile } from '../src/meta/profile';
import { updateUnlocks } from '../src/meta/run';
import { checkStory, landFaults } from '../src/pack/sim/story/faults';
import { reachOf } from '../src/pack/sim/story/reach';
import * as registry from '../src/sim/registry';
import { flood, reached, walkMask } from '../src/sim/world/gen/walk';
import { use } from '../src/sim/world/interactables';
import { makeLevel } from '../src/sim/world/maker';
import { SHAPES, clear, enter, handLand, pack, put, region, run, spec, strip, to } from './pack.story.kit';

const print = (m: LevelMap) => JSON.stringify(m, (_k, v: unknown) => (v instanceof Uint8Array ? [...v].join('') : v));
const LOOSE = ['sin', 'cos', 'tan', 'atan', 'atan2', 'exp', 'log', 'pow', 'hypot', 'cbrt'] as const, real = Object.fromEntries(LOOSE.map((k) => [k, Math[k]])) as Record<string, (...a: number[]) => number>;
/** Rechnet Winkel wie ein fremder Browser, jede dritte Zahl eine Stelle daneben */
const foreign = <T>(f: () => T): T => { let n = 0; for (const k of LOOSE) (Math as unknown as Record<string, unknown>)[k] = (...a: number[]) => { const v = real[k]!(...a); return n++ % 3 || !v || Number.isInteger(v) ? v : v * (1 + 2.3e-16); }; try { return f(); } finally { Object.assign(Math, real); } };
const p = pack(); afterEach(() => clear(p));
const rolled = (o: object = {}) => ({ length: 8, sides: 4, seals: 2, camp: true, secret: true, loops: 1, room: 1, kinds: ['treasure', 'shrine'], modules: [], drafts: [], only: false, ...o });

describe('Eigene Gebiete: gezeichnet', () => {
  it('Gelände als Text und zurück', () => { const c = Uint8Array.from({ length: 500 }, (_, i) => (i % 7 < 4 ? 34 : i % 3)); expect([...readCells(packCells(c), 500)]).toEqual([...c]); /* jeder Wert und jede Länge, auch solche mit x als Ziffer */ const all = Uint8Array.from({ length: 128 * 40 }, (_, i) => Math.floor(i / 40)); expect([...readCells(packCells(all), all.length)]).toEqual([...all]); expect(() => readCells('zzz:1', 10)).toThrow(/beschädigt/); expect(() => readCells('1:0', 10)).toThrow(); expect(readCells('0:3', 5)[4]).toBe(34); });
  it('entsteht wie gezeichnet, auf jedem Gerät gleich, und nichts am Spiel ändert sich', () => {
    const woods = print(makeLevel(spec('woods'))); put(p, 'regions', { own: { x_hain: region({ hand: handLand() }) } }); const m = makeLevel(spec('x_hain')); expect(m.regionId).toBe('woods'); expect([m.w, m.h]).toEqual([60, 40]); expect(m.solid[11 * 60 + 8]).toBe(0); expect(m.solid[0]).toBe(1); expect(m.rooms.map((r) => r.name)).toContain('Lichtung'); expect(m.props.some((q) => q.kind === 'rock_large' && q.collide > 0)).toBe(true);
    expect(foreign(() => print(makeLevel(spec('x_hain'))))).toBe(print(m)); expect(print(makeLevel(spec('woods')))).toBe(woods);
  });
  it('Räume hängen zusammen, wie man läuft; Türen zählen mit', () => { put(p, 'regions', { own: { x_hain: region({ hand: handLand() }) } }); const m = makeLevel(spec('x_hain')), by = (n: string) => m.rooms.find((r) => r.name === n)!; expect(by('Anfang').links.sort()).toEqual([1, 3]); expect(by('Ende').links).toEqual([1]); expect(by('Ende').depth).toBe(1); expect(by('Keller').depth).toBe(0.5); });
  it('Unerreichbares wird genannt, die Tür öffnet den Weg', () => {
    const land = handLand(); put(p, 'regions', { own: { x_hain: region({ hand: land }) } }); const q = reachOf(makeLevel(spec('x_hain'))); expect(q.stuck).toBe(false); expect(q.lost).toEqual([]);
    put(p, 'regions', { own: { x_hain: region({ hand: { ...land, doors: [] } }) } }); expect(reachOf(makeLevel(spec('x_hain'))).lost.map((l) => l.name)).toEqual(['Keller']);
    put(p, 'regions', { own: { x_hain: region({ hand: { ...land, start: { x: 2, z: 2, facing: 0 } } }) } }); expect(reachOf(makeLevel(spec('x_hain'))).stuck).toBe(true);
  });
  it('Händler, Ereignis und Rätsel stehen auch auf gezeichneten Karten, sind erreichbar, benutzbar und überall gleich', () => {
    const big = (o: object[]) => { const w = 90, h = 40, cells = new Uint8Array(w * h).fill(34); for (let z = 5; z < 35; z++) for (let x = 5; x < 85; x++) cells[z * w + x] = 0; for (const x of [28, 29, 56, 57]) for (let z = 5; z < 35; z++) if (z < 17 || z > 22) cells[z * w + x] = 34; return { w, h, cells: packCells(cells), start: { x: 8, z: 20, facing: 1.57 }, rooms: [{ id: 0, type: 'start', x: 9, z: 20, r: 3, name: 'Anfang' }, ...o], props: [['tree_dead', 40, 8, 1, 1, 2]], doors: [] }; };
    const rooms = (a: object, b: object, c: object) => big([{ id: 1, x: 18, z: 20, r: 9, name: 'A', ...a }, { id: 2, x: 42, z: 20, r: 11, name: 'B', ...b }, { id: 3, x: 71, z: 20, r: 12, name: 'C', ...c }]);
    for (const base of ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'undercity', 'morningland']) {
      put(p, 'regions', { own: { x_hain: region({ base, hand: rooms({ type: 'merchant' }, { type: 'puzzle' }, { type: 'event' }) }) } });
      for (let seed = 1; seed <= 6; seed++) { const m = makeLevel(spec('x_hain', seed)), at = (id: number) => m.interactables.filter((i) => i.roomId === id), q = reachOf(m); expect(q.lost, `${base} ${seed}`).toEqual([]); expect(at(1).length, `${base} ${seed}: Händler`).toBeGreaterThan(0); expect(at(3).length, `${base} ${seed}: Ereignis`).toBeGreaterThan(0); expect(at(2).filter((i) => i.kind === 'rune_plate').length).toBeGreaterThanOrEqual(4); expect(at(2).some((i) => i.kind === 'chest' && i.data.sealed)).toBe(true); expect(m.props.some((x) => x.kind === 'tree_dead' && x.x === 40 && x.z === 8)).toBe(true); if (seed === 1) expect(foreign(() => print(makeLevel(spec('x_hain', seed))))).toBe(print(m)); }
    }
    /* ein bestimmtes, und es tut, was es soll */ put(p, 'regions', { own: { x_hain: region({ hand: rooms({ type: 'merchant', event: 'faceless_merchant' }, { type: 'treasure' }, { type: 'event', event: 'bone_dice' }) }) } }); for (const seed of [1, 2, 3]) expect(makeLevel(spec('x_hain', seed)).interactables.some((i) => i.data.event === 'bone_dice')).toBe(true);
    const w = enter(p, spec('x_hain')), hero = w.players[0]!; for (const ev of ['faceless_merchant', 'bone_dice']) { const i = w.state.interactables.find((x) => x.data.event === ev)!; expect(i, ev).toBeTruthy(); to(w, i.x, i.z + 1.2); let asked = ''; use(w, i, hero); asked = Object.values((w.mem.dialogs ?? {}) as Record<string, { dialog: { title: string } }>).map((x) => x.dialog.title).join(); expect(asked, ev).not.toBe(''); w.mem.dialogs = {}; }
    /* ein Ereignis eines anderen Gebiets fällt auf */ const says = landFaults(region({ hand: rooms({ type: 'merchant' }, { type: 'puzzle', r: 4 }, { type: 'event', event: 'sea_bottle' }) }) as never).map((f) => f.text).join(); expect(says).toMatch(/klein für ein Rätsel/); expect(says).toMatch(/gibt es in diesem Vorbild nicht/);
  }, 120_000);
  it('Tür führt hinein und zurück; Gegner kommen, der letzte Raum öffnet das Portal', () => {
    put(p, 'regions', { own: { x_hain: region({ hand: handLand() }) } }); const w = enter(p, spec('x_hain')), hero = w.players[0]!; run(w, 1); const door = w.state.interactables.find((i) => i.prompt === 'Hinab')!; expect(door).toBeTruthy(); to(w, door.x, door.z + 1); hero.hp = hero.stats.maxHp;
    use(w, door, hero); expect(hero.z).toBeGreaterThan(26); const back = w.state.interactables.find((i) => i.prompt === 'Hinausgehen')!; use(w, back, hero); expect(hero.z).toBeLessThan(18);
    to(w, 29, 11); let foes = 0; run(w, 3, () => { hero.hp = hero.stats.maxHp; foes = Math.max(foes, w.state.actors.filter((a) => a.team === 'foes').length); }); expect(foes).toBeGreaterThan(0); expect(w.state.actors.filter((a) => a.team === 'foes').every((a) => a.defId === 'lost')).toBe(true); strip(w);
    expect(w.state.interactables.some((i) => i.kind === 'exit_portal')).toBe(true); to(w, 48, 14); const flags: string[] = []; run(w, 1.5, () => { hero.hp = hero.stats.maxHp; for (const e of w.events) if (e.type === 'story') flags.push(e.flag); }); expect(flags).toContain('boss_x_hain');
  });
  it('mit Boss: Arena, Sieg, eigener Merker statt dem des Vorbilds', () => {
    put(p, 'regions', { own: { x_hain: region({ hand: handLand({ boss: true }), boss: 'hollow_stag' }) } }); const m = makeLevel(spec('x_hain')); expect(m.arena).toEqual({ x: 48, z: 12, r: 7 }); const w = enter(p, spec('x_hain')), hero = w.players[0]!; to(w, 48, 14); const flags: string[] = [];
    run(w, 6, () => { hero.hp = hero.stats.maxHp; hero.dead = hero.downed = false; for (const e of w.events) if (e.type === 'story') flags.push(e.flag); }); const boss = w.state.actors.find((a) => a.defId === 'hollow_stag'); expect(boss).toBeTruthy(); w.damage(hero, boss!, { amount: 1e9, element: 'physical' } as never); if (!boss!.dead) boss!.hp = 1, w.damage(hero, boss!, { amount: 1e9, element: 'physical' } as never);
    run(w, 6, () => { hero.hp = hero.stats.maxHp; for (const e of w.events) if (e.type === 'story') flags.push(e.flag); }); expect(flags).toContain('boss_x_hain'); expect(flags).not.toContain('boss_hollow_stag');
  });
  it('Ort zum Ausruhen bleibt ruhig', () => { put(p, 'regions', { own: { x_hain: region({ safe: true, hand: handLand() }) } }); const w = enter(p, spec('x_hain')); to(w, 29, 11); run(w, 4); expect(w.state.actors.filter((a) => a.team === 'foes')).toEqual([]); expect(w.state.interactables.some((i) => i.kind === 'exit_portal')).toBe(true); });
  it('neu gezeichnet, während man darin steht', () => { const land = handLand(); put(p, 'regions', { own: { x_hain: region({ hand: land }) } }); const w = enter(p, spec('x_hain')); run(w, 0.5); const cells = readCells(land.cells, 2400); cells[2 * 60 + 10] = 0; put(p, 'regions', { own: { x_hain: region({ hand: { ...land, cells: packCells(cells) } }) } }, w); expect(w.map.solid[2 * 60 + 10]).toBe(0); run(w, 0.5); });
});

describe('Eigene Gebiete: gewürfelt', () => {
  it('jede Karte ist gültig, hängt zusammen und ist überall gleich', () => {
    for (const [n, base] of (['woods', 'ashlands', 'undercity'] as const).entries()) { put(p, 'regions', { own: { x_wurf: region({ base, boss: 'hollow_stag', rolled: rolled({ length: 5 + n * 3 }) }) } }); for (const seed of [1, 2]) { const m = makeLevel(spec('x_wurf', seed)), start = m.spawn, seen = flood(walkMask(m, 0.45), m.w, start.x, start.z); for (const r of m.rooms) if (r.type !== 'secret') expect(reached(seen, m.w, r.x, r.z, 3), `${base} ${seed}: ${r.name}`).toBe(true); expect(m.rooms.some((r) => r.type === 'boss')).toBe(true); expect(foreign(() => print(makeLevel(spec('x_wurf', seed))))).toBe(print(m)); } }
  }, 120_000);
  it('Startwerte ergeben verschiedene Karten, Regeln wirken', () => { const count = (o: object) => { put(p, 'regions', { own: { x_wurf: region({ rolled: rolled(o) }) } }); return makeLevel(spec('x_wurf', 3)); }; const a = count({}), b = count({ length: 12, sides: 6 }); expect(b.rooms.length).toBeGreaterThan(a.rooms.length); expect(print(makeLevel(spec('x_wurf', 4)))).not.toBe(print(b)); expect(count({ camp: false, secret: false }).rooms.some((r) => r.type === 'camp' || r.type === 'secret')).toBe(false); }, 60_000);
  it('eigener Raum wird verwendet', () => { put(p, 'regions', { own: { x_wurf: region({ rolled: rolled({ only: true, drafts: [{ id: 'x_kreis', name: 'Steinkreis', use: 'combat', r: 10, props: [['statue', 5, -4, 0, 1, 0], ['statue', -4, 5, 0, 1, 0], ['statue', -6, -3, 0, 1, 0]] }] }) }) } }); const m = makeLevel(spec('x_wurf', 5)); expect(m.props.filter((q) => q.kind.startsWith('statue')).length).toBeGreaterThanOrEqual(4); });
});

describe('Verzeichnis, Freischaltung und Rücknahme', () => {
  it('ohne Inhalt bleibt das Spiel, wie es war', () => { const before = [EXPEDITION_REGIONS.join(), registry.Regions.ids().join(), JSON.stringify(registry.Regions.get('woods'))]; put(p, 'regions', { own: { x_hain: region() }, changed: { woods: { name: 'Anders', level: 9 } }, buildings: { smithy: { name: 'Esse' } } }); expect(registry.Regions.get('woods').name).toBe('Anders'); expect(LANDS.size).toBe(1); clear(p); expect([EXPEDITION_REGIONS.join(), registry.Regions.ids().join(), JSON.stringify(registry.Regions.get('woods'))]).toEqual(before); expect(LANDS.size).toBe(0); });
  it('öffnet, sobald die Bedingung gilt', () => { put(p, 'regions', { own: { x_hain: region({ gate: { needs: [{ k: 'boss', boss: 'hollow_stag' }], text: 'Besiegt den Hirsch.' } }) } }); const s = newProfile(), open = () => { updateUnlocks(s, 5); return s.story.unlockedRegions.includes('x_hain' as 'woods'); }; expect(open()).toBe(false); s.story.flags.boss_hollow_stag = 1 as never; expect(open()).toBe(true); });
  it('weist fremde Daten zurück', () => {
    const bad = (o: object, why: RegExp) => expect(() => SHAPES.regions.check({ own: { x_a: region(o) } })).toThrow(why); expect(() => SHAPES.regions.check({ own: { hain: region() } })).toThrow(/Kennung/); expect(() => SHAPES.regions.check(JSON.parse('{"own":{"__proto__":{}}}'))).toThrow();
    bad({ base: 'hub' }, /Vorbild/); bad({ level: NaN }, /Zahl/); bad({ hand: { ...handLand(), props: Array.from({ length: 5000 }, () => ['a', 1, 1, 0, 1, 0]) } }, /höchstens/); bad({ hand: { ...handLand(), cells: 'zzzz' } }, /beschädigt/); bad({ name: 'x'.repeat(100) }, /länger/); bad({ hand: handLand(), rolled: rolled() }, /entweder/); expect(() => SHAPES.regions.check({ own: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`x_${i}`, region()])) })).toThrow(/höchstens/);
    const ok = SHAPES.regions.check({ own: { x_a: region({ hand: handLand() }) } }); expect(SHAPES.regions.check(structuredClone(ok))).toEqual(ok);
  });
  it('die Prüfung nennt, was fehlt', () => { const at = (o: object) => checkStory({ regions: SHAPES.regions.check({ own: { x_a: region(o) } }) }, registry).map((f) => f.text).join('\n'); expect(at({ foes: [{ id: 'gibtsnicht', w: 1 }] })).toMatch(/Gegner „gibtsnicht“/); expect(at({ boss: 'lost' })).toMatch(/kein Boss/); expect(at({ map: { x: 1, y: 1, from: 'x_a' } })).toMatch(/selbst/); });
});
