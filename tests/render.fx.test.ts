import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { Abilities, Synergies } from '../src/sim/registry';
import type { LobbyPlayer } from '../src/contracts/app';
import type { Actor, Zone } from '../src/contracts/sim';
import { hasShotLook } from '../src/render/fx/projectiles';
import { hasZoneLook } from '../src/render/fx/zonesLooks';
import { Steps } from '../src/render/fx/recipes/steps';
import { GROUND } from '../src/contracts/ids';
import { onStep } from '../src/render/fx/recipes/moments';
import * as THREE from 'three';
import { FxPool } from '../src/render/fx/pool';
import { createZones } from '../src/render/fx/zones';
import { Forms } from '../src/render/fx/forms';
import { SolidBatch } from '../src/render/fx/zonesGl';
import { briarGeometry, ZONE_SOLID, zoneGeometries } from '../src/render/fx/zonesModels';
import { createWorldUniforms } from '../src/render/core/world';
import { qualityFor } from '../src/render/quality';
import { mateIndex } from '../src/render/fx/rings';
import { MATE_COLORS } from '../src/data/mates';
import { readParty } from '../src/ui/core/party';
import { ZoneMotion } from '../src/render/fx/zoneMotion';
import { hasRecipe, shapeOf } from '../src/render/fx/recipes/named';
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
/** alle Effektnamen, die Simulation und Inhalte senden */
function names() {
  const out = new Set<string>(), add = (s: string) => { for (const m of s.matchAll(/'([a-z]+(?:_[a-z]+)*)'/g)) out.add(m[1]!); };
  for (const f of [...files('src/sim'), ...files('src/data')]) {
    const t = readFileSync(f, 'utf8'); if (!/talents|affixes|items/.test(f)) for (const m of t.matchAll(/\bfx: ('[^,}\n]+|[a-z.]+ \? [^,}\n]+)/g)) add(m[1]!.replace(/^.*\?/, ''));
    for (const m of t.matchAll(/\b(?:burst|blast)\([^;\n]*?\}(?:\))?, '([a-z_]+)'/g)) out.add(m[1]!);
    for (const m of t.matchAll(/\b(?:beam|escapeBlink)\([^;\n]*?'([a-z_]+)'/g)) out.add(m[1]!);
    for (const m of t.matchAll(/\bblink\([^;\n]*?'([a-z_]+_step)'/g)) out.add(m[1]!);
    if (f.includes('/events/')) for (const m of t.matchAll(/\bfx\((?:[a-z]+\.)?w, [a-z.]+, ([^)]*)\)/g)) for (const q of (m[1]!.split(/, '(?:fire|ice|shadow|arcane|spirit|physical)'|, [a-z]+ \?/)[0]!).matchAll(/'([a-z_]+)'/g)) out.add(q[1]!);
  }
  for (const d of Abilities.all()) for (const h of d.hits ?? []) if (h.fx) out.add(h.fx); return [...out].sort();
}
describe('Effektnamen', () => {
  it('jeder gesendete Name hat ein eigenes Rezept', () => { const l = names(); expect(l.length).toBeGreaterThan(110); expect(l.filter((n) => !hasRecipe(n))).toEqual([]); });
  it('jede Synergie hat eine eigene Geste', () => { expect(Synergies.ids().filter((id) => !hasRecipe(`syn_${id}`))).toEqual([]); });
  it('Kegel und Bahnen werden nie als Kreis gezeichnet', () => {
    const st = { s: null } as never, k = (fx: string, r: number) => shapeOf(st, { type: 'fx', fx, x: 0, z: 0, r, element: 'physical', dir: 0 }).k;
    expect(['earthsplitter', 'aftershock', 'lament', 'shield_bash', 'deathblades'].map((n) => k(n, 5))).toEqual(['rect', 'rect', 'cone', 'cone', 'cone']);
    for (const d of Abilities.all()) for (const h of d.hits ?? []) if (h.fx && (h.shape.k === 'rect' || h.shape.k === 'cone')) expect([h.fx, k(h.fx, h.shape.k === 'rect' ? h.shape.l : h.shape.r)]).toEqual([h.fx, h.shape.k]);
  });
});

/** Objektliteral um eine Fundstelle */
function literal(t: string, i: number) { let a = i, b = i, d = 0; while (a > 0) { a--; if (t[a] === '}') d++; else if (t[a] === '{' && d-- === 0) break; } d = 0; while (b < t.length) { if (t[b] === '{') d++; else if (t[b] === '}' && d-- === 0) break; b++; } return t.slice(a, b); }
/** Namen, die keine Zonen/Geschosse sind: Auftrittsarten, Tore, zerbrechliche Dinge, Waffen der Figuren */
const OTHER = new Set(['trunk', 'cross', 'hidden', 'crate', 'barrel', 'none', 'summon', 'emerge', 'portal', 'thorns', 'portcullis', 'veil', 'fire', 'sword_shield', 'staff', 'soulstaff', 'bow', 'look', 'brazier', 'cart', 'log', 'rune_stone', 'blind_mirror', 'sail_tent', /* Wegmarken der Geschichte */ 'bell_frame', 'urn', 'tide', /* Bedingung in light.ts, kein Aussehen */ 'sun_cloth', /* erste Spur einer Jagd: Umriss für den Kartenbau */ 'bones', /* Schlittenzug: Requisiten am Ziel */ 'sled', 'snow_drift', /* Requisiten und Sperren der Abläufe */ 'bridge', 'cloth_line', 'wall', 'cage', 'chain_pillar', 'sun_link', 'gearwork', 'sacks', 'steps', 'glow', 'lantern', 'beehive', 'boat', 'giant', 'book_pile', 'cold_forge', 'glass_orbs', 'rail_track', 'mushroom_glow', 'plinth', 'frozen_traveler', 'ice_spire', 'ore_cart', 'well', 'blocks', 'candle_wall', 'cellar_door', 'handbell']);
describe('Darstellungsnamen', () => {
  it('jede Zone und jedes Geschoss hat eine eigene Zuordnung', () => {
    const zones = new Set<string>(), shots = new Set<string>(), either = new Set<string>();
    for (const f of [...files('src/sim'), ...files('src/data')]) { if (/data.(chapters|items|hunts.quests)/.test(f)) continue; /* dort heißt `look` das Requisit am Ziel oder der Bauplan eines Gegenstands */ const t = readFileSync(f, 'utf8'); for (const m of t.matchAll(/\blook: ([^,}\n]+)/g)) for (const q of m[1]!.matchAll(/'([a-z_0-9]+)'/g)) { const x = literal(t, m.index), n = q[1]!; if (OTHER.has(n)) continue; (/\bshape\b/.test(x) ? zones : /\b(speed|pierce|homing|explode)\b/.test(x) ? shots : either).add(n); } }
    expect(zones.size).toBeGreaterThan(40); expect([...zones].filter((n) => !hasZoneLook(n)).sort()).toEqual([]); expect([...shots].filter((n) => !hasShotLook(n)).sort()).toEqual([]); expect([...either].filter((n) => !hasZoneLook(n) && !hasShotLook(n)).sort()).toEqual([]);
  });
  it('rotierende und wandernde Zonen laufen zwischen den Schritten weich, Sprünge bleiben Sprünge', () => {
    const m = new ZoneMotion(), z = { id: 1, x: 0, z: 0, rot: 3.1 } as Zone; m.at(z, 10, 1); z.rot = -3.1; z.x = 0.2; const a = { ...m.at(z, 11, 0.5) }; expect(Math.abs(Math.abs(a.rot) - Math.PI)).toBeLessThan(0.05); expect(a.x).toBeCloseTo(0.1); expect(m.at(z, 11, 1).x).toBeCloseTo(0.2); z.x = 9; expect(m.at(z, 12, 0.1).x).toBe(9);
  });
});

describe('Schritte aus der Strecke', () => {
  const setup = (n = 1, o: object = {}) => { const actors = Array.from({ length: n }, (_, i) => ({ id: (i + 1) * 5, x: 10, y: 0, z: 10, scale: 1, dead: false, action: null, ...o })), s = { state: { actors } } as never, st = new Steps(); let hits = 0, most = 0; return { actors, st, frame(dx = 0, skip = false) { for (const a of actors) a.x += dx; let k = 0; st.update(s, { x: 10, z: 10 }, () => skip, () => { hits++; k++; }); most = Math.max(most, k); }, get hits() { return hits; }, get most() { return most; } }; };
  it('ein Schritt je 2,1 m, im Stand keiner', () => { const t = setup(); for (let i = 0; i < 30; i++) t.frame(0); expect(t.hits).toBe(0); for (let i = 0; i < 105; i++) t.frame(0.1); expect(t.hits).toBeGreaterThanOrEqual(5); expect(t.hits).toBeLessThanOrEqual(6); });
  it('Sprünge, Aktionen, Höhe, Tote, Ferne und Unsichtbare zählen nicht', () => { const jump = setup(); for (let i = 0; i < 5; i++) { jump.frame(3); jump.frame(-3); } expect(jump.hits).toBe(0); for (const o of [{ action: {} }, { y: 1 }, { dead: true }, { x: 60 }]) { const t = setup(1, o); for (let i = 0; i < 60; i++) t.frame(0.1); expect(t.hits).toBe(0); } const h = setup(); for (let i = 0; i < 60; i++) h.frame(0.1, true); expect(h.hits).toBe(0); });
  it('höchstens drei Schritte je Bild', () => { const t = setup(20); for (let i = 0; i < 60; i++) t.frame(0.1); expect(t.hits).toBeGreaterThanOrEqual(6); expect(t.most).toBe(3); });
});

describe('Ringpuffer der Effekte', () => {
  const pool = (cap = 40, held = 0) => new FxPool(new THREE.Scene(), new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), cap, 4, ['a0'], 1, held);
  it('zeichnet im Dauerkampf nur, was noch läuft, statt den ganzen Vorrat', () => {
    const p = pool(200); let now = 1, most = 0; for (let i = 0; i < 600; i++) { now += 1 / 30; p.next(now + 0.3); p.flush(now); if (i > 60) most = Math.max(most, p.count); } expect(most).toBeLessThan(40); for (let i = 0; i < 20; i++) p.flush((now += 0.1)); expect(p.count).toBe(0);
  });
  it('überschreibt nichts Laufendes, solange Platz ist, und meldet jeden neuen Eintrag zum Hochladen an', () => {
    const p = pool(64, 2), live = new Map<number, number>(); let now = 1, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, buf = (p as unknown as { buf: THREE.InstancedInterleavedBuffer }).buf;
    for (let i = 0; i < 3000; i++) { now += 1 / 30; buf.clearUpdateRanges(); const fresh: number[] = []; for (const [o, t] of live) if (t <= now) live.delete(o); for (let n = Math.floor(rnd() * 3); n > 0; n--) { const until = now + 0.1 + rnd() * 0.8, o = p.next(until); expect(live.has(o), `Bild ${i}`).toBe(false); expect(o / 4).toBeGreaterThanOrEqual(2); live.set(o, until); fresh.push(o); }
      p.flush(now); for (const o of live.keys()) expect(o / 4).toBeLessThan(p.count); for (const o of fresh) expect(buf.updateRanges.some((r) => o >= r.start && o + 4 <= r.start + r.count), `Bild ${i}`).toBe(true); }
  });
});
describe('Voller Ringpuffer', () => {
  const pool = (cap: number) => new FxPool(new THREE.Scene(), new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), cap, 4, ['a0'], 1, 0);
  it('nimmt erst jede Lücke und ersetzt dann den ältesten Eintrag', () => {
    const p = pool(8), at = Array.from({ length: 8 }, (_, i) => p.next(i === 5 ? 2 : 100) / 4); p.flush(1); p.flush(3); expect(p.next(100) / 4, 'Lücke').toBe(at[5]); for (const i of [0, 1, 2, 3, 4, 6, 7, 5, 0]) expect(p.next(100) / 4, `Alter ${i}`).toBe(at[i]);
  });
  it('trifft unter Überlast nach vielen Sprüngen immer noch das Älteste', () => {
    const p = pool(60), live = new Map<number, { until: number; n: number }>(); let now = 1, seed = 3, n = 0, full = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2000; i++) { now += 1 / 30; for (const [o, e] of live) if (e.until <= now - 1 / 30) live.delete(o); for (let k = Math.floor(rnd() * 8); k > 0; k--) { const o = p.next(now + 0.2 + rnd()), old = live.get(o); if (old) { full++; expect(live.size).toBe(60); expect(old.n).toBe(Math.min(...[...live.values()].map((e) => e.n))); } live.set(o, { until: Math.fround(now + 0.2), n: ++n }); live.get(o)!.until = (p as unknown as { until: Float32Array }).until[o / 4]!; } p.flush(now); }
    expect(full).toBeGreaterThan(100);
  });
});
describe('Vorrat der Bodenkörper', () => {
  it('21 Dornenspuren, Wurzelfeld und Ring zugleich: jede Fläche zeigt Dornen, nichts geht verloren', () => {
    const scene = new THREE.Scene(), tex = { texture: new THREE.Texture() }, noop = () => {}, m = createZones({ ctx: { scene, u: createWorldUniforms(), q: qualityFor('medium'), tex: { sprites: tex, detail: tex }, heightAt: () => 0, figure: () => null, shake: noop, lights: { hold: noop, flash: noop } }, forms: new Forms(() => 0), emit: noop, decal: noop, debris: noop, rise: noop, beam: noop, slash: noop, lance: noop, pillar: noop, danger: noop, link: noop } as never);
    const zone = (id: number, look: string, shape: object, x: number) => ({ id, x, z: (id % 5) * 3, rot: id, t: 4, arm: 3.2, life: 14, team: 'foes', element: 'poison', look, tags: [], shape }) as unknown as Zone, zones = [...Array.from({ length: 21 }, (_, i) => zone(i + 1, 'thorn_trail', { k: 'rect', l: 3, w: 1.8 }, i * 2)), zone(40, 'antler_roots', { k: 'rect', l: 10, w: 2.4 }, 0), zone(41, 'antler_roots', { k: 'rect', l: 10, w: 2.4 }, 5), zone(42, 'thorn_ring', { k: 'ring', r: 5, inner: 3 }, 0)];
    let lost = 0; const at: { x: number; z: number }[] = [], P = SolidBatch.prototype, { end, put } = P; P.end = function () { lost += this.dropped; end.call(this); }; P.put = function (...a) { at.push({ x: a[1], z: a[3] }); put.apply(this, a); };
    try { for (let i = 0; i < 60; i++) { at.length = 0; for (const z of zones) z.t += 1 / 60; m.update!(1 / 60, { state: { zones, actors: [], tick: i }, alpha: 1, localId: 0 } as never, new THREE.PerspectiveCamera()); } } finally { P.end = end; P.put = put; }
    expect(lost).toBe(0); for (const z of zones.slice(0, 21)) expect(at.filter((q) => Math.hypot(q.x - z.x, q.z - z.z) < 3.4).length, `Spur ${z.id}`).toBeGreaterThanOrEqual(3);
  });
  it('ein leichter Dorn kostet höchstens ein Drittel der vollen Form', () => { const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position!.count) / 3, light = tris(briarGeometry()), full = tris(zoneGeometries()[ZONE_SOLID.thorn]!); expect(light).toBeLessThan(60); expect(light * 3).toBeLessThan(full); });
});
describe('Überlagerte Schutzkuppeln', () => {
  /** Kuppeln in echten Zonen zeichnen und die Abschwächung je Kuppel auslesen */
  const stage = () => { const scene = new THREE.Scene(), tex = { texture: new THREE.Texture() }, ctx = { scene, u: createWorldUniforms(), q: qualityFor('medium'), tex: { sprites: tex, detail: tex }, heightAt: () => 0, lights: { hold() {}, flash() {} } }, m = createZones({ ctx, emit() {}, decal() {}, beam() {}, slash() {}, lance() {}, pillar() {}, danger() {}, link() {} } as never), state = { zones: [] as Zone[], actors: [], tick: 0 };
    const add = (id: number, r: number, x = 0) => { const z = { id, x, z: 0, rot: 0, t: 5, arm: 0, life: 20, team: 'heroes', element: 'spirit', look: 'warding_banner', tags: [], shape: { k: 'circle', r } } as unknown as Zone; state.zones.push(z); return z; }, mesh = () => scene.children.find((o) => o.renderOrder === 8 && (o as THREE.Mesh).geometry.attributes.iSt) as THREE.Mesh;
    return { state, add, frame(n = 1) { let most = 0, last = this.over(); for (let i = 0; i < n; i++) { state.tick++; m.update!(1 / 60, { state, alpha: 1, localId: 0 } as never, new THREE.PerspectiveCamera()); const v = this.over(); if (v.length === last.length) v.forEach((q, k) => { most = Math.max(most, Math.abs(q - last[k]!)); }); last = v; } return most; }, over() { const g = mesh().geometry as THREE.InstancedBufferGeometry, a = g.attributes.iSt!; return Array.from({ length: g.instanceCount }, (_, i) => a.getZ(i)); } }; };
  it('treten weich zurück und kommen weich wieder, statt im selben Bild umzuschalten', () => {
    const t = stage(); t.add(1, 3); t.frame(60); expect(t.over()).toEqual([0]); const big = t.add(2, 6); t.frame(); expect(t.frame(90)).toBeLessThan(0.12); expect(t.over()[0]).toBeCloseTo(0.75, 1); t.state.zones.splice(t.state.zones.indexOf(big), 1); expect(t.frame(25)).toBeLessThan(0.12); t.frame(90); expect(t.over()[0]).toBeCloseTo(0, 1);
  });
  it('gilt nur, wenn die Mitte in der größeren Kuppel liegt', () => { const t = stage(); t.add(1, 3, 7); t.add(2, 6); t.frame(30); expect(t.over()).toEqual([0, 0]); const s = stage(); s.add(1, 3, 5); s.add(2, 6); s.frame(30); expect(s.over()[0]).toBeCloseTo(0.75); expect(s.over()[1]).toBe(0); });
});
describe('Schritte im Flachwasser', () => {
  /** Eine Zelle Flachwasser; die Uferkarte sagt, ob die gezeichnete Uferlinie schon dahinter liegt */
  const walk = (shore: number) => {
    const u = createWorldUniforms(), map = new THREE.DataTexture(new Uint8Array([0, shore, 0, 0]), 1, 1), rings: { wave?: boolean }[] = [], drops: unknown[] = []; u.uEdgeMap.value = map;
    const k = { ctx: { u, shake() {} }, decal: (d: { wave?: boolean }) => rings.push(d), emit: (e: unknown) => drops.push(e) }, hero = { kind: 'player', defId: 'guardian', x: 0.5, z: 0.5, scale: 1, facing: 0 };
    onStep({ k, s: { map: { w: 1, h: 1, ground: [GROUND.shallow] } } } as never, hero as never); return { rings, drops };
  };
  it('der Wellenring ist als Welle gekennzeichnet und endet damit am Ufer', () => { const { rings } = walk(200); expect(rings).toHaveLength(1); expect(rings[0]!.wave).toBe(true); });
  it('Spritzer gibt es nur, wo das Wasser auch gezeichnet ist', () => { expect(walk(200).drops).toHaveLength(1); expect(walk(100).drops).toHaveLength(0); });
  it('der Boden und die Welle lesen dieselbe Uferlinie', () => {
    const line = (f: string, re: RegExp) => { const m = readFileSync(f, 'utf8').match(re); expect(m, f).toBeTruthy(); return m!.slice(1); };
    expect(line('src/render/fx/decals.ts', /\(E\.g-\.5\)\*8\.\+(\.\d+)\+\(\(texture2D\(uDetail,p\*(\.\d+)\+\.3\)\.a-\.5\)\*(\.\d+)\+\(texture2D\(uDetail,p\*(\.\d+)\)\.r-\.5\)\*(\.\d+)\)\*\(1\.-(\.\d+)\*crisp\)/)).toEqual(['.08', '.087', '.9', '.31', '.2', '.9']);
    expect(line('src/render/environment/ground.ts', /wq=wd\+(\.\d+)\+\(\(nB\.a-\.5\)\*(\.\d+)\+\(nC\.r-\.5\)\*(\.\d+)\)\*\(1\.-(\.\d+)\*crisp\)/)).toEqual(['.08', '.9', '.2', '.9']);
    const built = /crisp=(E\.a>\.999\?0\.:smoothstep\([^)]*\))/; expect(line('src/render/fx/decals.ts', built)).toEqual(line('src/render/environment/ground.ts', built)); // gemauerte Ufer: beide gleich glatt
    expect(line('src/render/environment/ground.ts', /nB=textureGrad\(uDetail,P\*(\.\d+)\+\.3,dx\*(\.\d+),dy\*(\.\d+)\), nC=textureGrad\(uDetail,P\*(\.\d+),dx\*(\.\d+),dy\*(\.\d+)\)/)).toEqual(['.087', '.087', '.087', '.31', '.31', '.31']);
  });
});
describe('Platzfarben', () => {
  it('Bodenringe tragen dieselben Farben wie die Gruppenanzeige, der eigene Held zählt nicht mit', () => {
    for (const f of ['src/render/fx/rings.ts', 'src/ui/core/party.ts']) { const text = readFileSync(f, 'utf8'); expect(text, f).toMatch(/import \{[^}]*MATE_COLORS[^}]*\} from '[./]*data\/mates'/); expect(text, `${f}: keine eigene Liste`).not.toMatch(/MATE_COLORS\s*[:=]/); } const l = [4, 9, 2, 7].map((id) => ({ id, kind: 'player' })).concat([{ id: 1, kind: 'enemy' }]) as never as Actor[], at = (own: number, id: number) => mateIndex(l, own, l.find((a) => a.id === id)!); expect([2, 7, 9].map((id) => at(4, id))).toEqual([0, 1, 2]); expect(at(2, 4)).toBe(0);
  });
  it('und denselben Platz in der Gruppe, auch wenn ein Rückkehrer die höchste Akteur-ID trägt', () => {
    const cls = ['guardian', 'arcanist', 'shade', 'soulcaller'] as const, l = ([[30, 0], [32, 2], [33, 3], [37, 1]] as const).map(([id, k]) => ({ id, kind: 'player', defId: cls[k] })) as never as Actor[], all = cls.map((classId, slot) => ({ classId, slot })), crew = (mine: string) => ({ id: 'A', you: mine, members: cls.map((classId, slot) => ({ id: classId, name: classId, hero: { name: classId, classId, level: 1 }, slot, tint: 0, online: true })) }) as never as Parameters<typeof readParty>[2];
    for (const own of l) { const players = all.map((p) => ({ ...p, local: p.classId === own.defId })) as never as LobbyPlayer[], party = readParty(l, own.id, crew(own.defId)); for (const m of party) expect(MATE_COLORS[mateIndex(l, own.id, m.actor, players)], `${own.defId} sieht ${m.actor.defId}`).toBe(m.color); }
    const players = all.map((p) => ({ ...p, local: !p.slot })) as never as LobbyPlayer[]; expect([37, 32, 33].map((id) => mateIndex(l, 30, l.find((a) => a.id === id)!, players))).toEqual([0, 1, 2]);
    // Fehlt einer in der Welt, behalten die anderen ihre Farbe; die gleiche Klasse zweimal trennt der Farbsatz
    const some = l.filter((x) => x.id !== 37), party = readParty(some, 30, crew('guardian')); expect(some.slice(1).map((m) => mateIndex(some, 30, m, players))).toEqual([1, 2]); expect(party.map((m) => m.color)).toEqual([MATE_COLORS[1], MATE_COLORS[2]]);
    const two = [{ id: 5, kind: 'player', defId: 'shade', tint: 1 }, { id: 6, kind: 'player', defId: 'shade' }, { id: 7, kind: 'player', defId: 'shade', tint: 2 }] as never as Actor[], same = [[1, 0], [0, 1], [2, 2]].map(([slot, tint]) => ({ classId: 'shade', slot, tint, local: tint === 2 })) as never as LobbyPlayer[]; expect([5, 6].map((id) => mateIndex(two, 7, two.find((a) => a.id === id)!, same))).toEqual([0, 1]);
  });
});
