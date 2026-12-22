export type Tier = 'low' | 'medium' | 'high';
export interface QualitySettings { tier: Tier; /** Faktor auf devicePixelRatio */ renderScale: number; shadows: boolean; shadowMap: number; /** 0..1 */ particles: number; /** 0..1 Umgebungsdetails */ detail: number; viewDistance: number; postfx: boolean; /** Leuchthof um Magie und Feuer */ bloom: boolean; maxLights: number; /** Umrisse: 'depth' = Kantenpass der Nachbearbeitung für alles, 'hull' = Figuren zeichnen selbst eine Hülle (outlineMaterial) */ outline: 'depth' | 'hull' }
const PRESETS: Record<Tier, QualitySettings> = {
  low: { tier: 'low', renderScale: 0.6, shadows: false, shadowMap: 512, particles: 0.35, detail: 0.35, viewDistance: 45, postfx: true, bloom: false, maxLights: 2, outline: 'depth' },
  medium: { tier: 'medium', renderScale: 0.8, shadows: true, shadowMap: 1024, particles: 0.7, detail: 0.55, viewDistance: 60, postfx: true, bloom: true, maxLights: 4, outline: 'depth' },
  high: { tier: 'high', renderScale: 1, shadows: true, shadowMap: 2048, particles: 1, detail: 1, viewDistance: 80, postfx: true, bloom: true, maxLights: 8, outline: 'depth' },
};
/** Handy mit dichtem Bildschirm, Bausteine der mittleren Stufe. `sharp`: iPhones, die schneller sind, als ihre Meldung „Apple GPU“ verrät. `strong`: ab A16 zusätzlich dichterer Bewuchs und volle Teilchenzahl */
export type Phone = 'none' | 'sharp' | 'strong';
const ORDER: Tier[] = ['low', 'medium', 'high'];
export const qualityFor = (t: Tier, phone: Phone = 'none'): QualitySettings => ({ ...PRESETS[t], ...(t !== 'medium' || phone === 'none' ? null : phone === 'sharp' ? { renderScale: 1 } : { renderScale: 1.125, detail: 0.75, particles: 1 }) });

const MAX_PIXELS: Record<Tier, number> = { low: 1.3e6, medium: 2.4e6, high: 4.2e6 };
/**
 * Pixel je CSS-Punkt. Untergrenze: Auf Handys nie unter ~1,1 (sonst zerfallen Kontur und Schraffur), in großen Fenstern mindestens rund 600 000 Pixel;
 * Obergrenze: native Dichte (höchstens das 2-Fache von `renderScale`) und ein Pixelbudget je Stufe. `min` = kleinster Reglerwert dazu: nie unter drei Viertel, darunter wird das Bild sichtbar weich.
 */
export function pixelScale(w: number, h: number, dpr: number, q: QualitySettings, scale: number): { ratio: number; base: number; min: number } {
  const area = Math.max(1, w * h), floor = Math.min(dpr, 1.1, Math.sqrt(6e5 / area)), base = Math.max(floor, Math.min(dpr, Math.min(dpr, 2) * q.renderScale, Math.sqrt(MAX_PIXELS[q.tier] / area)));
  return { ratio: Math.max(floor, base * scale), base, min: Math.min(1, Math.max(0.75, floor / base)) };
}

