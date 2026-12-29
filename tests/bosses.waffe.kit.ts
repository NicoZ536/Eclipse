/**
 * Was der Spieler als Waffe durch sich hindurchgehen sieht, liegt in der gezeigten Warnfläche: Der echte Kampf treibt die echte Figur an, gemessen wird das Netz der Waffe.
 * Je Fähigkeit, Phase und Fassung: größter Überstand (m) über alle Warnflächen, vom Schlag bis zum Treffer, solange die Waffe tief genug für einen Helden ist.
 */
import * as THREE from 'three';
import type { Actor, Shape, Zone } from '../src/contracts/sim';
import type { EnemyId, RegionId } from '../src/contracts/ids';
import { createFigure } from '../src/render/figures';
import { bakeMove } from '../src/render/figures/anim/clips';
import type { BoneState } from '../src/render/figures/anim/biped';
import { B } from '../src/render/figures/core/rig';
import { warnShapes } from '../src/render/fx/telegraphs';
import { qualityFor } from '../src/render/quality';
import { tryCast } from '../src/sim/combat/actions';
import { shapeHits } from '../src/sim/combat/shapes';
import { Abilities, Enemies } from '../src/sim/registry';
import { angleDiff } from '../src/core/math';
import { arenaWorld, hero } from './ai.bot';

export const REGION: Partial<Record<EnemyId, RegionId>> = { hollow_stag: 'woods', drowned_oracle: 'sanctum', ash_tyrant: 'ashlands', eclipse_heart: 'citadel', frost_nurse: 'frostcrown', snow_warden: 'frostcrown', light_keeper: 'lightsands', house_steward: 'morningland', cloth_weaver: 'morningland' };
const DT = 1 / 60, /** so hoch reicht der Scheitel eines Helden */ BODY = 1.85, /** langsamer geführt schlägt sie nicht (m/s) */ SWING = 5, /** Zeit vor dem ersten und nach dem letzten Treffer: Bis dahin muss das Bild stimmen, danach darf der Durchschwung neben der Fläche auslaufen */ EARLY = 0.05, LATE = 0.001;
interface Seen { s: Shape; x: number; z: number; rot: number }
export interface Reach { act: string; phase: number; nr: number; /** Überstand in m, 0 = ganz darin */ out: number; /** Sekunden seit dem Auslösen */ at: number; y: number; /** Abstand vom Boss */ far: number; part: string; speed: number; /** weitester Punkt der Waffe im Treffer */ reach: number; /** überstrichener Winkel zur Schlagrichtung (rad), außerhalb der Fläche */ left: number; right: number }
interface Rig { S: BoneState; time: number; gestAt: number; stirAt: number; stance: Float32Array; quad: boolean; root: THREE.Object3D; pick: (k: string, l: readonly never[]) => unknown; model: { geometry: THREE.BufferGeometry; rig: { names: string[]; parent: ArrayLike<number> } }; update(a: Actor, dt: number, s: null): void; dispose(): void }

/** Bis zu 48 weit verteilte Ecken je Waffe (bei Vierbeinern der Kopf mit dem Geweih) */
function edge(f: Rig): { bone: number; at: THREE.Vector3; part: string }[] {
  const g = f.model.geometry, P = g.getAttribute('position'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), S = f.S, of = new Map<number, string>();
  if (f.quad) f.model.rig.names.forEach((n, i) => { if (/head|horn|antler|geweih/i.test(n)) of.set(i, n); }); else { for (const i of [B.wpnR, ...S.atWeapon]) of.set(i, 'rechts'); for (const i of [B.wpnL, ...S.atLeft]) of.set(i, 'links'); }
  const out: { bone: number; at: THREE.Vector3; part: string }[] = [];
  for (const part of new Set(of.values())) {
    const all: { bone: number; at: THREE.Vector3; w: THREE.Vector3; d: number }[] = [];
    for (let i = 0; i < P.count; i++) { let b = -1, most = 0.55; for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > most) { most = W.getComponent(i, k); b = I.getComponent(i, k); } if (of.get(b) !== part) continue; const w = new THREE.Vector3().fromBufferAttribute(P, i); all.push({ bone: b, w, at: w.clone().sub(S.rest[b]!), d: Infinity }); }
    if (!all.length) continue; let next = all.reduce((a, b) => (b.w.lengthSq() > a.w.lengthSq() ? b : a));
    for (let k = 0; k < 48 && next.d > 0; k++) { out.push({ bone: next.bone, at: next.at, part }); next.d = 0; let far = next; for (const o of all) { o.d = Math.min(o.d, o.w.distanceToSquared(next.w)); if (o.d > far.d) far = o; } next = far; }
  }
  return out;
}
/** Gibt es im Kampf nicht: Hannos dreifacher Stich gehört in Phase 1 nicht dazu, Gerlinds Säbelhieb kommt nur bei stehender Fahne (gl_sabre misst `figures.stoss`) */
const possible = (act: string, phase: number) => act !== 'gl_sabre' && !(act === 'ha_feint' && phase < 2);
/** Abstand eines Punkts zur nächsten Fläche, 0 = darin */
function outside(l: readonly Seen[], x: number, z: number): number { const hit = (r: number) => l.some((v) => shapeHits(v.s, v.x, v.z, v.rot, x, z, r)); if (hit(0.01)) return 0; let a = 0.01, b = 8; if (!hit(b)) return 9; while (b - a > 0.02) { const m = (a + b) / 2; if (hit(m)) b = m; else a = m; } return b; }

