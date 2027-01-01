/** Skelettbeschreibung. Alle Knochen haben in der Ruhepose keine Drehung; Ruhelage und Geometrie teilen den Modellraum (Blick +Z, links = +X). */
import { mark } from './tables';

export type V3 = [number, number, number];

/** Proportionen in Metern bei Maßstab 1. */
export interface Body {
  /** Höhe der Hüfte */ hipH: number;
  /** halber Abstand der Hüftgelenke */ hipW: number;
  spine: number; chest: number;
  /** Brust bis Halsansatz */ neckH: number; neck: number;
  /** halber Schulterabstand */ shW: number; /** Schulterhöhe über Brustknochen */ shH: number;
  armU: number; armL: number; legU: number; legL: number; /** Knöchelhöhe */ ankle: number;
  /** Fußlänge vor dem Knöchel */ foot: number; head: number;
}
export const HERO: Body = { hipH: 0.98, hipW: 0.105, spine: 0.13, chest: 0.17, neckH: 0.25, neck: 0.09, shW: 0.205, shH: 0.2, armU: 0.29, armL: 0.27, legU: 0.45, legL: 0.44, ankle: 0.09, foot: 0.17, head: 0.24 };
export const body = (o: Partial<Body>): Body => {
  const b = { ...HERO, ...o };
  b.hipH = o.hipH ?? b.legU + b.legL + b.ankle; return b;
};

/** Ebene am Rücken, vor der Haar und Umhang bleiben, solange ein Rückenteil darauf liegt. Alles im Rahmen des Brustknochens (m): Abstand nach hinten auf seiner Höhe, Zunahme je Meter nach unten, Tiefe, bis zu der das Teil reicht */
export interface Lid { at: number; slope: number; down: number }
export interface ChainDef {
  name: string; parent: number; first: number; count: number;
  /** Rückstellkraft zur Ruheform 0..1 */ stiff: number; gravity: number; drag: number;
  /** Seitlicher Nachbar (Kette) für Tuchzusammenhalt */ side: number;
  /** Abstand zum Körper für die Kollision */ pad: number;
  /** Spitze der letzten Kette (Ruhelage) */ tip: V3; collide: boolean; /** Außenrichtung (Modellraum): Tuch wird stets dorthin geschoben, nie durch den Körper hindurch */ radial: V3 | null; /** größter Winkel der Glieder gegen das Lot (Bogenmaß): schweres Tuch stellt sich nie wie ein Brett auf */ lift: number; /** Knochen, auf dem die Kette aufliegt: Von ihm kommt die Außenrichtung, etwa bei langem Haar von der Brust, auch wenn sich der Kopf dreht */ onto?: number; /** mit `onto`: Zusätzlich bleibt die Kette hinter der Ebene ihres eigenen Knochens (Hinterkopf) */ guard?: boolean;
  /** So weit darf ein Punkt gegenüber der Ruhelage zum Körper hin sinken, Anteil des Wegs von der Aufhängung */ sag?: number;
  /** Darüber liegt ein getragenes Rückenteil: Die Kette bleibt darunter */ lid?: Lid;
  /** Haar: Je näher die Kamera, desto freier fällt und weht es (anim/chains.ts); weit weg liegt es still */ hair?: boolean;
}

/** Winkel, um den die Arme in der Ruhepose abgespreizt sind (bessere Verschattung und Gewichtung). */
export const ARM_OUT = 0.32;

