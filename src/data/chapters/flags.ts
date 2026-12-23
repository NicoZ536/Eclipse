/** Gesprächsflags zum laufenden und zu erledigten Schritten; nie gespeichert, `buildSetup` leitet sie ab. */
export const dueFlag = (questId: string) => `due_${questId}`;
export const doneFlag = (questId: string) => `done_${questId}`;
