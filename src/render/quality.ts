export type Tier = 'low' | 'medium' | 'high';
export interface QualitySettings { tier: Tier; /** Faktor auf devicePixelRatio */ renderScale: number; shadows: boolean; shadowMap: number; /** 0..1 */ particles: number; /** 0..1 Umgebungsdetails */ detail: number; viewDistance: number; postfx: boolean; /** Leuchthof um Magie und Feuer */ bloom: boolean; maxLights: number; /** Umrisse: 'depth' = Kantenpass der Nachbearbeitung für alles, 'hull' = Figuren zeichnen selbst eine Hülle (outlineMaterial) */ outline: 'depth' | 'hull' }
const PRESETS: Record<Tier, QualitySettings> = {
  low: { tier: 'low', renderScale: 0.6, shadows: false, shadowMap: 512, particles: 0.35, detail: 0.35, viewDistance: 45, postfx: true, bloom: false, maxLights: 2, outline: 'depth' },
  medium: { tier: 'medium', renderScale: 0.8, shadows: true, shadowMap: 1024, particles: 0.7, detail: 0.55, viewDistance: 60, postfx: true, bloom: true, maxLights: 4, outline: 'depth' },
  high: { tier: 'high', renderScale: 1, shadows: true, shadowMap: 2048, particles: 1, detail: 1, viewDistance: 80, postfx: true, bloom: true, maxLights: 8, outline: 'depth' },
};
export const qualityFor = (t: Tier): QualitySettings => ({ ...PRESETS[t] });

const MAX_PIXELS: Record<Tier, number> = { low: 1.3e6, medium: 2.4e6, high: 4.2e6 };
/**
 * Pixel je CSS-Punkt. Untergrenze: Auf Handys nie unter ~1,1 (sonst zerfallen Kontur und Schraffur), in großen Fenstern mindestens rund 600 000 Pixel;
 * Obergrenze: native Dichte (höchstens 2) und ein Pixelbudget je Stufe. `min` = kleinster sinnvoller Reglerwert dazu.
 */
export function pixelScale(w: number, h: number, dpr: number, q: QualitySettings, scale: number): { ratio: number; base: number; min: number } {
  const area = Math.max(1, w * h), floor = Math.min(dpr, 1.1, Math.sqrt(6e5 / area)), base = Math.max(floor, Math.min(Math.min(dpr, 2) * q.renderScale, Math.sqrt(MAX_PIXELS[q.tier] / area)));
  return { ratio: Math.max(floor, base * scale), base, min: Math.min(1, Math.max(0.6, floor / base)) };
}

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
 * Hysterese: herunter ab 1,26 × Zielzeit, herauf unter 1,07 ×, dazwischen Ruhe. Drosselt der Browser den Takt (Stromsparmodus: 30 Hz), bringt weniger
 * Auflösung keinen Gewinn: dann wird der Schritt zurückgenommen und der gedrosselte Takt zum neuen Ziel.
 * Stufen steigen nur beim Kartenwechsel (`onLevel`), fallen bei anhaltender Not sofort.
 */
export class Governor {
  scale = 1; /** kleinster sinnvoller Auflösungsfaktor (setzt der Renderer aus der Bildgröße) */ min = 0.6; tier: Tier;
  private avg = 16.7; private dev = 0; private target = 16.7; private hold = 3; private good = 0; private bad = 0; private calm = 0; private climb = 8; private ceiling: Tier; private wish: Tier | null = null; private probe: { ms: number; scale: number; t: number } | null = null;
  constructor(public auto: boolean, tier: Tier, ceiling: Tier = 'high') { this.tier = tier; this.ceiling = ceiling; }
  /** ms = Abstand der Bilder, cpu = eigene Rechenzeit des letzten Bildes. Ergebnis: ob sich Auflösung oder Stufe geändert hat */
  frame(ms: number, cpu = 0): 'none' | 'scale' | 'tier' {
    if (ms > 250) return 'none'; // Tab im Hintergrund, Ladepause
    this.dev += (Math.abs(ms - this.avg) - this.dev) * 0.06; this.avg += (ms - this.avg) * 0.06; const s = ms / 1000; if ((this.hold -= s) > 0) return 'none';
    if (this.probe && (this.probe.t -= s) <= 0) { // hat der Auflösungsschritt etwas gebracht?
      const p = this.probe; this.probe = null; if (this.avg > p.ms * 0.95) { this.target = p.ms; this.scale = p.scale; this.hold = 2; this.bad = 0; return 'scale'; }
    }
    if (this.target > 17 && this.avg < this.target * 0.8) this.target = 16.7; // Drosselung aufgehoben
    if (this.avg > this.target * 1.26) { this.good = this.calm = 0; this.bad += s; if (this.bad < 0.8) return 'none'; this.bad = 0;
      const locked = Math.abs(this.avg - 33.3) < 1.5 && this.dev < 2.5 && cpu < 14; // ruhige 33 ms bei wenig Rechenzeit: Verdacht auf 30-Hz-Takt
      if (Math.abs(this.avg - 33.3) < 1.5 && this.dev >= 2.5 && this.dev < 14) return 'none'; // noch im Übergang, erst abwarten
      if (this.scale > this.min + 0.01) { if (locked && !this.probe) this.probe = { ms: this.avg, scale: this.scale, t: 1.2 }; this.scale = Math.max(this.min, Math.round((this.scale - (this.avg > 30 ? 0.2 : 0.1)) * 10) / 10); this.hold = 1.6; this.climb = Math.min(60, this.climb * 1.7); return 'scale'; }
      if (locked) { this.target = this.avg; return 'none'; }
      if (this.auto && this.tier !== 'low' && this.avg > this.target * 1.44) { this.tier = ORDER[ORDER.indexOf(this.tier) - 1]!; this.ceiling = this.tier; this.wish = null; this.scale = 1; this.hold = 6; this.avg = this.target; return 'tier'; }
      this.hold = 4; return 'none'; }
    this.bad = 0; if (this.avg > this.target * 1.07) { this.good = 0; return 'none'; }
    this.calm += s; if ((this.good += s) < this.climb) return 'none'; this.good = 0;
    if (this.scale < 1) { this.scale = Math.min(1, Math.round((this.scale + 0.1) * 10) / 10); this.hold = 1.6; return 'scale'; }
    if (this.auto && this.target < 17 && ORDER.indexOf(this.tier) < ORDER.indexOf(this.ceiling)) this.wish = ORDER[ORDER.indexOf(this.tier) + 1]!;
    return 'none';
  }
  /** Beim Kartenwechsel: vorgemerkten Aufstieg übernehmen. Nach fünf ruhigen Minuten darf eine früher gescheiterte Stufe erneut versucht werden. */
  onLevel(): boolean {
    this.hold = 3; this.avg = this.target; if (this.calm > 300 && this.ceiling !== 'high') { this.ceiling = ORDER[ORDER.indexOf(this.ceiling) + 1]!; this.calm = 0; }
    if (!this.wish) return false; this.tier = this.wish; this.wish = null; this.scale = 0.9; return true;
  }
  /** Pause der Messung, z. B. nach Shader-Übersetzung */ rest(sec: number) { this.hold = Math.max(this.hold, sec); }
}
