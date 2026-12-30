import type { Doing, Verdict } from '../../../sim/ai/insight';

/** Texte zu dem, was die Meldestelle der KI nennt; außen und innen gleich */
export const DOING: Record<Doing, string> = { approach: 'geht heran', orbit: 'umkreist', retreat: 'weicht zurück', flank: 'sucht den Rücken', evade: 'weicht einer Fläche aus', hold: 'wartet vor einer Fläche', search: 'sucht die letzte Stelle ab', home: 'kehrt heim', stroll: 'streift umher', sleep: 'schläft: niemand in der Nähe', follow: 'folgt', warp: 'springt nach', rescue: 'eilt zu einem Gefallenen', obey: 'befolgt eine Bossregel', position: 'nimmt Stellung ein', stalk: 'belauert', shade: 'geht in den Schatten', protect: 'schützt', aim: 'zielt' };
const n1 = (v: number | undefined) => (v === undefined ? '?' : v.toFixed(1).replace('.', ','));
/** Urteil über eine Fähigkeit in einem Satz */
export function verdictText(v: Verdict, have?: number, need?: number): string {
  switch (v) {
    case 'ok': return 'passt'; case 'busy': return 'mitten in einer anderen Aktion'; case 'rest': return have === undefined ? 'Atempause' : `Atempause, noch ${n1(have)} s`; case 'far': return `zu weit: ${n1(have)} m, reicht ${n1(need)} m`; case 'near': return `zu nah: ${n1(have)} m, braucht ${n1(need)} m`;
    case 'cooldown': return have === undefined ? 'lädt noch' : `lädt noch ${n1(have)} s`; case 'energy': return `Energie ${n1(have)} von ${n1(need)}`; case 'stamina': return `Ausdauer ${n1(have)} von ${n1(need)}`; case 'disabled': return 'betäubt, verstummt oder handlungsunfähig'; case 'barred': return 'im Verhalten gesperrt'; case 'hindered': return 'festgesetzt oder verstummt';
    case 'sight': return 'keine freie Sicht'; case 'turn': return 'muss sich erst hindrehen'; case 'phase': return `nicht in Phase ${have ?? '?'}`; case 'when': return 'eigene Bedingung nicht erfüllt';
  }
}
/** Namen der Hirne: gleichnamige Gegner erklären sich selbst, der Rest steht hier. */
export const BRAIN_NAMES: Record<string, string> = { dummy: 'Übungspuppe: steht still', summon_melee: 'Beschworener: Nahkampf beim Rufer', c_guardian: 'Begleiter: Wächter', c_arcanist: 'Begleiter: Zauberin', c_hunter: 'Begleiter: Jäger', c_healer: 'Begleiter: Heilerin' };
export const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
