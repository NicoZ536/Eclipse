import type { Template } from './templates';
/** Zugang anderer Fenster zur Werkbank. `build` legt sofort aus einer Vorlage an, damit der Aufrufer es mit eigenen Änderungen zu einem Schritt zusammenfassen kann; `show` öffnet den Eintrag. */
export const workbench: { build(t: Template): string; show(t: Template, id: string): void } = { build: () => { throw new Error('Das Fenster „Kampf und Figuren“ ist nicht bereit.'); }, show: () => {} };
