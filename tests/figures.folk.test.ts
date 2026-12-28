/** Begleitete, Befreite und Träger: richtige Haltung zur Lage, geschlossene Schleifen, Hände an der Last, gleich bei jeder Bildrate. Dazu die eigenen Angriffe der Gegner und Zwischengegner. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { stancePose } from '../src/render/figures/anim/clips';
import { FOLK_ACTS, Folk, MANNERS, type FolkAct, type Manner } from '../src/render/figures/anim/folk';
import { C, bakeClip, newPose, sampleClip, type Pose } from '../src/render/figures/anim/pose';
import { bakeMove, fan } from '../src/render/figures/anim/clips';
import { quadStance } from '../src/render/figures/anim/quad';
import { CONTACT } from '../src/render/figures/anim/timing';
import { reel, strain, thud } from '../src/render/figures/models/midbosses_kit';
import { swell } from '../src/render/figures/models/enemies_b_moves';
import { qualityFor } from '../src/render/quality';
import { CLASS_WEAPONS, MIDBOSS_IDS } from '../src/contracts/ids';
import { TRADES } from '../src/render/figures/anim/trades';
import { ARMS } from '../src/render/figures/anim/arms';
import { listener } from '../src/render/figures/anim/stir';
import { heave, shove, tries } from '../src/render/figures/models/bosses_labour';
import { Abilities } from '../src/sim/registry';
import '../src/sim/content';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const actor = (o: Any): Any => ({ ...IDLE_ACTOR, id: 1, kind: 'summon', defId: 'ward_guest', team: 'players', npc: 'npc_maera', hp: 100, stats: { maxHp: 100 }, x: 0, z: 0, mem: {}, ...o });
const world = (actors: Any[], quest: Any = { marks: [], done: 0, complete: false }, interactables: Any[] = []): Any => ({ state: { actors, interactables, run: { quest } } });
/** Lässt die Haltungsebene `sec` Sekunden laufen; liefert Endhaltung und Regungen */
function run(a: Any, s: Any, sec: number, o: { fps?: number; speed?: number; name?: string; folk?: Folk; style?: 'staff' | 'shield' | 'bow' | 'dual' | 'great' } = {}) {
  const st = stancePose(o.style ?? 'staff'), acts: FolkAct[] = [], f = o.folk ?? new Folk(st, o.style ?? 'staff', o.name ?? 'npc_maera', (x) => acts.push(x)), P: Pose = newPose(), dt = 1 / (o.fps ?? 60);
  for (let i = 0; i < Math.round(sec / dt); i++) { P.set(st); f.apply(P, dt, 1, 1, o.speed ?? 0, a, s); }
  return { f, P, acts, now: (f as Any).now as Manner | null };
}
const foe = (d: number) => ({ team: 'foes', dead: false, kind: 'enemy', x: d, z: 0 }), hero = (d: number) => ({ team: 'players', dead: false, kind: 'player', x: -d, z: 0 });

