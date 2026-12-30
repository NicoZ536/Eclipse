/** Kleiner Prüfrahmen für die Karten aus Paket F3, nur für e2e/editor-film-f3.mjs. Läuft in der Seite des Editors, neben dem Spielbild. */
import { Editor } from '../src/editor/modules/cutscene/editor';
import type { Card, CardTools } from '../src/editor/modules/cutscene/simple/contract';
import { moodCard } from '../src/editor/modules/cutscene/simple/mood';
import { soundCard } from '../src/editor/modules/cutscene/simple/sound';
import { speakCard } from '../src/editor/modules/cutscene/simple/speak';
import { newFilm } from '../src/editor/modules/cutscene/simple/start';
import { mountWhen } from '../src/editor/modules/cutscene/simple/when';

let ed: Editor | null = null;
/** Der eine Zustand des Filmfensters: Er meldet sich, sobald das Fenster nach dem Spielteil fragt */
export async function catchEditor(): Promise<boolean> { if (ed) return true; const P = Editor.prototype, d = Object.getOwnPropertyDescriptor(P, 'part')!; Object.defineProperty(P, 'part', { configurable: true, get(this: Editor) { ed = this; return d.get!.call(this); } }); for (let i = 0; i < 100 && !ed; i++) await new Promise((ok) => setTimeout(ok, 50)); Object.defineProperty(P, 'part', d); return !!ed; }
export const errors: string[] = [];
export const wizard = () => { void newFilm(ed!).then((m) => { (window as unknown as { __neu: unknown }).__neu = m; }); };
export function cards(): void {
  document.querySelector('.f3-rahmen')?.remove(); const box = document.createElement('div'); box.className = 'f3-rahmen'; box.style.cssText = 'position:fixed;right:0;top:32px;bottom:24px;width:300px;overflow:auto;background:var(--panel);border-left:1px solid var(--line);padding:10px;z-index:50'; document.body.append(box); const go = (f: () => unknown) => { try { const r = f(); if (r instanceof Promise) r.catch((e) => errors.push(String(e.message))); } catch (e) { errors.push((e as Error).message); } }, tools: CardTools = { go, prompt: () => {}, show: () => {} }, draws: (() => void)[] = [];
  const part = (title: string, id: string, mount: (h: HTMLElement) => { draw(): void }) => { const d = document.createElement('details'), s = document.createElement('summary'), h = document.createElement('div'); d.dataset.karte = id; s.textContent = title; s.style.cssText = 'font-size:16px;font-weight:700;padding:8px 0;cursor:pointer'; d.append(s, h); box.append(d); draws.push(mount(h).draw); };
  for (const c of [speakCard, soundCard, moodCard] as Card[]) part(c.title, c.id, (h) => c.mount(ed!, h, tools)); part('Wann läuft der Film?', 'when', (h) => mountWhen(ed!, h, tools)); const all = () => draws.forEach((d) => d()); ed!.bus.on('change', all); ed!.bus.on('time', all);
}
export const state = () => ({ id: ed!.id, t: ed!.t, reel: ed!.reel, use: ed!.doc?.use, name: ed!.name(), fehler: errors.splice(0) });
export const seek = (t: number) => ed!.seek(t), open = (id: string) => ed!.open(id), busy = () => ed!.part?.busy ?? 'x';
