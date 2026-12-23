/** Bildausschnitt: Balken je Seitenverhältnis als Anteile der Höhe. Hochkant liegt unten der Platz für die Untertitel. */
export interface Bars { top: number; bottom: number }
export function barsFor(aspect: number): Bars {
  if (aspect < 1) { const k = Math.min(1, Math.max(0, (aspect - 0.62) / 0.38)); return { top: 0.1 - 0.035 * k, bottom: 0.195 - 0.095 * k }; }
  const b = Math.min(0.13, Math.max(0.055, (1 - aspect / 2.25) / 2)); return { top: b, bottom: b };
}
/** Bildmitte zwischen den Balken in Bildkoordinaten (−1..1): so weit rückt die Kamera ihr Zentrum nach oben */
export const centreOf = (b: Bars) => b.bottom - b.top;
/** Öffnung der Balken: 1 = zu, 0 = weg. Fahren am Anfang nicht (das Bild kommt aus dem Schwarz), am Ende weich auf. */
export const barsAt = (t: number, handover: number, dur: number) => { const k = Math.min(1, Math.max(0, (t - handover) / dur)); return 1 - k * k * (3 - 2 * k); };
