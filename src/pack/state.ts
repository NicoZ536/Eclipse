/** Gelten hier gerade Regeln aus einem Inhaltspaket? Eigene winzige Datei, damit auch der Spielstand danach fragen kann, ohne den Lader zu kennen. */
let ruled = false;
export const contentRules = (): boolean => ruled;
export const setContentRules = (on: boolean): void => { ruled = on; };
