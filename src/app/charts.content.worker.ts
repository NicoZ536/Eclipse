/**
 * Derselbe Helfer wie ./charts.worker, wenn es eine veröffentlichte Fassung gibt: Ihre Regeln sind die erste Nachricht und gelten vor der ersten Karte. Eine eigene Datei, damit das Spiel ohne Fassung dafür kein Byte mehr lädt.
 * Gehen die Regeln nicht, fällt der Helfer aus, und die Seite baut die Karten selbst: Still andere zu liefern als der Spielserver wäre schlimmer.
 */
import '../pack/content/maps';
import './chartsWork';
import { useRules } from '../pack/release/rules';

const port = self as unknown as { onmessage: ((e: MessageEvent) => void) | null }, work = port.onmessage!;
port.onmessage = (e: MessageEvent<{ inhalt: Record<string, object> }>) => { useRules(e.data.inhalt); port.onmessage = work; };
