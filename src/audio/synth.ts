/** Prozedurale Klänge aus Rauschen und Oszillatoren. Dienen als Rückfall, bis eine Datei geladen ist oder falls sie fehlt. */
export interface Recipe { /** Rauschanteil: Startfrequenz, Endfrequenz, Güte, Pegel */ noise?: [number, number, number, number]; /** Ton: Wellenform, Start-, Endfrequenz, Pegel */ tones?: [OscillatorType, number, number, number][]; dur: number; attack?: number }
const T = (w: OscillatorType, a: number, b: number, g: number): [OscillatorType, number, number, number] => [w, a, b, g];
export const RECIPES: Record<string, Recipe> = {
  swing_light: { noise: [1800, 700, 1.2, 0.35], dur: 0.16, attack: 0.03 }, swing_heavy: { noise: [900, 220, 1, 0.6], dur: 0.32, attack: 0.08 }, bow: { noise: [2600, 900, 2, 0.3], tones: [T('triangle', 320, 90, 0.3)], dur: 0.2 },
  hit: { noise: [1400, 300, 0.8, 0.6], tones: [T('sine', 170, 60, 0.6)], dur: 0.16 }, hit_heavy: { noise: [700, 90, 0.7, 0.9], tones: [T('sine', 120, 34, 1)], dur: 0.36 }, hit_metal: { noise: [3800, 1800, 3, 0.4], tones: [T('square', 720, 660, 0.08), T('triangle', 1330, 1290, 0.14)], dur: 0.25 }, crit: { noise: [3000, 500, 0.9, 0.7], tones: [T('sawtooth', 400, 80, 0.3)], dur: 0.28 },
  hurt: { noise: [500, 160, 0.8, 0.7], tones: [T('sine', 210, 70, 0.7)], dur: 0.25 }, block: { noise: [2200, 700, 2, 0.6], tones: [T('triangle', 420, 300, 0.35)], dur: 0.24 }, parry: { tones: [T('triangle', 1900, 1850, 0.35), T('sine', 2850, 2800, 0.25)], noise: [5200, 3600, 4, 0.4], dur: 0.6 }, dodge: { noise: [700, 1500, 0.8, 0.35], dur: 0.24, attack: 0.05 },
  fire: { noise: [400, 1500, 0.6, 0.8], dur: 0.55, attack: 0.06 }, ice: { noise: [5200, 2600, 5, 0.4], tones: [T('sine', 1700, 900, 0.2), T('triangle', 2300, 1200, 0.12)], dur: 0.45 }, lightning: { noise: [6500, 400, 0.5, 0.9], tones: [T('sawtooth', 140, 50, 0.3)], dur: 0.3 }, shadow: { noise: [260, 110, 1.4, 0.8], tones: [T('sine', 95, 48, 0.6)], dur: 0.6, attack: 0.08 }, arcane: { tones: [T('sine', 520, 980, 0.3), T('triangle', 780, 1470, 0.16)], noise: [2400, 4200, 3, 0.18], dur: 0.36 }, poison: { noise: [900, 1300, 6, 0.6], dur: 0.35 }, spirit: { tones: [T('sine', 440, 660, 0.25), T('sine', 663, 990, 0.18)], dur: 0.7, attack: 0.12 },
  heal: { tones: [T('sine', 523, 784, 0.24), T('sine', 784, 1175, 0.16)], dur: 0.7, attack: 0.08 }, ult: { noise: [120, 2600, 0.6, 0.8], tones: [T('sawtooth', 55, 220, 0.3), T('sine', 40, 30, 0.9)], dur: 1.2, attack: 0.1 }, synergy: { tones: [T('triangle', 660, 1320, 0.3), T('sine', 990, 1980, 0.22), T('sine', 82, 55, 0.5)], noise: [3000, 6000, 2, 0.2], dur: 0.65 }, slam: { noise: [320, 50, 0.6, 1], tones: [T('sine', 85, 28, 1)], dur: 0.6 },
  death: { noise: [650, 90, 0.8, 0.6], tones: [T('sawtooth', 190, 45, 0.18)], dur: 0.6 }, roar: { noise: [420, 150, 1.6, 0.9], tones: [T('sawtooth', 100, 55, 0.4), T('sawtooth', 107, 51, 0.35)], dur: 1.3, attack: 0.12 }, spawn: { noise: [120, 700, 0.9, 0.6], tones: [T('sine', 60, 130, 0.5)], dur: 0.7, attack: 0.2 }, downed: { tones: [T('sine', 220, 82, 0.5), T('triangle', 165, 62, 0.3)], dur: 1.2 }, revive: { tones: [T('sine', 330, 660, 0.3), T('sine', 495, 990, 0.24)], dur: 1, attack: 0.15 }, stagger: { noise: [1200, 250, 1.2, 0.6], tones: [T('square', 260, 90, 0.12)], dur: 0.35 },
  gold: { tones: [T('triangle', 1500, 1560, 0.2), T('triangle', 2250, 2340, 0.14)], dur: 0.14 }, item: { tones: [T('triangle', 700, 1050, 0.25)], noise: [1800, 2600, 2, 0.12], dur: 0.25 }, legendary: { tones: [T('sine', 392, 784, 0.3), T('sine', 588, 1176, 0.24), T('triangle', 98, 98, 0.35)], dur: 1.6, attack: 0.05 }, levelup: { tones: [T('triangle', 392, 784, 0.3), T('sine', 588, 1176, 0.25), T('sine', 784, 1568, 0.18)], dur: 1.3, attack: 0.04 }, chest: { noise: [500, 220, 2.4, 0.5], tones: [T('triangle', 190, 120, 0.25)], dur: 0.55 }, gate: { noise: [240, 80, 1, 0.9], tones: [T('square', 62, 44, 0.18)], dur: 1 }, portal: { noise: [300, 1400, 1.5, 0.4], tones: [T('sine', 110, 220, 0.35), T('sine', 165, 332, 0.25)], dur: 1.6, attack: 0.4 }, shrine: { tones: [T('sine', 262, 262, 0.3), T('sine', 393, 393, 0.22), T('sine', 524, 530, 0.16)], dur: 1.8, attack: 0.25 }, warn: { tones: [T('sawtooth', 160, 230, 0.2)], noise: [900, 1700, 3, 0.2], dur: 0.3 },
  step: { noise: [500, 260, 1, 0.16], dur: 0.07 }, click: { tones: [T('triangle', 900, 620, 0.2)], noise: [3000, 1500, 2, 0.12], dur: 0.06 }, hover: { noise: [4200, 3600, 3, 0.07], dur: 0.04 }, open: { noise: [900, 2200, 1.4, 0.25], dur: 0.2, attack: 0.05 }, close: { noise: [2200, 800, 1.4, 0.22], dur: 0.16 }, equip: { noise: [2600, 1300, 2.5, 0.35], tones: [T('triangle', 520, 440, 0.16)], dur: 0.2 }, error: { tones: [T('triangle', 190, 140, 0.3)], dur: 0.2 }, success: { tones: [T('triangle', 523, 784, 0.22)], dur: 0.3 },
};
/** Sinustafel; der letzte Wert doppelt, damit zwischen zwei Einträgen gerechnet werden kann */
const TABLE = 2048, SINE = Float32Array.from({ length: TABLE + 1 }, (_, i) => Math.sin((i / TABLE) * Math.PI * 2));
/** So viele Werte teilen sich eine Stützstelle für Hüllkurve und Filterfrequenz (0,3 ms) */
const STEP = 16;
/**
 * Entsteht beim ersten Gebrauch mitten im Spiel, darum sparsam: Frequenzen laufen als geometrische Reihe,
 * Hüllkurve und Filter nur an Stützstellen, Sinus und Zufall ohne Funktionsaufruf je Wert.
 */
