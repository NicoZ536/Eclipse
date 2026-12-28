/**
 * Baupläne: Ein Gegenstand ist eine Liste einfacher Körper aus reinen Zahlen. Daraus zeichnen drei Stellen dasselbe Stück:
 * die Figur (render/figures/gear), der Boden (render/fx/lootGear) und das Taschenzeichen (ui/icons/gear).
 * Rahmen: Bildebene x/y, +y zur Spitze, +z zum Betrachter, Meter in Figurengröße.
 */
export type V3 = [number, number, number];
export type P2 = [number, number];
/** Stoffe; die Farben dazu liefert die Palette des Stücks */
export type Tone = 'steel' | 'dark' | 'trim' | 'grip' | 'wood' | 'bone' | 'cloth' | 'stone' | 'glow' | 'edge';
export type Solid =
  /** Klinge: je Station Höhe, Breite nach links und rechts */ | { k: 'blade'; st: [y: number, l: number, r: number][]; t: number; m: Tone; /** Hohlkehle */ core?: Tone }
  /** Platte mit Fase, Umriss gegen den Uhrzeigersinn */ | { k: 'plate'; pts: P2[]; d: number; m: Tone; z?: number }
  /** Drehkörper um die Hochachse: Radius, Höhe */ | { k: 'lathe'; pts: P2[]; m: Tone; n?: number; /** Tiefe je Breite */ sz?: number }
  /** Röhre, Horn, Band */ | { k: 'tube'; pts: V3[]; r: number[]; m: Tone; n?: number }
  | { k: 'gem'; at: V3; r: number; h: number; m: Tone; rot?: V3 }
  /** Reif; `ax` = Achse, um die er liegt */ | { k: 'ring'; at: V3; R: number; r: number; m: Tone; ax?: 'z' | 'y' | 'x' }
  | { k: 'group'; at: V3; rot?: V3; s?: number; items: Solid[] };

// ---------------------------------------------------------------- Kurzformen
export const blade = (st: [number, number, number][], t: number, m: Tone = 'steel', core?: Tone): Solid => ({ k: 'blade', st, t, m, ...(core ? { core } : {}) });
/** Der Umlaufsinn wird hier gerichtet, damit Baupläne ihn nicht beachten müssen. */
export function plate(pts: P2[], d: number, m: Tone, z = 0): Solid { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]!; a += p[0] * q[1] - q[0] * p[1]; }); return { k: 'plate', pts: a < 0 ? [...pts].reverse() : pts, d, m, z }; }
export const lathe = (pts: P2[], m: Tone, n = 8, sz = 1): Solid => ({ k: 'lathe', pts, m, n, sz });
export const tube = (pts: V3[], r: number | number[], m: Tone, n = 5): Solid => ({ k: 'tube', pts, r: typeof r === 'number' ? pts.map(() => r) : r, m, n });
/** Horn: läuft vom Ansatz zur Spitze aus */
export const horn = (pts: V3[], r: number, m: Tone, n = 5): Solid => { const l = curve(pts, Math.max(4, pts.length + 1)); return tube(l, l.map((_, i) => r * (1 - (i / (l.length - 1)) ** 1.35) + 0.0015), m, n); };
export const gem = (at: V3, r: number, h: number, m: Tone = 'glow', rot?: V3): Solid => ({ k: 'gem', at, r, h, m, ...(rot ? { rot } : {}) });
export const ring = (at: V3, R: number, r: number, m: Tone, ax: 'z' | 'y' | 'x' = 'z'): Solid => ({ k: 'ring', at, R, r, m, ax });
export const group = (at: V3, items: Solid[], rot?: V3, s?: number): Solid => ({ k: 'group', at, items, ...(rot ? { rot } : {}), ...(s !== undefined ? { s } : {}) });
/** Kugel oder Tropfen als Drehkörper */
export const ball = (at: V3, r: number, m: Tone, h = r, n = 7): Solid => group(at, [lathe([-1, -0.62, 0, 0.62, 1].map((t): P2 => [Math.max(0.002, r * Math.sqrt(1 - t * t)), h * t]), m, n)]);
/** Manschette um die Hochachse */
export const band = (y: number, r: number, h: number, m: Tone = 'trim', n = 8, sz = 1): Solid => lathe([[r * 0.84, y - h / 2], [r, y - h * 0.3], [r, y + h * 0.3], [r * 0.84, y + h / 2]], m, n, sz);

