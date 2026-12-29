/** Stöße der Bosse und Zwischengegner: Im Bild des Treffers liegt die Waffenspitze in der angekündigten Bahn, in jeder Phase und jeder Fassung. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { EnemyId } from '../src/contracts/ids';
import { BOSS_IDS, CAPTAIN_IDS, MIDBOSS_IDS, MINI_BOSS_IDS } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { createFigure } from '../src/render/figures';
import { bakeMove } from '../src/render/figures/anim/clips';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { Abilities, Enemies } from '../src/sim/registry';

const DT = 1 / 120, /** halbe Breite der Klinge */ BLADE = 0.3;
/** Hier trifft nicht die rechte Waffe oder ihre Spitze ist eine Kette, die erst danach gerade liegt */
const OTHER = new Set(['to_shove@2', 'sg_lash', 'sg_lash@2', 'ka_thrust', 'ka_thrust@2', 'cm_lash', 'cm_lash@2', 'hv_push@2'/* breites Schaufelblatt */]);
const LORDS: EnemyId[] = [...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS.filter((id) => !(CAPTAIN_IDS as string[]).includes(id))];
const THRUSTS = LORDS.flatMap((id) => Enemies.get(id).abilities.filter((x) => Abilities.get(x).hits?.[0]?.shape.k === 'rect').map((x) => [id, x] as const));

/** Abstand der Spitze von der Mittellinie und ihre Weite nach vorn, je Fassung in den 45 ms um den Treffer */
function beside(id: EnemyId, act: string, phase: number): { side: number; far: number }[] {
  const def = Enemies.get(id), d = Abilities.get(act), at = d.windup + d.hits![0]!.at, out: { side: number; far: number }[] = [], tip = new THREE.Vector3();
  for (let nr = 0, fans = 1; nr < fans; nr++) {
    const a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, statuses: [], scale: def.scale, radius: def.radius, boss: def.boss ? { id, phase, phases: 3, transition: 0 } : null, midboss: def.boss ? undefined : { id, phase, phases: 2, transition: 0 }, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor;
    const f = createFigure(a, qualityFor('medium')) as any; f.time = 10; f.pick = (key: string, l: readonly never[]) => { if (key !== 'x') fans = Math.max(fans, l.length); return bakeMove(l[nr % l.length]!, f.stance, f.quad); };
    const step = () => { f.gestAt = f.stirAt = 1e9; f.update(a, DT, null); }; for (let i = 0; i < 60; i++) step();
    a.action = { id: act, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }; a.anim = { clip: d.anim, t: 0, dur: d.windup + d.active + d.recover, seq: 2 };
    let side = 99, far = 0; for (let t = DT; t < at + 0.045; t += DT) { a.anim.t = a.action.t = t; a.action.phase = t < d.windup ? 'windup' : 'active'; step(); if (t < at - 0.045) continue; f.root.updateMatrixWorld(true); f.socket('weaponTip', tip); if (tip.z > 0) side = Math.min(side, Math.abs(tip.x)); if (t >= at && tip.y < 2) far = Math.max(far, tip.z); }
    f.dispose(); out.push({ side, far });
  }
  return out;
}

describe('Stoß in die Bahn', () => {
  it.each(THRUSTS)('%s: %s', (id, act) => {
    const { w, l } = Abilities.get(act).hits![0]!.shape as { w: number; l: number }, def = Enemies.get(id), last = def.boss ? def.boss.phases.length + 1 : 2;
    for (let phase = 1; phase <= last; phase++) if (!OTHER.has(phase > 1 ? `${act}@2` : act)) for (const x of beside(id, act, phase)) { expect(x.side, `Phase ${phase}, neben der Bahn`).toBeLessThan(w / 2 + BLADE); expect(x.far, `Phase ${phase}, über ihr Ende hinaus`).toBeLessThan(l + 0.7); }
  });
});

/** Rundumschläge: Was die Figur schwingt, bleibt beim Treffer im Warnkreis; der halbe Leib des Getroffenen (0,45 m) und eine Klingenbreite sind frei */
const ROUND = LORDS.flatMap((id) => Enemies.get(id).abilities.filter((x) => { const d = Abilities.get(x); return Enemies.get(id).id !== 'hollow_stag' && d.aim === 'self' && d.hits?.[0]?.shape.k === 'circle' && x !== 'ka_stomp'/* der Fuß trifft, die Kette liegt nur am Boden */; }).map((x) => [id, x] as const));
describe('Rundumschlag im Warnkreis', () => {
  it.each(ROUND)('%s: %s', (id, act) => {
    const def = Enemies.get(id), d = Abilities.get(act), h = d.hits![0]!, r = (h.shape as { r: number }).r, at = d.windup + (h.at ?? 0), last = def.boss ? def.boss.phases.length + 1 : 2, tip = new THREE.Vector3();
    for (let phase = 1; phase <= last; phase++) for (let nr = 0, fans = 1; nr < fans; nr++) {
      const a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, statuses: [], scale: def.scale, radius: def.radius, boss: def.boss ? { id, phase, phases: 3, transition: 0 } : null, midboss: def.boss ? undefined : { id, phase, phases: 2, transition: 0 }, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor;
      const f = createFigure(a, qualityFor('low')) as any; f.time = 10; f.pick = (_k: string, l: readonly never[]) => { fans = Math.max(fans, l.length); return bakeMove(l[nr % l.length]!, f.stance, f.quad); }; const names = f.model.rig.names as string[], links = names.flatMap((n, i) => (/^x_glied/.test(n) ? [i] : []));
      const step = () => { f.gestAt = f.stirAt = 1e9; f.update(a, DT, null); }; for (let i = 0; i < 60; i++) step();
      a.action = { id: act, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']; a.anim = { clip: d.anim, t: 0, dur: d.windup + d.active + d.recover, seq: 2 };
      let far = 0; for (let t = DT; t < at + 0.045; t += DT) { a.anim.t = a.action!.t = t; a.action!.phase = t < d.windup ? 'windup' : 'active'; step(); if (t < at - 0.045) continue; if (links.length) for (const i of links) far = Math.max(far, Math.hypot(f.S.p[i].x, f.S.p[i].z) * f.root.scale.x); else { f.root.updateMatrixWorld(true); f.socket('weaponTip', tip); far = Math.max(far, Math.hypot(tip.x, tip.z)); } }
      f.dispose(); expect(far, `Phase ${phase}, Fassung ${nr}`).toBeLessThan(r + 0.65);
    }
  });
});
