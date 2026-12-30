/** Prüfungen der Oberfläche auf reinen Maßen und Farben */
export interface Box { x: number; y: number; w: number; h: number }
export interface Item { id: string; name: string; box: Box; /** Text direkt in diesem Element */ text: string; button: boolean; /** Textfarbe und Grund als rgba 0..1; Grund null = das Spielbild scheint durch */ fg: Rgba | null; bg: Rgba | null; outlined: boolean; /** Schriftgröße in Bildpunkten */ size: number; bold: boolean; /** Inhalt breiter oder höher als das sichtbare Feld */ clipped: boolean; /** Vorfahren und Nachfahren überlappen von selbst */ family: string[]; /** gehört zur selben Ebene */ layer: string }
export type Rgba = [number, number, number, number];
export type FaultKind = 'overlap' | 'clipped' | 'small' | 'contrast' | 'outside' | 'tiny';
export interface Finding { kind: FaultKind; ids: string[]; text: string; /** schlimmer zuerst */ weight: number }
export const KIND_LABEL: Record<FaultKind, string> = { overlap: 'Überlappung', clipped: 'Abgeschnittener Text', small: 'Zu kleine Schaltfläche', contrast: 'Schwacher Kontrast', outside: 'Außerhalb des Bildes', tiny: 'Sehr kleine Schrift' };

export function parseColor(v: string): Rgba | null { const m = /rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)/.exec(v); if (m) return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255, m[4] === undefined ? 1 : Number(m[4]) / (m[5] ? 100 : 1)]; const s = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/.exec(v); return s ? [Number(s[1]), Number(s[2]), Number(s[3]), s[4] === undefined ? 1 : Number(s[4])] : null; }
/** `a` über `b` */ export const over = (a: Rgba, b: Rgba): Rgba => { const k = a[3] + b[3] * (1 - a[3]); if (!k) return [0, 0, 0, 0]; const c = (i: 0 | 1 | 2) => (a[i] * a[3] + b[i] * b[3] * (1 - a[3])) / k; return [c(0), c(1), c(2), k]; };
const light = (c: Rgba) => { const f = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
/** Kontrast nach WCAG, 1 bis 21 */ export function contrast(fg: Rgba, bg: Rgba): number { const a = light(over(fg, bg)), b = light(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
const cross = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)), n1 = (v: number) => v.toLocaleString('de-DE', { maximumFractionDigits: 1 });

export function check(items: readonly Item[], view: { w: number; h: number; /** Finger statt Maus: größere Ziele */ touch: boolean; safe: { l: number; r: number; t: number; b: number } }): Finding[] {
  const out: Finding[] = [], least = view.touch ? 44 : 24, solid = items.filter((i) => i.box.w > 1 && i.box.h > 1 && (i.text || i.button));
  for (const i of solid) {
    const { box: b } = i; if (i.clipped && i.text) out.push({ kind: 'clipped', ids: [i.id], text: `${i.name}: Der Text passt nicht in sein Feld.`, weight: 3 });
    if (i.button && (b.w < least - 0.5 || b.h < least - 0.5)) out.push({ kind: 'small', ids: [i.id], text: `${i.name}: ${Math.round(b.w)} × ${Math.round(b.h)} Punkte, mindestens ${least} × ${least}.`, weight: view.touch ? 3 : 1 });
    if (i.text && i.size < 11) out.push({ kind: 'tiny', ids: [i.id], text: `${i.name}: Schrift nur ${n1(i.size)} Punkte groß.`, weight: 2 });
    if (i.text && i.fg && i.bg && !i.outlined && i.fg[3] > 0.05) { const c = contrast(i.fg, i.bg), need = i.size >= 24 || (i.bold && i.size >= 18.66) ? 3 : 4.5; if (c < need - 0.05) out.push({ kind: 'contrast', ids: [i.id], text: `${i.name}: Kontrast ${n1(c)} : 1, nötig sind ${n1(need)} : 1.`, weight: c < 3 ? 3 : 2 }); }
    const s = view.safe; if (b.x < s.l - 1 || b.y < s.t - 1 || b.x + b.w > view.w - s.r + 1 || b.y + b.h > view.h - s.b + 1) { const gone = b.x < -1 || b.y < -1 || b.x + b.w > view.w + 1 || b.y + b.h > view.h + 1; out.push({ kind: 'outside', ids: [i.id], text: `${i.name}: ${gone ? 'ragt aus dem Bild' : 'liegt im Rand für Kamera und Gesten'}.`, weight: gone ? 3 : 2 }); }
  }
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) { const a = solid[i]!, b = solid[j]!; if (a.layer !== b.layer || a.family.includes(b.id) || b.family.includes(a.id)) continue; const c = cross(a.box, b.box), small = Math.min(a.box.w * a.box.h, b.box.w * b.box.h); if (c > 24 && c / small > 0.12) out.push({ kind: 'overlap', ids: [a.id, b.id], text: `${a.name} und ${b.name} liegen zu ${Math.round((c / small) * 100)} % übereinander.`, weight: a.button && b.button ? 3 : 2 }); }
  return out.sort((a, b) => b.weight - a.weight);
}