/** Punkte auf einer weichen Kurve durch `pts` */
export function curve(pts: V3[], n: number): V3[] {
  const out: V3[] = [], m = pts.length - 1; for (let i = 0; i <= n; i++) {
    const f = Math.min(m - 1e-6, (i / n) * m), j = Math.floor(f), t = f - j, a = pts[Math.max(0, j - 1)]!, b = pts[j]!, c = pts[j + 1]!, d = pts[Math.min(m, j + 2)]!;
    out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * t + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * t * t + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * t * t * t)) as V3);
  } return out;
}
/** Bogen in der Bildebene, Winkel ab +x */
export const arc = (x: number, y: number, R: number, a0: number, a1: number, n = 8, z = 0): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(a) * R, y + Math.sin(a) * R, z]; });

/** Spiegelbild an der Hochachse */
export function mirror(s: Solid): Solid {
  const x = (p: V3): V3 => [-p[0], p[1], p[2]], turn = (r?: V3): V3 | undefined => r && [r[0], -r[1], -r[2]];
  switch (s.k) {
    case 'blade': return { ...s, st: s.st.map(([y, l, r]) => [y, r, l]) };
    case 'plate': return { ...s, pts: s.pts.map(([a, b]): P2 => [-a, b]).reverse() };
    case 'lathe': return s;
    case 'tube': return { ...s, pts: s.pts.map(x) };
    case 'gem': { const rot = turn(s.rot); return { ...s, at: x(s.at), ...(rot ? { rot } : {}) }; }
    case 'ring': return { ...s, at: x(s.at) };
    case 'group': { const rot = turn(s.rot); return { ...s, at: x(s.at), ...(rot ? { rot } : {}), items: s.items.map(mirror) }; }
  }
}
/** Spiegelbild einer Gruppe unter ihren Nachbarn: das zweite Bein, der andere Fuß */
export function twinOf(s: Solid, among: readonly Solid[]): Solid | undefined { const k = JSON.stringify(mirror(s)); return among.find((q) => q !== s && q.k === s.k && JSON.stringify(q) === k); }
export const both = (...l: Solid[]): Solid[] => [...l, ...l.map(mirror)];
/** n-mal im Kreis um die Hochachse (Blick von oben) */
export const around = (n: number, f: (i: number, a: number) => Solid[], a0 = 0): Solid[] => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return group([0, 0, 0], f(i, a), [0, a, 0]); });
/** n-mal im Kreis in der Bildebene; Strahlen zeigen nach +y */
export const rays = (n: number, at: V3, f: (i: number) => Solid[], a0 = 0, span = Math.PI * 2): Solid[] => Array.from({ length: n }, (_, i) => group(at, f(i), [0, 0, a0 - (i / (span > 6.28 ? n : Math.max(1, n - 1))) * span]));
/** Umriss aus Zahlenpaaren */
export const outline = (...v: number[]): P2[] => { const o: P2[] = []; for (let i = 0; i < v.length; i += 2) o.push([v[i]!, v[i + 1]!]); return o; };
/** Umriss der rechten Hälfte (von oben nach unten), links ergänzt */
export const mirrored = (...v: number[]): P2[] => { const r = outline(...v), l = r.filter(([x]) => Math.abs(x) > 1e-6).reverse().map(([x, y]): P2 => [-x, y]); return [...r, ...l]; };
/** Kreisfläche oder regelmäßiges Vieleck; `k` staucht jede zweite Ecke zum Stern */
export const disc = (R: number, n = 12, k = 1, a0 = 0): P2[] => Array.from({ length: n }, (_, i): P2 => { const a = a0 + (i / n) * Math.PI * 2, r = i % 2 ? R * k : R; return [Math.sin(a) * r, Math.cos(a) * r]; });