describe('Menschen in Aufträgen', () => {
  it('alle Schleifen schließen ohne Sprung', () => {
    const st = stancePose('staff'); for (const [n, l] of Object.entries(MANNERS)) for (const m of l) { const c = bakeMove(m, st), a = newPose(), b = newPose(); sampleClip(c, 0, a); sampleClip(c, 0.99999, b); for (let i = 0; i < C.N; i++) expect(Math.abs(a[i]! - b[i]!), `${n} Kanal ${i}`).toBeLessThan(0.01); }
    for (const l of Object.values(FOLK_ACTS)) expect(l.length).toBeGreaterThan(0);
  });
  it('wählt die Haltung nach der Lage', () => {
    const a = actor({}), at = { marks: [{ x: 1, z: 0, done: false }], done: 0, complete: false };
    expect(run(a, world([hero(3)]), 1).now).toBe(null); expect(run(a, world([hero(20)]), 1).now).toBe('wait'); expect(run(a, world([hero(3), foe(3)]), 1).now).toBe('duck'); expect(run(a, world([hero(3), foe(8)]), 1).now).toBe('wary');
    expect(run(a, world([hero(3)], at), 1).now).toBe('pray'); expect(run(a, world([hero(3)], at), 1, { name: 'npc_ysolde' }).now).toBe('read'); expect(run(a, world([hero(3)], at), 1, { name: 'npc_brannoc' }).now).toBe('search'); expect(run(a, world([hero(3)], { ...at, marks: [], complete: true }), 1).now).toBe('wave');
    expect(run(actor({ mem: { folk: 'caged' } }), world([hero(4)]), 1).now).toBe('caged'); expect(run(actor({ mem: { folk: 'caged' } }), world([hero(30)]), 1).now).toBe('slump');
    expect(run(actor({ dead: true }), world([foe(2)]), 1).now).toBe(null); expect(run(a, world([hero(3), foe(3)]), 1, { speed: 3 }).now, 'läuft weiter, statt sich zu ducken').toBe(null);
  });
  it('winkt aus der Ferne und nimmt den Arm herunter, sobald jemand vor ihm steht', () => {
    const home = actor({ mem: { folk: 'home' } }); expect(run(home, world([hero(8)]), 1).now).toBe('wave'); expect(run(home, world([hero(3.3)]), 1).now).toBe(null);
  });
  it('erschrickt, wird getroffen, atmet auf und dankt', () => {
    const q = { marks: [], done: 0, complete: false }, a = actor({}), s = world([hero(3)], q), r = run(a, s, 1.5); expect(r.acts).toEqual([]);
    s.state.actors.push(foe(8)); run(a, s, 0.3, { folk: r.f }); expect(r.acts).toEqual(['startle']); a.hp = 80; run(a, s, 0.3, { folk: r.f }); expect(r.acts).toEqual(['startle', 'flinch']);
    s.state.actors.pop(); q.done = 1; run(a, s, 0.3, { folk: r.f }); expect(r.acts.at(-1)).toBe('relief');
    const c = actor({ mem: { folk: 'caged' } }), w = world([hero(3)]), k = run(c, w, 1); c.mem.folk = 'freed'; run(c, w, 0.3, { folk: k.f }); expect(k.acts).toEqual(['thank']); c.mem.folk = 'home'; run(c, w, 0.3, { folk: k.f }); expect(k.acts).toEqual(['thank', 'relief']);
  });
  it('trägt die Last mit beiden Händen und legt sie wieder ab', () => {
    for (const style of ['staff', 'shield', 'bow', 'dual', 'great'] as const) {
      const a = actor({ kind: 'player', defId: 'guardian' }), load = { state: 1, data: { by: 1, lift: true } }, s = world([a], { marks: [], carrier: 1 }, [load]), r = run(a, s, 1.5, { style }); expect(r.now).toBe('load'); expect(r.acts).toEqual(['lift']);
      for (const c of [C.R, C.L]) { expect(Math.abs(r.P[c]!), 'Hand vor der Brust').toBeLessThan(0.4); expect(r.P[c + 2]!).toBeGreaterThan(0.45); } expect(r.P[C.R + 1]!).toBeCloseTo(r.P[C.L + 1]!, 1); expect(r.P[C.two]!).toBeLessThan(0.02);
      load.state = 0; const e = run(a, s, 1.5, { style, folk: r.f }); expect(e.now).toBe(null); const st = stancePose(style); for (let i = 0; i < C.N; i++) expect(e.P[i]).toBeCloseTo(st[i]!, 3);
    }
  });
  it('kommt bei 30, 60 und 144 Bildern an derselben Haltung an und springt nie', () => {
    const go = (fps: number) => { const a = actor({}), s = world([hero(3)]), st = stancePose('staff'), f = new Folk(st, 'staff', 'npc_maera', () => {}), P = newPose(), Q = newPose(); (f as Any).seed = 0.3; Q.set(st); let most = 0; const dt = 1 / fps; for (let i = 0; i < fps * 3; i++) { if (i === fps) s.state.actors.push(foe(3)); P.set(st); f.apply(P, dt, 1, 1, 0, a, s); for (let c = 0; c < C.N; c++) most = Math.max(most, Math.abs(P[c]! - Q[c]!) / dt); Q.set(P); } return { P, most }; };
    const a = go(30), b = go(60), c = go(144); for (let i = 0; i < C.N; i++) { expect(Math.abs(a.P[i]! - b.P[i]!), `Kanal ${i}`).toBeLessThan(0.06); expect(Math.abs(c.P[i]! - b.P[i]!), `Kanal ${i}`).toBeLessThan(0.06); } for (const x of [a, b, c]) expect(x.most).toBeLessThan(12);
  });
  it('kostet niemanden sonst etwas: gewöhnliche Figuren haben keine Haltungsebene', () => { expect(Folk.wants(actor({ defId: 'wolf', kind: 'enemy' }), world([]))).toBe(false); expect(Folk.wants(actor({ kind: 'player', defId: 'guardian' }), world([], null))).toBe(false); expect(Folk.wants(actor({}), null)).toBe(false); expect(Folk.wants(actor({ kind: 'player', defId: 'guardian' }), { state: { actors: [] } } as Any), 'im Raum läuft noch kein Durchgang').toBe(false); });
});

