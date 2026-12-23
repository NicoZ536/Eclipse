/** Verbucht einen Mehrspielerlauf nach denselben Regeln wie ein Solo-Lauf. Nicht wiederholbar: Der Aufrufer sorgt über die Laufkennung dafür, dass es einmal geschieht. */
import type { CharacterSave, ProfileSave, RunSummary } from '../contracts/meta';
import type { RunResult } from '../contracts/net';
import type { RunState } from '../contracts/sim';
import { applyRunResult } from './run';
import { recordStory } from './story';
import { inWorldOf } from './worlds';

/** Gebucht wird in der Welt des Charakters, auch wenn der Spieler inzwischen einen anderen gewählt hat. */
export const bookRun = (p: ProfileSave, c: CharacterSave, r: RunResult): RunSummary => inWorldOf(p, c, () => book(p, c, r));
function book(p: ProfileSave, c: CharacterSave, r: RunResult): RunSummary {
  for (const f of r.story) recordStory(p, f);
  // Was der Charakter schon besitzt, kommt nicht ein zweites Mal, auch wenn der Vermerk über das Anlegen verloren ging.
  const own = new Set([...c.inventory, ...Object.values(c.equipment)].map((i) => i?.uid)), had = r.loot.items.filter((i) => own.has(i.uid)).map((i) => i.uid), loot = had.length ? { ...r.loot, claimed: [...new Set([...(r.loot.claimed ?? []), ...had])] } : r.loot;
  const s = applyRunResult(p, c, { ...r.run, phase: r.phase === 'victory' ? 'victory' : 'failed' } as RunState, loot, r.phase === 'victory', { disconnected: r.phase === 'lost' }); return r.party?.length ? { ...s, party: r.party } : s;
}