// ---------------------------------------------------------------- Farben
/** Farben eines Stücks. Kein Rot: Rot gehört allein gegnerischen Angriffen. */
export type Palette = Record<Tone, string>;
const pal = (steel: string, dark: string, trim: string, grip: string, wood: string, bone: string, cloth: string, stone: string, glow: string, edge: string): Palette => ({ steel, dark, trim, grip, wood, bone, cloth, stone, glow, edge });
export const PALETTES = {
  /** Reisegut und Handelsware */ road: pal('#98a1b2', '#4c5160', '#a98548', '#4a352a', '#7a5a40', '#d8ccac', '#6a5a48', '#8d8a80', '#ffc46a', '#eef2fa'),
  /** Brannocs Schmiede */ forge: pal('#8c93a2', '#3c3f4a', '#c08a4a', '#3a2a22', '#5f4634', '#cfc3a4', '#54463c', '#77746c', '#ffb04a', '#f4f1e6'),
  /** Verlorene Wälder */ woods: pal('#a3aa98', '#4b5444', '#8f7a48', '#4a3b28', '#6d5a3c', '#e2d8b8', '#5c6a42', '#7f8672', '#7fe0b4', '#eef4e2'),
  /** Valtheris */ valtheris: pal('#a7a9b8', '#454860', '#c9a552', '#2f3046', '#574a48', '#ddd3bc', '#4a5080', '#8a8a98', '#ffd58a', '#f6f3ea'),
  /** Versunkenes Heiligtum */ sanctum: pal('#93aaa6', '#3f5a5a', '#7fae96', '#33484c', '#5a5c50', '#e9dccb', '#44707a', '#92a09a', '#6fd8f0', '#eafaf6'),
  /** Aschelande */ ashlands: pal('#7d7672', '#38322f', '#c07a44', '#33241f', '#4a3a32', '#cdbca2', '#6e4c3a', '#5c5754', '#ff9a3c', '#ffe2b8'),
  /** Zitadelle der Eclipse */ citadel: pal('#b9b2c8', '#463c5e', '#e0c078', '#362c4a', '#5a4d66', '#e8e2ec', '#5e4a86', '#a59fb4', '#d28cff', '#fbf6ff'),
  /** Frostkrone: Wintersilber, Pelz, blaues Tuch; `stone` ist Eis, `edge` Schnee */ frost: pal('#a3b4c6', '#3b4a63', '#d3dae2', '#4d4652', '#75604f', '#ece4d4', '#4f6f96', '#8fbad6', '#a6ecff', '#f4fbff'),
  /** Wüste am Leuchtturm: Messing, Leinen, türkises Tuch; `stone` ist Sonnenglas, `wood` Sandstein und gebleichtes Holz, `edge` Spiegelglanz */ sands: pal('#b5ac96', '#4a495c', '#cc9b46', '#5c4536', '#c4a473', '#efe3c8', '#3f8c88', '#a6e0d2', '#ffd27a', '#fff6da'),
  /** Nebelmeer: salziges Eisen, Teerholz, Messing, Tau, Segeltuch, Tang, Bernsteinglut */ sea: pal('#8f9d98', '#32403f', '#c79c50', '#a88f64', '#4f3c30', '#ebe1cb', '#c9ba94', '#5d7663', '#ffb44e', '#f4f4e8'),
  /** Land im Morgen: Zinn, dunkles Holz, Weizengold, Leinen, Salbei; `stone` ist Pfirsich, `edge` Papierweiß */ morning: pal('#aaa79a', '#46382f', '#d8b45c', '#5f4b3e', '#8d6c4b', '#efe5cf', '#8a9e7d', '#e6b08a', '#ffd98a', '#fffaf0'),
} satisfies Record<string, Palette>;
export type PaletteId = keyof typeof PALETTES;

/** Bauplan eines Stücks */
export interface ItemLook {
  pal: PaletteId; /** einzelne abweichende Farben */ tint?: Partial<Palette>;
  /** das Stück selbst, wie es in der Hand oder am Körper sitzt */ main: Solid[];
  /** zweites Teil: Gegenstück der Linken, kreisender Ring, lose Splitter */ side?: Solid[];
  /** für Boden und Zeichen: Unterhalb dieser Höhe wird gestaucht, damit bei langen Stielen der Kopf groß genug bleibt */ squeeze?: number;
  /** Ansicht für Boden und Zeichen, falls sie von `main` abweicht: bei Rüstung samt Hand, Fuß oder Rumpf */ item?: Solid[];
  /** Teile an anderen Stellen der Figur, etwa Schultern und Rücken der Brust */ spots?: { shoulder?: Solid[]; back?: Solid[] };
}
/** Alle Körper für Boden und Zeichen */
export const standing = (l: ItemLook): Solid[] => l.item ?? l.main;
export const colorsOf = (l: ItemLook): Palette => ({ ...PALETTES[l.pal], ...l.tint });
/** Höhe nach dem Stauchen */
export const squeezed = (l: ItemLook, y: number): number => (l.squeeze !== undefined && y < l.squeeze ? l.squeeze + (y - l.squeeze) * 0.34 : y);

/** Nachschlagen der Baupläne getragener Stücke. Die Grundformen melden sich selbst an; wer nur Landschaft baut (Arbeiter), lädt sie so nicht mit. */
export type LookUp = (id: string) => { kind: string; look?: () => ItemLook } | undefined;
let lookUp: LookUp = () => undefined;
export const provideLooks = (f: LookUp): void => { lookUp = f; };
export const lookedUp: LookUp = (id) => lookUp(id);
