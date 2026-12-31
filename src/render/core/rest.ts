/**
 * Ruhende Netze: Netze, deren Zahlen gerade niemand liest, liegen gepackt im Speicher (Beschreibung und Umsetzung: ../rest/beds.ts). Hier steht nur, was jeder rufen darf. Der Rest kommt mit dem ersten Netz nach,
 * das ruhen soll, damit der Titel ihn nicht lädt. Ohne Helfer (Tests, Node, alte Browser) und solange er fehlt, bleibt alles ausgepackt.
 */
import type * as THREE from 'three';
import type { Steps } from '../figures/core/tables';

type Beds = typeof import('../rest/beds'); export type Many = Iterable<THREE.BufferGeometry | null | undefined>;
let beds: Beds | null = null, asked = false; const later: ((b: Beds) => void)[] = [];
/** Schalter und Zähler für Tests und Werkzeuge: `hush` = es entsteht gerade eine Karte, gepackt wird später; `rushed` = so oft musste ein Zugriff auf der Stelle auspacken, `tell` nennt das Feld */
export const rest = { off: typeof Worker === 'undefined' || typeof CompressionStream === 'undefined', hush: false, rushed: 0, tell: null as ((a: THREE.BufferAttribute, bytes: number) => void) | null, sizes: () => beds?.sizes() ?? { n: 0, raw: 0, packed: 0 } };
function soon(job: (b: Beds) => void): void {
  if (rest.off) return; if (beds) return job(beds); later.push(job); if (asked) return; asked = true;
  import('../rest/beds').then((b) => { beds = b; for (const j of later.splice(0)) j(b); }, () => { rest.off = true; later.length = 0; });
}
/** Diese Netze dürfen ruhen, gemeinsam. Nur für Netze, die nach dem Bau niemand mehr ändert; `held`: erst nach `hold(…, false)` */
export const layDown = (list: Many, held = false): void => { const l = [...list]; soon((b) => b.layDown(l, held)); };
/** Bleibt ausgepackt, solange es gilt */ export const hold = (list: Many, on: boolean): void => { const l = [...list]; soon((b) => b.hold(l, on)); };
/** Damit ist jetzt sicher niemand mehr beschäftigt: gleich packen statt erst nach einer Weile */ export const restNow = (list: Many): void => { const l = [...list]; soon((b) => b.restNow(l)); };
/** Nebenher auspacken lassen */ export const wake = (list: Many): void => beds?.wake(list);
/** … und darauf warten; am Stück gebaut (`finishSteps`) packt erst der Zugriff aus */ export function* wakeSteps(list: Many): Steps { if (beds) yield* beds.wakeSteps(list); }
/** Sind Felder davon gerade nur gepackt da? */ export const asleep = (g: THREE.BufferGeometry): boolean => !!beds?.asleep(g);
/** Größe eines Felds in Byte, ohne es zu wecken */ export const bytesOf = (a: object): number => beds?.bytesOf(a) ?? (a as { array?: ArrayBufferView }).array?.byteLength ?? 0;
