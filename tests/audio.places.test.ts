/** Block C, Orte: Quellen, Zufallsklänge, Verdeckung, Heimatbasis (docs/SOUNDDESIGN.md, 11). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { Cue, Desk, LoopCue, Scene } from '../src/audio/desk';
import { HubLife, hubSources } from '../src/audio/hub';
import { LOOPS_MAX, LOOPS_SMALL, Loops } from '../src/audio/loops';
import { MANIFEST } from '../src/audio/manifest';
import { WorldMood } from '../src/audio/mood';
import { Hearing, shadeOf } from '../src/audio/occlusion';
import { Player } from '../src/audio/player';
import { START } from '../src/audio/preload';
import { RoomMap } from '../src/audio/rooms';
import { Scatter, signOf } from '../src/audio/scatter';
import { PROP_SOUND, Sources, bundle, shorePoint, shoresOf } from '../src/audio/sources';
import { WorldPart } from '../src/audio/world';
import { BUILDING_IDS, EXPEDITION_REGIONS, SOLID, type BuildingId, type RegionId } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { Regions } from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';
import { factories } from './audio.kit';

const measured = JSON.parse(readFileSync(new URL('../tools/audio/messwerte.json', import.meta.url), 'utf8')) as Record<string, [number]>;
const ALL: RegionId[] = ['hub', ...EXPEDITION_REGIONS], level = (regionId: RegionId, seed: number, stage = 2) => generateLevel({ regionId, seed, difficulty: 'wanderer', buildings: Object.fromEntries(BUILDING_IDS.map((b) => [b, stage])) as never });
const maps = new Map<string, LevelMap>(), map = (r: RegionId, seed = 5, stage = 2) => { const k = `${r}${seed}/${stage}`; let m = maps.get(k); if (!m) maps.set(k, (m = level(r, seed, stage))); return m; };
/** Lage auf einer Karte, ohne Simulation */
function scene(m: LevelMap, o: Partial<Scene> = {}): Scene {
  const me: any = { id: 1, x: m.spawn.x, z: m.spawn.z, vx: 0, vz: 0, y: 0, action: null, kind: 'player', defId: 'guardian', look: { armorTier: 2 } };
  const g: any = { localId: 1, map: m, state: { spec: { regionId: m.regionId }, actors: [me], pickups: [], gates: m.gates.map((x, id) => ({ ...x, id })), interactables: m.interactables.map((i, id) => ({ ...i, id, progress: 0 })), run: { cleared: [], bossId: 0, phase: 'active' } } };
  return { g, screen: 'game', me, boss: null, danger: 0, eclipse: 0, now: 0, dt: 0.1, room: 'platz', roomIndex: 0, mood: new WorldMood(), phone: false, ...o };
}
const walk = (s: Scene, m: LevelMap, share: number) => { const n = share * (m.rooms.length - 1), a = m.rooms[Math.floor(n)]!, b = m.rooms[Math.min(m.rooms.length - 1, Math.floor(n) + 1)]!, f = n % 1; s.me!.x = a.x + (b.x - a.x) * f; s.me!.z = a.z + (b.z - a.z) * f; };
/** echte Schleifen an nachgebildeten Knoten, alles sofort geladen */
function machine(small = false) {
  const ctx: any = { ...factories(), currentTime: 0 }; ctx.createBufferSource = () => ({ playbackRate: { value: 1, setTargetAtTime() {} }, connect: (n: any) => n, start() {}, stop() {} }); const bank: any = { hold() {}, pick: (n: string) => ({ take: 0, buffer: { duration: measured[MANIFEST.sfx[n]![0]!]![0], numberOfChannels: 1 } }), load: async () => {} }, ear = { x: 0, z: 0 };
  const l = new Loops(ctx, { input: () => ({}), hall: {}, wet: () => 0 } as any, bank, ear, () => 0); l.small = small; return { l, ctx, ear };
}

