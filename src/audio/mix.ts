import './standIns';
import type { BusName, Limit } from './desk';
import { SOUNDS, type SoundInfo } from './manifest';

/** Lautheit des eigenen leichten Treffers am Ausgang bei Standardreglern, LUFS in den lautesten 100 ms. Alle Pegel im Verzeichnis zählen von hier. */
export const REFERENCE = -20;
/** Angenommen für Klänge ohne Eintrag und für den Ersatz aus synth.ts */ const UNKNOWN: SoundInfo = { pack: 'kern', load: 'now', rate: 48000, level: 0, lufs: [] };
/** Ungemessenes gilt als so laut */ const LUFS = -16;
export const infoOf = (name: string): SoundInfo => SOUNDS[name] ?? UNKNOWN;
/** Verstärkung in dB, mit der die Fassung `take` ihren Zielpegel erreicht */
export function levelOf(name: string, take = 0): number { const s = infoOf(name); return REFERENCE + s.level - (s.lufs[take] ?? LUFS); }

/** Zufällige Streuung je Anschlag: Anteil der Rate und dB */ export type Sway = readonly [rate: number, db: number];
const SWAY: Sway = [0.04, 1.5];
/** Eigene Streuung einzelner Klänge aus einem Inhaltspaket, sonst leer */ export const SWAYS = new Map<string, Sway>();
export const swayOf = (name: string): Sway => SWAYS.get(name) ?? SWAY;

/** Hallzubringer je Bus, solange ein Auftrag nichts anderes sagt. Gefahr und Oberfläche bleiben immer trocken. */
export const SEND: Record<BusName, number> = { own: 0.15, danger: 0, boss: 1.2, foe: 1, ally: 1, world: 1, air: 1, ui: 0, score: 0 };

/** Bündelung und Mindestabstände in s; erste passende Zeile gilt. `shared`: der Schlüssel gilt für alle Namen der Zeile zusammen. */
const RULES: [test: RegExp, every: number, shared?: string][] = [
  [/^pt_/, 1 / 6, 'ally'], [/^en_.*_hurt$/, 0.35, 'hurt'], [/^imp_/, 0.06], [/^foot_|^step_/, 0.05],
  [/^(bd_light|hit_metal|swing_light|wp_.*|tl_.*|mt_.*)$/, 0.03], [/^(bd_heavy|coin_up|equip)$/, 0.05], [/^(bd_crit|hover|ui_slide)$/, 0.08], [/^(slam|ex_small|lightning_strike|meteor_impact|wall_crash|break_object)$/, 0.1], [/^spawn$/, 0.12], [/^heal$/, 0.15],
  [/^boss_ash_tyrant_hammer$/, 0.12], [/^boss_drowned_oracle_geyser$/, 0.07], [/^boss_hollow_stag_roots$|^boss_ash_tyrant_fissure$/, 0.12], [/^boss_drowned_oracle_tide$/, 1.5], [/^ak_/, 2],
];
const cache = new Map<string, Limit[]>();
export function limitsOf(name: string): Limit[] {
  let l = cache.get(name); if (!l) { const r = RULES.find((x) => x[0].test(name)); cache.set(name, (l = [{ key: r?.[2] ?? name, every: r?.[1] ?? 0.02 }])); } return l;
}
/** Merkt sich je Schlüssel den letzten Klang und den letzten Wunsch. */
export class Limits {
  private played = new Map<string, number>(); private asked = new Map<string, number>();
  allow(list: readonly Limit[], now: number): boolean { const ok = this.free(list, now); if (ok) this.take(list, now); return ok; }
  /** Fragt nur; der Wunsch zählt für `calm`, der Mindestabstand erst mit `take`. */
  free(list: readonly Limit[], now: number): boolean {
    let ok = true;
    for (const l of list) {
      if (l.every !== undefined && now - (this.played.get(l.key) ?? -99) < l.every - 1e-6) ok = false;
      if (l.calm !== undefined) { if (now - (this.asked.get(l.key) ?? -99) < l.calm) ok = false; this.asked.set(l.key, now); }
    }
    if (this.asked.size + this.played.size > 400) this.prune(now); return ok;
  }
  take(list: readonly Limit[], now: number) { for (const l of list) this.played.set(l.key, now); }
  private prune(now: number) { for (const m of [this.asked, this.played]) for (const [k, t] of m) if (now - t > 5) m.delete(k); }
}
