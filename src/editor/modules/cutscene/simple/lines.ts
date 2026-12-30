/** Rechnung hinter der Karte „Text“: Sätze einer Einstellung, ihre Lage und Dauer, dazu die Aufnahme oder der kurze Laut. Alles auf einer Kopie des Films. */
import { type CaptionDoc, type CutDoc, type Reel, VEILS, type VoiceDoc, isUtter, readTime, starts } from '../../../../pack/shape/cutscenes';
import * as M from '../model';

/** Pause zwischen zwei Sätzen, Vorlauf des ersten, Nachklang des letzten (s) */ export const GAP = 0.3, LEAD = 0.5, TAIL = 0.4;
/** So lange blendet der Film am Ende ab; dort steht kein Text mehr */ const FADE = 0.9;

export interface Line { /** Stelle in `captions` */ i: number; cap: CaptionDoc; /** Aufnahme oder Laut dazu */ voice: VoiceDoc | null; /** Lage und Dauer ergeben sich von selbst; Sätze aus „Genau“ und aus Filmen des Spiels behalten ihre */ auto: boolean }
export const spanOf = (r: Reel, cutId: string): { at: number; end: number; cut: CutDoc; last: boolean } | null => { const i = r.cuts.findIndex((c) => c.id === cutId), cut = r.cuts[i]; if (!cut) return null; const at = starts(r.cuts)[i]!; return { at, end: M.round(at + cut.dur), cut, last: i === r.cuts.length - 1 }; };
/** Aufnahme eines Satzes: die ihm zugeordnete, sonst eine, die über seinem Anfang liegt */
export function voiceOf(r: Reel, c: CaptionDoc): VoiceDoc | null { const own = c.id ? r.voice.filter((v) => v.line === c.id).sort((a, b) => Math.abs(a.at - c.from) - Math.abs(b.at - c.from))[0] : undefined; return own ?? r.voice.find((v) => !v.line && c.from >= v.at - 0.3 && c.from < v.at + v.dur) ?? null; }
export function linesOf(r: Reel, cutId: string): Line[] { const s = spanOf(r, cutId); if (!s) return []; return r.captions.map((cap, i): Line => ({ i, cap, voice: voiceOf(r, cap), auto: !!cap.id })).filter((l) => l.cap.from >= s.at - 1e-3 && l.cap.from < s.end - 1e-3).sort((a, b) => a.cap.from - b.cap.from); }

/** Dauer eines Satzes: so lange, wie man ihn liest, mindestens so lange, wie er gesprochen wird */
export const lineTime = (text: string, v: VoiceDoc | null) => M.round(Math.max(readTime(text), v && !isUtter(v.name) ? v.dur + 0.35 : 0));
/** Reihenfolge, solange eine Änderung läuft: Neue Zeiten stehen da noch nicht fest */ const order = new Map<CaptionDoc, number>();
const sorted = (r: Reel, cutId: string): Line[] => { const key = (x: Line) => order.get(x.cap) ?? x.cap.from; return linesOf(r, cutId).sort((a, b) => key(a) - key(b)); };
/**
 * Ändert die Sätze einer Einstellung und legt sie danach neu: Die Pausen bleiben, wie sie waren, und niemand spricht in den Vorgänger hinein.
 * `stretch`: Reicht die Einstellung nicht, wird sie gleich passend länger. Sonst bleibt alles in ihr, und `missing` sagt, wie viel fehlt.
 */
export function reflow(r: Reel, cutId: string, stretch: boolean, fn: () => void): void {
  let s = spanOf(r, cutId); if (!s) return; const gaps = new Map<string, number>(); let end = s.at; linesOf(r, cutId).forEach((l, i) => { if (l.auto) gaps.set(l.cap.id!, Math.min(4, Math.max(i ? 0.1 : 0, l.cap.from - end))); end = Math.max(end, l.cap.to); });
  try {
    fn(); const list = sorted(r, cutId), spots: [Line, number, number][] = []; end = s.at; list.forEach((l, i) => { if (l.auto) { const from = M.round(end + (gaps.get(l.cap.id!) ?? (i ? GAP : LEAD))); spots.push([l, from, M.round(from + lineTime(l.cap.text, l.voice))]); end = spots.at(-1)![2]; } else end = Math.max(end, l.cap.to); });
    const short = list.length ? M.round(end + tailOf(r, s) - s.end) : 0; if (stretch && short > 0) { grow(r, cutId, M.round(s.cut.dur + short)); s = spanOf(r, cutId)!; }
    for (const [n, [l, from, to]] of spots.entries()) { l.cap.from = Math.min(from, M.round(s.end - 0.02 * (spots.length - n))); l.cap.to = Math.max(M.round(l.cap.from + 0.2), to); if (l.voice?.line === l.cap.id) l.voice!.at = M.round(l.cap.from + 0.06); }
  } finally { order.clear(); }
}
const tailOf = (r: Reel, s: { end: number; last: boolean }) => (s.last && r.veils.black.some((k) => k[0] > s.end - 0.1 && k[1] > 0.5) ? FADE : TAIL);

