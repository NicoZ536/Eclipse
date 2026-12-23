/**
 * Wahre Höhe der Spielfläche. Vom Home-Bildschirm gestartet meldet iOS der Seite anfangs zu wenig Höhe (es zieht einen gesperrten Rand ab),
 * obwohl die App den ganzen Bildschirm hat: Unten bleibt ein leerer Streifen, bis man das Gerät einmal dreht. Dort gilt deshalb die Größe des Bildschirms.
 */
export interface Glass { /** vom Home-Bildschirm gestartet */ app: boolean; ios: boolean; /** gemeldete Fläche */ w: number; h: number; screenW: number; screenH: number }
/** So viel fehlt höchstens; mehr ist kein gesperrter Rand, sondern Tastatur oder geteilter Bildschirm. */ const MOST = 130;
/** Höhe, die anstelle der gemeldeten gilt; null = die gemeldete stimmt oder lässt sich nicht beurteilen */
export function trueHeight(g: Glass): number | null {
  if (!g.app || !g.ios) return null; const long = Math.max(g.screenW, g.screenH), short = Math.min(g.screenW, g.screenH), wide = Math.abs(g.w - long) <= 2; // iOS dreht `screen` nicht mit
  if (!wide && Math.abs(g.w - short) > 2) return null; const full = wide ? short : long, gap = full - g.h; return gap > 1 && gap <= MOST ? full : null;
}

let forced: number | null = null;
/** Höhe der Spielfläche in Punkten; überall statt `innerHeight` */
export const viewH = () => forced ?? innerHeight;

const typing = () => { const e = document.activeElement; return e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement; };
/** Gleicht die Fläche ab jetzt mit dem Gerät ab. Vor allen anderen Größenempfängern aufrufen: Sie sollen schon die richtige Höhe lesen. */
export function watchViewport() {
  const n = navigator as Navigator & { standalone?: boolean }, ios = /iPhone|iPad|iPod/.test(n.userAgent) || (/Mac/.test(n.userAgent) && n.maxTouchPoints > 1); if (!ios) return;
  const root = document.documentElement, meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]'); let nudged = false;
  /** Dasselbe wie das Drehen von Hand: Eine kurz geänderte Angabe zum Ausschnitt lässt Safari den Bildschirm neu vermessen. */
  const nudge = () => { if (nudged || !meta) return; nudged = true; const was = meta.content; meta.content = was.replace('viewport-fit=cover', 'viewport-fit=auto'); requestAnimationFrame(() => requestAnimationFrame(() => { meta.content = was; for (const ms of [0, 120, 500]) setTimeout(fit, ms); })); };
  const fit = () => {
    if (typing()) return; const next = trueHeight({ app: n.standalone === true, ios, w: innerWidth, h: innerHeight, screenW: screen.width, screenH: screen.height }); if (next) nudge(); if (next === forced) return; forced = next;
    if (next) root.style.setProperty('--app-h', `${next}px`); else root.style.removeProperty('--app-h'); root.classList.toggle('short-view', !!next); dispatchEvent(new Event('resize'));
  };
  for (const t of ['resize', 'orientationchange', 'pageshow']) addEventListener(t, () => { fit(); setTimeout(fit, 260); }); document.addEventListener('visibilitychange', () => setTimeout(fit, 60)); document.addEventListener('focusout', () => setTimeout(fit, 300));
  fit(); for (const ms of [80, 400, 1200]) setTimeout(fit, ms); if (n.standalone !== true && innerWidth > innerHeight) nudge(); // im Tab ist der Streifen nicht zu messen
}
