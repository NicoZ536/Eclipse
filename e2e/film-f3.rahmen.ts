/** Zugriff auf den Zustand des Filmfensters, nur für e2e/editor-film-f3.mjs. Läuft in der Seite des Editors. */
import { Editor } from '../src/editor/modules/cutscene/editor';

let ed: Editor | null = null;
/** Der eine Zustand des Filmfensters: Er meldet sich, sobald das Fenster nach dem Spielteil fragt */
export async function catchEditor(): Promise<boolean> { if (ed) return true; const P = Editor.prototype, d = Object.getOwnPropertyDescriptor(P, 'part')!; Object.defineProperty(P, 'part', { configurable: true, get(this: Editor) { ed = this; return d.get!.call(this); } }); for (let i = 0; i < 100 && !ed; i++) await new Promise((ok) => setTimeout(ok, 50)); Object.defineProperty(P, 'part', d); return !!ed; }
export const state = () => ({ id: ed!.id, t: ed!.t, reel: ed!.reel, use: ed!.doc?.use, name: ed!.name() });
export const seek = (t: number) => ed!.seek(t), open = (id: string) => ed!.open(id), busy = () => ed!.part?.busy ?? 'x';
