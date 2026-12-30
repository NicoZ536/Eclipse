import { type TimeItem, timeline } from '../../ui/timeline';
import { tOf } from '../../ui/timemath';
import { h } from '../../ui/dom';
import { KINDS, type Kind, type Tape } from './tape';

export const TINT: Record<Kind, string> = { input: '#9ec7ff', move: '#7fb98a', hit: '#dfa94c', trigger: '#c9a0ea', anim: '#6fc7c2', ai: '#e58fb0', game: '#d9b36a', value: '#a7a1b2', fault: '#e0705f' };
const HINT: Record<Kind, string> = { input: 'Gedrückte Tasten und Eingriffe des Editors', move: 'Wann der Spieler losläuft und stehen bleibt', hit: 'Berührungen mit Wänden, Toren und Figuren', trigger: 'Räume, Tore, Gespräche, benutzbare Dinge', anim: 'Wechsel der Bewegung, bei jeder Figur', ai: 'Ziele und Entscheidungen von Gegnern und Begleitern', game: 'Treffer, Fähigkeiten, Funde', value: 'Änderungen der beobachteten Werte', fault: 'Fehlermeldungen und Funde der Wächter' };
/** Näher beieinander liegende Ereignisse werden ein Punkt, damit auch lange Aufnahmen flüssig bleiben, Bildpunkte */ const APART = 7;
/** Der Zeitablauf auf der gemeinsamen Zeitleiste: je Art eine Spur, jeder Punkt ein Ereignis oder mehrere dicht beieinander. */
export function lanes(o: { tape(): Tape | null; kinds(): readonly Kind[]; cursor(): number; now(): number | null; split(): number | null; seek(t: number, end: boolean): void; toggle(k: Kind): void; hidden(k: Kind): boolean }) {
  const box = h('div.rc-lanes'); let drawn = '', auto = true, ours = false, wide = 0;
  const tl = timeline({ fps: 60, dur: 10, side: 128, seek: (t, p) => o.seek(Math.round(t * 60), p === 'end'), toggle: (row, what) => { if (what === 'mute') { o.toggle(row as Kind); draw(); } }, view: (v) => {
    // Eigene Ausschnitte kommen aus `draw` selbst; eine neue Breite ist keine Wahl des Benutzers.
    if (ours) return; if (v.w === wide) auto = false; wide = v.w; draw(); } });
  // Auch ein Klick in die Spuren wählt den Zeitpunkt, nicht nur einer in die Achse.
  box.append(tl.el); const body = tl.el.querySelector<HTMLElement>('.tl-body')!; body.addEventListener('click', (e) => { const x = e.clientX - body.getBoundingClientRect().left; o.seek(Math.max(0, Math.round(tOf(tl.view, x) * 60)), true); });
  const own = (work: () => void) => { ours = true; try { work(); } finally { ours = false; } }, fit = () => { const t = o.tape(); own(() => { if (t) tl.setView({ from: t.from / 60, to: Math.max(t.from + 60, t.ticks) / 60, w: tl.view.w }); }); };
  const items = (tape: Tape, k: Kind): TimeItem[] => {
    const v = tl.view, bin = Math.max(1, ((v.to - v.from) / Math.max(1, v.w)) * APART * 60), a = v.from * 60 - bin, b = v.to * 60 + bin, out: TimeItem[] = []; let last = -1, n = 0;
    for (const e of tape.events) { if (e.k !== k || e.t < a || e.t > b) continue; const at = Math.floor(e.t / bin); if (at === last) { n++; out[out.length - 1]!.hint = `${n} Ereignisse ab hier`; continue; } last = at; n = 1; out.push({ id: `${k}${at}`, t: e.t / 60, shape: k === 'fault' ? 'diamond' : 'round', color: TINT[k], hint: e.text, locked: true }); } return out;
  };
  function draw() {
    const tape = o.tape(); tl.dur = Math.max(1, tape?.ticks ?? 60) / 60; if (auto) fit(); tl.time = o.cursor() / 60; const v = tl.view, split = o.split(), now = o.now(), key = [tape?.events.length, tape?.events[0]?.t, tape?.marks.length, tape?.ticks && Math.floor(tape.ticks / 30), v.from.toFixed(3), v.to.toFixed(3), v.w, split, now !== null && now !== o.cursor() ? now : '', o.kinds().map((k) => (o.hidden(k) ? 0 : 1)).join('')].join(); if (key === drawn) return; drawn = key;
    tl.set(o.kinds().map((k) => ({ id: k, label: KINDS[k], note: o.hidden(k) ? 'aus' : undefined, hint: o.hidden(k) ? `${HINT[k]}. Diese Spur ist ausgeblendet; das Auge zeigt sie wieder.` : HINT[k], color: TINT[k], mute: o.hidden(k), items: tape && !o.hidden(k) ? items(tape, k) : [] })), [...(tape?.marks ?? []).map((m, i) => ({ id: `m${i}`, t: m.t / 60, label: m.why === 'hand' ? 'gemeldet' : m.why === 'guard' ? 'Wächter' : 'Fehler', color: TINT[m.why === 'guard' ? 'hit' : 'fault'], fixed: true })), ...(split !== null ? [{ id: 'split', t: split / 60, label: 'Abweichung', color: TINT.fault, fixed: true }] : []), ...(now !== null && now !== o.cursor() ? [{ id: 'now', t: now / 60, label: 'Spiel', color: TINT.move, fixed: true }] : [])]);
  }
  return { el: box, draw, labels: draw, /** Rückt einen Zeitpunkt ins Sichtbare */ show(t: number) { if (!auto && (t / 60 < tl.view.from || t / 60 > tl.view.to)) { const len = tl.view.to - tl.view.from; own(() => tl.setView({ from: t / 60 - len / 2, to: t / 60 + len / 2, w: tl.view.w })); } }, reset() { auto = true; drawn = ''; draw(); }, dispose: () => tl.dispose() };
}
