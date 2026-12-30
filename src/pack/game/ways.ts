/**
 * Wege um Hindernisse für Verfolger eigener Spiele. Ist die Bahn zum Ziel frei, laufen sie geradeaus; sonst führt ein Entfernungsfeld um das Ziel außen herum.
 * Rechnet nur mit Kästen und Spielzeit, ohne Zufall: Gleiche Eingaben ergeben gleiche Wege.
 */
import { hypot } from '../../core/math';

export interface Box { x: number; y: number; z: number; w: number; h: number; d: number }
export interface Spot { x: number; z: number }
interface Field { at: number; x: number; z: number; x0: number; z0: number; n: number; far: Int32Array }

/** Feldweite (m) */ const CELL = 0.5;
/** Weiter als das (m) sucht niemand */ const REACH = 24;
/** So lange (s) gilt ein Feld, so lange ein Entschluss */ const FRESH = 0.4, THINK = 0.1;
/** Schritte gerade und schräg */ const SIDES: readonly (readonly [number, number, number])[] = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]];
const NEVER = 0x7fffffff, SKIN = 0.02;

/** Kommt ein Kasten von der Größe `b` gerade von `a` nach `c`, ohne eine Wand zu berühren? */
export function clear(b: Pick<Box, 'w' | 'd'>, a: Spot, c: Spot, walls: readonly Box[]): boolean {
  const dx = c.x - a.x, dz = c.z - a.z;
  for (const o of walls) {
    const w = (o.w + b.w) / 2 - SKIN, d = (o.d + b.d) / 2 - SKIN; let from = 0, to = 1, hit = true;
    for (const [p, v, half] of [[a.x - o.x, dx, w], [a.z - o.z, dz, d]] as const) {
      if (Math.abs(v) < 1e-9) { if (Math.abs(p) >= half) { hit = false; break; } continue; }
      const t1 = (-half - p) / v, t2 = (half - p) / v; from = Math.max(from, Math.min(t1, t2)); to = Math.min(to, Math.max(t1, t2)); if (from >= to) { hit = false; break; }
    }
    if (hit) return false;
  } return true;
}

export class Ways {
  private readonly fields = new Map<string, Field>(); private readonly plans = new Map<number, { until: number; goal: Spot | null }>();
  /** Neues Spielfeld: alles vergessen */ reset(): void { this.fields.clear(); this.plans.clear(); }
  /** Wohin läuft `b` als Nächstes, um `t` zu erreichen? null = geradeaus. `step` ist die Stufe, die beide ohne Sprung nehmen. */
  next(b: Box & { id: number }, t: Box & { id: number }, walls: () => readonly Box[], area: { w: number; d: number }, now: number, step: number): Spot | null {
    const old = this.plans.get(b.id); if (old && now < old.until) return old.goal; const high = walls().filter((o) => o.y + o.h > b.y + step && o.y < b.y + b.h), goal = clear(b, b, t, high) ? null : this.around(b, t, high, area, now);
    if (this.plans.size > 2000) this.plans.clear(); this.plans.set(b.id, { until: now + THINK, goal }); return goal;
  }
  private around(b: Box, t: Box & { id: number }, walls: readonly Box[], area: { w: number; d: number }, now: number): Spot | null {
    const key = `${t.id}|${b.w.toFixed(1)}|${b.d.toFixed(1)}|${Math.round(b.y * 2)}`; let f = this.fields.get(key);
    if (!f || now - f.at > FRESH || now < f.at || hypot(f.x - t.x, f.z - t.z) > 1) { if (this.fields.size > 32) this.fields.clear(); this.fields.set(key, (f = flood(b, t, walls, area, now))); }
    const { n, far, x0, z0 } = f, cx = Math.round((b.x - x0) / CELL), cz = Math.round((b.z - z0) / CELL); let i = -1, j = -1, best = NEVER;
    for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const x = cx + a, z = cz + c; if (x < 0 || z < 0 || x >= n || z >= n) continue; const v = far[z * n + x]!; if (v === NEVER) continue; const cost = v + hypot(x0 + x * CELL - b.x, z0 + z * CELL - b.z) * 20; if (cost < best && clear(b, b, { x: x0 + x * CELL, z: z0 + z * CELL }, walls)) { best = cost; i = x; j = z; } }
    if (i < 0) return null; /* Den Weg entlang bis zur letzten Stelle, die er von hier gerade erreicht: So läuft er keine Treppen */ let goal: Spot = { x: x0 + i * CELL, z: z0 + j * CELL };
    for (let k = 0; k < 24 && far[j * n + i]! > 0; k++) {
      let down = far[j * n + i]!, ni = i, nj = j; for (const [a, c] of SIDES) { const x = i + a, z = j + c; if (x < 0 || z < 0 || x >= n || z >= n) continue; const v = far[z * n + x]!; if (v >= down || (a && c && (far[j * n + x] === NEVER || far[z * n + i] === NEVER))) continue; down = v; ni = x; nj = z; }
      if (ni === i && nj === j) break; i = ni; j = nj; const p = { x: x0 + i * CELL, z: z0 + j * CELL }; if (!clear(b, b, p, walls)) break; goal = p;
    } return hypot(goal.x - b.x, goal.z - b.z) < 0.05 ? null : goal;
  }
}

