/** Figuren der Wüste: Grenzen, eigene Bewegungen, Treffer nach vorn und die Zustände, die man sehen muss (offener Panzer, starre Statue, Spiegel vorn oder zur Seite, volles Gefäß, Nesrins Phasen und ihre Binde). */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import type { GameSession } from '../src/contracts/app';
import type { AnimClip, BossId, EnemyId, StatusId } from '../src/contracts/ids';
import { qualityFor } from '../src/render/quality';
import { createFigure, createNpcFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { stirsFor } from '../src/render/figures/anim/stir';
import '../src/sim/content';
import { Abilities, Enemies } from '../src/sim/registry';

const FOES = ['dune_walker', 'sand_jackal', 'glass_beetle', 'mirror_bearer', 'lamp_moth', 'oil_carrier', 'tomb_guard'] as const, LEADERS = ['chain_marshal', 'light_keeper'] as const, IDS = [...FOES, ...LEADERS], V = () => new THREE.Vector3();
type Id = (typeof IDS)[number]; type Fig = ReturnType<typeof createFigure>; type Inner = { S: { p: THREE.Vector3[]; q: THREE.Quaternion[]; s: Float32Array } };
interface Play { clip: AnimClip; act?: string; time?: [number, number, number]; t: number; phase?: number; session?: GameSession; status?: StatusId; dead?: boolean; guard?: boolean; each?: (f: Fig, t: number) => void }
const leader = (id: Id) => (LEADERS as readonly string[]).includes(id), actor = (id: Id, phase = 1) => ({ ...IDLE_ACTOR, id: 7, kind: 'enemy', team: 'foes', defId: id as EnemyId, stats: { maxHp: 100 }, hp: 100, boss: leader(id) ? { id: id as BossId, phase, phases: 3, transition: 0 } : null, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }) as unknown as Actor;
/** Spielt eine Aktion bis zur Zeit t nach ihrem Beginn */
function play(id: Id, { clip, act = '', time: [windup, active, recover] = [0, 0, 3.2], t, phase = 1, session, status, dead = false, guard = false, each }: Play): Fig {
  const a = actor(id, act === 'phase' ? phase - 1 : phase), f = createFigure(a, qualityFor('high')), dt = 1 / 60; if (status) a.statuses = [{ id: status, t: 9, dur: 9, stacks: 1, srcId: 0, value: 0 }]; a.guarding = guard; if (guard) a.anim.clip = 'guard'; for (let i = 0; i < 60; i++) { a.anim.t += dt; f.update(a, dt, session ?? null); }
  if (act === 'phase') a.boss!.phase = phase; a.dead = dead; if (clip !== a.anim.clip) a.anim = { clip, t: 0, dur: windup + active + recover, seq: 2 }; a.action = act ? ({ id: act, phase: 'windup', t: 0, windup, active, recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']) : null;
  for (let k = 1; k <= Math.round(t / dt); k++) { a.anim.t += dt; if (a.action) a.action.t += dt; f.update(a, dt, session ?? null); each?.(f, k * dt); } return f;
}
const inner = (f: Fig) => (f as unknown as Inner).S, at = (f: Fig, n: string) => f.bone!(n, V())!, tip = (f: Fig) => f.socket('weaponTip', V()), size = (f: Fig, id: Id, n: string) => inner(f).s[figureModel(id, null, 1).rig.id(n)]!, shown = (f: Fig, id: Id, n: string) => size(f, id, n) > 0.2;
const use = (id: Id, act: string, after = 0, o: Partial<Play> = {}) => { const d = Abilities.get(act); return play(id, { clip: d.anim as AnimClip, act, time: [d.windup, d.active, d.recover], t: d.windup + after, ...o }); };
const zone = (look: string, progress = 0, tags: string[] = []) => ({ state: { time: 0, tick: 0, actors: [], zones: [{ followId: 7, look, progress, tags, t: 1, life: 4 }] } }) as unknown as GameSession;

describe('Figuren der Wüste', () => {
  it.each(IDS)('%s bleibt in seinen Grenzen', (id) => { const m = figureModel(id, null, 1), tris = (m.geometry.userData.body as number) / 3; expect(m.key).toBe(id); expect(tris).toBeLessThan(leader(id) ? 20000 : 7000); expect(m.rig.names.length).toBeLessThan(128); });
  it.each(IDS)('%s hat zu jeder Fähigkeit eine eigene Bewegung, Tod und eigene Regungen', (id) => {
    const m = figureModel(id, null, 1), list = Enemies.get(id).abilities, seen = new Set<unknown>(); if (leader(id)) for (const k of ['intro', 'phase']) expect(m.moves?.[k], k).toBeTruthy(); else expect(m.clips?.spawn, 'Auftritt').toBeTruthy(); expect(m.clips?.death, 'Tod').toBeTruthy(); if (leader(id)) expect(m.clips?.stagger).toBeTruthy();
    for (const k of list) { const own = m.moves?.[k] ?? m.clips?.[Abilities.get(k).anim as AnimClip]; expect(own, k).toBeTruthy(); seen.add(own!.k); } expect(seen.size, 'jede anders').toBe(list.length); const s = stirsFor(m); expect(s.alert.length + s.calm.length).toBeGreaterThan(s.shared.alert + s.shared.calm);
  });
  it.each(IDS)('%s spielt alles ohne ungültige Knochen', (id) => {
    const each = (f: Fig) => { for (const q of inner(f).p) if (!(Number.isFinite(q.x + q.y + q.z) && q.length() < 9)) throw new Error(id); }; for (const act of Enemies.get(id).abilities) for (const phase of leader(id) ? [1, 2, 3] : [1]) use(id, act, 1.2, { each, phase }); play(id, { clip: 'spawn', t: 1, each }); for (const act of leader(id) ? ['intro', 'phase'] : []) play(id, { clip: 'roar', act, t: 3.2, phase: 2, each }); play(id, { clip: 'idle', t: 1.5, status: 'dazzled', each }); play(id, { clip: 'stagger', t: 1.5, each });
  });
  it('trifft im Bild der Auslösung nach vorn', () => {
    for (const [id, act, after, z, side, low] of [['dune_walker', 'dw_staff', 0, 1.5, 0.8, 1.1], ['dune_walker', 'dw_crook', 0, 1.4, 0.7, 0.6], ['mirror_bearer', 'mi_spear', 0.04, 1.5, 0.6, 1.2], ['tomb_guard', 'tg_slam', 0.04, 2, 0.6, 0.3], ['tomb_guard', 'tg_scythe', 0, 2.2, 0.7, 0.5], ['light_keeper', 'lk_slam', 0.04, 2, 0.4, 0.4], ['light_keeper', 'lk_hook', 0, 2.1, 0.5, 1.2]] as const) { const p = tip(use(id, act, after)); expect(p.z, `${act} reicht vor`).toBeGreaterThan(z); expect(Math.abs(p.x), `${act} zielt nach vorn`).toBeLessThan(side); expect(p.y, `${act} Höhe`).toBeLessThan(low); }
  });
  it('klappt den Panzer des Glaskäfers auf, solange er verwundbar ist', () => { const shut = play('glass_beetle', { clip: 'idle', t: 1 }), open = play('glass_beetle', { clip: 'idle', t: 1, session: zone('shell_open', 0.3) }), q = (f: Fig) => inner(f).q.map((k) => k.clone()), a = q(shut), b = q(open), names = figureModel('glass_beetle', null, 1).rig.names; expect(Math.max(...names.map((_n, i) => (names[i]!.startsWith('x_') ? a[i]!.angleTo(b[i]!) : 0)))).toBeGreaterThan(0.6); });
  it('lässt den Gruftwächter starr stehen, bis er erwacht', () => {
    const range = (status?: StatusId) => { let lo = Infinity, hi = -Infinity; play('tomb_guard', { clip: 'idle', t: 6, ...(status ? { status } : {}), each: (f, t) => { if (t > 1) { const y = at(f, 'handR').y + at(f, 'head').z; lo = Math.min(lo, y); hi = Math.max(hi, y); } } }); return hi - lo; }; expect(range('fortify'), 'starr').toBeLessThan(0.004); const eye = (status?: StatusId) => shown(play('tomb_guard', { clip: 'idle', t: 1.5, ...(status ? { status } : {}) }), 'tomb_guard', 'x_blick'); expect([eye('fortify'), eye()], 'Blick erst wach').toEqual([false, true]);
  });
  it('trägt den Spiegel zum Schutz vorn, sonst an der Seite', () => { const off = at(play('mirror_bearer', { clip: 'idle', t: 1 }), 'handL'), on = at(play('mirror_bearer', { clip: 'guard', t: 1, guard: true }), 'handL'); expect(on.x).toBeLessThan(off.x - 0.08); expect(on.z).toBeGreaterThan(off.z); });
  it('füllt Kasimirs Gefäß und zeigt es zerbrochen', () => {
    const f = (s?: GameSession) => play('chain_marshal', { clip: 'idle', t: 1, ...(s ? { session: s } : {}) }), jar = (p: number) => f(zone('jar_glow', p)), n = (g: Fig) => [0, 1, 2, 3, 4].filter((i) => shown(g, 'chain_marshal', 'x_stand' + i)).length; const low = jar(0.1), full = jar(1), none = f({ state: { time: 0, tick: 0, actors: [], zones: [] } } as unknown as GameSession);
    expect(n(full)).toBeGreaterThan(n(low)); expect(n(none)).toBe(0); expect(shown(full, 'chain_marshal', 'x_heil')).toBe(true); expect(shown(none, 'chain_marshal', 'x_heil')).toBe(false); expect(shown(none, 'chain_marshal', 'x_bruch')).toBe(true);
  });
  it('verwandelt Nesrin in jeder Phase sichtbar', () => {
    const [a, b, c] = [1, 2, 3].map((phase) => play('light_keeper', { clip: 'idle', t: 4, phase })) as [Fig, Fig, Fig], wide = (f: Fig) => Math.max(...[0, 1, 2, 3, 4, 5].map((i) => at(f, 'x_spiegel' + i).distanceTo(at(f, 'x_kranz')))), k = (f: Fig, n: string) => shown(f, 'light_keeper', n);
    expect([a, b, c].map((f) => k(f, 'x_tuch'))).toEqual([true, false, false]); expect([a, b, c].map((f) => k(f, 'x_haar'))).toEqual([false, true, true]); expect([a, b, c].map((f) => k(f, 'x_linse'))).toEqual([false, false, true]); expect(wide(b)).toBeGreaterThan(wide(a) + 0.3); for (let i = 0; i < 6; i++) expect(at(c, 'x_spiegel' + i).y, 'Ring über dem Kopf').toBeGreaterThan(at(c, 'head').y);
  });
  it('blendet Nesrin: Hand vor das Gesicht, die Spiegel hängen', () => { const f = play('light_keeper', { clip: 'stagger', t: 3 }), n = play('light_keeper', { clip: 'idle', t: 3 }), hang = (g: Fig) => at(g, 'x_kranz').y * 6 - [0, 1, 2, 3, 4, 5].reduce((s, i) => s + at(g, 'x_spiegel' + i).y, 0); expect(at(f, 'handL').distanceTo(at(f, 'head'))).toBeLessThan(0.55); expect(hang(f)).toBeGreaterThan(hang(n) + 0.3); });
  it('nimmt Nesrin am Ende die Binde ab und setzt sie hin', () => {
    const early = play('light_keeper', { clip: 'death', t: 0.8, dead: true, phase: 3 }), late = play('light_keeper', { clip: 'death', t: 7, dead: true, phase: 3 }), k = (f: Fig, n: string) => shown(f, 'light_keeper', n); expect([k(early, 'x_binde'), k(early, 'x_loseBinde')]).toEqual([true, false]); expect([k(late, 'x_binde'), k(late, 'x_loseBinde'), k(late, 'x_linse')]).toEqual([false, true, false]);
    expect(at(late, 'head').y - at(late, 'hips').y, 'sitzt aufrecht').toBeGreaterThan(0.4); expect(at(late, 'hips').y).toBeLessThan(0.75); expect((late as unknown as { root: THREE.Object3D }).root.visible).toBe(true);
  });
  it('sinkt im Tod zu Boden, ohne einzutauchen', () => { for (const id of IDS) { const f = play(id, { clip: 'death', t: id === 'light_keeper' ? 7 : 3, dead: true }); expect(at(f, 'head').y, id).toBeLessThan(figureModel(id, null, 1).height * 0.78); for (const b of ['handL', 'handR', 'hips']) if (figureModel(id, null, 1).rig.has(b)) expect(at(f, b).y, `${id} ${b}`).toBeGreaterThan(-0.03); } });
  it('gibt Tarik drei eigene Gesten und lässt die Lampe lotrecht hängen', () => {
    const m = figureModel('npc_tarik', null, 1); expect((m.geometry.userData.body as number) / 3).toBeLessThan(10500); expect(m.rest!.length).toBeGreaterThanOrEqual(3); expect(m.clips?.interact).toBeTruthy(); const f = createNpcFigure('tarik', qualityFor('high')), a = { ...IDLE_ACTOR, team: 'heroes', defId: 'npc_tarik', statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor, i = m.rig.id('x_handlampe');
    for (let k = 0; k < 900; k++) { f.update(a, 1 / 60, null); expect(V().set(0, 1, 0).applyQuaternion(inner(f).q[i]!).y).toBeGreaterThan(0.95); }
  });
});
