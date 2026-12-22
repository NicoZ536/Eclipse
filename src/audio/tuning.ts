import { infoOf } from './mix';

/** Einstimmen tonaler Effekte auf das laufende Stück (docs/SOUNDDESIGN.md, 8.5): Hauptton auf Grundton oder Quinte, der nähere gewinnt. */
/** Grundtöne in Hz, Kammerton 440 */ export const ROOT: Record<string, number> = { c: 261.626, d: 293.665, e: 329.628, f: 349.228, h: 493.883 };
/** Diese Klänge singen mit; alles andere behält seine Tonhöhe */
export const SINGS = new Set(['drop_rare', 'drop_epic', 'drop_legendary', 'drop_mythic', 'item_rare', 'pr_gold', 'tl_kill', 'pd_chime', 'sy_coop', 'ult_ready', 'cd_ready', 'shrine', 'ui_confirm', 'ui_boon_offer', 'ui_join', 'ui_talent']);
/** Ältere Klänge ohne eindeutig messbaren Hauptton: Rate, mit der sie in D stimmen */ export const OLD: Record<string, number> = { legendary: 0.912, item_mythic: 0.912, item_epic: 0.934 };
const FIFTH = 1.5;

/** Abstand zum nächsten Oktavton von `hz`, in Oktaven (−0,5 bis 0,5) */
export const octaves = (hz: number, to: number) => { const x = Math.log2(to / hz); return x - Math.round(x); };
/** Abspielrate, mit der die Fassung in Tonart `key` stimmt; `rate` ist die gewünschte Lage, 1 = wie aufgenommen */
export function tuned(name: string, take: number, key: string, rate = 1): number {
  const root = ROOT[key]; if (!root) return rate; const old = OLD[name]; if (old) return old * 2 ** octaves(ROOT.d!, root);
  const tone = SINGS.has(name) ? infoOf(name).tone?.[take] : null; if (!tone) return rate; const from = tone * rate, a = octaves(from, root), b = octaves(from, root * FIFTH);
  return rate * 2 ** (Math.abs(a) <= Math.abs(b) ? a : b);
}