describe('Tagwerk in der Zuflucht', () => {
  const hub = (actors: Any[]): Any => ({ ...world(actors), map: { regionId: 'hub' } });
  it('jeder Bewohner und jeder Begleiter hat eines, die Schleifen schließen', () => {
    expect(Object.keys(TRADES).sort()).toEqual(['c_arcanist', 'c_guardian', 'c_healer', 'c_hunter', 'npc_brannoc', 'npc_corvin', 'npc_maera', 'npc_talla', 'npc_veyra', 'npc_ysolde'].sort());
    for (const [n, t] of Object.entries(TRADES)) { const st = stancePose('focus'), c = bakeMove(t.k, st), a = newPose(), b = newPose(); sampleClip(c, 0, a); sampleClip(c, 0.99999, b); for (let i = 0; i < C.N; i++) expect(Math.abs(a[i]! - b[i]!), `${n} Kanal ${i}`).toBeLessThan(0.01); expect(t.work[0]).toBeGreaterThan(c.dur); expect(t.rest[0]).toBeGreaterThan(4); }
  });
  it('arbeitet in Schichten, hört für den Helden auf und grüßt ihn einmal', () => {
    const a = actor({ kind: 'companion', defId: 'npc_talla' }), h = hero(20), s = hub([h, foe(3)]), r = run(a, s, 1, { name: 'npc_talla' }); let work = 0, rest = 0; for (let i = 0; i < 240; i++) { if (run(a, s, 0.5, { folk: r.f, fps: 20 }).now === 'trade') work++; else rest++; }
    expect(work, 'trotz Trainingspuppe nebenan').toBeGreaterThan(rest); expect(rest).toBeGreaterThan(20); expect(r.acts).toEqual([]);
    h.x = -2; expect(run(a, s, 1, { folk: r.f }).now).toBe(null); expect(r.acts).toEqual(['greet']); h.x = -9; run(a, s, 1, { folk: r.f }); h.x = -2; run(a, s, 1, { folk: r.f }); expect(r.acts, 'nicht bei jedem Schritt aufs Neue').toEqual(['greet']);
  });
  it('nur in der Zuflucht', () => { const a = actor({ kind: 'companion', defId: 'ilvara' }); expect(Folk.wants(a, hub([]), 'c_arcanist')).toBe(true); expect(Folk.wants(a, { ...hub([]), map: { regionId: 'woods' } }, 'c_arcanist')).toBe(false); });
  it('zu jedem Umlauf der Schmiede klingen die Schläge', () => { let n = 0; const old = listener.tell; listener.tell = (x) => { expect(x).toMatchObject({ who: 'npc_brannoc', kind: 'calm', nr: 0, own: true }); n++; }; try { const a = actor({ kind: 'companion' }), r = run(a, hub([hero(20)]), 0.1, { name: 'npc_brannoc' }); (r.f as Any).working = true; (r.f as Any).shift = 99; run(a, hub([hero(20)]), 3.9 * 3 + 1, { folk: r.f }); } finally { listener.tell = old; } expect(n).toBe(4); });
});
describe('Eigene Schläge je Waffenart', () => {
  it('gehören zu vorhandenen Fähigkeiten, und keine zwei Waffen einer Klasse schlagen gleich', () => {
    for (const [cls, set] of Object.entries(ARMS)) { for (const id of Object.keys(set)) { const d = Abilities.find(id) as Any; expect(d, id).toBeTruthy(); expect(d.classId).toBe(cls); expect((CLASS_WEAPONS as Any)[cls]).toContain(d.weapon); } const seen = Object.values(set).flatMap((o) => fan(o)).map((m) => JSON.stringify(m.k)); expect(new Set(seen).size).toBe(seen.length); }
  });
  it('die Hand steht zum Treffer am Ziel, gleich bei jeder Bildrate', () => {
    for (const [cls, set] of Object.entries(ARMS)) for (const id of Object.keys(set)) { const d = Abilities.find(id) as Any, at: THREE.Vector3[] = []; for (const fps of [30, 60, 120]) {
      const f = createFigure(actor({ kind: 'player', defId: cls, look: { weapon: d.weapon, armorTier: 2, weaponTier: 2, tint: '#5a3fa0' } }), qualityFor('high')) as Any, a: Any = { ...IDLE_ACTOR, kind: 'player', defId: cls, hp: 100, stats: { maxHp: 100 }, anim: { clip: d.anim, t: 0, dur: d.windup + d.active + d.recover, seq: 1 }, action: { id, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } }, rnd = Math.random; Math.random = () => 0.3;
      try { const end = d.windup + d.active, n = Math.round(end * fps); for (let i = 1; i <= n; i++) { a.anim.t = a.action.t = (i / n) * end; f.update(a, end / n, null); } } finally { Math.random = rnd; } f.root.updateMatrixWorld(true); at.push(f.socket('chest', new THREE.Vector3()).clone()); f.dispose(); }
      expect(at[0]!.distanceTo(at[1]!), `${id} bei 30`).toBeLessThan(0.14); expect(at[2]!.distanceTo(at[1]!), `${id} bei 120`).toBeLessThan(0.1); expect(at[1]!.z, `${id} geht mit`).toBeGreaterThan(-0.25); }
  });
});
describe('Ringende Bosse', () => { it('Versuche steigen langsam, fallen schnell und enden bei null', () => { expect(heave(0)).toBe(0); expect(heave(1)).toBe(0); expect(heave(0.61)).toBeGreaterThan(0.95); let last = 0; for (let q = 0; q <= 1; q += 0.005) { const v = heave(q); expect(v).toBeGreaterThanOrEqual(0); expect(Math.abs(v - last)).toBeLessThan(0.04); last = v; } expect(tries(0, [[1, 1]])).toEqual([0, 0]); expect(shove(1, [2])[0]).toBe(0); expect(shove(2.12, [2])[0]).toBeGreaterThan(0.9); expect(shove(4, [2])[0]).toBe(0); }); });

