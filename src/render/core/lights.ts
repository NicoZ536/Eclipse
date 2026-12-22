import * as THREE from 'three';
import type { LevelMap, LightPlacement } from '../../contracts/sim';
import type { QualitySettings } from '../quality';
import { lin } from './colors';

const C = new THREE.Color();
/** Alle statischen Lichter als Karte (2 Texel/m, linear, HDR). Alpha = Flackeranteil. */
export function bakeLightMap(m: LevelMap, lights: LightPlacement[]): THREE.DataTexture {
  const R = 2, w = m.w * R, h = m.h * R, a = new Float32Array(w * h * 4), fl = new Float32Array(w * h);
  for (const l of lights) {
    C.set(l.color); const r = l.range, x0 = Math.max(0, Math.floor((l.x - r) * R)), x1 = Math.min(w - 1, Math.ceil((l.x + r) * R)), z0 = Math.max(0, Math.floor((l.z - r) * R)), z1 = Math.min(h - 1, Math.ceil((l.z + r) * R));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const dx = (x + 0.5) / R - l.x, dz = (z + 0.5) / R - l.z, d2 = dx * dx + dz * dz, k = d2 / (r * r); if (k >= 1) continue; const e = (l.intensity * 0.3 * (1 - k) ** 2) / (d2 + l.y * l.y * 0.5 + 1.4), i = (z * w + x) * 4; a[i]! += C.r * e; a[i + 1]! += C.g * e; a[i + 2]! += C.b * e; fl[z * w + x]! += e * l.flicker; a[i + 3]! += e; }
  }
  const d = new Uint16Array(a.length), H = THREE.DataUtils.toHalfFloat; for (let i = 0; i < fl.length; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = H(Math.min(60, a[i * 4 + k]!)); d[i * 4 + 3] = H(a[i * 4 + 3]! > 1e-4 ? Math.min(1, fl[i]! / a[i * 4 + 3]!) : 0); }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const colorOf = (c: string | THREE.Color) => (typeof c === 'string' ? lin(c) : c);
interface Flash { x: number; y: number; z: number; r: number; g: number; b: number; i: number; range: number; t: number; dur: number; /** Rang: Stärke durch Abstand */ rank: number }
/**
 * Fester Vorrat an Punktlichtern (keine Shader-Neuübersetzung). Die ersten `skip` beleuchten nur Figuren (nächste Kartenlichter),
 * die übrigen sind dynamisch: Effekte, Geschosse, Zonen.
 */
export class LightPool {
  readonly skip: { value: number } = { value: 0 }; private stat: THREE.PointLight[] = []; private dyn: THREE.PointLight[] = []; private slot: { l: LightPlacement | null; k: number }[] = []; private flashes: Flash[] = []; private held: Flash[] = []; /** wiederverwendete Einträge */ private spare: Flash[] = []; private near: LightPlacement[] = []; private all: Flash[] = []; private pick = 0; private t = 0; private list: LightPlacement[] = [];
  /** Lichter der aktuellen Karte */ get map() { return this.list; } set map(l) { this.list = l; this.near.length = 0; this.pick = 0; for (const s of this.slot) { s.l = null; s.k = 0; } }
  constructor(private scene: THREE.Object3D, q: QualitySettings) { this.configure(q); }
  configure(q: QualitySettings) {
    for (const l of [...this.stat, ...this.dyn]) { this.scene.remove(l); l.dispose(); } this.stat = []; this.dyn = []; this.slot = [];
    const d = q.tier === 'low' ? 1 : q.tier === 'medium' ? 2 : 4, s = Math.max(1, q.maxLights - d); this.skip.value = s;
    for (let i = 0; i < s + d; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); this.scene.add(l); (i < s ? this.stat : this.dyn).push(l); if (i < s) this.slot.push({ l: null, k: 0 }); }
  }
  /** kurzer Lichtblitz */
  flash(x: number, y: number, z: number, color: string | THREE.Color, intensity: number, range = 9, dur = 0.3) { if (this.flashes.length > 24) this.spare.push(this.flashes.shift()!); this.flashes.push(this.entry(x, y, z, color, intensity, range, dur)); }
  private entry(x: number, y: number, z: number, color: string | THREE.Color, i: number, range: number, dur: number): Flash { const c = colorOf(color), q = this.spare.pop() ?? { x, y, z, r: 0, g: 0, b: 0, i, range, t: 0, dur, rank: 0 }; q.x = x; q.y = y; q.z = z; q.r = c.r; q.g = c.g; q.b = c.b; q.i = i; q.range = range; q.t = 0; q.dur = dur; q.rank = 0; return q; }
  /** Dauerlicht nur für dieses Bild anmelden (Geschosse, Zonen) */
  hold(x: number, y: number, z: number, color: string | THREE.Color, intensity: number, range = 7) { this.held.push(this.entry(x, y, z, color, intensity, range, 0)); }
  /** Die nächsten Kartenlichter, viermal je Sekunde neu gewählt */
  private choose(f: THREE.Vector3) { const { near } = this, D = (l: LightPlacement) => Math.hypot(l.x - f.x, l.z - f.z); near.length = 0; for (const l of this.map) if (D(l) < l.range + 12) near.push(l); near.sort((p, q) => D(p) - D(q)); near.length = Math.min(near.length, this.stat.length); }
  private taken(l: LightPlacement) { for (const s of this.slot) if (s.l === l) return true; return false; }
  update(dt: number, f: THREE.Vector3) {
    this.t += dt; const { near, slot, stat, dyn, flashes, held, all, t } = this; if ((this.pick -= dt) <= 0) { this.pick = 0.25; this.choose(f); }
    let free: LightPlacement | null = null; for (const l of near) if (!this.taken(l)) { free = l; break; }
    for (let i = 0; i < slot.length; i++) {
      const s = slot[i]!, L = stat[i]!, keep = !!s.l && near.includes(s.l); s.k = Math.min(1, Math.max(0, s.k + (keep ? dt : -dt) * 3)); if (!keep && s.k <= 0) s.l = free && !this.taken(free) ? free : null; const l = s.l; if (!l) { L.intensity = 0; continue; }
      L.position.set(l.x, l.y, l.z); L.color.copy(lin(l.color)); L.distance = l.range; L.intensity = l.intensity * s.k * (1 - l.flicker * (0.3 + 0.3 * Math.sin(t * 11 + l.x) * Math.sin(t * 7.3 + l.z)));
    }
    let n = 0; for (const q of flashes) if ((q.t += dt) < q.dur) flashes[n++] = q; else this.spare.push(q); flashes.length = n;
    all.length = 0; for (const q of flashes) all.push(q); for (const q of held) all.push(q); if (all.length > 1) { for (const q of all) { const x = q.x - f.x, z = q.z - f.z; q.rank = power(q) / (4 + Math.sqrt(x * x + z * z)); } all.sort(byRank); }
    for (let i = 0; i < dyn.length; i++) { const L = dyn[i]!, q = all[i]; if (!q) { L.intensity = 0; continue; } L.position.set(q.x, q.y, q.z); L.color.setRGB(q.r, q.g, q.b); L.distance = q.range; L.intensity = power(q); }
    for (const q of held) this.spare.push(q); held.length = 0;
  }
}
const power = (q: Flash) => (q.dur ? q.i * (1 - q.t / q.dur) ** 1.6 : q.i), byRank = (a: Flash, b: Flash) => b.rank - a.rank;
