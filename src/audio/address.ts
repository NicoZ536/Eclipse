/**
 * Adresse einer Klangdatei. Beim Bauen hängt die Prüfsumme des Inhalts daran (tools/bau.ts): Mit ihr darf der Browser die Datei für immer behalten, statt bei jedem Start wegen Hunderter Klänge nachzufragen,
 * und nach einem Update lädt er genau die neu, deren Inhalt sich geändert hat. Beim Entwickeln fehlt sie.
 * Die Summen kommen gleich nach dem Programm in einer eigenen Datei, damit der Titel nicht auf sie wartet. Wer vorher lädt, fragt ohne Summe, das bleibt richtig, nur weniger sparsam.
 */
import { Late } from '../core/late';
import { swaps } from '../core/swap';

const sums = new Late('Prüfsummen', async () => { const { SOUND_SUMS } = await import('./sums'); return new Map(SOUND_SUMS ? SOUND_SUMS.split(' ').map((x) => [x.slice(0, -7), x.slice(-6)] as const) : []); });
export const addressOf = (base: string, file: string): string => { const own = swaps.get(`audio/${file}`); if (own) return own; const h = sums.fetch()?.get(file.replace(/\.mp3$/, '')); return h ? `${base}${file}?h=${h}` : base + file; };
/** Schon beim Start anstoßen */ export const prepareAddresses = () => { sums.fetch(); };