describe('C1 Quellen', () => {
  it('Ufer aller Karten sind beim Laden in unter 10 ms bestimmt', { timeout: 60_000 }, () => {
    const all: LevelMap[] = []; for (const r of ALL) for (let seed = 1; seed <= 4; seed++) all.push(level(r, seed * 91)); const ms = (fn: () => void) => { const t = performance.now(); fn(); return performance.now() - t; }, cold = ms(() => shoresOf(all[0]!)); // der erste Aufruf läuft unübersetzt; er hängt am stärksten an der Last des Rechners und wird nur gemeldet
    const best = (fn: () => void) => Math.min(...Array.from({ length: 5 }, () => ms(fn))), shores = all.map((m) => best(() => shoresOf(m))), bundles = all.map((m) => best(() => bundle(m.props)));
    console.info(`Ufer je Karte (Wanduhr, bester von 5): höchstens ${Math.max(...shores).toFixed(2)} ms, Mittel ${(shores.reduce((x, y) => x + y, 0) / all.length).toFixed(2)} ms; Bündeln höchstens ${Math.max(...bundles).toFixed(2)} ms (${all.length} Karten); erster Aufruf ${cold.toFixed(2)} ms`); expect(Math.max(...shores)).toBeLessThan(10);
  });
  it('jede Uferkachel liegt an begehbarem Boden, und jede Uferart kommt vor', () => {
    const kinds = new Set<string>(); for (const r of EXPEDITION_REGIONS) for (const [k, t] of Object.entries(shoresOf(map(r)))) { if (t.length) kinds.add(k); for (let i = 0; i < t.length; i += 2) { let free = false; const m = map(r); for (let z = -6; z <= 6 && !free; z++) for (let x = -6; x <= 6; x++) { const c = (Math.floor(t[i + 1]!) + z) * m.w + Math.floor(t[i]!) + x; if (m.solid[c] === 0) { free = true; break; } } expect(free).toBe(true); } } expect([...kinds].sort()).toEqual(['brook', 'lava', 'void', 'water']);
  });
  it('Ufer links klingt links, ringsum rückt es in die Mitte', () => { const p = shorePoint([-10, 0, -10, 4, -10, -4], { x: 0, z: 0 }, 14)!; expect(p.x).toBeLessThan(-5); expect(Math.abs(p.z)).toBeLessThan(1); const mid = shorePoint([-8, 0, 8, 0, 0, 8, 0, -8], { x: 0, z: 0 }, 14)!; expect(Math.hypot(mid.x, mid.z)).toBeLessThan(0.5); expect(shorePoint([40, 0], { x: 0, z: 0 }, 14)).toBeNull(); });
  it('gleiche Art wird gebündelt: +3 dB je Verdopplung, höchstens +6; Kerzen nie einzeln', () => {
    const put = (kind: string, n: number) => bundle(Array.from({ length: n }, (_, i) => ({ kind, x: 1 + (i % 4), z: 1 + (i >> 2) * 0.5, rot: 0, scale: 1, variant: 0, collide: 0 })) as any), db = (n: number) => put('brazier', n)[0]!.db - PROP_SOUND.brazier![1];
    expect(db(1)).toBeCloseTo(0); expect(db(2)).toBeCloseTo(3, 1); expect(db(4)).toBeCloseTo(6, 1); expect(db(16)).toBe(6); expect(put('candles', 1)).toEqual([]); expect(put('candles', 3)).toHaveLength(1);
  });
  it.each([['groß', false, LOOPS_MAX.world], ['klein', true, LOOPS_SMALL.world]] as const)('quer durch jede Karte nie mehr Weltschleifen als erlaubt: %s', { timeout: 60_000 }, (_n, small, max) => {
    const peak: Record<string, number> = {}, heard = new Set<string>();
    for (const r of ALL) for (const seed of [5, 17]) {
      const m = map(r, seed), s = scene(m), part = new WorldPart(), x = machine(small), rooms = new RoomMap(m), desk = { play() {}, loop: (id: string, c: LoopCue) => { x.l.want(id, c); heard.add(c.name); }, duck: { trigger() {} } } as unknown as Desk; s.eclipse = 0.7;
      for (let i = 0; i < 2400; i++) { s.now = x.ctx.currentTime = i * 0.1; walk(s, m, i / 2400); rooms.update(s.me!.x, s.me!.z); s.room = rooms.current; s.roomIndex = rooms.index; Object.assign(x.ear, { x: s.me!.x, z: s.me!.z }); s.danger = i % 600 > 500 ? 0.5 : 0; part.update(s, desk); x.l.update(s.danger >= 0.35, false); peak[r] = Math.max(peak[r] ?? 0, x.l.active); expect(x.l.active).toBeLessThanOrEqual(s.danger >= 0.35 ? 3 : max); }
    }
    console.info(`Weltschleifen (${_n}), Spitze je Gebiet:`, peak); expect([...heard].filter((n) => n.startsWith('em_')).length).toBeGreaterThanOrEqual(10); expect(Math.max(...Object.values(peak))).toBeGreaterThan(2);
  });
  it('was die Weltregie im Kampf spielt, liegt schon bereit: jeder Boden, jeder Gegner, jeder Boss', { timeout: 60_000 }, () => {
    const missing = new Set<string>(); let played = 0; for (const r of EXPEDITION_REGIONS) for (const seed of [5, 17]) for (const boss of [false, true]) {
      const m = map(r, seed), s = scene(m, { danger: 0.6 }), part = new WorldPart(), region = Regions.get(r), foe = (id: number, defId: string, b = false): any => ({ ...s.me!, id, kind: 'enemy', team: 'foes', defId, look: null, boss: b ? { id: defId, phase: 1 } : null }); s.g.state.actors.push(...(boss ? [foe(9, region.boss!, true)] : region.enemies.map((e, i) => foe(20 + i, e.id)))); if (boss) s.boss = s.g.state.actors[1]!;
      const have = new Set([...START, ...part.wants(s)]), desk = { loop() {}, stop() {}, ready: (n: string) => have.has(n), duck: { trigger() {}, hold() {}, release() {} }, play: (c: Cue) => { played++; if (!have.has(c.name)) missing.add(`${r}: ${c.name}`); } } as unknown as Desk; s.dt = 1 / 30;
      for (let i = 0; i < 9000; i++) { s.now = i / 30; s.eclipse = Math.min(1, i / 4500); const x = s.me!.x, z = s.me!.z; walk(s, m, i / 9000); const dx = s.me!.x - x, dz = s.me!.z - z; for (const a of s.g.state.actors) { a.x = s.me!.x + (a.id ? 1 : 0); a.z = s.me!.z; a.vx = dx * 30; a.vz = dz * 30; } part.update(s, desk); }
    } console.info(`Weltklänge im Kampf: ${played} gespielt, ohne Vorladen: ${[...missing].join(', ') || 'keiner'}`); expect([...missing]).toEqual([]);
  });
  it('nur in der Nähe, beim Boss gar nicht, und ein geschlossener Riss schweigt', () => {
    const m: any = { regionId: 'citadel', props: [{ kind: 'rift', x: 5, z: 0 }], interactables: [{ kind: 'event', x: 5, z: 0, state: 0, data: { event: 'open_rift' } }], rooms: [], spawn: { x: 0, z: 0 }, gates: [] }, s = scene(m), src = new Sources(), ask = () => { const l: string[] = []; s.now += 1; src.update(s, { loop: (_: string, c: LoopCue) => l.push(c.name) } as any); return l; };
    expect(ask()).toEqual(['em_rift']); s.g.state.interactables[0]!.state = 2; expect(ask()).toEqual([]); s.g.state.interactables[0]!.state = 0; s.me!.x = -20; expect(ask()).toEqual([]); s.me!.x = 0; for (let i = 0; i < 20; i++) s.mood.update(1, true, 0.1); expect(ask()).toEqual([]);
  });
});

