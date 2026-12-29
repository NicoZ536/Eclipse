/** Lagen am Helden: Was obenauf liegt, bleibt in jeder Handlung obenauf. Der Schal schlägt nicht über die Kapuze, das Haar fällt über den Umhang, die Bahn liegt vor dem Beinschutz. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { ClassId } from '../src/contracts/ids';
import type { FigureLook } from '../src/contracts/sim';
import { createFigure } from '../src/render/figures';
import { B } from '../src/render/figures/core/rig';
import { qualityFor } from '../src/render/quality';
import { MOVES, abilitiesOf, heroActor } from './figures.griff.kit';

interface Sim { def: { name: string; first: number }; n: number }
type Peek = { S: { p: THREE.Vector3[]; q: THREE.Quaternion[] }; chains: { sims: Sim[] }; root: THREE.Object3D; update(a: unknown, dt: number, s: null): void; dispose(): void };
/** Spielt jede Handlung der Klasse mit dieser Waffe und ruft `see` je Bild */
function play(id: ClassId, look: Partial<FigureLook> & Pick<FigureLook, 'weapon'>, see: (f: Peek, act: string) => void, run = false) {
  const random = Math.random; Math.random = () => 0.5;
  try {
    for (const t of run ? [{ name: 'run', clip: 'run', act: '', time: [0, 1.6, 0] as const }] : abilitiesOf(id, look.weapon)) {
      const a = heroActor({ id, look: { armorTier: 3, weaponTier: 3, tint: '#5a3fa0', ...look } }) as unknown as Record<string, any>, f = createFigure(a as never, qualityFor('high')) as unknown as Peek, [w, c, r] = t.time!; let z = 0;
      for (let i = 0; i < 40; i++) f.update(a, 1 / 60, null);
      a.anim = { clip: t.clip, t: 0, dur: run ? 0.6 : w + c + r, seq: 2 }; if (!run) a.action = { id: t.act, phase: 'windup', t: 0, windup: w, active: c, recover: r, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 };
      for (let s = 0; s < w + c + r; s += 1 / 60) { a.anim.t += 1 / 60; if (a.action) { a.action.t += 1 / 60; a.action.phase = a.action.t < w ? 'windup' : a.action.t < w + c ? 'active' : 'recover'; } if (run) { z += 5.5 / 60; f.root.position.z = z; } f.update(a, 1 / 60, null); see(f, t.name); }
      f.dispose();
    }
  } finally { Math.random = random; }
}
const chain = (f: Peek, name: string) => f.chains.sims.find((s) => s.def.name === name)!;

