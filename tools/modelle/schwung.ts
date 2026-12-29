/** Misst, ob eine Handlung lebt: Ausholen, Kraftkette, Wucht, Starre, Rucke, Fußgleiten, Ausklang. Zahlen ersetzen das Ansehen nicht, sie zeigen, wo man zuerst hinsehen muss. */
import type { Actor, FigureLook } from '../../src/contracts/sim';
import { CLASS_WEAPONS, type ClassId, type WeaponType } from '../../src/contracts/ids';
import type { AbilityDef } from '../../src/contracts/defs';
import { createFigure } from '../../src/render/figures';
import { IDLE_ACTOR } from '../../src/render/figures/figure';
import { HERO_MODELS } from '../../src/render/figures/models';
import { qualityFor } from '../../src/render/quality';
import '../../src/sim/content';
import { Abilities, Classes, Enemies } from '../../src/sim/registry';

const FPS = 120, DT = 1 / FPS, LEAD = 0.6, TAIL = 0.6;
export interface Swing {
  id: string; act: string; /** Sekunden: Ausholen, Wirkung, Erholung */ time: [number, number, number];
  /** Weg von Hüfte und Händen beim Ausholen, in Anteilen der Körpergröße */ load: number;
  /** höchstes Tempo der Waffenspitze (m/s) und wann, gemessen ab dem Treffer (ms) */ peak: number; peakAt: number;
  /** Wann Hüfte und Brust am schnellsten drehen und Hand und Waffe am schnellsten sind, ab dem Treffer (ms). In einer Kraftkette folgen sie aufeinander */ chain: number[];
  /** längste Zeit ohne sichtbare Bewegung (ms), solange die Handlung läuft */ still: number;
  /** größter Sprung der Winkelgeschwindigkeit von Bild zu Bild (rad/s) und das Gelenk */ jolt: number; joint: string;
  /** größter Weg eines aufgesetzten Fußes (cm) */ slide: number; /** welcher Fuß und bis wann (ms) */ slideAt: string;
  /** Bewegung in den 0,3 s nach dem Ende, Anteil am Mittel der Handlung */ ring: number;
  /** größte Verdrehung der Brust gegen die Füße (Grad) und wann (ms) */ twist: number; twistAt: number;
}
interface Fig { model: { rig: { names: string[]; kind?: string }; height: number; tip?: number[] }; S: { p: { x: number; y: number; z: number }[]; q: { x: number; y: number; z: number; w: number }[]; rest: { y: number }[] }; root: { position: { x: number; z: number } }; update(a: Actor, dt: number, s: null): void; socket(name: string, out: unknown): unknown; dispose(): void }

/** Handlungen einer Figur: Gegner und Bosse aus ihrem Eintrag, Helden mit allen Waffen und Fähigkeiten */
export function actsOf(id: string): { def: AbilityDef; look: FigureLook | null }[] {
  if (id in HERO_MODELS && !id.startsWith('c_')) {
    const kits = CLASS_WEAPONS[id as ClassId] as readonly WeaponType[], look = (weapon: WeaponType) => ({ weapon, armorTier: 3, weaponTier: 2, tint: '#5a3fa0' }) as unknown as FigureLook;
    const c = Classes.get(id as ClassId), own = new Set([...c.abilities, ...c.ultimates].map((a) => a.id)); // manche Fähigkeit nennt ihre Klasse nicht selbst
    return Abilities.all().filter((d) => (d.weapon ? kits.includes(d.weapon) : own.has(d.id) || d.classId === id)).flatMap((def) => (def.weapon ? [def.weapon] : kits.slice(0, 1)).map((w) => ({ def, look: look(w) })));
  }
  return (Enemies.find(id)?.abilities ?? []).flatMap((n) => { const def = Abilities.find(n); return def ? [{ def, look: null }] : []; });
}