interface Heard { t: number; end: number; file: string; cue: Cue }
/** Zeitraffer: ein Lauf durch alle Räume, `danger` und `eclipse` nach Zeit */
function lapse(m: LevelMap, seconds: number, o: { danger?: (t: number) => number; eclipse?: (t: number) => number; still?: boolean } = {}) {
  const s = scene(m), part = new Scatter(), rooms = new RoomMap(m), heard: Heard[] = [], stops: { t: number; id: string }[] = [], desk = { loop() {}, duck: {}, stop: (id: string) => stops.push({ t: s.now, id }), play: (cue: Cue) => { const file = MANIFEST.sfx[cue.name]![cue.take ?? 0]!; heard.push({ t: s.now, end: s.now + measured[file]![0] / (cue.rate ?? 1), file, cue }); } } as unknown as Desk;
  for (let t = 0; t < seconds; t += s.dt) { s.now = t; if (!o.still) walk(s, m, (t / 180) % 1); rooms.update(s.me!.x, s.me!.z); s.room = rooms.current; s.roomIndex = rooms.index; s.danger = o.danger?.(t) ?? 0; s.eclipse = o.eclipse?.(t) ?? 0; s.mood.update(s.danger, false, s.dt); part.update(s, desk); } return { heard, stops };
}
const silent = (h: Heard[], seconds: number) => { let quiet = 0, end = 0; for (const x of h) { if (x.t > end) quiet += x.t - end; end = Math.max(end, x.end); } return (quiet + Math.max(0, seconds - end)) / seconds; };

