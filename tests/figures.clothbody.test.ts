/** Stoff bleibt Stoff: Er dehnt sich nicht, schlägt nicht durch den Körper und kommt zur Ruhe – bei jeder Figur, auch in Kehrtwenden, Hieben und Rolle. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { CLASS_IDS, CLASS_WEAPONS } from '../src/contracts/ids';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { HERO_MODELS, MODELS } from '../src/render/figures/models';
import { qualityFor } from '../src/render/quality';
import { isBoss } from './figures.helper';

const DT = 1 / 60, v = new THREE.Vector3(), q = new THREE.Quaternion();
const weaponOf = (id: string) => (CLASS_IDS.includes(id as never) ? CLASS_WEAPONS[id as (typeof CLASS_IDS)[number]][0] : ({ c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' } as Record<string, string>)[id]);
/** Lauf mit Kehrtwenden bis 2,2 s, schwerer Hieb bis 3 s, Rolle bis 3,45 s, dann Ruhe */
function measure(id: string) {
  const random = Math.random; Math.random = () => 0.5; const hero = id in HERO_MODELS, a = { ...IDLE_ACTOR, kind: hero ? 'player' : 'enemy', defId: id, look: hero ? { weapon: weaponOf(id), armorTier: 3, weaponTier: 2, tint: '#5a3fa0' } : null, stats: { maxHp: 100 }, hp: 100, boss: isBoss(id) ? { id, phase: 1, phases: 3, transition: 0 } : null } as unknown as Actor, f = createFigure(a, qualityFor('medium')) as any; Math.random = random;
  const { S } = f, sims: any[] = f.chains?.sims ?? [], out = { chains: sims.length, stretch: 0, through: [] as string[], shiver: [] as string[] }; if (!sims.length) { f.dispose(); return out; }
  let t = 0, seq = 1, clip = '', yaw = 0, x = 0, z = 0; const side = new Map<number, number>(), calm: number[][] = [];
  const set = (c: string, dur: number, act = false) => { if (clip === c) return; clip = c; a.anim = { clip: c, t: 0, dur, seq: ++seq } as Actor['anim']; a.action = act ? ({ id: 't', phase: 'windup', t: 0, windup: 0.3, active: 0.15, recover: 0.35, aim: yaw, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']) : null; };
  while (t < 6) {
    t += DT; a.anim.t += DT; let speed = 0, want = yaw; if (t < 2.2) { set('run', 0.6); speed = 5.5; want = Math.floor(t / 0.4) % 2 ? 3 : 0; } else if (t < 3) set('heavy', 0.8, true); else if (t < 3.45) { set('dodge', 0.45); speed = 9; } else set('idle', 1);
    const d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); yaw += Math.sign(d) * Math.min(Math.abs(d), 14 * DT); x += Math.sin(yaw) * speed * DT; z += Math.cos(yaw) * speed * DT; f.root.position.set(x, 0, z); f.root.rotation.y = yaw; f.update(a, DT, null);
    const row: number[] = []; for (const s of sims) {
      const k = s.def.parent, r = s.def.radial; q.copy(S.q[k]).invert();
      for (let i = 1; i < s.n; i++) { const b = s.def.first + i; out.stretch = Math.max(out.stretch, Math.abs(S.p[b].distanceTo(S.p[b - 1]) / (s.len[i - 1] * S.s[k]) - 1)); v.copy(S.p[b]).sub(S.p[k]).applyQuaternion(q); row.push(v.x, v.y, v.z); if (r && s.def.collide) { const o = v.x * r[0] + v.y * r[1] + v.z * r[2], was = side.get(b) ?? o; if (was < -0.02 && o >= -0.02 && r[1] === 0) out.through.push(`${s.def.name} ${i} bei ${t.toFixed(2)} s (${clip})`); side.set(b, o); } }
    }
    if (t > 5) calm.push(row);
  }
  // Zittern: Richtungswechsel von Bild zu Bild mit sichtbarem Hub, obwohl die Figur ruhig steht
  for (let j = 0; j < (calm[0]?.length ?? 0); j++) { let turns = 0; for (let i = 2; i < calm.length; i++) { const p = calm[i - 1]![j]! - calm[i - 2]![j]!, n = calm[i]![j]! - calm[i - 1]![j]!; if (p * n < 0 && Math.min(Math.abs(p), Math.abs(n)) > 0.0007) turns++; } if (turns > 6) out.shiver.push(`Wert ${j}: ${turns} Richtungswechsel`); }
  f.dispose(); return out;
}
describe('Stoff und Körper', () => {
  for (const id of [...Object.keys(HERO_MODELS), ...Object.keys(MODELS)]) it(id, () => {
    const r = measure(id); if (process.env.STOFF) console.log(`STOFF ${id}: Ketten ${r.chains}, Dehnung ${(r.stretch * 100).toFixed(1)} %, Durchgänge ${r.through.length} ${r.through.slice(0, 3).join('; ')}, Zittern ${r.shiver.length} ${r.shiver[0] ?? ''}`);
    expect(r.stretch, 'Dehnung').toBeLessThan(0.01); expect(r.shiver, 'Zittern in Ruhe').toEqual([]); expect(r.through, 'Stoff durch den Körper').toEqual([]);
  }, 30000);
});