export interface DeviceInfo { gpu: string; touch: boolean; cores: number; /** GB, 0 = unbekannt */ memory: number; /** physische Pixel */ pixels: number; /** kurze Bildschirmseite in Punkten, 0 = unbekannt */ short?: number; dpr?: number }
/** Startstufe aus Gerätemerkmalen. Vorsichtig: die Messung stuft später hoch oder herunter. */
export function guessTier(d: DeviceInfo): Tier {
  const g = d.gpu.toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render/.test(g)) return 'low';
  if (/mali-(4|t|g3|g5[0-2])|adreno \(tm\) [2-5]\d\d|powervr|videocore/.test(g) || (d.memory && d.memory <= 2) || d.cores <= 2) return 'low';
  if (/nvidia|geforce|radeon (rx|pro)|apple m\d/.test(g) && !d.touch) return 'high';
  return 'medium';
}
/** Safari nennt kein Modell. Die Bildschirmbreite verrät es weitgehend: 393, 402, 420, 430 und 440 Punkte bei dreifacher Dichte gibt es erst seit dem A16 (iPhone 14 Pro). Mit „Anzeigezoom“ zählt das Gerät als `sharp`. */
export function guessPhone(d: DeviceInfo): Phone {
  if (!d.touch || !/apple/i.test(d.gpu) || !d.short || d.short >= 500) return 'none';
  return (d.dpr ?? 0) >= 3 && [393, 402, 420, 430, 440].includes(d.short) ? 'strong' : 'sharp';
}
/** Handys steigen nicht auf Hoch: Der Gewinn ist auf der kleinen Fläche kaum zu sehen, der Umbau kostet eine Ladepause und viel Speicher. Von Hand bleibt Hoch wählbar. */
export const topTier = (d: DeviceInfo): Tier => (d.touch && !!d.short && d.short < 500 ? 'medium' : 'high');
const TIER_KEY = 'rd-bildstufe', TIER_DAYS = 14;
/** Musste die Messung eine Stufe tiefer gehen, beginnt das Spiel die nächsten zwei Wochen gleich dort, statt die Anfangsphase zu wiederholen. Danach oder bei einem Aufstieg gilt wieder die Schätzung. */
export function rememberTier(t: Tier) { try { localStorage.setItem(TIER_KEY, JSON.stringify({ t, at: Date.now() })); } catch { /* ohne Speicher wird jedes Mal neu gemessen */ } }
export function recallTier(guess: Tier): Tier {
  try { const r = JSON.parse(localStorage.getItem(TIER_KEY) ?? 'null') as { t?: Tier; at?: number } | null; if (r?.t && ORDER.includes(r.t) && Date.now() - (r.at ?? 0) < TIER_DAYS * 864e5 && ORDER.indexOf(r.t) < ORDER.indexOf(guess)) return r.t; } catch { /* unlesbar */ }
  return guess;
}
export function deviceInfo(gl: WebGL2RenderingContext | WebGLRenderingContext): DeviceInfo {
  const e = gl.getExtension('WEBGL_debug_renderer_info'), n = navigator as Navigator & { deviceMemory?: number }, r = Math.min(devicePixelRatio, 2);
  return { gpu: String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''), touch: n.maxTouchPoints > 1, cores: n.hardwareConcurrency || 4, memory: n.deviceMemory ?? 0, pixels: innerWidth * innerHeight * r * r, short: Math.min(screen.width, screen.height), dpr: devicePixelRatio };
}

const VSYNC = 1000 / 60, HALF = 1000 / 30;
/** Sekunden je Messfenster; so viele schlechte bzw. gute Fenster in Folge braucht ein Schritt */ const WINDOW = 1, BAD = 4, GOOD = 3;
/** ab hier stört die Bildzeit, darunter gilt sie als frei */ const SLOW = 1.2, FREE = 1.08;
const stepped = (v: number) => Math.round(v * 100) / 100;
/**
 * Regelt Auflösung und (nur bei „Automatisch“) Stufe. Volle Schärfe ist der Normalfall; gesenkt wird nur, was nachweislich hilft.
 * - Beurteilt werden ganze Sekunden ohne ihre langsamsten Bilder. Erst vier schlechte in Folge zählen: Ruckler, Fenster, Übersetzen, Laden und Speichern bleiben ohne Folgen.
 * - Bestimmt die eigene Rechenzeit den Takt oder drosselt der Browser auf 30 Hz (Stromsparmodus), bleibt die Auflösung (bis auf einen Versuch von gut zwei Sekunden je Sitzung, der beides unterscheidet).
 * - Jede Senkung ist ein Versuch. Läuft das Bild an der Untergrenze nicht schneller, kommt die volle Schärfe zurück und der nächste Versuch wartet immer länger.
 * - Zurück geht es nach drei guten Sekunden. Scheitert ein Schritt nach oben, wartet der nächste ebenso länger: kein Pendeln.
 * - Ein Stufenwechsel baut die ganze Welt neu und hält das Bild an, darum geschieht er beim Kartenwechsel (`onLevel`), mitten im Spiel nur in echter Not (unter 27 Bilder je Sekunde trotz kleinster Auflösung).
 */
