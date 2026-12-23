import { h } from './dom';

/** Kleiner Ring mit laufendem Lichtpunkt, überall gleich, wo etwas nur kurz oder nebenbei wartet (loading.css). Den Text dazu liefert die Umgebung. */
export const loadRing = () => h('i.load-ring', { 'aria-hidden': 'true' }, h('i'));
/** Text einer Wartestelle mit Ring davor */
export const loadLine = (text: string) => h('span.load-line', loadRing(), h('span', text));