export interface Said { text: string; role?: string; who?: string }
const dress = (c: CaptionDoc, s: Said) => { c.text = s.text; if (s.role) c.role = s.role; else delete c.role; if (s.who) c.who = s.who; else delete c.who; };
export function addLine(r: Reel, cutId: string, s: Said, id: string, voice: Omit<VoiceDoc, 'at' | 'line'> | null = null, stretch = true): void {
  const at = spanOf(r, cutId); if (!at) return; const last = linesOf(r, cutId).at(-1); reflow(r, cutId, stretch, () => { const c: CaptionDoc = { from: 0, to: 0, text: '', id }; dress(c, s); c.from = Math.min(M.round(at.end - 0.01), Math.max(at.at, (last?.cap.from ?? at.at) + 0.001)); c.to = c.from; r.captions.push(c); order.set(c, Infinity); if (voice) r.voice.push({ ...voice, at: c.from, line: id }); });
}
/** Findet denselben Satz auf der Kopie wieder */ const pick = (r: Reel, i: number): CaptionDoc => { const c = r.captions[i]; if (!c) throw new Error('Diesen Satz gibt es nicht mehr.'); return c; };
export function setLine(r: Reel, cutId: string, i: number, s: Said, stretch = true): void { reflow(r, cutId, stretch, () => dress(pick(r, i), s)); }
/** Aufnahme wechseln; null = nur Untertitel. Ein Satz bekommt dabei seine eigene Kennung und liegt fortan von selbst richtig. */
export function setVoice(r: Reel, cutId: string, i: number, voice: Omit<VoiceDoc, 'at' | 'line'> | null, id: string, stretch = true): void {
  reflow(r, cutId, stretch, () => { const c = pick(r, i), old = voiceOf(r, c); c.id ??= id; if (old) r.voice = r.voice.filter((v) => v !== old); if (voice) r.voice.push({ ...voice, at: c.from, line: c.id }); });
}
export function removeLine(r: Reel, cutId: string, i: number): void { reflow(r, cutId, false, () => { const c = pick(r, i), v = voiceOf(r, c); r.captions.splice(i, 1); /* eine Aufnahme über mehrere Sätze bleibt, solange noch einer dazugehört */ if (v && !r.captions.some((x) => voiceOf(r, x) === v)) r.voice = r.voice.filter((x) => x !== v); }); }
/** Tauscht einen Satz mit seinem Nachbarn */
export function swapLine(r: Reel, cutId: string, i: number, by: -1 | 1): boolean { const l = linesOf(r, cutId), n = l.findIndex((x) => x.i === i), other = l[n + by], me = l[n]; if (!me || !other || !me.auto || !other.auto) return false; reflow(r, cutId, false, () => { l.forEach((x, k) => order.set(x.cap, k)); order.set(me.cap, n + by); order.set(other.cap, n); }); return true; }

/** So viele Sekunden fehlen der Einstellung, damit ihr Text ganz hineinpasst; 0 = er passt. Von Hand gesetzte Sätze liegen, wo sie sollen. */
export function missing(r: Reel, cutId: string): number {
  const s = spanOf(r, cutId), l = linesOf(r, cutId); if (!s || !l.some((x) => x.auto)) return 0; let end = s.at; for (const x of l) end = x.auto ? Math.max(x.cap.from, end + 0.1) + lineTime(x.cap.text, x.voice) : Math.max(end, x.cap.to);
  return Math.max(0, Math.round((end + tailOf(r, s) - s.end) * 10) / 10);
}
/** Macht eine Einstellung länger oder kürzer. Eine Kamerafahrt über die ganze Einstellung dehnt sich mit, am Filmende rücken Abblende und Ende nach. */
export function grow(r: Reel, cutId: string, dur: number): void {
  const s = spanOf(r, cutId); if (!s) return; const was = s.cut.dur, d = M.round(dur - was); if (Math.abs(d) < 1e-3) return; const { hold, handover } = r; /* was am Ende abblendet, bleibt am Ende */ const tail = s.last ? VEILS.flatMap((c) => r.veils[c].filter((k) => k[0] > s.end - 2 && k[0] < s.end - 1e-4 && k[0] >= s.at + 0.2)) : [];
  M.trimCut(r, cutId, s.at, dur); for (const k of tail) k[0] = M.round(k[0] + d); if (s.last) { r.hold = M.clampT(hold + d); r.handover = M.clampT(handover + d); r.dur = Math.max(r.dur, r.handover); }
  const p = r.cams[cutId]; if (p) for (const f of ['wide', 'tall'] as const) if (p[f].length > 1 && p[f].at(-1)!.t >= was - 0.02) for (const k of p[f]) k.t = M.round((k.t / was) * dur);
}
/** Verlängert die Einstellung so, dass ihr Text hineinpasst, und legt ihn darin zurecht */ export const fit = (r: Reel, cutId: string): void => { const m = missing(r, cutId), s = spanOf(r, cutId); if (m > 0 && s) { reflow(r, cutId, true, () => {}); const left = missing(r, cutId); if (left > 0) grow(r, cutId, M.round(spanOf(r, cutId)!.cut.dur + left)); } };
