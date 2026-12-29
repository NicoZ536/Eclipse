/**
 * Deckt dieses Fenster alles unter sich ab? Verlangt werden die ganze Fläche von `root`, eine Farbe ohne Durchsicht und keine Blende, kein Ausschnitt, keine laufende Bewegung, weder an ihm noch an seinen Hüllen.
 * Im Zweifel nein: Ein unnötig gezeichnetes Bild sieht niemand, ein fehlendes schon.
 */
export function hidesAll(el: HTMLElement, root: HTMLElement): boolean {
  const a = el.getBoundingClientRect(), b = root.getBoundingClientRect(); if (!b.width || a.left > b.left + 0.5 || a.top > b.top + 0.5 || a.right < b.right - 0.5 || a.bottom < b.bottom - 0.5) return false;
  if (!solidColor(getComputedStyle(el).backgroundColor)) return false;
  for (let e: HTMLElement | null = el; e; e = e === root ? null : e.parentElement) {
    const s = getComputedStyle(e); if (+s.opacity !== 1 || s.visibility !== 'visible' || s.display === 'none' || s.clipPath !== 'none' || s.filter !== 'none' || s.mixBlendMode !== 'normal' || (s.maskImage || 'none') !== 'none' || e.getAnimations?.().length) return false;
  }
  return true;
}
/** Berechnete Farbe ohne Durchsicht; unbekannte Schreibweisen gelten als durchsichtig */
export const solidColor = (c: string): boolean => /^rgb\((?:\s*[\d.]+\s*[, ]){2}\s*[\d.]+\s*\)$/.test(c);
