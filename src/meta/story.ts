import type { ProfileSave } from '../contracts/meta';
import { REGION_GATE } from '../data/regions';
import { isOwnFlag, recordOwn } from './own';
import { updateUnlocks } from './run';

/** Bucht ein Geschichtsereignis. Browser (Solo) und Spielserver (Räume) nutzen dieselbe Regel. */
export function recordStory(p: ProfileSave, flag: string) {
  if (isOwnFlag(flag)) { recordOwn(p, flag); return; }
  const st = p.story; st.flags[flag] = (st.flags[flag] ?? 0) + 1;
  if (flag.startsWith('lore_')) { const id = flag.slice(5); if (!st.lore.includes(id)) st.lore.push(id); }
  // Nebengebiete, die an Merkern hängen, öffnen sich sofort; Level 1, damit dabei nichts anderes aufgeht.
  if (Object.values(REGION_GATE).some((g) => typeof g !== 'string' && g.flags.includes(flag))) updateUnlocks(p, 1);
  // Ist der Hauptmann zum ersten Mal besiegt oder der Auftrag erfüllt, kommt der Zettel vom Brett. Wer ihn wieder aufhängt, wiederholt ihn.
  const b = st.board; if (b && flag === `hunt_${b.hunt}`) delete b.hunt; if (b && flag === `job_${b.job}`) delete b.job;
}
