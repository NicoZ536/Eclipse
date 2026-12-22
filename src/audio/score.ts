import type { ScreenId } from '../contracts/app';
import type { BossId, RegionId } from '../contracts/ids';
import type { RunState } from '../contracts/sim';
import { KEY } from './music';

/** Was die Musik wissen muss. Reine Eingabe, darum ohne Browser prüfbar. */
export interface ScoreInput {
  screen: ScreenId; region: RegionId | null; phase: RunState['phase'] | null; boss: { id: BossId; phase: number } | null; danger: number;
  /** Uhr in s */ now: number; /** Sieges- oder Niederlagenstück ist verklungen */ ended: boolean;
}
export interface ScoreState {
  /** Stück aus PIECES, '' = Stille */ piece: string; /** Schleife je Bossphase, ab 0 */ section: number;
  /** 0 Bett · 1 mit Schlagwerk · 2 mit Blech */ level: 0 | 1 | 2; /** Ausblenden: gewöhnlich oder schlagartig */ cut: boolean;
}
export interface Sting { name: string; at: number }
/** Bosstod (docs/SOUNDDESIGN.md, 4): Musik aus, Schlussakkord, lange Stille, dann nur das Bett */ export const DEATH = { cut: 0.06, chord: 1.2, silence: 10 };
/** Schwellen der Schichten nach `danger`, je Stufe hinauf und hinab */ const UP = [0.22, 0.5] as const, DOWN = [0.1, 0.35] as const; /** Mindestdauer einer Stufe in s */ const STAY = 4;

/** Zustandsautomat der Musik. Block D erweitert ihn um Spannung, Stille und Akzente; Ein- und Ausgabe bleiben. */
export class Score {
  private last: ScoreState = { piece: '', section: 0, level: 0, cut: false }; private fellAt = -99; private changed = -99; private stings: Sting[] = []; /** nach dem Boss kein Schlagwerk mehr */ private calm = false;
  reset() { this.fellAt = this.changed = -99; this.stings = []; this.calm = false; this.last = { ...this.last, level: 0, section: 0 }; }
  bossDown(id: BossId, now: number) { this.fellAt = now; this.calm = true; this.stings.push({ name: `ak_boss_tod_${id}`, at: now + DEATH.chord }); }
  /** Fanfare; nach dem Boss wartet sie die Stille ab */
  levelUp(region: RegionId | null, now: number) { this.stings.push({ name: `ak_aufstieg_${KEY[region ?? 'hub']}`, at: Math.max(now, this.fellAt + DEATH.silence) }); }
  /** Fällige Akzente, höchstens einer: der späteste gewinnt */
  due(now: number): string | null { const l = this.stings.filter((s) => s.at <= now); if (!l.length) return null; this.stings = this.stings.filter((s) => s.at > now); return l.at(-1)!.name; }

  update(i: ScoreInput): ScoreState {
    const s = this.next(i); if (s.level !== this.last.level || s.piece !== this.last.piece) this.changed = i.now; return (this.last = s);
  }
  private next(i: ScoreInput): ScoreState {
    const at = (piece: string, section = 0, level: 0 | 1 | 2 = 0, cut = false): ScoreState => ({ piece, section, level, cut }), { last } = this;
    if (i.screen === 'loading') return at('');
    if (i.screen === 'result') return /^(victory|defeat)$/.test(last.piece) && !i.ended ? at(last.piece) : at('hub'); // das Stück darf ausklingen
    if (i.screen !== 'game' || !i.region) return at('title');
    if (i.phase === 'victory') return at('victory'); if (i.phase === 'failed') return at('defeat');
    if (i.boss) { this.calm = false; return at(`boss_${i.boss.id}`, Math.max(0, i.boss.phase - 1)); }
    if (i.now - this.fellAt < DEATH.silence) return at('', 0, 0, true);
    if (this.calm || i.region === 'hub') return at(i.region);
    let level = last.piece === i.region ? last.level : 0; if (level < 2 && i.danger >= UP[level as 0 | 1]) level++; else if (level > 0 && i.danger < DOWN[(level - 1) as 0 | 1] && i.now - this.changed > STAY) level--;
    return at(i.region, 0, level as 0 | 1 | 2);
  }
}