/** Entfernung jeder freien Stelle bis zum Ziel, für einen Körper von der Größe `b` */
function flood(b: Box, t: Box, walls: readonly Box[], area: { w: number; d: number }, now: number): Field {
  const half = Math.ceil(REACH / CELL), n = half * 2 + 1, x0 = Math.round(t.x / CELL) * CELL - half * CELL, z0 = Math.round(t.z / CELL) * CELL - half * CELL, far = new Int32Array(n * n).fill(NEVER), shut = new Uint8Array(n * n);
  const mx = (area.w - b.w) / 2 + SKIN, mz = (area.d - b.d) / 2 + SKIN; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.abs(x0 + i * CELL) > mx || Math.abs(z0 + j * CELL) > mz) shut[j * n + i] = 1;
  for (const o of walls) { const w = (o.w + b.w) / 2 - SKIN, d = (o.d + b.d) / 2 - SKIN, i0 = Math.max(0, Math.ceil((o.x - w - x0) / CELL)), i1 = Math.min(n - 1, Math.floor((o.x + w - x0) / CELL)), j0 = Math.max(0, Math.ceil((o.z - d - z0) / CELL)), j1 = Math.min(n - 1, Math.floor((o.z + d - z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) shut[j * n + i] = 1; }
  /* Anfang: freie Stellen am Ziel, zwischen denen und dem Ziel keine Wand steht */ const near = (b.w + t.w) / 2 + CELL, seeds: number[] = [], r = Math.ceil(near / CELL), slim = { w: Math.min(t.w, b.w) * 0.5, d: Math.min(t.d, b.d) * 0.5 };
  for (let j = half - r; j <= half + r; j++) for (let i = half - r; i <= half + r; i++) { const p = { x: x0 + i * CELL, z: z0 + j * CELL }; if (shut[j * n + i] || hypot(p.x - t.x, p.z - t.z) > near || !clear(slim, p, t, walls)) continue; far[j * n + i] = 0; seeds.push(j * n + i); }
  const rows: number[][] = [seeds]; for (let v = 0; v < rows.length; v++) for (const at of rows[v] ?? []) {
    if (far[at] !== v) continue; const i = at % n, j = (at - i) / n;
    for (const [a, c, cost] of SIDES) { const x = i + a, z = j + c, to = z * n + x; if (x < 0 || z < 0 || x >= n || z >= n || shut[to] || (a && c && (shut[j * n + x] || shut[z * n + i])) || far[to]! <= v + cost) continue; far[to] = v + cost; (rows[v + cost] ??= []).push(to); }
  } return { at: now, x: t.x, z: t.z, x0, z0, n, far };
}