export async function swing(id: string, def: AbilityDef, look: FigureLook | null, V: new () => { x: number; y: number; z: number }, /** Kampfphase eines Bosses */ phase = 1): Promise<Swing> {
  const hero = !!look, L = def.windup + def.active + def.recover, boss = Enemies.find(id)?.boss;
  const a = { ...IDLE_ACTOR, kind: hero ? 'player' : 'enemy', team: hero ? 'heroes' : 'foes', defId: id, look, stats: { maxHp: 100 }, hp: 100, statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 }, boss: boss ? { id, phase, phases: 3, transition: 0 } : null, midboss: { id, phase, phases: 2, transition: 0 } } as unknown as Actor;
  const f = createFigure(a, qualityFor('medium')) as unknown as Fig, names = f.model.rig.names, quad = f.model.rig.kind === 'quad', H = f.model.height, at = (...n: string[]) => n.map((x) => names.indexOf(x)).find((i) => i >= 0) ?? 0;
  const hips = at('hips', 'root'), chest = at('chest'), hand = quad ? at('head') : at('handR', 'foreR'), joints = names.map((n, i) => ({ n, i })).filter(({ n }) => !/^(x_|cape|coat|skirt|mantel|hair|zopf|schal)|\d$/.test(n)).slice(0, 26), feet = ['toeR', 'toeL', 'footR', 'footL'].map((n) => names.indexOf(n)).filter((i) => i >= 0).slice(0, 2);
  const T = def.windup, tip = new V(), last = joints.map(({ i }) => ({ x: 0, y: 0, z: 0, q: { x: 0, y: 0, z: 0, w: 1 }, w: [0, 0, 0] as number[], i })), foot = feet.map(() => ({ on: false, x: 0, z: 0, d: 0 }));
  const home = new Map<number, [number, number, number]>(), trunk = [hips, chest].map((i) => last.find((o) => o.i === i)!), top = [hips, chest, hand, -1].map(() => ({ v: 0, t: 0 })), was = [hips, chest, hand, -1].map(() => [0, 0, 0]);
  let twist = 0, twistAt = 0; const ahead = (i: number): [number, number] => { const q = f.S.q[i]!; return [2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)]; };
  let load = 0, still = 0, calm = 0, jolt = 0, joint = '', slide = 0, slideAt = '', from = [0, 0], sum = 0, n = 0, after = 0, m = 0; for (let k = 0; k < LEAD * FPS; k++) f.update(a, DT, null);
  a.action = { id: def.id, phase: 'windup', t: 0, windup: def.windup, active: def.active, recover: def.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']; a.anim = { clip: def.anim, t: 0, dur: L, seq: 2 } as Actor['anim'];
  for (let k = 1, t = DT; t < L + TAIL; t = ++k * DT) {
    a.anim.t += DT; if (a.action) { a.action.t += DT; a.action.phase = (a.action.t < T ? 'windup' : a.action.t < T + def.active ? 'active' : 'recover') as never; if (a.action.t >= L) { a.action = null; a.anim = { clip: 'idle', t: 0, dur: 0, seq: 3 } as Actor['anim']; } }
    f.update(a, DT, null); let e = 0;
    last.forEach((o, j) => { const p = f.S.p[o.i]!, q = f.S.q[o.i]!, d = Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) / DT; if (k > 1) e += d;
      const s = q.x * o.q.x + q.y * o.q.y + q.z * o.q.z + q.w * o.q.w < 0 ? -1 : 1, dx = 2 * s * (q.x * o.q.w - q.w * o.q.x - q.y * o.q.z + q.z * o.q.y), dy = 2 * s * (q.y * o.q.w - q.w * o.q.y - q.z * o.q.x + q.x * o.q.z), dz = 2 * s * (q.z * o.q.w - q.w * o.q.z - q.x * o.q.y + q.y * o.q.x), w = [dx / DT, dy / DT, dz / DT];
      if (k > 2) { const step = Math.hypot(w[0]! - o.w[0]!, w[1]! - o.w[1]!, w[2]! - o.w[2]!); if (step > jolt) { jolt = step; joint = `${joints[j]!.n} bei ${((t - T) * 1000).toFixed(0)}`; } }
      o.x = p.x; o.y = p.y; o.z = p.z; o.q = { x: q.x, y: q.y, z: q.z, w: q.w }; o.w = w; });
    e /= last.length * H; f.socket('weaponTip', tip); const spots = [hips, chest, hand].map((i) => f.S.p[i]!); spots.push(tip);
    spots.forEach((p, i) => { const o = was[i]!, v = i < 2 ? Math.hypot(...trunk[i]!.w) : Math.hypot(p.x - o[0]!, p.y - o[1]!, p.z - o[2]!) / DT; if (k > 1 && t > T - 0.25 && t < T + Math.max(0.2, def.active) && v > top[i]!.v) top[i] = { v, t: t - T }; was[i] = [p.x, p.y, p.z]; if (k === 1) home.set(i, [p.x, p.y, p.z]); else if (t < T) { const h = home.get(i)!; if (i < 3) load = Math.max(load, Math.hypot(p.x - h[0], p.y - h[1], p.z - h[2]) / H); } });
    if (t < L) { if (k > 1) { sum += e; n++; calm = e < 0.02 ? calm + DT : 0; still = Math.max(still, calm); } } else if (t < L + 0.3) { after += e; m++; }
    if (!quad && feet.length === 2 && t < L) { const [cx, cz] = ahead(chest), [ax, az] = ahead(feet[0]!), [bx, bz] = ahead(feet[1]!), fx = ax + bx, fz = az + bz; if (Math.hypot(cx, cz) > 0.5 && Math.hypot(fx, fz) > 0.5) { const d = Math.abs(Math.atan2(cx * fz - cz * fx, cx * fx + cz * fz)); if (d > twist) { twist = d; twistAt = t - T; } } }
    feet.forEach((i, j) => { const p = f.S.p[i]!, s = foot[j]!, d0 = s.d, on = p.y < f.S.rest[i]!.y + 0.022; if (on && s.on) s.d += Math.hypot(p.x - s.x, p.z - s.z); else s.d = 0; if (!s.d || d0 < 0.02) from[j] = t; if (t < L && s.d > slide) { slide = s.d; slideAt = `${j ? 'links' : 'rechts'} ${((from[j]! - T) * 1000).toFixed(0)} bis ${((t - T) * 1000).toFixed(0)}`; } s.on = on; s.x = p.x; s.z = p.z; });
  }
  f.dispose();
  return { id, act: def.id, time: [def.windup, def.active, def.recover], load, peak: top[3]!.v, peakAt: top[3]!.t * 1000, chain: top.map((p) => p.t * 1000), still: still * 1000, jolt, joint, slide: slide * 100, slideAt, ring: m && n ? after / m / (sum / n || 1) : 0, twist: (twist * 180) / Math.PI, twistAt: twistAt * 1000 };
}
/** Worauf man zuerst sehen sollte */
export function doubts(s: Swing): string[] {
  const out: string[] = [], [w] = s.time, order = s.chain;
  if (w >= 0.25 && s.load < 0.12) out.push('holt kaum aus'); if (s.still > 220) out.push(`starr ${s.still.toFixed(0)} ms`); if (s.jolt > 60) out.push(`Ruck ${s.jolt.toFixed(0)} ${s.joint}`); if (s.slide > 9) out.push(`Fuß gleitet ${s.slide.toFixed(0)} cm (${s.slideAt} ms)`);
  if (w >= 0.18 && s.peak > 6 && order[0]! > order[3]! - 20) out.push('Hüfte führt nicht'); if (s.ring < 0.12) out.push('kein Ausklang'); if (s.twist > 100) out.push(`Rumpf verdreht ${s.twist.toFixed(0)}° bei ${s.twistAt.toFixed(0)}`); return out;
}
