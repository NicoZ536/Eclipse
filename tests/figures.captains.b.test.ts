/** Hauptleute aus Aschelande, Zitadelle und Frostkrone: Grenzen, Waffe am Ort des Treffers, sichtbare Wandlung, die Regeln am Körper (Ketten, Dreibein, Spiegelbild, drei Pelze). */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import type { GameSession } from '../src/contracts/app';
import type { AnimClip, CaptainId } from '../src/contracts/ids';
import { qualityFor } from '../src/render/quality';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import '../src/sim/content';
import { Abilities, Enemies } from '../src/sim/registry';

const IDS = ['cap_powder', 'cap_chainer', 'cap_watcher', 'cap_twins', 'cap_quarter'] as const satisfies readonly CaptainId[], V = () => new THREE.Vector3();
type Fig = ReturnType<typeof createFigure>; type Id = (typeof IDS)[number] | 'twin_image';
interface Play { clip: AnimClip; act: string; time: [number, number, number]; t: number; phase?: number; session?: GameSession; dead?: boolean; id?: Id; each?: (f: Fig, t: number) => void }
const actor = (id: Id, phase = 1) => ({ ...IDLE_ACTOR, id: 7, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, boss: id === 'twin_image' ? null : { id, phase, phases: 2, transition: 0 }, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }) as unknown as Actor;
/** Spielt eine Aktion bis zur Zeit t nach ihrem Beginn */
function play(id: Id, { clip, act, time: [windup, active, recover], t, phase = 1, session, dead = false, each }: Play): Fig {
  const a = actor(id, phase), f = createFigure(a, qualityFor('high')), dt = 1 / 60; for (let i = 0; i < 60; i++) f.update(a, dt, session ?? null);
  if (act === 'phase') a.boss!.phase = 2; a.dead = dead; a.anim = { clip, t: 0, dur: windup + active + recover, seq: 2 }; a.action = dead ? null : ({ id: act, phase: 'windup', t: 0, windup, active, recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']);
  for (let k = 1; k <= Math.round(t / dt); k++) { a.anim.t += dt; if (a.action) a.action.t += dt; f.update(a, dt, session ?? null); each?.(f, k * dt); } return f;
}
const at = (f: Fig, n: string) => f.bone!(n, V())!, tip = (f: Fig) => f.socket('weaponTip', V()), size = (f: Fig, id: Id, n: string) => (f as unknown as { S: { s: Float32Array } }).S.s[figureModel(id, null, 1).rig.id(n)]!;
/** Fähigkeit mit ihren wirklichen Zeiten, `after` Sekunden nach dem Auslösen */
const use = (id: Id, act: string, after = 0, o: Partial<Play> = {}) => { const d = Abilities.get(act); return play(id, { clip: d.anim as AnimClip, act, time: [d.windup, d.active, d.recover], t: d.windup + after, ...o }); };
const furs = (n: number, top = '') => ({ state: { time: 0, tick: 0, actors: [], zones: [{ followId: 7, look: n ? 'fur_' + top : 'fur_bare', tags: ['mark', 'fur', `layers:${n}`] }] } }) as unknown as GameSession;

describe('Hauptleute (Aschelande, Zitadelle, Frostkrone)', () => {
  it.each(IDS)('%s bleibt in seinen Grenzen', (id) => { const m = figureModel(id, null, 1); expect((m.geometry.userData.body as number) / 3).toBeLessThan(20000); expect(m.rig.names.length).toBeLessThan(128); expect(m.key).toBe(id); });
  it.each(IDS)('%s hat zu jeder Fähigkeit eine eigene Bewegung', (id) => {
    const m = figureModel(id, null, 1), seen = new Set<unknown>(), list = Enemies.get(id).abilities; for (const k of ['intro', 'phase']) expect(m.moves?.[k], k).toBeTruthy(); for (const k of ['stagger', 'death'] as AnimClip[]) expect(m.clips?.[k], k).toBeTruthy();
    for (const k of list) { const own = m.moves?.[k] ?? m.clips?.[Abilities.get(k).anim as AnimClip]; expect(own, k).toBeTruthy(); seen.add(own!.k); } expect(seen.size).toBeGreaterThanOrEqual(list.length - (id === 'cap_twins' ? 1 : 0)); // Ausfall und dreifacher Stich sind mit Absicht derselbe Stoß
  });
  it.each(IDS)('%s spielt alles ohne ungültige Knochen', (id) => { for (const act of [...Enemies.get(id).abilities, 'intro', 'phase']) { const own = act === 'intro' || act === 'phase', o: Partial<Play> = { each: (f) => { for (const q of (f as unknown as { S: { p: THREE.Vector3[] } }).S.p) if (!(Number.isFinite(q.x + q.y + q.z) && q.length() < 9)) throw new Error(`${id}/${act}`); } }; if (own) play(id, { clip: 'roar', act, time: [0, 0, 3.2], t: 3.2, ...o }); else use(id, act, 1.2, o); } });
  it('trifft im Bild der Auslösung nach vorn', () => {
    for (const [id, act, after, z, side, low] of [['cap_powder', 'ap_poke', 0.04, 1.6, 0.4, 1.1], ['cap_powder', 'ap_fuse', 0, 0.9, 0.5, 0.3], ['cap_twins', 'ha_lunge', 0.18, 2, 0.5, 1.7], ['cap_twins', 'ha_feint', 0.25, 2, 0.5, 1.7], ['cap_twins', 'ha_bow', 0.04, 1.5, 0.7, 1.4], ['cap_watcher', 'tw_aim', 0, 1.2, 0.3, 1.2], ['cap_watcher', 'tw_snap', 0, 1.2, 0.3, 1.2], ['cap_watcher', 'tw_volley', 0, 1.1, 0.4, 1.4]] as const) { const p = tip(use(id, act, after)); expect(p.z, `${act} reicht vor`).toBeGreaterThan(z); expect(Math.abs(p.x), `${act} zielt nach vorn`).toBeLessThan(side); expect(p.y, `${act} Höhe`).toBeLessThan(low); }
    const back = tip(use('cap_twins', 'ha_bow', 0.85)); expect(back.z, 'Verbeugung trifft auch hinten').toBeLessThan(-1); const butt = tip(use('cap_watcher', 'tw_butt', 0.04)); expect(butt.z, 'der Kolben führt, die Bogenseite liegt hinten').toBeLessThan(0.6);
    const bund = use('cap_quarter', 'ot_keys', 0.05), S = (bund as unknown as { S: { p: THREE.Vector3[]; q: THREE.Quaternion[] } }).S, i = figureModel('cap_quarter', null, 1).rig.id('x_key0'), key = V().set(0, -0.78, 0).applyQuaternion(S.q[i]!).add(S.p[i]!); expect(key.z, 'Schlüssel').toBeGreaterThan(1.2); expect(Math.abs(key.x)).toBeLessThan(0.81); /* liegt genau bei 0,8: Rechner runden dort verschieden */ const l = at(use('cap_quarter', 'ot_ladle'), 'wpnL'); expect(l.z, 'Kelle').toBeGreaterThan(0.6); expect(l.y).toBeLessThan(1);
    const kick = at(use('cap_powder', 'ap_roll', 0.07), 'footR'); expect(kick.z, 'Tritt').toBeGreaterThan(0.3); expect(kick.y).toBeGreaterThan(0.15);
  });
  it('lässt Bodos Ketten dort ankommen, wo der Boden warnt', () => {
    const end = (f: Fig) => [at(f, 'x_kr12'), at(f, 'x_kl10')] as const, [s] = end(use('cap_chainer', 'kn_swing', 0.05)); expect(s.z, 'Schwung vorn').toBeGreaterThan(1.8); expect(Math.abs(s.x)).toBeLessThan(1.4);
    const [r, l] = end(use('cap_chainer', 'kn_lash', 0.8)); for (const p of [r, l]) { expect(p.z, 'Bahn').toBeGreaterThan(2); expect(p.y).toBeLessThan(0.6); } expect(r.x).toBeLessThan(-0.4); expect(l.x).toBeGreaterThan(0.4); const [h] = end(use('cap_chainer', 'kn_haul', 0.05)); expect(h.z, 'Einholen').toBeGreaterThan(2.4); expect(Math.abs(h.x)).toBeLessThan(0.6);
    let gap = 0; use('cap_chainer', 'kn_charge', 1.5, { each: (f) => { for (let i = 1; i < 13; i++) gap = Math.max(gap, at(f, 'x_kr' + i).distanceTo(at(f, 'x_kr' + (i - 1)))); } }); expect(gap, 'Kette reißt nicht').toBeLessThan(0.45);
    const a = actor('cap_chainer'), f = createFigure(a, qualityFor('high')); for (let i = 0; i < 120; i++) { f.root.position.z += 0.06; f.update(a, 1 / 60, null); } expect(at(f, 'x_kr12').z - f.root.position.z, 'schleift beim Gehen hinterher').toBeLessThan(0);
  });
  it('bricht das Joch, klappt das zweite Bogenpaar aus, zündet die Lunten und lässt die Scherben steigen', () => {
    for (const [id, bone, on] of [['cap_chainer', 'x_joch0', false], ['cap_powder', 'x_funke2', true], ['cap_powder', 'x_blick', true], ['cap_twins', 'x_scherbe0', true], ['cap_twins', 'x_riss', true]] as const) { const one = play(id, { clip: 'idle', act: '', time: [0, 0, 0], t: 0.2 }), two = play(id, { clip: 'roar', act: 'phase', time: [0, 0, 3.2], t: 3.2 }); expect(size(one, id, bone) > 0.3, `${bone} vorher`).toBe(!on); expect(size(two, id, bone) > 0.3, `${bone} nachher`).toBe(on); }
  });
  it('stellt Selmas Dreibein zum Zielen auf den Boden und legt es danach an', () => { const f = use('cap_watcher', 'tw_aim', -0.3), S = (f as unknown as { S: { p: THREE.Vector3[]; q: THREE.Quaternion[] } }).S, m = figureModel('cap_watcher', null, 1).rig; for (const i of [0, 1, 2]) { const k = m.id('x_bein' + i), foot = V().set(0, -1.04, 0).applyQuaternion(S.q[k]!).add(S.p[k]!); expect(foot.y, `Bein ${i}`).toBeLessThan(0.12); expect(foot.y).toBeGreaterThan(-0.06); } });
  it('zeigt Spiegelbilder genau wie Hanno, nur ohne Schatten, auch in der zweiten Phase', () => {
    const own = { ...actor('twin_image'), ownerId: 3 } as Actor, boss = { ...actor('cap_twins', 2), id: 3 } as Actor, s = { state: { time: 0, tick: 0, actors: [boss, own], zones: [] } } as unknown as GameSession, f = createFigure(own, qualityFor('high')), g = createFigure(boss, qualityFor('high')); for (let i = 0; i < 300; i++) { f.update(own, 1 / 60, s); g.update(boss, 1 / 60, s); }
    expect(size(f, 'twin_image', 'x_riss')).toBeGreaterThan(0.5); expect(size(f, 'twin_image', 'x_scherbe3')).toBeGreaterThan(0.5); expect(f.root.children.filter((c) => c.castShadow).length).toBe(0); expect(g.root.children.filter((c) => c.castShadow).length).toBe(1); expect((f as unknown as { model: { geometry: unknown } }).model.geometry, 'ein Netz für alle').toBe((g as unknown as { model: { geometry: unknown } }).model.geometry); expect(figureModel('twin_image', null, 1).moves).toBe(figureModel('cap_twins', null, 1).moves);
  });
  it('wirft Ottmars Pelze einzeln ab, in jeder Reihenfolge, und zieht sie wieder an', () => {
    const HEAVY = 0, LIGHT = 1, SIGNS = 2, a = actor('cap_quarter'), f = createFigure(a, qualityFor('high')), run = (n: number, top: string, t: number) => { for (let i = 0; i < t * 60; i++) f.update(a, 1 / 60, furs(n, top)); }, k = (i: number) => size(f, 'cap_quarter', `x_p${i}_b`), worn = () => [HEAVY, LIGHT, SIGNS].map((i) => k(i) > 0.5);
    run(3, 'light', 0.5); expect(worn()).toEqual([true, true, true]); expect(k(LIGHT), 'der weiße liegt außen').toBeGreaterThan(1.1); run(2, 'heavy', 0.6); expect(at(f, 'x_p1_b').z, 'fällt nach hinten').toBeLessThan(-0.4); expect(at(f, 'x_p1_b').y).toBeLessThan(0.6); run(2, 'heavy', 1); expect(worn()).toEqual([true, false, true]); run(1, 'ability', 1.6); expect(worn()).toEqual([false, false, true]); run(0, '', 1.6); expect(worn()).toEqual([false, false, false]);
    run(3, 'ability', 1.4); expect(worn()).toEqual([true, true, true]); expect(k(SIGNS), 'jetzt liegt der mit den Zeichen außen').toBeGreaterThan(1.2); run(2, 'light', 1.6); expect(worn()).toEqual([true, true, false]); run(1, 'heavy', 1.6); expect(worn()).toEqual([true, false, false]);
  });
  it('sinkt im Tod zu Boden, ohne einzutauchen', () => { for (const id of IDS) { const f = play(id, { clip: 'death', act: '', time: [0, 0, 3.4], t: 3.4, dead: true }); expect(at(f, 'head').y, id).toBeLessThan(figureModel(id, null, 1).height * 0.75); for (const b of ['handL', 'handR', 'hips']) expect(at(f, b).y, `${id} ${b}`).toBeGreaterThan(-0.02); } });
});
