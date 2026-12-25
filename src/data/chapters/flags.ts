import type { ChapterId } from '../../contracts/ids';
/** Gesprächsflags zum laufenden und zu erledigten Schritten; nie gespeichert, `buildSetup` leitet sie ab. */
export const dueFlag = (questId: string) => `due_${questId}`;
export const doneFlag = (questId: string) => `done_${questId}`;
export const openFlag = (questId: string) => `open_${questId}`;
/** Stand aus der Zeit vor den Kapiteln: Reesa erklärt einmal, was es mit den Aufträgen auf sich hat (story/chapters/passage.ts). */
export const ADOPTED = 'chapters_adopted';
/** Dieses Kapitel wurde beim Übernehmen übersprungen: Gespräche, die von selbst Erlebtem reden, schweigen dann. */
export const adoptedFlag = (r: ChapterId) => `adopted_${r}`;
