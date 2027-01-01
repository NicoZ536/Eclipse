/**
 * Schriftgröße der Oberfläche in Punkten. In kleinen Fenstern am Rechner wächst große Schrift nur so weit, wie Pause, Gepäck und Kampfanzeige noch nebeneinander passen:
 * mindestens 60 × 36 Zeichenhöhen quer, 40 × 50 hoch. Telefone haben dafür eigene Regeln (tight, dense, crowded), Tablets und gewöhnliche Bildschirme erreichen die Grenze nicht.
 */
export const remOf = (base: number, scale: number, w: number, ht: number, phone: boolean): number => {
  const want = base * scale; if (phone || scale <= 1) return want; const most = ht > w ? Math.min(w / 40, ht / 50) : Math.min(w / 60, ht / 36); return Math.max(base, Math.min(want, most));
};