export class Governor {
  scale = 1; /** kleinster sinnvoller Auflösungsfaktor (setzt der Renderer aus der Bildgröße) */ min = 0.6; tier: Tier;
  private ms: number[] = []; private cpu: number[] = []; private span = 0; private hold = 2; private target = VSYNC;
  private bad = 0; private good = 0; private calm = 0; private steady = 0; private busy = 0; private ceiling: Tier; private wish: Tier | null = null;
  /** laufender Versuch: Bildzeit und Faktor vor der ersten Senkung */ private trial: { ms: number; scale: number } | null = null; private lowerIn = 0; private lowerWait = 60;
  /** Faktor vor dem Versuch gegen den Verdacht auf 30-Hz-Takt; `probed` zählt seine Messfenster, danach steht das Ergebnis für die Sitzung */ private probe: number | null = null; private probed = 0;
  /** letzter Schritt nach oben, solange er sich noch bewähren muss */ private raised: { scale: number; t: number } | null = null; private raiseIn = 0; private raiseWait = 30;
  private place = ''; private places = new Map<string, number>();
  constructor(public auto: boolean, tier: Tier, private cap: Tier = 'high') { this.tier = tier; this.ceiling = cap; }
  /** ms = Abstand der Bilder, cpu = eigene Rechenzeit des letzten Bildes. Ergebnis: ob sich Auflösung oder Stufe geändert hat */
  frame(ms: number, cpu = 0): 'none' | 'scale' | 'tier' {
    if (ms > 250) { this.rest(1); return 'none'; } // Tab im Hintergrund, Ladepause
    const s = ms / 1000; if (this.hold > 0) { this.hold -= s; return 'none'; }
    this.lowerIn -= s; this.raiseIn -= s; this.ms.push(ms); this.cpu.push(cpu); if ((this.span += s) < WINDOW - 1e-6) return 'none';
    const m = [...this.ms].sort((a, b) => a - b), c = [...this.cpu].sort((a, b) => a - b), n = m.length, k = Math.max(1, Math.floor(n * 0.85)); let sum = 0; for (let i = 0; i < k; i++) sum += m[i]!;
    const secs = this.span; this.drop(); return this.judge(sum / k, m[Math.floor(n * 0.1)]!, m[Math.floor((n - 1) * 0.85)]!, c[n >> 1]!, secs);
  }
  private drop() { this.ms.length = this.cpu.length = 0; this.span = 0; }
  private change(scale: number): 'scale' { this.scale = scale; this.hold = 0.5; return 'scale'; }
  /** Eine Sekunde beurteilen: mittlere Bildzeit ohne Ausreißer, ihr unteres und oberes Ende, mittlere Rechenzeit */
  private judge(avg: number, lo: number, hi: number, cpu: number, secs: number): 'none' | 'scale' | 'tier' {
    // Gleichmäßige 33 ms bei wenig Rechenzeit: gedrosselter Takt. Sobald Bilder wieder schneller kommen, gilt das alte Ziel.
    if (this.target < 20) this.steady = lo > HALF - 2.5 && hi < HALF + 2.5 && cpu < 14 ? this.steady + 1 : 0; else if (avg < 27) { this.target = VSYNC; this.steady = 0; }
    // Genauso sieht eine Grafiklast knapp unter 33 ms aus. Das klärt ein einziger kurzer Versuch: Kommt das Bild mit weniger Pixeln schneller, war es Last.
    if (this.probe !== null) { if (avg >= 27 && ++this.probed < 2) return 'none'; const back = this.probe; this.probe = null; this.steady = 0; if (avg < 27) return 'none'; this.target = HALF; return this.change(back); }
    if (this.steady && this.raised) return this.stepBack();
    if (this.steady >= 2) { if (this.scale > this.min + 0.01 && !this.probed) { this.probe = this.scale; return this.change(this.min); } this.target = HALF; this.steady = 0; }
    if (this.steady) { this.bad = this.good = 0; return 'none'; }
    if (this.raised && (this.raised.t -= secs) <= 0) this.raised = null;
    if (avg > this.target * SLOW) {
      this.good = this.calm = 0; const own = cpu > this.target * 0.85 && cpu > avg * 0.5; if (own) { this.bad = 0; if (++this.busy >= 10 && this.auto && this.tier !== 'low' && avg > this.target * 2.2) this.wish = ORDER[ORDER.indexOf(this.tier) - 1]!; return 'none'; }
      this.busy = 0;
      this.bad++; if (this.raised && this.bad >= 2) return this.stepBack();
      return this.bad >= BAD ? this.relieve(avg) : 'none';
    }
    this.trial = null; this.busy = 0; if (avg > this.target * FREE) { this.bad = Math.max(0, this.bad - 1); this.good = 0; return 'none'; }
    this.bad = 0; this.good += secs; this.calm += secs;
    if (this.scale < 1) { if (this.good < GOOD || this.raiseIn > 0) return 'none'; this.good = 1; this.raised = { scale: this.scale, t: 8 }; return this.change(Math.min(1, stepped(this.scale + 0.1))); }
    if (this.calm > 60) { this.raiseWait = 30; this.lowerWait = 60; }
    if (this.auto && this.good >= 8 && this.target < 20 && ORDER.indexOf(this.tier) < ORDER.indexOf(this.ceiling)) this.wish = ORDER[ORDER.indexOf(this.tier) + 1]!;
    return 'none';
  }
  /** Der letzte Schritt nach oben war zu viel */
  private stepBack(): 'scale' { const to = this.raised!.scale; this.raised = null; this.bad = this.good = this.steady = 0; this.raiseIn = this.raiseWait; this.raiseWait = Math.min(300, this.raiseWait * 2); return this.change(to); }
  /** Anhaltende Last: erst die Auflösung in kleinen Schritten, dann die Stufe */
  private relieve(avg: number): 'none' | 'scale' | 'tier' {
    this.wish = null; const open = this.trial || this.lowerIn <= 0;
    if (open && this.scale > this.min + 0.01) { this.trial ??= { ms: avg, scale: this.scale }; this.bad = BAD - 2; return this.change(Math.max(this.min, stepped(this.scale - (avg > this.target * 1.8 ? 0.2 : 0.1)))); }
    const t = this.trial, vain = !!t && avg > t.ms * 0.93; this.trial = null; this.bad = 0;
    if (this.auto && this.tier !== 'low' && avg > this.target * 1.44) {
      const next = ORDER[ORDER.indexOf(this.tier) - 1]!; if (avg > this.target * 2.2) { this.tier = this.ceiling = next; this.scale = 1; this.hold = 6; this.calm = 0; this.places.clear(); return 'tier'; } this.wish = next;
    }
    if (!vain) return 'none'; this.lowerIn = this.lowerWait; this.lowerWait = Math.min(600, this.lowerWait * 2); return this.change(t!.scale);
  }
  /** Beim Kartenwechsel: vorgemerkte Stufe übernehmen. Nach fünf ruhigen Minuten darf eine früher gescheiterte Stufe erneut versucht werden. */
  onLevel(): boolean {
    this.rest(3); if (this.calm > 300 && this.ceiling !== this.cap) { this.ceiling = ORDER[ORDER.indexOf(this.ceiling) + 1]!; this.calm = 0; }
    this.raiseIn = 0; this.raiseWait = 30; if (!this.wish) return false; if (ORDER.indexOf(this.wish) < ORDER.indexOf(this.tier)) this.ceiling = this.wish; this.tier = this.wish; this.wish = null; this.scale = 1; this.probe = null; this.places.clear(); return true;
  }
  /** Menübühne und Spielwelt sind verschieden schwer: Jede behält ihren eigenen Faktor. true = er hat sich geändert */
  enter(place: string): boolean { if (place === this.place) return false; const was = this.scale; this.places.set(this.place, this.probe ?? was); this.place = place; this.scale = this.places.get(place) ?? 1; this.raised = this.trial = this.probe = null; this.rest(1); return this.scale !== was; }
  /** Pause der Messung, z. B. nach Shader-Übersetzung oder bei offenem Fenster. Verwirft das angefangene Messfenster und die Vorgeschichte */
  rest(sec: number) { this.hold = Math.max(this.hold, sec); this.bad = this.good = 0; this.drop(); }
}
