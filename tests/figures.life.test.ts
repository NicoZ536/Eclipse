/** Bewegungsschicht der Inhaltserweiterung (models/life_*): greift nie in die Berührung ein, lebt im Halten, läuft bei jeder Bildrate gleich. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { Actor } from '../src/contracts/sim';
import { qualityFor } from '../src/render/quality';
import { createFigure, figureModel } from '../src/render/figures';
import { fan, type Own } from '../src/render/figures/anim/clips';
import { C, newPose } from '../src/render/figures/anim/pose';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { CAPTAIN_LIFE } from '../src/render/figures/models/life_captains';
import { DESERT_LIFE } from '../src/render/figures/models/life_desert';
import { FROST_LIFE } from '../src/render/figures/models/life_frost';
import { MODELS } from '../src/render/figures/models';
import { aim, cast, draw, heft, inhale, landings, lurk, scrape, swing, type Life } from '../src/render/figures/models/life_kit';
import { SOLDIER_LIFE } from '../src/render/figures/models/life_soldiers';
import { WARDEN_LIFE } from '../src/render/figures/models/life_wardens';
import { Abilities, Enemies } from '../src/sim/registry';

/** Tafeln dürfen Figuren nennen, deren Etappe auf diesem Zweig noch fehlt */
const ALL = Object.fromEntries(Object.entries({ ...FROST_LIFE, ...WARDEN_LIFE, ...CAPTAIN_LIFE, ...SOLDIER_LIFE, ...DESERT_LIFE }).filter(([id]) => id in MODELS)) as Record<string, Life>, BOSSES = Object.keys(ALL).filter((id) => ALL[id]!.stagger), MOBS = Object.keys(ALL).filter((id) => !ALL[id]!.stagger), V = () => new THREE.Vector3(), JOINTS = ['hips', 'chest', 'head', 'handR', 'handL'];
/** Spielt eine Aktion und liest nach jedem Bild die Gelenke */
function film(id: string, act: string, clip: string, [w, a, r]: [number, number, number], len: number, fps: number, dead = false) {
  const who = { ...IDLE_ACTOR, id: 7, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor, f = createFigure(who, qualityFor('high')), dt = 1 / fps; for (let i = 0; i < fps * 0.6; i++) f.update(who, dt, null);
  who.anim = { clip: clip as never, t: 0, dur: w + a + r, seq: 2 }; if (dead) { who.dead = true; who.hp = 0; } else who.action = { id: act, phase: 'windup', t: 0, windup: w, active: a, recover: r, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action'];
  const out: THREE.Vector3[][] = []; for (let i = 0; i < Math.round(len * fps); i++) { who.anim.t += dt; if (who.action) who.action.t += dt; f.update(who, dt, null); out.push(JOINTS.map((b) => f.bone!(b, V()) ?? f.bone!('neck', V())!)); } return out;
}
const still = <T>(f: () => T): T => { const r = Math.random; Math.random = () => 0.3; try { return f(); } finally { Math.random = r; } };

describe('Bewegungsschicht der Inhaltserweiterung', () => {
  it('ist an der Berührung null', () => {
    for (const [n, add] of Object.entries({ heft: heft(1.5), aim: aim(1), cast: cast(1.2, 3), scrape: scrape(1.4), swing: swing(1.3), lurk: lurk(1.2), draw: draw(1.2), inhale: inhale(1.2) })) for (const u of [0, 1, 1.06, 1.2, 2.5]) { const p = newPose(); add(p, 1.234, u); expect(Math.max(...p.map(Math.abs)), `${n} bei ${u}`).toBeLessThan(1e-6); }
  });
  it.each(Object.keys(ALL))('%s: jede eigene Bewegung ist stetig und alle Angaben greifen', (id) => {
    const m = figureModel(id as never, null, 1), sets = { ...m.clips, ...m.moves } as Record<string, Own>, L = ALL[id]!;
    for (const k of Object.keys(L.wind ?? {})) expect(sets[k] || Object.values(L.moves ?? {}).some((x) => x.from === k), `${id}: ${k} gibt es nicht`).toBeTruthy(); for (const k of Object.keys(L.as ?? {})) expect(m.moves?.[k], `${id}: ${k}`).toBeDefined();
    for (const [k, o] of Object.entries(sets)) for (const v of fan(o)) { const add = v.o?.add; if (!add) continue; const end = v.o?.phased === false ? 1 : 3, T = v.o?.dur ?? 1.6, n = 960; let a = newPose(), b = newPose(); add(a, 0, 0); for (let i = 1; i <= n; i++) { b.fill(0); add(b, (i / n) * T, (i / n) * end); for (let c = 0; c < C.N; c++) expect(Math.abs(b[c]! - a[c]!), `${id} ${k} Kanal ${c} bei ${((i / n) * end).toFixed(2)}`).toBeLessThan(0.09); [a, b] = [b, a]; } }
  });
  it.each(BOSSES)('%s ringt im Taumeln, statt zu erstarren', (id) => {
    const f = still(() => film(id, 'stagger', 'stagger', [0, 0, 3.6], 3.4, 60)); let way = 0, low = Infinity, high = -Infinity; for (let i = 60; i < f.length; i++) { way += f[i]![2]!.distanceTo(f[i - 1]![2]!); low = Math.min(low, f[i]![0]!.y); high = Math.max(high, f[i]![0]!.y); }
    expect(way, 'Weg des Kopfs').toBeGreaterThan(0.6); expect(high - low, 'Heben und Einbrechen der Hüfte').toBeGreaterThan(0.05);
  });
  it.each(MOBS)('%s holt sichtbar aus', (id) => {
    for (const ab of Enemies.get(id as never).abilities) { const d = Abilities.get(ab), f = still(() => film(id, ab, d.anim, [d.windup, d.active, d.recover], d.windup, 60)); let best = 0; for (let j = 0; j < JOINTS.length; j++) { const l = V().set(Infinity, Infinity, Infinity), h = V().set(-Infinity, -Infinity, -Infinity); for (const p of f) { l.min(p[j]!); h.max(p[j]!); } best = Math.max(best, h.distanceTo(l)); } expect(best, `${ab}`).toBeGreaterThan(0.14); }
  });
  it('läuft bei 30 und 120 Bildern gleich', () => {
    for (const [id, act] of [['snow_warden', 'stagger'], ['forge_warden', 'stagger'], ['cap_surgeon', 'stagger'], ['crown_archer', 'wa_bolt'], ['frost_weaver', 'we_snuff'], ['sol_medic', 'medic_salve']] as const) { const d = act === 'stagger' ? null : Abilities.get(act), t: [number, number, number] = d ? [d.windup, d.active, d.recover] : [0, 0, 3], len = d ? d.windup : 2.6, [a, b] = [30, 120].map((fps) => still(() => film(id, act, d?.anim ?? 'stagger', t, len, fps)).at(-1)!); JOINTS.forEach((n, i) => expect(a![i]!.distanceTo(b![i]!), `${id} ${act} ${n}`).toBeLessThan(0.12)); }
  });
  it('findet, wann der Leib beim Sterben aufschlägt', () => { expect(landings({ k: [{ u: 0.1, hip: [0, -0.05, 0] }, { u: 0.4, hip: [0, -0.5, 0] }, { u: 0.6, hip: [0, -0.52, 0] }, { u: 0.8, hip: [0, -0.8, 0] }], o: { dur: 2 } })).toEqual([0.8, 1.6]); });
  it('kniet beim gezielten Schuss und schießt steil ins Vordach', () => {
    const last = (act: string) => { const d = Abilities.get(act); return still(() => film('crown_archer', act, 'bow', [d.windup, d.active, d.recover], d.windup - 0.02, 60)).at(-1)!; }; expect(last('wa_bolt')[0]!.y).toBeLessThan(last('wa_icicles')[0]!.y - 0.15);
  });
});
