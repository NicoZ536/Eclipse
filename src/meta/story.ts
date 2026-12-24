import type { ProfileSave } from '../contracts/meta';

/** Bucht ein Geschichtsereignis. Browser (Solo) und Spielserver (Räume) nutzen dieselbe Regel. */
export function recordStory(p: ProfileSave, flag: string) {
  const st = p.story; st.flags[flag] = (st.flags[flag] ?? 0) + 1;
  if (flag.startsWith('lore_')) { const id = flag.slice(5); if (!st.lore.includes(id)) st.lore.push(id); }
  // Ist der Hauptmann zum ersten Mal besiegt oder der Auftrag erfüllt, kommt der Zettel vom Brett. Wer ihn wieder aufhängt, wiederholt ihn.
  const b = st.board; if (b && flag === `hunt_${b.hunt}`) delete b.hunt; if (b && flag === `job_${b.job}`) delete b.job;
}
