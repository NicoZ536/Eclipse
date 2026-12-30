import './picker.css';
import type { Control } from './controls';
import { clear, h } from './dom';
import { icon } from './icons';

/** Eintrag einer Auswahl; `group` fasst zusammen, `words` sind weitere Suchwörter */
export interface PickItem { value: string; label: string; group?: string; note?: string; icon?: string; color?: string; words?: string; /** Text, der nur schwach zählt */ more?: string; /** steht unter der Liste, solange der Eintrag hervorgehoben ist; erste Zeile Erklärung, zweite Beispiel */ help?: string }
/** Treffer, beste zuerst: Alle Wörter müssen vorkommen, der Anfang zählt mehr. */
export function matches(items: readonly PickItem[], query: string): PickItem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return [...items];
  /* Name vor Suchwort vor Erklärung; ein Wortanfang zählt mehr als ein Stück mitten im Wort */
  const at = (text: string, w: string, start: number, inside: number) => (text.startsWith(w) || text.includes(` ${w}`) ? start : text.includes(w) ? inside : 0);
  const search = (l: readonly string[], all: boolean) => items.map((it) => {
    const name = it.label.toLowerCase(), words = `${it.words ?? ''}`.toLowerCase(), rest = `${it.group ?? ''} ${it.note ?? ''} ${it.more ?? ''} ${it.value}`.toLowerCase(); let s = 1, met = 0;
    for (const w of l) { const v = (name.startsWith(w) ? 10 : at(name, w, 7, 4)) || at(words, w, 5, 2) || (rest.includes(w) ? 1 : 0); if (v) { met++; s += v; } else if (all) return { it, s: 0 }; }
    return { it, s: met ? s + met * 3 - name.length / 200 : 0 };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.it);
  const exact = search(words, true); if (exact.length && (words.length === 1 || exact.some((x) => words.some((w) => x.label.toLowerCase().includes(w))))) return exact;
  /* Ganze Sätze („der Gegner soll sterben“): Füllwörter zählen nicht, gebeugte Formen finden ihren Stamm */ const core = words.filter((w) => w.length > 2 && !FILLERS.has(w)).map((w) => (w.length > 5 ? w.replace(/(?:en|er|es|em|e|n|s|t)$/, '') : w)); return core.length ? search(core, false) : [];
}
const FILLERS = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'und', 'oder', 'soll', 'sollen', 'wenn', 'dann', 'ich', 'mit', 'von', 'vom', 'zum', 'zur', 'auf', 'aus', 'ist', 'wird', 'werden', 'machen', 'mach', 'lass', 'lassen', 'etwas', 'bitte', 'man', 'nach', 'bei', 'für', 'mir', 'will', 'möchte', 'kann', 'sich', 'alle', 'jemand', 'dass', 'geben', 'spieler', 'dem', 'hat', 'mal']);
let shut: (() => void) | null = null;
/** Suchbares Auswahlfeld an einer Stelle des Bildschirms. `pick` bekommt den Wert; Escape und Klick daneben brechen ab. */
export function openPicker(at: { x: number; y: number }, items: readonly PickItem[], pick: (value: string) => void, o: { placeholder?: string; value?: string; empty?: string } = {}): void {
  shut?.(); const input = h<HTMLInputElement>('input.ed-in', { type: 'text', placeholder: o.placeholder ?? 'Suchen …', 'aria-label': 'Suchen' }), list = h('div.pk-list', { role: 'listbox' }), about = h('div.pk-about', { hidden: true }), box = h('div.pk', { role: 'dialog' }, input, list, about), before = document.activeElement as HTMLElement | null; let hits: PickItem[] = [], cur = 0; /* Der zweite Klick eines Doppelklicks trifft die eben aufgegangene Liste und soll nichts wählen */ const born = performance.now();
  const close = () => { shut = null; removeEventListener('pointerdown', away, true); removeEventListener('blur', close); box.remove(); }, away = (e: Event) => { if (!box.contains(e.target as Node)) close(); }, take = (it: PickItem | undefined) => { if (!it) return; close(); before?.focus?.({ preventScroll: true }); pick(it.value); }; shut = close;
  const draw = () => { let group = ''; const q = input.value.trim(); clear(list, hits.length ? hits.slice(0, 500).flatMap((it, i) => { const head = !q && it.group && it.group !== group ? [h('b', (group = it.group))] : []; return [...head, h('button', { type: 'button', role: 'option', 'aria-selected': String(i === cur), title: it.note, onclick: () => { if (performance.now() - born > 250) take(it); }, onpointermove: () => { if (cur === i) return; cur = i; for (const b of list.querySelectorAll('button')) b.setAttribute('aria-selected', String(b === list.querySelectorAll('button')[i])); tell(); } }, it.color ? h('i', { style: `background:${it.color}` }) : null, it.icon ? icon(it.icon) : null, h('span', it.label), q && it.group ? h('small', it.group) : null)]; }) : h('p.ed-empty', o.empty ?? 'Nichts gefunden.')); list.querySelectorAll('button')[cur]?.scrollIntoView({ block: 'nearest' }); tell(); };
  /** Erklärung zum hervorgehobenen Eintrag, nur bei Einträgen mit `help` */ const tell = () => { const it = hits[cur]; about.hidden = !it?.help; if (it?.help) clear(about, ...it.help.split('\n').map((t, i) => h(i ? 'small' : 'span', t))); };
  const find = () => { hits = matches(items, input.value.trim()); cur = input.value.trim() ? 0 : Math.max(0, hits.findIndex((x) => x.value === o.value)); draw(); };
  input.addEventListener('input', find); box.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') cur = Math.min(hits.length - 1, cur + 1); else if (e.key === 'ArrowUp') cur = Math.max(0, cur - 1); else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); take(hits[cur]); return; } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); before?.focus?.({ preventScroll: true }); return; } else return; e.preventDefault(); e.stopPropagation(); draw(); });
  /* Über einem offenen Dialog läge die Liste sonst unerreichbar darunter */ (before?.closest('dialog[open]') ?? document.querySelector('dialog[open]') ?? document.body).append(box); find(); const r = box.getBoundingClientRect(); box.style.left = `${Math.max(6, Math.min(at.x, innerWidth - r.width - 6))}px`; box.style.top = `${Math.max(6, Math.min(at.y, innerHeight - r.height - 6))}px`; addEventListener('pointerdown', away, true); addEventListener('blur', close); input.focus();
}
/** Bedienfeld: Knopf mit dem gewählten Namen, öffnet die suchbare Auswahl. Für lange Listen statt eines Aufklappfelds. */
export function pickInput(o: { items(): readonly PickItem[]; get(): string; name?(v: string): string; set?(v: string): void; label?: string; empty?: string; placeholder?: string }): Control {
  const text = h('span'), b = h<HTMLButtonElement>('button.pk-btn', { type: 'button', disabled: !o.set, 'aria-label': o.label, onclick: () => { const r = b.getBoundingClientRect(); openPicker({ x: r.left, y: r.bottom + 2 }, o.items(), (v) => { o.set?.(v); refresh(); }, { value: o.get(), placeholder: o.placeholder }); } }, text, icon('down')), refresh = () => { const v = o.get(), name = o.name?.(v) ?? o.items().find((i) => i.value === v)?.label ?? v; text.textContent = name || (o.empty ?? 'wählen …'); b.title = name || (o.empty ?? 'Bitte wählen'); b.classList.toggle('none', !name); }; refresh(); return { el: b, refresh };
}