/** Die Figuren würfeln Fassungen und Lidschläge: für die Messung immer gleich, sonst schwankte sie */
function fixedDice<T>(seed: number, run: () => T): T { const dice = Math.random; let s = seed; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; try { return run(); } finally { Math.random = dice; } }
export const weaponReach = (id: EnemyId, only?: (act: string) => boolean): Reach[] => fixedDice(11, () => measure(id, only));
function measure(id: EnemyId, only: ((act: string) => boolean) | undefined): Reach[] {
  const def = Enemies.get(id), last = def.boss ? def.boss.phases.length + 1 : 2, out: Reach[] = [];
  for (let phase = 1; phase <= last; phase++) {
    const w = arenaWorld({ region: REGION[id] ?? 'valtheris', seed: 3 + phase, r: 17 }), p = hero(w, 'guardian', 20), c = w.map.arena!, a = w.spawnEnemy(id, c.x, c.z - 4, { level: 20, roomId: 0 }); if (def.boss) w.state.run.bossId = a.id; a.mem.threat = {}; w.damage = () => 0;
    const f = createFigure(a, qualityFor('low')) as unknown as Rig; f.time = 10; let nr = 0, fans = 1; f.pick = (k, l) => { if (k !== 'x') fans = Math.max(fans, l.length); return bakeMove(l[nr % l.length]!, f.stance, f.quad); };
    const pts = edge(f), was = pts.map(() => new THREE.Vector3(NaN)), now = new THREE.Vector3(), anchor = new Map<number, { x: number; z: number }>(), acts = def.abilities.filter((x) => !only || only(x)); let k = 0, seen: Seen[] = [], cur: Reach | null = null, run: { act: string; /** Wege aller Punkte seit Beginn des Schlags, je Bild x und z */ path: Float32Array[]; hold: { j: number; n: number; x: number; y: number; z: number; t: number; v: number; part: string; bx: number; bz: number; aim: number }[]; from: number; until: number } | null = null;
    /** Dieser Punkt der Waffe hat die Fläche schon durchschlagen: Was jetzt kommt, ist der Durchschwung */
    const crossed = (path: Float32Array[], j: number, n: number) => { for (let i = 1; i < n; i++) for (const m of [0, 0.5]) { const a = path[i - 1]!, b = path[i]!; if (outside(seen, a[j * 2]! * m + b[j * 2]! * (1 - m), a[j * 2 + 1]! * m + b[j * 2 + 1]! * (1 - m)) === 0) return true; } return false; };
    const settle = () => { if (!run || !cur) return; for (const q of run.hold) { if (crossed(run.path, q.j, q.n)) continue; const o = outside(seen, q.x, q.z), far = Math.hypot(q.x - q.bx, q.z - q.bz); cur.reach = Math.max(cur.reach, far); if (o > 0.6) { const h = angleDiff(q.aim, Math.atan2(q.x - q.bx, q.z - q.bz)); cur.left = Math.max(cur.left, h); cur.right = Math.min(cur.right, h); } if (o > cur.out) Object.assign(cur, { out: o, at: q.t, y: q.y, far, part: q.part, speed: q.v }); } if (seen.length && run.hold.length) out.push(cur); run = null; cur = null; };
    for (let i = 0, tries = 0; i < 60 * 400 && k < acts.length; i++) {
      p.hp = p.stats.maxHp; const an = 1 + k * 1.3 + nr * 0.7, d = 4.2; p.x = p.px = c.x + Math.sin(an) * d + (a.x - c.x) * 0.5; p.z = p.pz = c.z + Math.cos(an) * d + (a.z - c.z) * 0.5;
      if (a.boss) { a.mem.next = 1e9; const at = a.boss.phase - 1; if (i > 200) a.hp = a.stats.maxHp * (a.boss.phase < phase ? def.boss!.phases[at]! - (a.mem.transEnd ? 0 : 0.01) : (def.boss!.phases[at] ?? 0.05) + 0.03); } else a.hp = a.stats.maxHp * (phase > 1 && i > 200 ? 0.45 : 1);
      if (!run && i > 420 * phase && !a.action && i % 24 === 0 && !a.mem.transEnd) {
        if (nr >= fans) { k++; nr = 0; fans = 1; tries = 0; if (k >= acts.length) break; } a.cooldowns = {}; a.energy = 999; seen = []; if (!possible(acts[k]!, phase)) { k++; continue; } if (id === 'cap_banner') a.mem.flag = undefined;
        if (tryCast(w, a, acts[k]!, p.x, p.z, p.id)) { const x = Abilities.get(acts[k]!), h = x.hits ?? []; cur = { act: x.id, phase, nr, out: 0, at: 0, y: 0, far: 0, part: '', speed: 0, reach: 0, left: 0, right: 0 }; run = { act: x.id, path: [], hold: [], from: x.windup + (h[0]?.at ?? 0) - EARLY, until: x.windup + (h.length ? Math.max(...h.map((q) => q.at)) : x.active) + LATE }; if (x.lunge) run.from = x.windup; } else if (++tries > 8) { k++; nr = 0; tries = 0; }
      }
      w.step(); w.drain();
      if (run) {
        for (const z of w.state.zones as Zone[]) if (z.team === 'foes') seen.push({ s: z.shape, x: z.x, z: z.z, rot: z.rot });
        for (const o of w.state.actors) { const act = o.action, q = act && o.team === 'foes' && !o.dead && act.phase !== 'recover' ? Abilities.find(act.id) : undefined; if (!q) continue; if (act!.phase === 'windup' || !anchor.has(o.id)) anchor.set(o.id, { x: o.x, z: o.z }); if (act!.phase === 'windup' && act!.t < act!.windup - 0.1) continue; const from = q.lunge ? anchor.get(o.id)! : o, aim = act!.aim; for (const v of warnShapes(q)) seen.push({ s: v.shape, rot: aim, x: v.aim ? act!.aimX : from.x + Math.sin(aim) * v.ahead, z: v.aim ? act!.aimZ : from.z + Math.cos(aim) * v.ahead }); }
        if (seen.length > 40) { const u = new Map(seen.map((v) => [JSON.stringify(v), v])); seen = [...u.values()]; }
      }
      f.root.position.set(a.x, a.y, a.z); f.root.rotation.y = a.facing; f.gestAt = f.stirAt = 1e9; f.update(a, DT, null); const s = f.root.scale.x, cs = Math.cos(a.facing), sn = Math.sin(a.facing), t = run && a.action?.id === run.act ? a.action.t : 99;
      pts.forEach((q, j) => { const S = f.S; now.copy(q.at).multiplyScalar(S.s[q.bone]!).applyQuaternion(S.q[q.bone]!).add(S.p[q.bone]!).multiplyScalar(s); const x = now.x * cs + now.z * sn + a.x, z = -now.x * sn + now.z * cs + a.z, y = now.y + a.y, v = Math.hypot(x - was[j]!.x, y - was[j]!.y, z - was[j]!.z) / DT; was[j]!.set(x, y, z); if (run && t >= run.from && t <= run.until && y < BODY && v > SWING && Math.hypot(x - a.x, z - a.z) > a.radius + 1.2 /* dichter steht der Boss selbst */) run.hold.push({ j, n: run.path.length, x, y, z, t: t - Abilities.get(run.act).windup, v, part: q.part, bx: a.x, bz: a.z, aim: a.action!.aim }); });
      if (run && t >= run.from - 0.12 && t <= run.until) run.path.push(Float32Array.from(was.flatMap((q) => [q.x, q.z])));
      if (run && t > run.until) { settle(); nr++; }
    }
    f.dispose();
  }
  return out;
}
