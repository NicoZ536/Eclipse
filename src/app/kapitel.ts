/** `?kapitel` schaltet den Umbau zu Kapiteln für dieses Fenster ein, `?kapitel=0` aus. Nur beim Entwickeln oder zusammen mit `?debug`; ohne die Angabe gilt `CHAPTERS_LIVE`. */
import { usePace } from '../data/pace';

export function chaptersByAddress(search = location.search, dev: boolean = import.meta.env.DEV) {
  const q = new URLSearchParams(search), v = q.get('kapitel'); if (v !== null && (dev || q.has('debug'))) usePace(v !== '0');
}