describe('Stofflagen der Helden', () => {
  it.each(['daggers', 'shortsword', 'shadowblades'] as const)('Schattenläufer mit %s: Der Schal steigt in keiner Bewegung über die Kapuze', (weapon) => {
    const up = new THREE.Vector3(), hood = new THREE.Vector3(), random = Math.random; let most = -1, at = '';
    try {
      for (const t of [...MOVES, ...abilitiesOf('shade', weapon)]) {
        let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const a = heroActor({ id: 'shade', look: { weapon, armorTier: 3, weaponTier: 3, tint: '#5a3fa0' } }) as unknown as Record<string, any>, f = createFigure(a as never, qualityFor('high')) as unknown as Peek, [w, c, r] = t.time ?? [0, 0, 0], long = t.time ? w + c + r : t.dur ?? 1.6;
        for (let i = 0; i < 40; i++) f.update(a, 1 / 60, null);
        Object.assign(a, { guarding: !!t.guard, downed: !!t.downed, dead: !!t.dead, deadT: 0, anim: { clip: t.clip ?? 'idle', t: 0, dur: t.time ? long : t.dur ?? 0, seq: 2 }, action: t.time ? { id: t.act, phase: 'windup', t: 0, windup: w, active: c, recover: r, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } : null });
        for (let s = 0; s < long; s += 1 / 60) {
          a.anim.t += 1 / 60; if (a.dead) a.deadT += 1 / 60; if (a.action) { a.action.t += 1 / 60; a.action.phase = a.action.t < w ? 'windup' : a.action.t < w + c ? 'active' : 'recover'; }
          f.root.position.x += (Math.sin(t.dir ?? 0) * (t.speed ?? 0)) / 60; f.root.position.z += (Math.cos(t.dir ?? 0) * (t.speed ?? 0)) / 60; f.update(a, 1 / 60, null);
          if (up.set(0, 1, 0).applyQuaternion(f.S.q[B.chest]!).y < 0.55) continue; // Rolle, Überschlag, Sturz
          hood.set(0, 0.27, 0).applyQuaternion(f.S.q[B.head]!).add(f.S.p[B.head]!); for (const name of ['taa', 'tba']) { const q = chain(f, name); for (let i = 1; i < q.n; i++) { const h = f.S.p[q.def.first + i]!.y - hood.y; if (h > most) { most = h; at = `${t.name} ${s.toFixed(2)} s`; } } }
        }
        f.dispose();
      }
    } finally { Math.random = random; }
    expect(most, at).toBeLessThan(0.05); // kniend mit gesenktem Kopf liegt er im Nacken auf
  }, 90_000);
  it('Arkanistin: Die Haarspitzen bleiben hinter dem Umhang', () => {
    for (const armorTier of [1, 3, 5]) play('arcanist', { weapon: 'staff', armorTier }, (f) => {
      const hair = chain(f, 'hbb'), cape = chain(f, 'capeb'), tip = f.S.p[hair.def.first + hair.n - 1]!; // Tiefe des Umhangs auf der Höhe der Haarspitze
      for (let i = 0; i + 1 < cape.n; i++) { const a = f.S.p[cape.def.first + i]!, b = f.S.p[cape.def.first + i + 1]!; if (tip.y <= a.y && tip.y >= b.y) expect(tip.z - (a.z + ((b.z - a.z) * (a.y - tip.y)) / (a.y - b.y || 1))).toBeLessThan(0.01); }
    }, true);
  }, 60_000);
  it('Wächter: Die vordere Bahn liegt im Lauf vor beiden Schenkeln', () => {
    const p = new THREE.Vector3();
    play('guardian', { weapon: 'hammer', gear: { legs: 'a_legs_rampart' } }, (f) => {
      const s = chain(f, 'tab');
      for (let i = 1; i < s.n; i++) { const c = f.S.p[s.def.first + i]!; for (const [hip, knee] of [[B.legL, B.shinL], [B.legR, B.shinR]] as const) { const a = f.S.p[hip]!, b = f.S.p[knee]!, k = Math.min(1, Math.max(0, (a.y - c.y) / (a.y - b.y || 1))); p.lerpVectors(a, b, k); if (Math.abs(p.x - c.x) < 0.12) expect(c.z - p.z, `Glied ${i}`).toBeGreaterThan(0.08); } }
    }, true);
  }, 60_000);
  it('Arkanistin: Kein Knick des Umhangs steht länger als einen Augenblick durch das Haar', () => {
    const out = new THREE.Vector3(), p = new THREE.Vector3(); let run = 0, most = 0, where = '';
    for (const weapon of ['staff', 'crystal'] as const) play('arcanist', { weapon }, (f, act) => {
      const S = f.S, hair = chain(f, 'hbb'), cape = chain(f, 'capeb'); let through = false; out.set(0, 0, -1).applyQuaternion(S.q[B.chest]!);
      for (let i = 1; i < cape.n; i++) { p.copy(S.p[cape.def.first + i]!); for (let k = 0; k + 1 < hair.n; k++) { const a = S.p[hair.def.first + k]!, l = S.p[hair.def.first + k + 1]!.clone().sub(a), w = p.clone().sub(a), lo = l.dot(out), wo = w.dot(out); l.addScaledVector(out, -lo); w.addScaledVector(out, -wo); const t = w.dot(l) / (l.lengthSq() || 1); if (t < 0 || t > 1 || w.addScaledVector(l, -t).length() > 0.1) continue; if (wo - lo * t > 0.03) through = true; } }
      run = through ? run + 1 : 0; if (run > most) { most = run; where = `${weapon} ${act}`; }
    });
    expect(most, where).toBeLessThanOrEqual(6);
  }, 90_000);
  it('Arkanistin: Im Ausweichsprung bleibt das Haar über dem Umhang, in jeder Fassung', () => {
    const random = Math.random, out = new THREE.Vector3(), n = new THREE.Vector3(), on = new THREE.Vector3(), tri = new THREE.Triangle(); let frames = 0, under = 0, most = 0;
    try {
      for (let seed = 1; seed <= 24; seed++) {
        let r = seed * 7919, run = 0; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
        const a = heroActor({ id: 'arcanist', look: { weapon: 'crystal', armorTier: 3, weaponTier: 3, tint: '#5a3fa0' } }) as unknown as Record<string, any>, f = createFigure(a as never, qualityFor('high')) as unknown as Peek;
        for (let i = 0; i < 30; i++) f.update(a, 1 / 60, null); a.anim = { clip: 'dodge', t: 0, dur: 0.42, seq: 2 };
        const all = f.chains.sims, rows = (name: RegExp) => all.filter((s) => name.test(s.def.name)), cape = rows(/^cape/), hair = rows(/^hb/); expect(cape.length).toBeGreaterThan(1); expect(hair.length).toBeGreaterThan(1);
        for (let k = 0; k < 25; k++) {
          a.anim.t += 1 / 60; f.update(a, 1 / 60, null); const P = f.S.p; let deep = 0; out.set(0, 0, -1).applyQuaternion(f.S.q[B.chest]!);
          for (let c = 0; c + 1 < cape.length; c++) { const p = cape[c]!, q = cape[c + 1]!, at = (s: Sim, i: number) => P[s.def.first + i]!; for (let i = 0; i + 1 < p.n; i++) for (const [x, y, z] of [[at(p, i), at(q, i), at(p, i + 1)], [at(q, i), at(q, i + 1), at(p, i + 1)]] as const) {
            tri.set(x, y, z).getNormal(n); if (n.dot(out) < 0) n.negate(); for (const h of hair) for (let j = 1; j < h.n; j++) { const d = on.copy(at(h, j)).sub(x).dot(n); if (d > -0.01 || d < -0.3) continue; if (tri.containsPoint(on.copy(at(h, j)).addScaledVector(n, -d))) deep = Math.max(deep, -d); }
          } }
          frames++; run = deep > 0.03 ? run + 1 : 0; if (run) under++; most = Math.max(most, run);
        }
        f.dispose();
      }
    } finally { Math.random = random; }
    expect(under / frames).toBeLessThan(0.05); expect(most).toBeLessThanOrEqual(6); // vorher fast jedes zweite Bild
  }, 60_000);
  it('Stab: Sein hinteres Ende hebt den Umhang, statt ihn länger als einen Augenblick zu durchstoßen', () => {
    const out = new THREE.Vector3(), axis = new THREE.Vector3(), end = new THREE.Vector3(), l = new THREE.Vector3(), w = new THREE.Vector3(), at = new THREE.Vector3();
    for (const [id, weapon] of [['soulcaller', 'soulstaff'], ['arcanist', 'staff']] as const) {
      let run = 0, most = 0, where = '';
      play(id, { weapon }, (f, act) => {
        const S = f.S, tail = (f as unknown as { opts: { bulk: { tail: number } } }).opts.bulk.tail, hand = S.p[B.wpnR]!; expect(tail).toBeGreaterThan(0.3); axis.set(0, 0, -1).applyQuaternion(S.q[B.wpnR]!); end.copy(hand).addScaledVector(axis, tail - 0.03);
        const capes = f.chains.sims.filter((s) => s.def.name.startsWith('cape')); let through = false;
        for (const c of capes) {
          out.set(0, 0, -1).applyQuaternion(S.q[(c.def as unknown as { parent: number }).parent]!); if (at.copy(hand).sub(S.p[(c.def as unknown as { parent: number }).parent]!).dot(out) > 0.02) continue; // liegt schon hinter dem Rücken
          for (let i = 0; i + 1 < c.n; i++) { const a = S.p[c.def.first + i]!; l.copy(S.p[c.def.first + i + 1]!).sub(a); w.copy(end).sub(a); const lo = l.dot(out), wo = w.dot(out), lf = l.clone().addScaledVector(out, -lo), wf = w.clone().addScaledVector(out, -wo), t = wf.dot(lf) / (lf.lengthSq() || 1); if (t < 0 || t > 1) continue; if (wf.addScaledVector(lf, -t).length() < 0.1 && wo - lo * t > 0.02) through = true; }
        }
        run = through ? run + 1 : 0; if (run > most) { most = run; where = `${id} ${act}`; }
      });
      expect(most, where).toBeLessThanOrEqual(6); // Zehntelsekunde: So schnell schlägt der Stoff nach
    }
  }, 90_000);
  it('Wer gefallen ist, bei dem liegen Umhang und Haar auf dem Boden: weder wie ein Brett aufrecht noch darin versunken', () => {
    for (const [id, weapon] of [['guardian', 'sword_shield'], ['arcanist', 'staff'], ['soulcaller', 'soulstaff']] as const) for (const seed of [3, 7, 11]) { // die Fassungen des Sturzes sind gewürfelt
      const random = Math.random; let r = seed; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
      try {
        const a = heroActor({ id, look: { weapon, armorTier: 3, weaponTier: 3, tint: '#5a3fa0' } }) as unknown as Record<string, any>, f = createFigure(a as never, qualityFor('high')) as unknown as Peek;
        for (let i = 0; i < 40; i++) f.update(a, 1 / 60, null); a.dead = true; a.deadT = 0; a.anim = { clip: 'death', t: 0, dur: 1.2, seq: 5 };
        for (let i = 0; i < 300; i++) { a.deadT += 1 / 60; a.anim.t += 1 / 60; f.update(a, 1 / 60, null); }
        for (const s of f.chains.sims.filter((e) => /^(cape|hb)/.test(e.def.name))) { const tip = f.S.p[s.def.first + s.n - 1]!.y, note = `${id} ${seed} ${s.def.name}`; expect(tip, note).toBeLessThan(0.3); expect(tip, note).toBeGreaterThan(-0.15); }
        f.dispose();
      } finally { Math.random = random; }
    }
  }, 60_000);
});
