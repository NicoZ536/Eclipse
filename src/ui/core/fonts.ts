/** Alle Schnitte der Oberfläche, siehe styles/base.css. Die Dateien selbst holt index.html schon vorab. */
const CUTS = ['500 16px Cinzel', '700 16px Cinzel', '400 16px "Alegreya Sans"', '500 16px "Alegreya Sans"', '700 16px "Alegreya Sans"'];
/** Browser laden eine Schrift erst, wenn Text sie braucht: Das Titelblatt stünde kurz ohne „Rogue Duo“ und in fremder Schrift da. Früh gerufen sind sie fertig, bevor es erscheint. */
export function warmFonts() { const f = typeof document === 'undefined' ? null : document.fonts; for (const c of CUTS) f?.load(c).catch(() => { /* ohne Netz bleibt die Ersatzschrift */ }); }
