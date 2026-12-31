import { finishSteps, type Steps } from '../figures/core/tables';
import type { LevelMap, PropPlacement } from '../../contracts/sim';
import { GROUND, SOLID } from '../../contracts/ids';
import { fbm2, noise2, ridge3 } from '../core/noise';

/** Aus der Karte abgeleitete Felder: geglätteter Randabstand, Geländehöhe, Bodenart auch unter Füllungen. */
export interface Field {
  w: number; h: number;
  /** >0 in der Füllung, <0 begehbar, Meter bis zum Rand */ sd: Float32Array; /** Bodenart je Zelle */ kind: Uint8Array; /** Füllung je Zelle, begehbare Zellen erben die nächste */ near: Uint8Array;
  sdAt(x: number, z: number): number; heightAt(x: number, z: number): number; fillAt(x: number, z: number): number; /** Bodenart */ kindAt(x: number, z: number): number; solidAt(x: number, z: number): boolean;
}
const FILL_KIND: Record<number, number> = { [SOLID.void]: GROUND.stone, [SOLID.cliff]: GROUND.moss, [SOLID.forest]: GROUND.moss, [SOLID.water]: GROUND.shallow, [SOLID.lava]: GROUND.stone, [SOLID.ruin]: GROUND.dirt };
/** Frostkrone: jenseits des Wegs liegt überall Schnee */ const SNOWED: Record<number, number> = { ...FILL_KIND, [SOLID.void]: GROUND.snow, [SOLID.cliff]: GROUND.snow, [SOLID.forest]: GROUND.snow, [SOLID.ruin]: GROUND.snow };
/** Mindestabstand der Randzellen zur gezeichneten Kante */
const EDGE = 0.25; /** Grund schmaler Kanäle, der Spiegel liegt bei -0,18 */ const BED = -1.15; /** Breite des Damms zwischen See und Abgrund */ const DAM = 3;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Wüste: 0 = Dünen, 1 = Tafelberg. Geländehöhe und Randmodelle lesen dieselbe Karte */
export const mesa = (x: number, z: number) => ss(0.44, 0.56, noise2(x * 0.055 + 7, z * 0.055, 17));
/** Wüste: ringsum Dünen */ const SANDED: Record<number, number> = { ...FILL_KIND, [SOLID.void]: GROUND.sand, [SOLID.cliff]: GROUND.sand, [SOLID.forest]: GROUND.sand, [SOLID.ruin]: GROUND.sand };
/** Schmale Stellen einer Fläche: Zellen, um die kein volles Quadrat von drei mal drei Zellen passt */
export function slim(w: number, h: number, on: (i: number) => boolean): Uint8Array {
  const out = new Uint8Array(w * h); for (let i = 0; i < out.length; i++) out[i] = on(i) ? 1 : 0; const full = out.slice();
  for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) { let all = true; for (let b = -1; b <= 1 && all; b++) for (let a = -1; a <= 1; a++) if (!full[(z + b) * w + x + a]) { all = false; break; } if (all) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) out[(z + b) * w + x + a] = 0; } return out;
}
/** Große flache Bodenstücke und ihr Halbmesser (m): Der Boden wellt sich um bis zu 7 cm, sie sind nur 3 bis 9 cm hoch. Ohne ebenen Grund stieße er hindurch. */
const LEVEL: Readonly<Record<string, number>> = { hammer_pad: 3.2, plinth: 2.1, straw_mat: 2.3, fur_rug: 2, rail_track: 2.3, path_altar: 2.2 };
/** 0 = ganz eben, 1 = gewellt; `null`, wenn auf der Karte nichts davon liegt */
function unevenness(m: LevelMap): Float32Array | null {
  let out: Float32Array | null = null;
  for (const p of m.props) {
    const r = (LEVEL[p.kind] ?? 0) * (p.scale ?? 1); if (!r) continue; out ??= new Float32Array(m.w * m.h).fill(1);
    // Ganz eben bis eine Zelle über den Rand hinaus, weil zwischen den Zellen gemittelt wird
    for (let z = Math.max(0, Math.floor(p.z - r - 3)); z <= Math.min(m.h - 1, p.z + r + 3); z++) for (let x = Math.max(0, Math.floor(p.x - r - 3)); x <= Math.min(m.w - 1, p.x + r + 3); x++) {
      const i = z * m.w + x; out[i] = Math.min(out[i]!, ss(r + 0.8, r + 2.4, Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z)));
    }
  }
  return out;
}
/** Abstand je Zahl von Zellen quer und längs, einmal gerechnet: `Math.hypot` kostete die Hälfte des Aufbaus. −1 = noch nicht gebraucht */ const SPAN = 128, steps = new Float64Array(SPAN * SPAN).fill(-1);
export const buildField = (m: LevelMap): Field => finishSteps(fieldSteps(m));
export function* fieldSteps(m: LevelMap): Steps<Field> {
  const { w, h } = m, n = w * h, dry = m.regionId === 'lightsands', under = m.regionId === 'frostcrown' ? SNOWED : dry ? SANDED : FILL_KIND, sd = new Float32Array(n), kind = new Uint8Array(n), near = new Uint8Array(n);
  // Zwei Chamfer-Durchläufe, die zugleich den nächsten Gegenpart merken
  const dist = (inside: (i: number) => boolean) => {
    const d = new Float32Array(n).fill(1e6), src = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) if (inside(i)) { d[i] = 0; src[i] = i; }
    const rel = (i: number, x: number, z: number, dx: number, dz: number) => {
      const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= w || Z >= h) return; const s = src[Z * w + X]!; if (s < 0 || s === src[i]) return;
      const sz = (s / w) | 0, a = Math.abs(s - sz * w - x), b = Math.abs(sz - z), k = a * SPAN + b; let e: number; if (a < SPAN && b < SPAN) { e = steps[k]!; if (e < 0) steps[k] = e = Math.hypot(a, b); } else e = Math.hypot(a, b); if (e < d[i]!) { d[i] = e; src[i] = s; }
    };
    for (let z = 0; z < h; z++) { for (let x = 0; x < w; x++) { const i = z * w + x; rel(i, x, z, -1, 0); rel(i, x, z, 0, -1); rel(i, x, z, -1, -1); rel(i, x, z, 1, -1); } for (let x = w - 1; x >= 0; x--) rel(z * w + x, x, z, 1, 0); }
    for (let z = h - 1; z >= 0; z--) { for (let x = w - 1; x >= 0; x--) { const i = z * w + x; rel(i, x, z, 1, 0); rel(i, x, z, 0, 1); rel(i, x, z, 1, 1); rel(i, x, z, -1, 1); } for (let x = 0; x < w; x++) rel(z * w + x, x, z, -1, 0); }
    return { d, src };
  };
  const toWalk = dist((i) => !m.solid[i]); yield; const toSolid = dist((i) => !!m.solid[i]);
  for (let i = 0; i < n; i++) {
    if (m.solid[i]) { sd[i] = Math.min(40, toWalk.d[i]!) - 0.5; near[i] = m.fill[i] || SOLID.forest; const s = toWalk.src[i]!; kind[i] = near[i] === SOLID.wall ? (s >= 0 ? m.ground[s]! : GROUND.stone) : under[near[i]!] ?? GROUND.dirt; }
    else { sd[i] = -(Math.min(40, toSolid.d[i]!) - 0.5); kind[i] = m.ground[i]!; const s = toSolid.src[i]!; near[i] = s >= 0 ? m.fill[s] || SOLID.forest : SOLID.forest; }
  }
  // Schmale Füllungsstreifen tief im Abgrund (fern vom Weg) gehören zum Abgrund, sonst durchstoßen sie ihn als Rippe
  if (near.includes(SOLID.void)) { const toVoid = dist((i) => near[i] === SOLID.void).d; for (let i = 0; i < n; i++) if (m.solid[i] && sd[i]! > 5 && toVoid[i]! < 7) near[i] = SOLID.void; }
  // Ein See endet nie offen am Abgrund, sonst hinge seine Fläche als graues Tuch in die Tiefe: Dazwischen liegt ein Damm aus Geröll
  if (near.includes(SOLID.void) && near.includes(SOLID.water)) { const toVoid = dist((i) => near[i] === SOLID.void && !!m.solid[i]).d; for (let i = 0; i < n; i++) if (m.solid[i] && near[i] === SOLID.water && toVoid[i]! < DAM) { near[i] = SOLID.ruin; kind[i] = under[SOLID.ruin]!; } }
  const blur = (a: Float32Array) => { const o = new Float32Array(n); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x; if (x && z && x < w - 1 && z < h - 1) { o[i] = (a[i - w - 1]! + a[i - w]! * 2 + a[i - w + 1]! + a[i - 1]! * 2 + a[i]! * 4 + a[i + 1]! * 2 + a[i + w - 1]! + a[i + w]! * 2 + a[i + w + 1]!) / 16; continue; } let s = 0, c = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= w || Z >= h) continue; const k = (dx ? 1 : 2) * (dz ? 1 : 2); s += a[Z * w + X]! * k; c += k; } o[z * w + x] = s / c; } return o; };
  yield; const smooth = blur(blur(sd)); yield;
  // Glatt, aber nie auf der falschen Seite: Die gezeichnete Kante bleibt höchstens eine Handbreit neben der Zellkante, an der man anstößt
  for (let i = 0; i < n; i++) sd[i] = m.solid[i] ? Math.max(EDGE, smooth[i]!) : Math.min(-EDGE, smooth[i]!);
  const hc = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const s = sd[i]!, x = (i % w) + 0.5, z = ((i / w) | 0) + 0.5, f = near[i]!; if (s < -1.5) continue; const b = fbm2(x * 0.16, z * 0.16, 3, 5), t = Math.max(0, s);
    if (dry && (f === SOLID.forest || f === SOLID.cliff)) { /* Dünen steigen sanft an und wogen, Tafelberge springen in Stufen */ const k = f === SOLID.cliff ? mesa(x, z) : 0, wave = 0.5 + 0.5 * Math.sin(x * 0.42 + z * 0.3 + b * 3), sands = ss(0.4, 6, t) * (1.1 + wave * 0.9) + ss(6, 15, t) * (0.7 + b); hc[i] = sands + (ss(1, 2.2, t) * (2.35 + b * 0.5) + ss(3.6, 5, t) * (1.9 + b * 0.6) + ss(7, 9, t) * 2.2 - sands) * k; continue; }
    hc[i] = f === SOLID.forest ? ss(0, 5, t) * (0.75 + b * 0.9) + ss(6, 16, t) * 1.2 : f === SOLID.cliff ? ss(1, 2.2, t) * (2.35 + b * 0.5) + ss(3.6, 5, t) * (1.9 + b * 0.6) + ss(7, 9, t) * 2.2
      : f === SOLID.void && (m.regionId === 'skychain' || m.regionId === 'frostcrown' || m.regionId === 'citadel') ? -ss(0, 1.1, t) * 19 /* dünne Platten, Gletscherspalten, gebrochene Palastböden: Der Grund fällt sofort weg, sonst sähe man in schmalen Öffnungen nur eine flache Mulde */ : f === SOLID.void ? -ss(0, 0.45, t) - ss(0.1, 2, t) * 6 - ss(1.2, 6, t) * 12 : f === SOLID.water ? -ss(-0.1, 0.5, t) * 0.65 - ss(0.4, 2.6, t) * 1.05 : f === SOLID.lava ? -ss(-0.1, 0.5, t) * 0.6 - ss(0.4, 1.8, t) * 0.7
        : f === SOLID.ruin ? ss(0, 2.5, t) * (0.5 + b * 0.7) + ss(3, 9, t) * (0.6 + b) : ss(1.2, 3, t) * (b * 0.5 - 0.1) - ss(4, 10, t) * 1.4;
  }
  // Die Kamera steht fest im Südosten (+x+z): was vor der begehbaren Fläche liegt, darf sie nicht verdecken
  for (let i = 0; i < n; i++) { if (hc[i]! < 0.4) continue; const x = i % w, z = (i / w) | 0; for (let d = 1; d <= 9; d++) { const X = Math.round(x - d * 0.707), Z = Math.round(z - d * 0.707); if (X < 0 || Z < 0) break; if (!m.solid[Z * w + X]) { hc[i] = Math.min(hc[i]!, 0.25 + Math.max(0, d - 0.6) * 0.95); break; } } }
  yield; const H = blur(hc); yield;
  // Schmale Kanäle glättet das zu einer flachen Mulde, deren Grund über den Spiegel ragt: Sie behalten ihr Bett
  const lane = slim(w, h, (i) => !!m.solid[i] && near[i] === SOLID.water);
  for (let i = 0; i < n; i++) if (lane[i] && H[i]! > BED) H[i] = BED;
  const at = (a: Float32Array, x: number, z: number) => { x = Math.min(w - 1.001, Math.max(0, x - 0.5)); z = Math.min(h - 1.001, Math.max(0, z - 0.5)); const X = x | 0, Z = z | 0, u = x - X, v = z - Z, i = Z * w + X; return (a[i]! * (1 - u) + a[i + 1]! * u) * (1 - v) + (a[i + w]! * (1 - u) + a[i + w + 1]! * u) * v; };
  const cell = (x: number, z: number) => Math.min(h - 1, Math.max(0, Math.floor(z))) * w + Math.min(w - 1, Math.max(0, Math.floor(x)));
  const uneven = unevenness(m);
  return { w, h, sd, kind, near, sdAt: (x, z) => at(sd, x, z), fillAt: (x, z) => near[cell(x, z)]!, kindAt: (x, z) => kind[cell(x, z)]!, solidAt: (x, z) => x < 0 || z < 0 || x >= w || z >= h || !!m.solid[cell(x, z)],
    heightAt(x, z) {
      const s = at(sd, x, z), f = near[cell(x, z)]!, flat = (noise2(x * 0.7, z * 0.7, 3) - 0.5) * 0.07 * ss(-1.9, -1.1, s) * (uneven ? at(uneven, x, z) : 1); if (s < -0.6) return flat;
      const k = ss(-0.5, 0.5, s); let y = at(H, x, z) * k + flat; if (f === SOLID.cliff) y += (ridge3(x * 0.55, y * 0.5, z * 0.55, 2, 9) - 0.6) * 0.9 * k * ss(1.6, 3.4, s) * (dry ? mesa(x, z) : 1); else if (f === SOLID.void) y += (ridge3(x * 0.55, y * 0.5, z * 0.55, 2, 9) - 0.6) * 1.5 * k * ss(0, 1.2, s); else y += (noise2(x * 1.1, z * 1.1, 8) - 0.5) * 0.25 * k; return y;
    } };
}
/** Steht oder schwimmt am Wasserspiegel, auch ohne Körper: Poller und Stege auf ihren Pfählen, Bojen, Netzgestelle */
const PILED: ReadonlySet<string> = new Set(['mooring', 'jetty', 'buoy', 'net_rack']);
/** Standhöhe einer Requisite: Gebäude auf Null. Festes versinkt nie an einer Kante, an der man noch dagegenläuft: auf Grund bleibt es oben, in Ufernähe steht der Sockel knapp unter dem Spiegel. */
export function propY(f: Field, p: PropPlacement): number {
  if (p.kind.startsWith('b_')) return 0; if (LEVEL[p.kind] && !f.solidAt(p.x, p.z)) return f.heightAt(p.x, p.z); const y = f.heightAt(p.x, p.z); if (p.kind === 'boat' && (f.solidAt(p.x, p.z) || y < -0.12 || f.kindAt(p.x, p.z) === GROUND.shallow)) return -0.3; /* schwimmt: Spiegel bei -0,18; an Land steht der Rumpf auf dem Boden */
  /* Fels und Wald neben einem Abgrund fallen mit ihm ab: Dort sänke jeder Halt ins Leere, das Stück schwebte */ const f0 = f.fillAt(p.x, p.z); if (y < -0.6 && f.solidAt(p.x, p.z) && f0 !== SOLID.water && f0 !== SOLID.lava && p.kind !== 'chain_link') return y - 0.03;
  const firm = (p.collide > 0 || (p.kind === 'chain_link' && p.variant === 1 && f.solidAt(p.x, p.z))) /* liegende Ketten überspannen Löcher und Kanten */ && f.sdAt(p.x, p.z) < 4.6 || (PILED.has(p.kind) && f.solidAt(p.x, p.z) && f.fillAt(p.x, p.z) === SOLID.water);
  return (firm ? Math.max(f.solidAt(p.x, p.z) ? -0.27 : -0.05, y) : y) - 0.03;
}
