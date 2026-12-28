/** Umhänge, Röcke und Haare müssen bei jeder Bildrate gleich fallen: 120-Hz-Anzeigen, Stromsparmodus und schwankender Takt. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';

const GRID = 1 / 60, FROM = 0.5, UNTIL = 4.5, v = new THREE.Vector3();
/** Lage der Figur zur Zeit t: Lauf, Kehrtwende, Halt */
const place = (f: any, t: number) => { f.root.position.set(0, 0, t < 2 ? t * 5.5 : 11 - Math.min(1.2, t - 2) * 5.5); f.root.rotation.y = Math.min(Math.PI, Math.max(0, (t - 1.9) * 12)); };
/** Gleicher Anfang für jeden Lauf */
const make = (cls: string, weapon: string) => { const random = Math.random; Math.random = () => 0.5; const a = { ...IDLE_ACTOR, defId: cls, look: { weapon, armorTier: 3, weaponTier: 2, tint: '#5a3fa0' }, stats: { maxHp: 100 }, hp: 100 } as unknown as Actor, f = createFigure(a, qualityFor('medium')) as any; Math.random = random; return { a, f }; };
const FILM = 1 / 240; interface Take { p: THREE.Vector3[]; q: THREE.Quaternion[] }
/** Bewegung des Körpers fein aufzeichnen. Jede Bildrate spielt dieselbe ab: Gemessen wird der Stoff, nicht der Körper (der steht in figures.motion). */
function record(cls: string, weapon: string): Take[] {
  const { a, f } = make(cls, weapon), out: Take[] = []; for (let i = 0; i <= (UNTIL + 0.1) / FILM; i++) { const t = i * FILM; a.anim.t = t; place(f, t); f.update(a, i ? FILM : 1e-4, null); out.push({ p: f.S.p.map((x: THREE.Vector3) => x.clone()), q: f.S.q.map((x: THREE.Quaternion) => x.clone()) }); } f.dispose(); return out;
}
/** Liefert je Kettenknochen die Lage gegen seinen Elternknochen, auf ein gemeinsames Zeitraster umgerechnet: So bleibt allein die Bewegung des Stoffs übrig. */
function run(cls: string, weapon: string, film: Take[], step: (i: number) => number): Float64Array[] {
  const { f } = make(cls, weapon), { S, chains } = f, own = new Set<number>(chains.sims.flatMap((s: any) => Array.from({ length: s.n }, (_, i) => s.def.first + i)));
  const bones: { b: number; parent: number }[] = chains.sims.flatMap((s: any) => Array.from({ length: s.n - 1 }, (_, i) => ({ b: s.def.first + i + 1, parent: s.def.parent }))), out: Float64Array[] = []; let t = 0, at = FROM, last = new Float64Array(bones.length * 3), lastT = 0;
  for (let i = -1; t < UNTIL; i++) { // erstes Bild bei null: Alle Raten rechnen im selben Raster
    const dt = i < 0 ? 0 : step(i); t += dt; const x = t / FILM, n = Math.floor(x), k = x - n, A = film[n]!, B = film[Math.min(n + 1, film.length - 1)]!;
    for (let b = 0; b < S.n; b++) { S.p[b].lerpVectors(A.p[b]!, B.p[b]!, own.has(b) ? 0 : k); S.q[b].slerpQuaternions(A.q[b]!, B.q[b]!, own.has(b) ? 0 : k); } place(f, t); f.root.updateWorldMatrix(true, false); chains.step(f.root.matrixWorld, dt, f.root.scale.x);
    const now = new Float64Array(bones.length * 3); bones.forEach(({ b, parent }, k) => { v.copy(S.p[b]!).sub(S.p[parent]!).applyQuaternion(S.q[parent]!.clone().invert()).toArray(now, k * 3); });
    for (; at <= t + 1e-9; at += GRID) { const k = Math.min(1, (at - lastT) / (t - lastT)); out.push(now.map((x, j) => last[j]! + (x - last[j]!) * k)); } last = now; lastT = t;
  }
  f.dispose(); return out;
}
/** Unruhe: mittlere Änderung der Geschwindigkeit von Rasterpunkt zu Rasterpunkt (mm) */
function shiver(p: Float64Array[]) { let sum = 0, n = 0; for (let i = 2; i < p.length; i++) for (let j = 0; j < p[0]!.length; j += 3) { sum += Math.hypot(...[0, 1, 2].map((q) => p[i]![j + q]! - 2 * p[i - 1]![j + q]! + p[i - 2]![j + q]!)); n++; } return (sum / n) * 1000; }
/** Mittlerer Abstand zweier Läufe (mm) */
function apart(a: Float64Array[], b: Float64Array[]) { let sum = 0, n = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) for (let j = 0; j < a[0]!.length; j += 3) { sum += Math.hypot(...[0, 1, 2].map((q) => a[i]![j + q]! - b[i]![j + q]!)); n++; } return (sum / n) * 1000; }

const RATES: [string, (i: number) => number][] = [['30', () => 1 / 30], ['90', () => 1 / 90], ['120', () => 1 / 120], ['120 mit Aussetzern', (i) => (i % 5 === 3 ? 1 / 60 : 1 / 120)], ['120 mit ungleichen Zeitstempeln', (i) => (i % 2 ? 0.0053 : 0.01137)]];
describe('Stoff bei jeder Bildrate', () => {
  // Letzter Wert: erlaubter mittlerer Abstand (mm); der lange Schal der Schattenklinge schwingt am freiesten
  for (const [cls, weapon, near] of [['guardian', 'sword_shield', 25], ['arcanist', 'staff', 20], ['shade', 'daggers', 90], ['soulcaller', 'soulstaff', 20]] as const) it(cls, () => {
    const film = record(cls, weapon), ref = run(cls, weapon, film, () => GRID), calm = shiver(ref), rows: string[] = [`${cls} 60: Unruhe ${calm.toFixed(2)} mm`]; const got = RATES.map(([name, step]) => { const p = run(cls, weapon, film, step), r = { name, shiver: shiver(p), apart: apart(p, ref) }; rows.push(`${cls} ${name}: Unruhe ${r.shiver.toFixed(2)} mm, Abstand ${r.apart.toFixed(1)} mm`); return r; });
    for (const r of got) { expect(r.shiver, `${r.name}\n${rows.join('\n')}`).toBeLessThan(calm * 1.15); expect(r.apart, `${r.name}\n${rows.join('\n')}`).toBeLessThan(near); }
  }, 60000);
});
