/**
 * Der eingespielte Inhalt im echten Spiel. Geladen wird diese Datei nur, wenn es Inhalt gibt: Dann binden die von `npm run editor:einspielen`
 * erzeugten Dateien unter ./content sie ein. Ohne Inhalt stehen dort leere Bausteine, und nichts hiervon kommt ins Programm.
 */
import type { AudioApi, RenderApi } from '../contracts/app';
import type { FilmApi } from '../contracts/film';
import type { App } from '../app/App';
import { World } from '../sim/World';
import * as registry from '../sim/registry';
import { setTouch } from '../sim/world/maker';
import { Pack } from './pack';
import type { Applier, SimHost, ViewHost } from './section';

/** Abschnitt mit seiner Anwendung und seinen Daten */
export type Entry<H extends SimHost> = readonly [Applier<never, H>, object];
export interface ViewParts { app: App; render: RenderApi; audio: AudioApi; film: FilmApi; ui: HTMLElement }
export type StartView = (parts: ViewParts) => Promise<void>;

export function fill<H extends SimHost>(host: H, entries: readonly Entry<H>[], fault: (e: unknown, id: string) => void): Pack<H> {
  const pack = new Pack<H>(host, entries.map(([a]) => a as unknown as Applier<object, H>), fault);
  for (const [a, data] of entries) pack.set(a.shape.id, a.shape.check(data));
  return pack;
}
/**
 * Spielregeln: gelten ab sofort in den Registern, in jeder Karte und in jeder neuen Welt.
 * `strict` im Kartenhelfer: Lieber fällt er aus und die Seite baut die Karte selbst, als dass still eine andere entsteht als auf dem Spielserver.
 */
export function applyRules(entries: readonly Entry<SimHost>[], strict = false): Pack<SimHost> {
  const pack = fill<SimHost>({ registry }, entries, (e, id) => { if (strict) throw e; console.error(`Eingespielter Inhalt, Abschnitt „${id}“`, e); });
  setTouch((map, spec) => pack.map(map, spec)); World.born = (w) => { pack.enter(w); pack.enter(null); };
  return pack;
}