export function renderRecipe(ctx: BaseAudioContext, r: Recipe): AudioBuffer {
  const sr = ctx.sampleRate, n = Math.ceil(r.dur * sr), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0), at = Math.max(0.003, r.attack ?? 0.004), len = r.dur * sr;
  if (r.noise) {
    const [a, b, q, g] = r.noise, m = 1 / q, cap = 0.9 * (Math.sqrt(m * m + 4) - m), top = sr / 6; /* cap: Stabilitätsgrenze des Filters */ let lo = 0, bp = 0, seed = (Math.random() * 0x7fffffff) | 1;
    const at2 = (i: number) => Math.min(2 * Math.sin((Math.PI * Math.min(a * Math.pow(b / a, i / len), top)) / sr), cap);
    for (let i = 0, f = at2(0); i < n; ) {
      const end = Math.min(n, i + STEP), df = (at2(i + STEP) - f) / STEP;
      for (; i < end; i++) { lo += f * bp; seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; bp += f * (seed * 4.656612873e-10 - lo - bp * m); d[i] = bp * g; f += df; }
      if (!Number.isFinite(bp + lo)) lo = bp = 0;
    }
  }
  for (const [w, a, b, g] of r.tones ?? []) {
    const grow = Math.pow(b / a, 1 / len); let p = 0, inc = a / sr;
    if (w === 'sine') for (let i = 0; i < n; i++) { p += inc; if (p >= 1) p -= 1; inc *= grow; const x = p * TABLE, k = x | 0, s = SINE[k]!; d[i]! += g * (s + (SINE[k + 1]! - s) * (x - k)); }
    else if (w === 'triangle') for (let i = 0; i < n; i++) { p += inc; if (p >= 1) p -= 1; inc *= grow; d[i]! += g * (1 - 4 * Math.abs(p - 0.5)); }
    else if (w === 'square') for (let i = 0; i < n; i++) { p += inc; if (p >= 1) p -= 1; inc *= grow; d[i]! += p < 0.5 ? g : -g; }
    else for (let i = 0; i < n; i++) { p += inc; if (p >= 1) p -= 1; inc *= grow; d[i]! += g * (2 * p - 1); }
  }
  const env = (i: number) => Math.min(1, i / sr / at) * Math.pow(Math.max(0, 1 - i / len), 2.2) * 1.2;
  for (let i = 0, e = env(0); i < n; ) { const end = Math.min(n, i + STEP), de = (env(i + STEP) - e) / STEP; for (; i < end; i++) { const v = d[i]! * e; e += de; /* tanh; leise Werte über die Reihe */ d[i] = v < 0.25 && v > -0.25 ? v * (1 - v * v * (0.33333333 - v * v * 0.13333333)) : Math.tanh(v); } }
  return buf;
}
