/** Weltpegel nach Lage (docs/SOUNDDESIGN.md, 7.2): Je gefährlicher, desto stiller die Welt. Ihre Rückkehr sagt „sicher“. */
export type Layer = 'near' | 'mid' | 'far' | 'bed' | 'source';
export type Tension = 'calm' | 'wary' | 'fight' | 'boss';
const WARY = 0.1, FIGHT = 0.35, CALM = 0.05; /** so lange muss es ruhig sein, bis nahe Klänge zurückkehren */ const REST_S = 8;
/** Zielwerte 0..1 je Lage; Grund und Quellen im Kampf −2 und −3 dB */
const TARGET: Record<Tension, Record<Layer, number>> = { calm: { near: 1, mid: 1, far: 1, bed: 1, source: 1 }, wary: { near: 0, mid: 1, far: 1, bed: 1, source: 1 }, fight: { near: 0, mid: 0, far: 0, bed: 0.79, source: 0.71 }, boss: { near: 0, mid: 0, far: 0, bed: 0, source: 0 } };
/** Abstieg in s bis zum vollen Verstummen; Rückkehr nach der Stille: erst Fernes, zuletzt Nahes */
const FALL: Record<Layer, number> = { near: 0.3, mid: 0.6, far: 0.6, bed: 0.8, source: 0.6 }, RISE: Record<Layer, [from: number, to: number]> = { bed: [1.5, 3.5], source: [1.5, 3.5], far: [1.5, 5], mid: [5, 9], near: [9, 12] };
const HUSH = 1.5, HUSH_LEVEL = 0.12; const LAYERS: Layer[] = ['near', 'mid', 'far', 'bed', 'source'];

export class WorldMood {
  readonly level: Record<Layer, number> = { near: 1, mid: 1, far: 1, bed: 1, source: 1 }; tension: Tension = 'calm'; /** Zuschlag auf den Weltgrund in dB, etwa für eine Böe */ bedDb = 0;
  private quiet = REST_S; /** Zeit seit dem geräumten Raum; danach gilt der gewöhnliche Anstieg */ private since = 99;
  reset() { for (const l of LAYERS) this.level[l] = 1; this.bedDb = 0; this.tension = 'calm'; this.quiet = REST_S; this.since = 99; }
  /** Raum geräumt: 1,5 s fast Stille, dann kehrt die Welt über 12 s zurück. */
  cleared() { this.since = 0; }
  update(danger: number, boss: boolean, dt: number) {
    this.quiet = danger < CALM ? this.quiet + dt : 0; this.since += dt; const hushed = this.since < RISE.near[1] && !boss && danger < FIGHT;
    this.tension = boss ? 'boss' : hushed ? 'calm' : danger >= FIGHT ? 'fight' : danger >= WARY || (this.tension !== 'calm' && this.quiet < REST_S) ? 'wary' : 'calm';
    for (const l of LAYERS) {
      let to = TARGET[this.tension][l], up = 4;
      if (hushed) { if (this.since < HUSH) to = l === 'near' || l === 'mid' ? 0 : HUSH_LEVEL; else { const [a, b] = RISE[l]; to = this.since < a ? Math.min(this.level[l], HUSH_LEVEL) : to; up = b - a; } }
      const v = this.level[l]; this.level[l] = v > to ? Math.max(to, v - dt / FALL[l]) : Math.min(to, v + dt / up);
    }
  }
}
/** 0..1: wie weit die Finsternis den Ort verändert */
export const eclipseShare = (e: number) => { const x = Math.min(1, Math.max(0, (e - 0.2) / 0.7)); return x * x * (3 - 2 * x); };
