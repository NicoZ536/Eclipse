/** Bewegung der Helden, Begleiter und Bewohner an ihren echten Modellen: Füße stehen, Übergänge rucken nicht, die Bildrate ändert nichts. Gegner und Bosse: figures.motion. */
import './packs.all';
import './modelle.dateien';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import '../src/sim/content';
import { Abilities } from '../src/sim/registry';
import { createFigure, createNpcFigure, figureModel } from '../src/render/figures';
import { bakeMove, stancePose } from '../src/render/figures/anim/clips';
import { C, sampleClip } from '../src/render/figures/anim/pose';
import { LOAD } from '../src/render/figures/anim/timing';
import { PEOPLE, SIGNATURE } from '../src/render/figures/anim/people';
import { speech, stirsFor } from '../src/render/figures/anim/stir';
import { B } from '../src/render/figures/core/rig';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { CHAIN, HEROES, REVERSALS, TOES, jerk, play, slide, whip, type Step } from './figures.motion.kit';

const v = new THREE.Vector3();

describe('Bewegung der Helden und Bewohner', () => {
  beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(0.5); }); afterEach(() => { vi.restoreAllMocks(); });

  it('Füße stehen fest: im Gang, im Lauf und beim Anhalten', () => {
    for (const [id, w] of HEROES) {
      expect(slide(id, w, [{ t: 0, run: [0, 1.6] }], 2, 0.8), `${id} geht`).toBeLessThan(9); expect(slide(id, w, [{ t: 0, run: [0, 5.2] }], 1.6, 0.7), `${id} läuft`).toBeLessThan(9);
      expect(slide(id, w, [{ t: 0, run: [0, 5.2] }, { t: 1, run: null }], 1.9, 0.9), `${id} hält`).toBeLessThan(12);
    }
  });
  it('dreht sich im Stand mit Schritten statt auf Rollen', () => {
    let lifts = 0; const up = [false, false]; play('guardian', 'sword_shield', [{ t: 0.1, face: 2.6 }], 1.4, 120, (f) => { TOES.forEach((b, i) => { const h = f.S.p[b].y > f.S.rest[b].y + 0.03; if (h && !up[i]) lifts++; up[i] = h; }); }); expect(lifts).toBeGreaterThan(1); expect(slide('guardian', 'sword_shield', [{ t: 0.1, face: 2.6 }], 1.4, 0)).toBeLessThan(30); // vorher rutschten die Sohlen einen Meter
  });
  it('Übergänge rucken nicht: Schlagfolge, Schlag aus dem Lauf, Rolle', () => {
    for (const [id, w] of HEROES) {
      expect(jerk(id, w, CHAIN, 1.8), `${id} Folge`).toBeLessThan(170); // vorher bis 730
      expect(jerk(id, w, [{ t: 0, run: [0, 5.2] }, { t: 0.6, act: ['attack1', 0.13, 0.1, 0.22] }, { t: 1.2, roll: 0 }, { t: 1.6, run: null }], 2.2), `${id} Lauf`).toBeLessThan(120); // vorher bis 718
    }
  });
  it('Umkehr aus dem Lauf: Hüfte und Brust verdrehen sich nicht in einem Bild und springen nicht zur Seite', () => {
    // Die Geschwindigkeit geht dabei durch null; vorher kippte die ganze Vorlage in diesem einen Bild (Brust bis 45 rad/s, 1700 m/s²)
    for (const [id, w] of HEROES) for (const form of REVERSALS) for (const fps of [60, 120]) {
      const r = whip(id, w, form, fps), at = `${id} ${form[0]} bei ${fps}`; expect(r.turn, at).toBeLessThan(form[4] ? 20 : 10); expect(r.push, at).toBeLessThan(90);
    }
  });
  it('dieselbe Bewegung bei 60 und 120 Bildern', () => {
    for (const [id, w] of HEROES) {
      const rec = (fps: number) => { const out: number[] = []; let n = 0; play(id, w, [{ t: 0, run: [0, 5.2] }, { t: 0.9, act: ['attack1', 0.2, 0.1, 0.3] }], 1.8, fps, (f) => { if (++n % (fps / 60) === 0) for (let i = 0; i <= B.toeR; i++) out.push(f.S.p[i].x, f.S.p[i].y, f.S.p[i].z); }); return out; };
      const a = rec(60), b = rec(120); let sum = 0; for (let i = 0; i < a.length; i += 3) sum += Math.hypot(a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!); expect((sum / (a.length / 3)) * 100, id).toBeLessThan(2);
    }
  });
  it('Knie und Ellbogen bleiben gebeugt, Füße über dem Boden, in jede Richtung', () => {
    const w = new THREE.Vector3(), bend = (S: any, a: number, b: number, c: number) => v.copy(S.p[a]).sub(S.p[b]).angleTo(w.copy(S.p[c]).sub(S.p[b])) * 57.3;
    for (const [id, weapon] of HEROES) for (const roll of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
      let low = 9, stiff = 0; play(id, weapon, [{ t: 0.1, roll }, { t: 0.7, act: ['heavy', 0.3, 0.14, 0.34] }, { t: 1.6, hurt: 1 }], 2, 60, (f) => { const S = f.S; for (const b of [B.footL, B.footR]) low = Math.min(low, S.p[b].y); for (const [a, b, c] of [[B.legL, B.shinL, B.footL], [B.legR, B.shinR, B.footR], [B.armL, B.foreL, B.handL], [B.armR, B.foreR, B.handR]]) stiff = Math.max(stiff, bend(S, a!, b!, c!)); });
      expect(low, `${id} ${roll}`).toBeGreaterThan(0.02); expect(stiff, `${id} ${roll}`).toBeLessThan(176);
    }
  });
  it('nie dieselbe Fassung zweimal hintereinander', () => {
    vi.restoreAllMocks(); for (const [id, w] of HEROES) {
      const seen: unknown[] = []; play(id, w, Array.from({ length: 8 }, (_, i) => ({ t: 0.1 + i * 0.5, act: ['attack1', 0.12, 0.1, 0.2] as Step['act'] })), 4.2, 30, (f, _t, _dt, a) => { if (a.action && a.action.t < 0.05) seen.push(f.lastOf.get('attack1')); });
      const list = seen.filter((m, i) => i === 0 || m !== seen[i - 1]); expect(list.length, id).toBeGreaterThanOrEqual(8); expect(new Set(list).size, id).toBeGreaterThan(1);
    }
  });
  it('Rolle, Kehrtwende und Drehen auf der Stelle: kein Fuß gleitet', () => {
    const run: Step[] = [{ t: 0, run: [0, 5.2] }];
    for (const [id, w] of HEROES.slice(0, 2)) {
      expect(slide(id, w, [...run, { t: 0.5, roll: 0 }, { t: 0.95, run: null }], 1.6, 0.45), `${id} Rolle`).toBeLessThan(24);
      expect(slide(id, w, [...run, { t: 1, run: [Math.PI * 0.98, 5.2] }], 1.7, 0.95), `${id} Kehrtwende`).toBeLessThan(16);
      expect(slide(id, w, [{ t: 0.5, face: Math.PI * 0.9 }], 1.5, 0.5), `${id} Drehung`).toBeLessThan(10);
    }
  });
  it('auch die Arkanistin setzt sauber auf, kein Bein schlägt um', () => {
    const run: Step[] = [{ t: 0, run: [0, 5.2] }], roll: Step[] = [...run, { t: 0.5, roll: 0 }, { t: 0.95, run: null }], back: Step[] = [...run, { t: 1, run: [Math.PI * 0.98, 5.2] }];
    expect(slide('arcanist', 'staff', roll, 1.6, 0.45), 'Arkanist Rolle').toBeLessThan(14); // vorher 30 cm
    expect(jerk('guardian', 'sword_shield', back, 1.7), 'Wächter Wende').toBeLessThan(45); // vorher 72: Fuß in einem Bild versetzt
    for (const [id, w] of HEROES) expect(jerk(id, w, roll, 1.6), `${id} Rolle`).toBeLessThan(52);
  });
  it('Ausweichen aus dem Stand: dieselbe Seite bei jeder Bildrate, auch wenn die Drehung erst im Gang ist', () => {
    for (const fps of [30, 60, 120]) for (const [to, side] of [[0, 'front'], [Math.PI, 'back'], [-Math.PI, 'back'], [Math.PI / 2, 'left'], [-Math.PI / 2, 'right']] as const) {
      const a: any = { ...IDLE_ACTOR, defId: 'shade', look: { weapon: 'daggers', armorTier: 3, weaponTier: 2, tint: '#5a3fa0' }, stats: { maxHp: 100 }, hp: 100, statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }, f: any = createFigure(a as Actor, qualityFor('medium')), dt = 1 / fps; for (let i = 0; i < 10; i++) f.update(a, dt, null);
      a.anim = { clip: 'dodge', t: 0, dur: 0.42, seq: 2 }; a.facing = to; a.action = { id: 'dodge', phase: 'active', t: 0, windup: 0, active: 0.3, recover: 0.12, aim: to, aimX: 0, aimZ: 0, targetId: 0, hit: 0 }; let turned = 0;
      for (let t = dt; t < 0.12; t += dt) { a.anim.t = t; f.root.rotation.y = to * Math.min(1, t * 30); f.update(a, dt, null); if (side !== 'front') turned = Math.max(turned, Math.abs(Math.sin((f.root.rotation.y + f.body.lag) / 2))); }
      expect(f.flee, `${fps} B, ${to.toFixed(1)}`).toBe(side); expect(turned, `Leib dreht sich mit, ${fps} B, ${to.toFixed(1)}`).toBeLessThan(0.2); f.dispose();
    }
  });
  it('Regungen zwischen den Kämpfen: jede beginnt und endet in der Haltung', () => {
    for (const id of [...HEROES.map(([id]) => id), 'npc_corvin']) {
      const f: any = createFigure({ ...IDLE_ACTOR, defId: id, team: 'foes', look: null } as Actor, qualityFor('medium')), quad = f.quad, st = f.stance, l = stirsFor(f.model); f.dispose(); expect(l.alert.length + l.talk.length, id).toBeGreaterThan(0);
      for (const g of [...l.calm, ...l.alert]) { const c = bakeMove(g, st, quad), p = new Float32Array(C.N); for (const u of [0, 1]) { sampleClip(c, u, p); for (let i = 0; i < C.N; i++) expect(Math.abs(p[i]! - st[i]!), `${id} ${u} Kanal ${i}`).toBeLessThan(0.02); } }
    }
  });
  it('Trinken führt die freie Hand zum Mund und hält den Lauf nicht auf; ein Schlag bricht es ab', () => {
    const sip = (steps: Step[]) => { let at: number | null = null, near = 9, late = 9; play('shade', 'daggers', steps, 1.8, 60, (f, t) => { if (at === null) { at = t; f.emote('drink'); } const d = f.S.p[B.handL].distanceTo(f.S.p[B.head]); if (t < 1.2) near = Math.min(near, d); else late = Math.min(late, d); }); return { near, late }; };
    const stand = sip([]), run = sip([{ t: 0, run: [0, 5] }]), cut = sip([{ t: 0.1, act: ['attack1', 0.13, 0.1, 1.4] }]); expect(stand.near).toBeLessThan(0.42); expect(run.near).toBeLessThan(0.45); expect(stand.late).toBeGreaterThan(stand.near); expect(cut.near).toBeGreaterThan(stand.near + 0.05);
  });
  it('Bewohner sprechen mit den Händen, solange eine Zeile läuft', () => {
    const roam = (until: number) => { const f: any = createNpcFigure('corvin', qualityFor('medium')), a: any = { ...IDLE_ACTOR, team: 'heroes', defId: 'npc_corvin', statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }, was = new THREE.Vector3(); let way = 0; speech.until = until; for (let n = 0; n < 240; n++) { a.anim.t += 1 / 60; f.update(a, 1 / 60, null); const h = f.S.p[B.handL]; if (n > 30) way += was.distanceTo(h); was.copy(h); } f.dispose(); speech.until = 0; return way; };
    const talk = roam(performance.now() + 1e6), idle = roam(0); expect(talk).toBeGreaterThan(idle * 2); expect(talk).toBeGreaterThan(0.4);
  });
  it('Nach einem langen Trefferstopp holt der Schlag auf, ohne zu springen', () => {
    const f: any = createFigure({ ...IDLE_ACTOR, kind: 'player', team: 'heroes', defId: 'guardian', look: { weapon: 'sword_shield', armorTier: 3, weaponTier: 2, tint: '#5a3fa0' } } as unknown as Actor, qualityFor('medium')), dt = 1 / 60, w = 0.25, L = 0.95;
    const a: any = { ...IDLE_ACTOR, kind: 'player', team: 'heroes', defId: 'guardian', look: { weapon: 'sword_shield', armorTier: 3, weaponTier: 2, tint: '#5a3fa0' }, statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }; for (let i = 0; i < 40; i++) f.update(a, dt, null);
    a.action = { id: 't', phase: 'windup', t: 0, windup: w, active: 0.1, recover: 0.6, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }; a.anim = { clip: 'heavy', t: 0, dur: L, seq: 2 }; let most = 0, was = 0;
    for (let t = dt; t < L - 0.05; t += dt) { a.anim.t = a.action.t = t; f.update(a, t > w && t < w + 0.2 ? dt * 0.06 : dt, null); if (t > w + 0.2) most = Math.max(most, f.animT - was); was = f.animT; }
    expect(most).toBeLessThan(dt * 2); expect(Math.abs(f.animT - a.anim.t)).toBeLessThan(0.05); f.dispose();
  });
  it('Begleiter und Bewohner: eigene Szenen je Person, je Fähigkeit ein anderes Ausholen', () => {
    for (const [id, own] of Object.entries(PEOPLE)) { expect(own.calm!.length, id).toBeGreaterThan(1); const others = Object.entries(PEOPLE).filter(([k]) => k !== id).flatMap(([, o]) => o.calm!); for (const m of own.calm!) expect(others.includes(m), id).toBe(false); }
    for (const [id, moves] of Object.entries(SIGNATURE)) { const st = stancePose(figureModel(id, null, 1).style), seen: [string, Float32Array][] = []; for (const [act, own] of Object.entries(moves)) { expect(Abilities.find(act), act).toBeTruthy(); const p = new Float32Array(C.N); sampleClip(bakeMove(own, st), LOAD, p); for (const [was, q] of seen) { let d = 0; for (const c of [C.R, C.L]) d = Math.max(d, Math.hypot(p[c]! - q[c]!, p[c + 1]! - q[c + 1]!, p[c + 2]! - q[c + 2]!)); expect(d, `${act} gegen ${was}`).toBeGreaterThan(0.2); } seen.push([act, p]); } }
  });
});
