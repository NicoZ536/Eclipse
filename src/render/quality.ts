export type Tier = 'low' | 'medium' | 'high';
export interface QualitySettings { tier: Tier; /** Faktor auf devicePixelRatio */ renderScale: number; shadows: boolean; shadowMap: number; /** 0..1 */ particles: number; /** 0..1 Umgebungsdetails */ detail: number; viewDistance: number; postfx: boolean; maxLights: number; /** Umrisse: 'depth' = Kantenpass der Nachbearbeitung für alles, 'hull' = Figuren zeichnen selbst eine Hülle (outlineMaterial) */ outline: 'depth' | 'hull' }
const PRESETS: Record<Tier, QualitySettings> = {
  low: { tier: 'low', renderScale: 0.6, shadows: false, shadowMap: 512, particles: 0.35, detail: 0.35, viewDistance: 45, postfx: false, maxLights: 2, outline: 'hull' },
  medium: { tier: 'medium', renderScale: 0.8, shadows: true, shadowMap: 1024, particles: 0.7, detail: 0.7, viewDistance: 60, postfx: true, maxLights: 4, outline: 'depth' },
  high: { tier: 'high', renderScale: 1, shadows: true, shadowMap: 2048, particles: 1, detail: 1, viewDistance: 80, postfx: true, maxLights: 8, outline: 'depth' },
};
export const qualityFor = (t: Tier): QualitySettings => ({ ...PRESETS[t] });

export interface DeviceInfo { gpu: string; touch: boolean; cores: number; /** GB, 0 = unbekannt */ memory: number; /** physische Pixel */ pixels: number }
/** Startstufe aus Gerätemerkmalen. Vorsichtig: die Messung stuft später hoch oder herunter. */
export function guessTier(d: DeviceInfo): Tier {
  const g = d.gpu.toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render/.test(g)) return 'low';
  if (/mali-(4|t|g3|g5[0-2])|adreno \(tm\) [2-5]\d\d|powervr|videocore/.test(g) || (d.memory && d.memory <= 2) || d.cores <= 2) return 'low';
  if (/nvidia|geforce|radeon (rx|pro)|apple m\d/.test(g) && !d.touch) return 'high';
  return 'medium';
}
export function deviceInfo(gl: WebGL2RenderingContext | WebGLRenderingContext): DeviceInfo {
  const e = gl.getExtension('WEBGL_debug_renderer_info'), n = navigator as Navigator & { deviceMemory?: number }, r = Math.min(devicePixelRatio, 2);
  return { gpu: String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''), touch: n.maxTouchPoints > 1, cores: n.hardwareConcurrency || 4, memory: n.deviceMemory ?? 0, pixels: innerWidth * innerHeight * r * r };
}

const ORDER: Tier[] = ['low', 'medium', 'high'];
/**
 * Regelt Auflösung und (nur bei „Automatisch“) Stufe nach gemessener Bildzeit.
 * Hysterese: herunter ab 21 ms im Mittel, herauf unter 17,8 ms, dazwischen Ruhe. Nach einem Rückschlag wird der höhere Wert länger gemieden.
 * Stufen steigen nur beim Kartenwechsel (`onLevel`), fallen bei anhaltender Not sofort.
 */
export class Governor {
  scale = 1; tier: Tier; private avg = 16.7; private hold = 3; private good = 0; private bad = 0; private climb = 8; private ceiling: Tier; private wish: Tier | null = null;
  constructor(public auto: boolean, tier: Tier, ceiling: Tier = 'high') { this.tier = tier; this.ceiling = ceiling; }
  /** ms = echte Bildzeit. Ergebnis: ob sich Auflösung oder Stufe geändert hat */
  frame(ms: number): 'none' | 'scale' | 'tier' {
    if (ms > 250) return 'none'; // Tab im Hintergrund, Ladepause
    this.avg += (ms - this.avg) * 0.06; const s = ms / 1000; if ((this.hold -= s) > 0) return 'none';
    if (this.avg > 21) { this.good = 0; this.bad += s; if (this.bad < 0.8) return 'none'; this.bad = 0;
      if (this.scale > 0.61) { this.scale = Math.max(0.6, Math.round((this.scale - (this.avg > 30 ? 0.2 : 0.1)) * 10) / 10); this.hold = 1.6; this.climb = Math.min(60, this.climb * 1.7); return 'scale'; }
      if (this.auto && this.tier !== 'low' && this.avg > 24) { this.tier = ORDER[ORDER.indexOf(this.tier) - 1]!; this.ceiling = this.tier; this.wish = null; this.scale = 0.8; this.hold = 6; this.avg = 16.7; return 'tier'; }
      this.hold = 4; return 'none'; }
    this.bad = 0; if (this.avg > 17.8) { this.good = 0; return 'none'; }
    if ((this.good += s) < this.climb) return 'none'; this.good = 0;
    if (this.scale < 1) { this.scale = Math.min(1, Math.round((this.scale + 0.1) * 10) / 10); this.hold = 1.6; return 'scale'; }
    if (this.auto && ORDER.indexOf(this.tier) < ORDER.indexOf(this.ceiling)) this.wish = ORDER[ORDER.indexOf(this.tier) + 1]!;
    return 'none';
  }
  /** Beim Kartenwechsel: vorgemerkten Aufstieg übernehmen */
  onLevel(): boolean { this.hold = 3; this.avg = 16.7; if (!this.wish) return false; this.tier = this.wish; this.wish = null; this.scale = 0.9; return true; }
  /** Pause der Messung, z. B. nach Shader-Übersetzung */ rest(sec: number) { this.hold = Math.max(this.hold, sec); }
}