const OWN = [...MIDBOSS_IDS, 'thorn_beast', 'ember_fiend', 'ash_shaman'];
describe('Eigene Angriffe mit Gewicht', () => {
  it('Spannung und Nachschwung lassen die Berührung unberührt', () => { for (const u of [0.98, 1, CONTACT, 1.2, 1.34, 3]) for (const t of [0, 0.37, 1.1]) { const p = newPose(); p.fill(0); strain()(p, t, u); for (const v of p) expect(Math.abs(v)).toBeLessThan(1e-6); } for (const f of [reel(), thud([0.4])]) { const p = newPose(); p.fill(0); f(p, 0, 0); for (const v of p) expect(Math.abs(v)).toBeLessThan(1e-6); } });
  it('die Selbstzündung schwillt an und ist zum Knall am größten', () => { let top = 0; for (let u = 0; u < 0.9; u += 0.01) { const v = swell(u); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1.001); if (u < 0.4) top = Math.max(top, v); } expect(top).toBeLessThan(0.5); expect(swell(1)).toBeGreaterThan(0.65); expect(swell(1.8)).toBe(0); });
  for (const id of OWN) it(`${id}: jede Bewegung ist stetig, begrenzt und endet in der Grundhaltung`, () => {
    const m = figureModel(id, null, 1), st = m.quad ? quadStance(m.key, m.stance) : stancePose(m.style, m.key, m.stance); expect(Object.keys(m.moves ?? {}).length).toBeGreaterThan(1);
    for (const [n, own] of Object.entries(m.moves!)) for (const v of fan(own)) {
      const c = bakeClip(st, v.k, v.o, !!m.quad), P = newPose(), Q = newPose(), end = c.phased || c.strike ? 3 : 1, N = 600; let jump = 0; for (let i = 0; i <= N; i++) { sampleClip(c, (i / N) * end, P); for (let k = 0; k < C.root; k++) { if (!Number.isFinite(P[k]!)) throw new Error(`${id}/${n}: Kanal ${k} ungültig`); if (i) jump = Math.max(jump, Math.abs(P[k]! - Q[k]!)); } Q.set(P); }
      expect(jump, `${id}/${n}`).toBeLessThan(0.16); if (end === 3) for (let k = 0; k < C.root; k++) expect(Math.abs(P[k]! - st[k]!), `${id}/${n} Ende, Kanal ${k}`).toBeLessThan(0.02);
    }
  });
  for (const id of OWN) it(`${id}: in der Figur gespielt bleibt alles heil, bei jeder Bildrate gleich`, () => {
    const m = figureModel(id, null, 1), tip = new THREE.Vector3(); for (const n of Object.keys(m.moves!).filter((k) => /^[a-z]{2}_[a-z0-9]+$/.test(k))) { const at: THREE.Vector3[] = []; for (const fps of [30, 60, 120]) {
      const f = createFigure(actor({ kind: 'enemy', defId: id, look: null }), qualityFor('high')) as Any, a: Any = { ...IDLE_ACTOR, kind: 'enemy', defId: id, hp: 100, stats: { maxHp: 100 }, anim: { clip: 'slam', t: 0, dur: 1.6, seq: 1 }, action: { id: n, phase: 'windup', t: 0, windup: 0.8, active: 0.2, recover: 0.6, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } }; const rnd = Math.random; Math.random = () => 0.3; // stets dieselbe Fassung
      try { for (let i = 0; i < fps * 0.8; i++) { a.anim.t = a.action.t = (i + 1) / fps; f.update(a, 1 / fps, null); } } finally { Math.random = rnd; } f.root.updateMatrixWorld(true); at.push(f.socket('chest', tip).clone()); expect(tip.length()).toBeLessThan(6); f.dispose(); }
      expect(at[0]!.distanceTo(at[1]!), `${n} bei 30 Bildern`).toBeLessThan(0.12); expect(at[2]!.distanceTo(at[1]!), `${n} bei 120 Bildern`).toBeLessThan(0.08); }
  });
});
