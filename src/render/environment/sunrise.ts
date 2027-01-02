/**
 * Sonnenaufgang im Land im Morgen und in alten Gebieten am frühen Morgen. Ein Wert, `run.sun` (0..1), führt Sonne, Himmelslicht, Dunst, Schattenlänge und Farbkorrektur
 * vom Zustand vor Sonnenaufgang (Taubenblau, Pflaume, warmer Rand im Osten) zum vollen Morgen (Pfirsich, Weizengold). Ohne `run.sun` bleibt alles, wie es war.
 */
import * as THREE from 'three';
import type { GameSession } from '../../contracts/app';
import type { LevelMap } from '../../contracts/sim';
import type { WorldUniforms } from '../core/world';
import { clamp, damp, lerp } from '../../core/math';
import type { Theme } from './theme';

/** voller Morgen */
export const MORNING_SKY = { fog: '#e8c4a0', fogDeep: '#a98a92', moon: '#ffe0a4', moonI: 4.3, ambSky: '#d3d8ee', ambGround: '#c4a474', ambI: 1.32, gradeLo: '#2c2338', gradeHi: '#fff3da', sat: 1.12, exposure: 1.1 } as const;
/** Glühen über dem Horizont im Osten, solange die Sonne noch darunter steht */ const EAST = '#ff9e6a';
/** Höhe der Sonne in Grad: tief und lange Schatten, am Ende die gewohnten 50. Die Seite bleibt immer dieselbe */ export const LOW = 31, HIGH = 50;
/** So viel vom vollen Morgen bekommt ein Gebiet: alte Gebiete nur die Hälfte, damit man sie erkennt */
export const shareOf = (regionId: string, early: boolean): number => (regionId === 'morningland' ? 1 : early ? 0.5 : 0);
/** Stand der Sonne → Helligkeit 0..1. Die harten Lichtstufen springen früh um, darum steigt sie anfangs langsamer: Bei halbem Stand soll das Bild auch halb hell wirken */
export const dawnCurve = (sun: number | undefined): number => clamp(sun ?? 0, 0, 1) ** 1.35;
export const sunHeight = (k: number): number => lerp(LOW, HIGH, clamp(k, 0, 1));
/** Richtungen zur Sonne, zwischen denen sie in diesem Gebiet wandert; meist ist es nur eine (index.ts, `aim`) */
export function sunPath(map: Pick<LevelMap, 'regionId' | 'early'>, theme: Theme): THREE.Vector3[] {
  const at = (el: number) => { const e = (el / 180) * Math.PI, z = ((theme.sunAz ?? 0) / 180) * Math.PI; return new THREE.Vector3(-Math.cos(e) * Math.cos(z), Math.sin(e), Math.cos(e) * Math.sin(z)); };
  if (theme.sunEl !== undefined || !shareOf(map.regionId, !!map.early)) return [at(theme.sunEl ?? HIGH)]; return Array.from({ length: PATH }, (_, i) => at(lerp(LOW, HIGH, i / (PATH - 1))));
}
/** Stellungen auf dem Weg, rund 3° auseinander */ const PATH = 7;
/** Steht die Sonne auf diesem Weg? */
export const onPath = (path: readonly THREE.Vector3[], sun: THREE.Vector3): boolean => path.some((p) => p.dot(sun) > ON);
/** Kosinus von 2° */ const ON = 0.99939;
const mixHex = (a: THREE.Color, b: THREE.Color, t: number, out: THREE.Color) => `#${out.copy(a).lerp(b, t).getHexString()}`;

export interface Sky { u: WorldUniforms; moon: THREE.DirectionalLight; hemi: THREE.HemisphereLight; scene: THREE.Scene; /** Richtung zur Sonne neu setzen */ aim(elevation: number): void; /** Anteil der Finsternis 0..1, sie überdeckt den Morgen */ gloom: number }
export class Sunrise {
  /** Farbkorrektur in diesem Moment; ändert sich in kleinen Schritten */ readonly tint: Theme; private k = -1; private shown = -1; private aimed = -1; private dirty = false;
  private readonly to = Object.fromEntries((['fog', 'fogDeep', 'moon', 'ambSky', 'ambGround', 'gradeLo', 'gradeHi'] as const).map((q) => [q, new THREE.Color(MORNING_SKY[q])])) as Record<'fog' | 'fogDeep' | 'moon' | 'ambSky' | 'ambGround' | 'gradeLo' | 'gradeHi', THREE.Color>;
  private readonly from: { deep: THREE.Color; lo: THREE.Color; hi: THREE.Color }; private readonly east = new THREE.Color(EAST); private readonly c = new THREE.Color();
  constructor(private readonly map: Pick<LevelMap, 'regionId' | 'early'>, private readonly base: Theme) { this.tint = { ...base }; this.from = { deep: new THREE.Color(base.fogDeep), lo: new THREE.Color(base.gradeLo), hi: new THREE.Color(base.gradeHi) }; }
  /** Die Farbkorrektur hat sich seit der letzten Frage geändert */ fresh(): Theme | null { const d = this.dirty; this.dirty = false; return d ? this.tint : null; }
  /** Nach der gewohnten Lichtrechnung des Bildes aufrufen: verschiebt deren Ergebnis zum Morgen */
  update(dt: number, s: GameSession | null, q: Sky) {
    const sun = s?.state.run.sun, share = shareOf(this.map.regionId, !!this.map.early || !!s?.state.spec.early); if (sun === undefined || !share) { if (this.k < 0) q.u.uEast.value.setRGB(0, 0, 0); return; }
    const want = dawnCurve(sun); this.k = this.k < 0 ? want : damp(this.k, want, 0.55, dt); if (Math.abs(this.k - want) < 0.0008) this.k = want; const { k, base, to, c } = this, a = k * share, open = 1 - 0.75 * clamp(q.gloom, 0, 1), m = a * open, M = MORNING_SKY, { u, moon, hemi } = q;
    moon.color.lerp(to.moon, m); moon.intensity *= lerp(1, Math.max(1, M.moonI / base.moonI), m); hemi.color.lerp(to.ambSky, m); hemi.groundColor.set(base.ambGround).lerp(to.ambGround, m); hemi.intensity *= lerp(1, Math.max(1, M.ambI / base.ambI), m);
    u.uFogCol.value.lerp(to.fog, m); u.uFogDeep.value.copy(this.from.deep).lerp(to.fogDeep, m); u.uMoonCol.value.copy(moon.color).multiplyScalar(moon.intensity * 0.32); (q.scene.fog as THREE.Fog).color.copy(u.uFogCol.value); (q.scene.background as THREE.Color).copy(u.uFogDeep.value);
    u.uEast.value.copy(this.east).multiplyScalar(0.5 * share * open * (1 - 0.7 * k)); u.uDawn.value = Math.max(u.uDawn.value, 0.3 + 0.7 * k);
    const h = Math.round(sunHeight(k) * 20) / 20; if (h !== this.aimed) { this.aimed = h; q.aim(h); }
    if (Math.abs(a - this.shown) > 0.004 || (a !== this.shown && k === want)) { this.shown = a; this.dirty = true; const t = this.tint; t.gradeLo = mixHex(this.from.lo, to.gradeLo, a, c); t.gradeHi = mixHex(this.from.hi, to.gradeHi, a, c); t.sat = lerp(base.sat, Math.max(base.sat, M.sat), a); t.exposure = lerp(base.exposure, Math.max(base.exposure, M.exposure), a); }
  }
}
