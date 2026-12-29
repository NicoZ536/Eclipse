/** Drehbücher, die erst geladen werden, wenn ihr Film ansteht: je Film eine Datei. Der zugehörige Schauplatz lädt ebenso für sich (src/render/film/sets/index.ts). */
import type { FilmId, LateFilmId } from '../contracts/film';
import { Late } from '../core/late';
import type { CamPath } from './camera';
import { isLate } from './live';
import { addFilms, SCRIPTS, type Script } from './script';

export interface FilmPart { SCRIPT: Script; /** Kamerafahrten je Schnitt; die Kennung jedes Schnitts beginnt mit der des Films, sie gilt über alle Filme */ CAMS: Record<string, CamPath> }
const part = (id: LateFilmId, load: () => Promise<FilmPart>) => new Late<FilmPart>(`Drehbuch ${id}`, async () => { const p = await load(); addFilms({ [id]: p.SCRIPT }, p.CAMS); return p; });
export const FILM_PARTS: Record<LateFilmId, Late<FilmPart>> = {
  b_ashlands: part('b_ashlands', () => import('./b_ashlands')),
  b_citadel: part('b_citadel', () => import('./b_citadel')),
  b_valtheris: part('b_valtheris', () => import('./b_valtheris')),
  b_woods: part('b_woods', () => import('./b_woods')),
  c_close: part('c_close', () => import('./c_close')),
  h_kater: part('h_kater', () => import('./h_kater')),
  j_open: part('j_open', () => import('./j_open')),
  n_close: part('n_close', () => import('./n_close')),
  s_joren: part('s_joren', () => import('./s_joren')),
};
/** Drehbuch, sobald es da ist; holt es, wenn nicht. null = noch unterwegs */
export function scriptOf(id: FilmId): Script | null { if (!SCRIPTS[id] && isLate(id)) FILM_PARTS[id].fetch(); return SCRIPTS[id] ?? null; }
/** Kommt es nicht mehr? */ export const scriptLost = (id: FilmId): boolean => !SCRIPTS[id] && (!isLate(id) || FILM_PARTS[id].failed);
/** Wartet auf das Drehbuch; scheitert der Abruf, kommt nichts */
export async function whenScript(id: FilmId): Promise<void> { if (!scriptOf(id) && isLate(id)) await FILM_PARTS[id].next(); }
/** Gibt es diese Kennung, geladen oder nicht? */ export const isFilm = (id: string | null): id is FilmId => !!id && (id in SCRIPTS || isLate(id));