describe('C2 Zufallsklänge, Wetter, Raumzeichen, Finsternis', () => {
  it('30 min Zeitraffer je Gebiet: keine Datei zweimal hintereinander, mindestens 30 % ohne Einzelklang', { timeout: 60_000 }, () => {
    const lines: string[] = []; for (const r of ALL) {
      const fights = lapse(map(r), 1800, { danger: (t) => (t % 120 > 95 ? 0.6 : t % 120 > 85 ? 0.2 : 0), eclipse: (t) => (t > 1200 ? 0.7 : 0) }), calm = lapse(map(r), 1800);
      for (const { heard } of [fights, calm]) { expect(heard.length, r).toBeGreaterThan(60); expect(heard.filter((x, i) => i && x.file === heard[i - 1]!.file).map((x) => x.file), r).toEqual([]); expect(silent(heard, 1800), r).toBeGreaterThanOrEqual(0.3); }
      lines.push(`${r}: ${calm.heard.length} Klänge, still ${(silent(calm.heard, 1800) * 100).toFixed(0)} %, mit Kämpfen ${(silent(fights.heard, 1800) * 100).toFixed(0)} %`);
    } console.info(`30 min Zeitraffer\n${lines.join('\n')}`);
  });
  it('alle Schichten eines Gebiets kommen vor, Donner höchstens alle 45 s', () => {
    for (const r of ALL) { const { heard } = lapse(map(r), 1800), names = new Set(heard.map((h) => h.cue.name)); for (const k of ['near', 'mid', 'far']) expect(names, r).toContain(`sc_${r}_${k}`); expect(names).toContain('wx_gust'); expect(names.has('wx_ember_gust')).toBe(r === 'ashlands'); const boom = heard.filter((h) => h.cue.name === 'wx_thunder_far').map((h) => h.t); expect(boom.length > 0, r).toBe(r === 'sanctum' || r === 'ashlands'); for (let i = 1; i < boom.length; i++) expect(boom[i]! - boom[i - 1]!).toBeGreaterThanOrEqual(45); }
  });
  it('bei Gefahr bricht Nahes ab und bleibt still, im Heiligtum tropft es dagegen schneller', () => {
    const at = (r: RegionId) => lapse(map(r), 600, { danger: (t) => (t > 300 ? 0.2 : 0), still: true }), n = (h: Heard[], name: string, from: number, to: number) => h.filter((x) => x.cue.name === name && x.t > from && x.t <= to).length;
    const w = at('woods'); expect(n(w.heard, 'sc_woods_near', 0, 300)).toBeGreaterThan(5); expect(n(w.heard, 'sc_woods_near', 300.4, 600)).toBe(0); expect(n(w.heard, 'sc_woods_mid', 300, 600)).toBeGreaterThan(3); expect(w.stops.find((x) => x.id === 'near')!.t).toBeCloseTo(300, 0);
    const s = at('sanctum'); expect(n(s.heard, 'sc_sanctum_near', 300, 600)).toBeGreaterThan(n(s.heard, 'sc_sanctum_near', 0, 300) * 1.5); const hard = lapse(map('woods'), 300, { danger: () => 0.6 }); expect(hard.heard.every((h) => h.cue.name === 'wx_gust')).toBe(true);
  });
  it('Raumzeichen folgen dem Namen des Ortes, höchstens alle 20 s', () => {
    expect(['Der Rabenturm', 'Halle der Stillen Glocken', 'Alter Steg', 'Der Nebelweiher', 'Verfallener Weiler', 'Die Große Esse', 'Versunkenes Skriptorium', 'Kammer des Nachhalls', 'Uhrwerk der Angehaltenen Stunde', 'Nest im Brustkorb', 'Ankerplatz der Sonnenkette'].map(signOf)).toEqual(['sig_ravens', 'sig_bell_dead', 'sig_boat', 'sig_frogs', 'sig_house', 'sig_forge_dead', 'sig_pages', 'sig_whisper', 'sig_clock', 'sig_bones', null]);
    const m = structuredClone(map('valtheris')); for (const r of m.rooms) r.name = 'Der Alte Richtplatz'; const t = lapse(m, 900, { still: true }).heard.filter((h) => h.cue.name === 'sig_ravens').map((h) => h.t); expect(t.length).toBeGreaterThan(8); for (let i = 1; i < t.length; i++) expect(t[i]! - t[i - 1]!).toBeGreaterThanOrEqual(20);
  });
  it('Bossnähe: nach dem ersten Siegel ruft es aus Richtung der Arena, nach beiden doppelt so oft, kurz davor schweigt alles', () => {
    const m = structuredClone(map('woods')), s = scene(m), keys = m.rooms.filter((r) => r.tags.includes('key')); expect(keys.length).toBeGreaterThanOrEqual(2); Object.assign(s.me!, { x: m.arena!.x + 80, z: m.arena!.z });
    const calls = (n: number, x = 80) => { s.g.state.run.cleared = keys.slice(0, n).map((r) => r.id); s.me!.x = m.arena!.x + x; const part = new Scatter(), out: Cue[] = []; for (let t = 0; t < 1800; t += 0.2) { s.now = t; part.update(s, { loop() {}, duck: {}, play: (c: Cue) => out.push(c) } as unknown as Desk); } return out; }, far = (l: Cue[]) => l.filter((c) => c.name === 'far_hollow_stag');
    expect(far(calls(0))).toEqual([]); const one = far(calls(1)), two = far(calls(2)); expect(one.length).toBeGreaterThan(14); expect(two.length).toBeGreaterThan(one.length * 1.5); expect(one[0]!.at).toEqual({ x: m.arena!.x, z: m.arena!.z }); expect(calls(2, 15).filter((c) => c.name !== 'wx_gust')).toEqual([]);
  });
  it('Finsternis: Teppich nach Kurve, ein Schlag beim Überschreiten von 0,5 und 0,8, Weltgrund wird dumpf', () => {
    const s = scene(map('citadel')), part = new Scatter(), loops: number[] = [], hits: number[] = []; for (let t = 0; t < 60; t += 0.1) { s.now = t; s.eclipse = Math.min(1, t / 60); part.update(s, { duck: {}, loop: (id: string, c: LoopCue) => { if (id === 'eclipse') loops.push(c.db!); }, play: (c: Cue) => { if (c.name === 'eclipse_shift') hits.push(s.eclipse); } } as unknown as Desk); }
    expect(hits).toHaveLength(2); expect(hits[0]).toBeCloseTo(0.5, 1); expect(hits[1]).toBeCloseTo(0.8, 1); expect(loops.at(-1)).toBeCloseTo(0, 1); expect(loops[0]).toBeLessThan(-20); expect(loops.every((v, i) => !i || v >= loops[i - 1]! - 1e-9)).toBe(true);
  });
  it('eine Böe hebt Grund und Feuer und klingt wieder ab', () => { const s = scene(map('woods')), part = new Scatter(); let bed = 0, fire = 0; for (let t = 0; t < 120; t += 0.05) { s.now = t; s.dt = 0.05; part.update(s, { loop() {}, duck: {}, play() {} } as unknown as Desk); bed = Math.max(bed, s.mood.bedDb); fire = Math.max(fire, part.gust); } expect(bed).toBeCloseTo(3, 1); expect(fire).toBeCloseTo(2, 1); });
});

