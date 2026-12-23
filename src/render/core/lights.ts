import * as THREE from 'three';
import type { LevelMap, LightPlacement } from '../../contracts/sim';
import type { QualitySettings } from '../quality';
import { lin } from './colors';

const C = new THREE.Color();
const R = 2, H = THREE.DataUtils.toHalfFloat;
/** Zählt Lichter im Ausschnitt (Texel) zusammen: `a` = Farbe und Summe, `fl` = flackernder Anteil */
function gather(lights: readonly LightPlacement[], ox: number, oz: number, w: number, h: number, a: Float32Array, fl: Float32Array) {
  for (const l of lights) {
    if (l.intensity <= 0) continue; C.set(l.color); const r = l.range, x0 = Math.max(ox, Math.floor((l.x - r) * R)), x1 = Math.min(ox + w - 1, Math.ceil((l.x + r) * R)), z0 = Math.max(oz, Math.floor((l.z - r) * R)), z1 = Math.min(oz + h - 1, Math.ceil((l.z + r) * R));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const dx = (x + 0.5) / R - l.x, dz = (z + 0.5) / R - l.z, d2 = dx * dx + dz * dz, k = d2 / (r * r); if (k >= 1) continue; const e = (l.intensity * 0.3 * (1 - k) ** 2) / (d2 + l.y * l.y * 0.5 + 1.4), n = (z - oz) * w + x - ox, i = n * 4; a[i]! += C.r * e; a[i + 1]! += C.g * e; a[i + 2]! += C.b * e; fl[n]! += e * l.flicker; a[i + 3]! += e; }
  }
}
const encode = (d: Uint16Array, to: number, a: Float32Array, fl: Float32Array, n: number) => { const i = n * 4, e = a[i + 3]!; for (let k = 0; k < 3; k++) d[to + k] = H(Math.min(60, a[i + k]!)); d[to + 3] = H(e > 1e-4 ? Math.min(1, fl[n]! / e) : 0); };
/** Alle statischen Lichter als Karte (2 Texel/m, linear, HDR). Alpha = Flackeranteil. */
export function bakeLightMap(m: LevelMap, lights: LightPlacement[]): THREE.DataTexture {
  const w = m.w * R, h = m.h * R, a = new Float32Array(w * h * 4), fl = new Float32Array(w * h); gather(lights, 0, 0, w, h, a, fl);
  const d = new Uint16Array(a.length); for (let i = 0; i < fl.length; i++) encode(d, i * 4, a, fl, i);
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** Kartenlicht, das mit dem Spiel an- und ausgeht: `intensity` ist die Stärke in diesem Bild, `full` die volle. Der Vorrat unten liest sie ohnehin je Bild. */
export interface LiveLight extends LightPlacement { full: number }
interface Patch { l: LiveLight; shown: number; x: number; z: number; w: number; h: number; /** ohne wechselnde Lichter */ a: Float32Array; fl: Float32Array; rows: { start: number; count: number }[] }
/**
 * Schreibt wechselnde Lichter in die gebackene Lichtkarte nach, nur ihren Ausschnitt und nur, solange sie sich ändern: Die Umgebung zeigt sie wie jedes andere
 * Kartenlicht, ohne weiteres Punktlicht und ohne neue Shaderfassung. Alle Felder entstehen beim Laden.
 */
export class LiveLights {
  private readonly at: Patch[] = []; private readonly live: LiveLight[]; private readonly a: Float32Array; private readonly fl: Float32Array; /** liegt schon auf der Grafikkarte: ab dann genügen Ausschnitte */ private up = false;
  constructor(private readonly tex: THREE.DataTexture, m: LevelMap, lights: readonly LightPlacement[]) {
    this.live = lights.filter((l): l is LiveLight => 'full' in l); const still = this.live.length ? lights.filter((l) => !('full' in l)) : [], W = m.w * R; let max = 0;
    for (const l of this.live) {
      const x = Math.max(0, Math.floor((l.x - l.range) * R)), z = Math.max(0, Math.floor((l.z - l.range) * R)), w = Math.min(W, Math.ceil((l.x + l.range) * R) + 1) - x, h = Math.min(m.h * R, Math.ceil((l.z + l.range) * R) + 1) - z, a = new Float32Array(w * h * 4), fl = new Float32Array(w * h); max = Math.max(max, w * h);
      gather(still, x, z, w, h, a, fl); this.at.push({ l, shown: l.intensity, x, z, w, h, a, fl, rows: Array.from({ length: h }, () => ({ start: 0, count: 0 })) });
    }
    this.a = new Float32Array(max * 4); this.fl = new Float32Array(max); tex.onUpdate = () => { this.up = true; };
  }
  update() {
    for (const p of this.at) {
      const now = p.l.intensity; if (now === p.shown || (Math.abs(now - p.shown) < p.l.full * 0.03 && now > 0 && now < p.l.full)) continue; p.shown = now;
      const { a, fl, tex } = this, d = tex.image.data as Uint16Array, W = tex.image.width as number; a.set(p.a); fl.set(p.fl); gather(this.live, p.x, p.z, p.w, p.h, a, fl);
      for (let z = 0; z < p.h; z++) { const to = ((p.z + z) * W + p.x) * 4; for (let x = 0; x < p.w; x++) encode(d, to + x * 4, a, fl, z * p.w + x); if (this.up) { const r = p.rows[z]!; r.start = to; r.count = p.w * 4; tex.updateRanges.push(r); } } tex.needsUpdate = true;
    }
  }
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
  private choose(f: THREE.Vector3) { const { near } = this, D = (l: LightPlacement) => Math.hypot(l.x - f.x, l.z - f.z); near.length = 0; for (const l of this.map) if (l.intensity > 0 && D(l) < l.range + 12) near.push(l); near.sort((p, q) => D(p) - D(q)); near.length = Math.min(near.length, this.stat.length); }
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
