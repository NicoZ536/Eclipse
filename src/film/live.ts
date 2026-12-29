/**
 * Freigabe der nachgeladenen Filme. `false`: Der Film ist noch nicht abgenommen und kommt im Spiel nie, auch nicht als Platzhalter.
 * Das zuständige Paket stellt seine Zeilen um, wenn die Abnahme aus docs/befunde/filme-auftrag.md erfüllt ist. Ab dann gelten für ihn von selbst alle allgemeinen Filmprüfungen.
 */
import { LATE_FILMS, type FilmId, type LateFilmId } from '../contracts/film';

const LIVE: Record<LateFilmId, boolean> = {
  // Paket Z2
  b_ashlands: false,
  // Paket Z2
  b_citadel: false,
  // Paket Z1
  b_valtheris: false,
  // Paket Z1
  b_woods: false,
  // Paket Z3
  c_close: false,
  // Paket Z1
  h_kater: false,
  // Paket Z3
  j_open: false,
  // Paket Z3
  n_close: false,
  // Paket Z2
  s_joren: false,
};
/** Nur in diesem Fenster freigegeben (Werkzeuge, Tests) */ const forced = new Set<string>();
export const isLate = (id: string): id is LateFilmId => (LATE_FILMS as readonly string[]).includes(id);
/** Darf dieser Film im Spiel kommen? Die älteren immer. */
export const filmLive = (id: FilmId): boolean => !isLate(id) || LIVE[id] || forced.has(id);
/** Freigegebene unter den nachgeladenen Filmen, ohne die nur hier geöffneten */
export const releasedFilms = (): LateFilmId[] => LATE_FILMS.filter((id) => LIVE[id]);
/** Öffnet Filme nur für dieses Fenster; ohne Angabe gilt wieder allein die Tabelle */
export function forceFilms(ids: readonly string[] = []) { forced.clear(); for (const id of ids) if (isLate(id)) forced.add(id); }
/** `?filme=alle` oder `?filme=b_woods,h_kater`: Auslöser im echten Ablauf prüfen, bevor der Film freigegeben ist. Nur beim Entwickeln oder zusammen mit `?debug`. */
export function filmsByAddress(search = location.search, dev: boolean = import.meta.env.DEV) {
  const q = new URLSearchParams(search), v = q.get('filme'); if (v && (dev || q.has('debug'))) forceFilms(v === 'alle' ? LATE_FILMS : v.split(','));
}