describe('C5 Verdeckung', () => {
  const W = 40, room = (): any => { const solid = new Uint8Array(W * W), fill = new Uint8Array(W * W); for (let z = 0; z < W; z++) for (const x of [20, 21]) if (z < 18 || z > 22) { solid[z * W + x] = 1; fill[z * W + x] = SOLID.wall; } return { w: W, h: W, solid, fill }; };
  const gate = (closed: boolean, look = 'veil'): any => ({ id: 1, x: 21, z: 20.5, rot: Math.PI / 2, len: 5, closed, look });
  it('Mauer dämpft und verdumpft bis −9 dB und 900 Hz, Wasser und freie Sicht nicht', () => {
    const h = new Hearing(), m = room(); h.look(m, []); expect(h.between({ x: 15, z: 20.5 }, { x: 27, z: 20.5 })).toBe(0); const wall = h.between({ x: 15, z: 8 }, { x: 27, z: 8 }); expect(wall).toBeGreaterThan(1.3); expect(wall).toBeLessThan(2.9); expect(shadeOf(9)).toEqual({ db: -9, hz: 900 }); expect(shadeOf(0)).toEqual({ db: 0, hz: 18000 }); m.fill.fill(SOLID.water); expect(h.between({ x: 15, z: 8 }, { x: 27, z: 8 })).toBe(0);
  });
  it('ein geschlossenes Tor zählt nach seiner Art, ein Tor daneben nicht', () => { const h = new Hearing(), a = { x: 15, z: 20.5 }, b = { x: 27, z: 20.5 }, by = (l: string) => { h.look(room(), [gate(true, l)]); return h.between(a, b); }; expect([by('portcullis'), by('fire'), by('veil'), by('thorns')]).toEqual([0.4, 0.6, 1, 1]); h.look(room(), [{ ...gate(true), z: 32 }]); expect(h.between(a, b)).toBe(0); });
  it('Tor auf: Die Quelle dahinter ist nach 0,25 s klar', () => {
    // Regler mit echter Zeitkonstante statt der nachgebildeten, die jeden Wert sofort übernehmen
    const { l, ctx, ear } = machine(), all: any[] = [], glide = (v: number) => { const p: any = { value: v, to: v, t: 0, tau: 0, at: (now: number) => (p.tau ? p.to + (p.value - p.to) * Math.exp(-(now - p.t) / p.tau) : p.value), setTargetAtTime: (to: number, now: number, tau: number) => { p.value = p.at(now); p.t = now; p.to = to; p.tau = tau; }, cancelScheduledValues() {} }; return p; };
    const fresh = ctx.createGain, bi = ctx.createBiquadFilter; ctx.createGain = () => { const n = fresh(); n.gain = glide(1); all.push(n.gain); return n; }; ctx.createBiquadFilter = () => { const n = bi(); n.frequency = glide(18000); all.push(n.frequency); return n; };
    const h = new Hearing(), m = room(), g = gate(true); l.blocked = (at) => h.between(ear, at); Object.assign(ear, { x: 15, z: 20.5 }); const cue: LoopCue = { name: 'em_market', bus: 'world', at: { x: 26, z: 20.5 }, range: 30 }, frame = () => { ctx.currentTime += 1 / 60; if (h.look(m, [g])) l.refresh(); l.want('q', cue); l.update(false, false); };
    for (let i = 0; i < 240; i++) frame(); const [gain, air] = all, now = () => ctx.currentTime as number, shut = { db: 20 * Math.log10(gain.at(now())), hz: air.at(now()) }; expect(shut.hz).toBeGreaterThan(5000); expect(shut.hz).toBeLessThan(9500); g.closed = false; for (let i = 0; i < 15; i++) frame(); const open = { db: 20 * Math.log10(gain.at(now())), hz: air.at(now()) };
    for (let i = 0; i < 240; i++) frame(); const free = { db: 20 * Math.log10(gain.at(now())), hz: air.at(now()) }; console.info(`Tor auf: zu ${shut.db.toFixed(1)} dB/${shut.hz.toFixed(0)} Hz, nach 0,25 s ${open.db.toFixed(1)}/${open.hz.toFixed(0)}, frei ${free.db.toFixed(1)}/${free.hz.toFixed(0)}`);
    expect(free.db - shut.db).toBeCloseTo(2, 0); expect(free.db - open.db).toBeLessThan(0.2); expect(free.hz).toBeGreaterThan(9500); expect(open.hz / free.hz).toBeGreaterThan(0.95);
  });
  it('Gefahr, Eigenes und Boss bleiben hinter jeder Mauer unverändert, Gegner und Welt nicht', () => {
    const made: any[] = [], ctx: any = { ...factories(), state: 'running', currentTime: 0 }; const bi = ctx.createBiquadFilter; ctx.createBiquadFilter = () => { const n = bi(); made.push(n.frequency); return n; }; ctx.createBufferSource = () => ({ playbackRate: { value: 1, setTargetAtTime() {} }, connect: (n: any) => n, start() {}, stop() {} });
    const loud = (bus: Cue['bus'], metres: number) => { const p = new Player(ctx, { input: () => ({}), hall: {}, wet: () => 0 } as any, { has: () => true, pick: () => ({ take: 0, buffer: { duration: 0.1, numberOfChannels: 1 } }), load: async () => {} } as any, () => 0), r = Math.random; p.blocked = () => metres; Math.random = () => 0.5; made.length = 0; try { expect(p.play({ name: 'warn', bus, prio: 3, at: { x: 12, z: 0 } })).toBe(true); } finally { Math.random = r; } return [p.active[0]!.vol, made[0]?.value]; };
    for (const b of ['danger', 'own', 'boss'] as const) expect(loud(b, 4.5), b).toEqual(loud(b, 0)); for (const b of ['foe', 'ally', 'world'] as const) { expect(20 * Math.log10((loud(b, 4.5)[0] as number) / (loud(b, 0)[0] as number)), b).toBeCloseTo(-9, 1); expect(loud(b, 4.5)[1]).toBe(900); }
  });
  it('höchstens zwölf Strahlen je Auswahl, auch bei vielen Quellen', () => { const { l, ctx, ear } = machine(), h = new Hearing(); h.look(map('citadel'), []); l.blocked = (at) => h.between(ear, at); for (let i = 0; i < 60; i++) { ctx.currentTime += 1 / 60; for (let k = 0; k < 40; k++) l.want(`q${k}`, { name: 'em_fire', bus: 'world', at: { x: 5 + (k % 5), z: 5 + k * 0.1 } }); l.update(false, false); } expect(h.rays).toBeGreaterThan(0); expect(h.rays / (60 / 60 / 0.25)).toBeLessThanOrEqual(15); });
});

