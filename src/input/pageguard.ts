/**
 * Hält Safari und Chrome davon ab, während des Spiels zu scrollen, zu zoomen, zurückzublättern oder Textmenüs zu öffnen.
 * Was das System selbst auslöst (Home-Leiste, Mitteilungszentrale, Wechsel der App), lässt sich nicht verhindern; darauf reagiert Input.ts mit Loslassen.
 */
/** So nah am Rand beginnt in Safari das Zurück- und Vorblättern. */ const EDGE = 24;
/** Bekommen ihre Berührungen immer: Ein verhinderter Beginn nähme ihnen den Klick, dem Regler das Ziehen. */
const PRESS = 'button,a[href],input,textarea,select,summary,label,[role="button"]', FIELD = 'input,textarea,select';

/** Maße eines Rollbereichs, soweit die Entscheidung sie braucht. */
export interface Pan { x: boolean; y: boolean; left: number; top: number; maxLeft: number; maxTop: number }
/** Bewegt dieser Fingerzug (dx, dy in Pixeln) einen der Bereiche? Zählt nicht, was in dieser Richtung nichts zu rollen hat: Sonst federte die ganze Seite mit. */
export function canPan(chain: readonly Pan[], dx: number, dy: number, contained: boolean): boolean {
  const flat = Math.abs(dx) > Math.abs(dy);
  for (const p of chain) {
    const on = flat ? p.x : p.y, max = flat ? p.maxLeft : p.maxTop, at = flat ? p.left : p.top, d = flat ? dx : dy; if (!on || max <= 1) continue;
    // `overscroll-behavior: contain` hält das Federn im Bereich; ältere Safari-Fassungen geben es am Ende an die Seite weiter.
    if (contained || (d > 0 ? at > 1 : at < max - 1)) return true;
  }
  return false;
}
/** Beginnt die Berührung dort, wo Safari blättert? */
export const atEdge = (x: number, width: number) => x < EDGE || x > width - EDGE;

function chainOf(el: Element | null): Pan[] {
  const out: Pan[] = []; for (let e = el; e && e !== document.body; e = e.parentElement) {
    if (!(e instanceof HTMLElement)) continue; /* gezeichnete Symbole und Steckbriefe: Der Rollbereich liegt weiter außen */ const x = e.scrollWidth - e.clientWidth, y = e.scrollHeight - e.clientHeight; if (x <= 1 && y <= 1) continue; const s = getComputedStyle(e), roll = (v: string) => v === 'auto' || v === 'scroll';
    if (roll(s.overflowX) || roll(s.overflowY)) out.push({ x: roll(s.overflowX), y: roll(s.overflowY), left: e.scrollLeft, top: e.scrollTop, maxLeft: x, maxTop: y });
  }
  return out;
}

export function guardPage(canvas: HTMLCanvasElement, touchLayer: HTMLElement) {
  const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); }, hard = { passive: false } as const, field = (t: EventTarget | null) => t instanceof Element && !!t.closest(FIELD);
  // Auf Spielfläche und Tasten erzeugt der Browser keine Klicks, Lupen, Doppeltipp-Zooms und kein Zurückblättern mehr. Zeigerereignisse kommen weiterhin an.
  for (const el of [canvas, touchLayer]) for (const t of ['touchstart', 'touchmove', 'touchend', 'contextmenu', 'selectstart']) el.addEventListener(t, stop, hard);

  // Ein Finger auf der übrigen Oberfläche: Am ersten Stück Weg entscheidet sich, ob ein Bereich rollt oder die Seite stillhält.
  let x = 0, y = 0, verdict: boolean | null = null; const contained = typeof CSS !== 'undefined' && CSS.supports('overscroll-behavior', 'contain');
  /** Finger auf der Oberfläche; der Daumen, der auf dem Joystick liegen blieb, zählt nicht. */
  const onUi = (e: TouchEvent) => { let n = 0; for (const t of e.touches) if (t.target !== canvas && !touchLayer.contains(t.target as Node)) n++; return n; };
  document.addEventListener('touchstart', (e) => {
    const t = e.targetTouches[0], el = e.target; if (!t || !(el instanceof Element) || el === canvas || touchLayer.contains(el)) return; if (onUi(e) > 1) { verdict = false; return; }
    x = t.clientX; y = t.clientY; verdict = null; if (atEdge(x, innerWidth) && !el.closest(PRESS) && !chainOf(el).length) stop(e);
  }, hard);
  document.addEventListener('touchmove', (e) => {
    const t = e.targetTouches[0], el = e.target; if (!t || !(el instanceof Element) || onUi(e) !== 1) return stop(e); if (field(el)) return;
    if (verdict === null) { const dx = t.clientX - x, dy = t.clientY - y; if (!dx && !dy) return; verdict = canPan(chainOf(el), dx, dy, contained); }
    if (!verdict) stop(e);
  }, hard);

  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, stop, hard);
  document.addEventListener('dblclick', (e) => { if (!field(e.target)) stop(e); }, hard);
  // Langes Drücken: kein Menü zu Bildern, Verweisen oder Text. Mit der Maus bleibt der Rechtsklick in Fenstern, wie er ist.
  document.addEventListener('contextmenu', (e) => { if ((e as PointerEvent).pointerType !== 'mouse' && !field(e.target)) stop(e); }, hard);
  // Seitenzoom über Strg+Mausrad bzw. Trackpad
  document.addEventListener('wheel', (e) => { if (e.ctrlKey) stop(e); }, hard);

  // Die Bildschirmtastatur schiebt in Safari die ganze Seite hoch und lässt sie beim Schließen manchmal dort liegen: Dann lägen alle Tasten daneben.
  const settle = () => { if ((scrollX || scrollY) && !field(document.activeElement)) scrollTo(0, 0); };
  document.addEventListener('focusout', () => setTimeout(settle, 60)); addEventListener('scroll', settle, { passive: true });
  for (const t of ['resize', 'orientationchange']) addEventListener(t, () => setTimeout(settle, 300)); window.visualViewport?.addEventListener('resize', settle);
}