export class Rig {
  names: string[] = []; parent: number[] = []; pos: number[] = [];
  chains: ChainDef[] = [];
  /** Neigung des Lidwegs: Vorschub je Meter abwärts, siehe setMien (parts/fineface.ts) */ lidLean?: number; /** Lidweg aus der Modelldatei, ersetzt `lidLean`: Vorschub je Meter abwärts und wie weit (Kopfhöhen) das Lid am Ende an das Auge zurücksinkt */ lidWay?: [lean: number, tuck: number];
  readonly index = new Map<string, number>();
  constructor(public body: Body, readonly kind: 'biped' | 'quad' = 'biped') {}
  bone(name: string, parent: string | null, p: V3): number {
    mark(); const i = this.names.length; this.names.push(name); this.parent.push(parent === null ? -1 : this.id(parent)); this.pos.push(...p); this.index.set(name, i); return i;
  }
  id(name: string): number { const i = this.index.get(name); if (i === undefined) throw new Error('Knochen fehlt: ' + name); return i; }
  has(name: string) { return this.index.has(name); }
  at(name: string): V3 { const i = this.id(name) * 3; return [this.pos[i]!, this.pos[i + 1]!, this.pos[i + 2]!]; }
  /** Kette aus Punkten: Knochen name0..n-2, letzter Punkt ist die Spitze. */
  chain(name: string, parent: string, pts: V3[], o: Partial<Pick<ChainDef, 'stiff' | 'gravity' | 'drag' | 'pad' | 'collide' | 'radial' | 'lift' | 'sag' | 'guard' | 'lid'>> & { side?: string; onto?: string; hair?: boolean } = {}): number {
    const first = this.names.length, side = o.side ? this.chains.findIndex((c) => c.name === o.side) : -1;
    for (let i = 0; i < pts.length - 1; i++) this.bone(name + i, i ? name + (i - 1) : parent, pts[i]!);
    this.chains.push({ name, parent: this.id(parent), first, count: pts.length - 1, stiff: o.stiff ?? 0.1, gravity: o.gravity ?? 9, drag: o.drag ?? 2.5, side, pad: o.pad ?? 0.03, tip: pts[pts.length - 1]!, collide: o.collide ?? true, radial: o.radial ?? null, lift: o.lift ?? 0, ...(o.sag === undefined ? {} : { sag: o.sag }), ...(o.lid ? { lid: o.lid } : {}), ...(o.onto ? { onto: this.id(o.onto) } : {}), ...(o.guard ? { guard: true } : {}), ...(o.hair ? { hair: true } : {}) });
    return first;
  }
  /** Ende eines Knochens für die Gewichtung: Mittel der Kinder bzw. Verlängerung. */
  tail(i: number): V3 {
    for (const c of this.chains) if (i === c.first + c.count - 1) return c.tip;
    for (let j = 0; j < this.names.length; j++) if (this.parent[j] === i && !this.names[j]!.startsWith('x_')) return [this.pos[j * 3]!, this.pos[j * 3 + 1]!, this.pos[j * 3 + 2]!];
    const a = i * 3, q = this.parent[i]! * 3; if (q < 0) return [this.pos[a]!, this.pos[a + 1]!, this.pos[a + 2]!]; // Endknochen: Richtung des Elternknochens fortsetzen
    return [0, 1, 2].map((k) => this.pos[a + k]! + (this.pos[a + k]! - this.pos[q + k]!) * 0.8) as V3;
  }
}

/** Feste Knochenreihenfolge der Zweibeiner; der Löser greift über diese Indizes zu. */
export const B = {
  hips: 0, spine: 1, chest: 2, neck: 3, head: 4,
  shL: 5, armL: 6, foreL: 7, handL: 8, wpnL: 9, shR: 10, armR: 11, foreR: 12, handR: 13, wpnR: 14,
  legL: 15, shinL: 16, footL: 17, toeL: 18, legR: 19, shinR: 20, footR: 21, toeR: 22, COUNT: 23,
} as const;

export function bipedRig(b: Body): Rig {
  const r = new Rig(b), h = b.hipH, s = Math.sin(ARM_OUT), c = Math.cos(ARM_OUT);
  r.bone('hips', null, [0, h, 0]); r.bone('spine', 'hips', [0, h + b.spine * 0.55, 0]); r.bone('chest', 'spine', [0, h + b.spine + b.chest * 0.6, 0]);
  const ch = h + b.spine + b.chest * 0.6;
  r.bone('neck', 'chest', [0, ch + b.neckH, -0.015]); r.bone('head', 'neck', [0, ch + b.neckH + b.neck, 0.01]);
  for (const [S, m] of [['L', 1], ['R', -1]] as const) {
    const sy = ch + b.shH, ex = b.shW + s * b.armU, ey = sy - c * b.armU, hx = ex + s * b.armL, hy = ey - c * b.armL;
    r.bone('sh' + S, 'chest', [m * b.shW * 0.35, sy, 0]); r.bone('arm' + S, 'sh' + S, [m * b.shW, sy, 0]); r.bone('fore' + S, 'arm' + S, [m * ex, ey, 0]);
    r.bone('hand' + S, 'fore' + S, [m * hx, hy, 0]); r.bone('wpn' + S, 'hand' + S, [m * (hx + s * 0.07), hy - c * 0.07, 0.015]);
  }
  for (const [S, m] of [['L', 1], ['R', -1]] as const) {
    r.bone('leg' + S, 'hips', [m * b.hipW, h, 0]); r.bone('shin' + S, 'leg' + S, [m * b.hipW, h - b.legU, 0]);
    r.bone('foot' + S, 'shin' + S, [m * b.hipW, h - b.legU - b.legL, 0]); r.bone('toe' + S, 'foot' + S, [m * b.hipW, Math.max(0.03, h - b.legU - b.legL - b.ankle * 0.65), b.foot * 0.62]);
  }
  return r;
}