describe('Heimatbasis je Ausbaustufe', () => {
  const at = (stage: number, id: BuildingId) => hubSources(map('hub', 1, stage)).filter((s) => s.id.startsWith(`b:${id}`)).map((s) => [s.name, s.db] as const);
  it('jede Stufe klingt anders, das Portal schweigt, bis es gebaut ist', () => {
    expect(at(0, 'portal')).toEqual([]); expect(at(1, 'portal')).toEqual([['em_portal', -6]]); expect(at(2, 'portal')).toEqual([['em_portal', 0]]); expect(at(3, 'portal')).toHaveLength(2);
    expect(at(0, 'smithy')).toEqual([]); expect(at(1, 'smithy')[0]![1]).toBeLessThan(at(2, 'smithy')[0]![1]); expect(at(3, 'smithy').map((s) => s[0])).toEqual(['em_forge', 'em_lava']); expect(at(0, 'sanctuary')).toEqual([]); expect(at(2, 'sanctuary').map((s) => s[0])).toEqual(['em_soulflame', 'em_water_edge']); expect(at(0, 'market')).toEqual([]); expect(at(3, 'training').map((s) => s[0])).toContain('em_fire');
    for (const b of BUILDING_IDS) expect(new Set([0, 1, 2, 3].map((n) => JSON.stringify(at(n, b)))).size, b).toBeGreaterThanOrEqual(3);
  });
  const life = (stage: number, id: BuildingId, seconds: number, talk?: (h: HubLife, desk: Desk, t: number) => void) => { const m = map('hub', 1, stage), s = scene(m), h = new HubLife(), out: { t: number; cue: Cue }[] = [], b = m.interactables.find((i) => i.data.building === id)!, desk = { loop() {}, duck: {}, stop() {}, play: (cue: Cue) => out.push({ t: s.now + (cue.when ?? 0), cue }) } as unknown as Desk; Object.assign(s.me!, { x: b.x, z: b.z }); for (let t = 0; t < seconds; t += 0.1) { s.now = t; talk?.(h, desk, t); h.update(s, desk); } return out.filter((x) => Math.hypot(x.cue.at!.x - b.x, x.cue.at!.z - b.z) < 0.1); };
  it('Brannoc hämmert ab Stufe 2 in Mustern aus 3–5 Schlägen alle 20–45 s, im Gespräch nie', () => {
    expect(life(1, 'smithy', 300)).toEqual([]); const hits = life(2, 'smithy', 600), rows: number[][] = []; for (const h of hits) { expect(h.cue.name).toBe('forge_hammer'); const r = rows.at(-1); if (r && h.t - r.at(-1)! < 2) r.push(h.t); else rows.push([h.t]); } expect(rows.length).toBeGreaterThanOrEqual(12); for (const r of rows) { expect(r.length).toBeGreaterThanOrEqual(3); expect(r.length).toBeLessThanOrEqual(5); } for (let i = 1; i < rows.length; i++) { expect(rows[i]![0]! - rows[i - 1]![0]!).toBeGreaterThanOrEqual(20); expect(rows[i]![0]! - rows[i - 1]![0]!).toBeLessThan(46); }
    expect(life(3, 'smithy', 300, (h, d, t) => { if (t === 0) h.talking(true, d); })).toEqual([]);
  });
  it('kalte Esse, Tropfen und klappernde Plane auf Stufe 0, tiefe Glocke auf Stufe 3', () => { const names = (stage: number, id: BuildingId) => [...new Set(life(stage, id, 400).map((x) => x.cue.name))]; expect(names(0, 'smithy')).toEqual(['sig_forge_dead']); expect(names(0, 'sanctuary')).toEqual(['sc_sanctum_near']); expect(names(0, 'market')).toEqual(['sc_hub_mid']); expect(names(3, 'sanctuary')).toEqual(['sc_valtheris_far']); });
});
