import type { Ctx, PanelView } from '../../core/module';
import { numberInput } from '../../ui/controls';
import { button, clear, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { whenFree } from '../../ui/press';
import { contextMenu } from '../../ui/menu';
import type { GuardPost } from './guardpost';
import { type Finding, GUARDS, type GuardId } from './guards';
import { timeText } from './tape';

/** Fenster „Wächter“: was im laufenden Spiel nicht stimmt, mit Sprung zur Stelle */
export function mountGuards(ctx: Ctx, post: GuardPost, host: HTMLElement, view: PanelView, inTape: (t: number) => void): void {
  host.classList.add('rc'); const list = h('div.ed-scroll'), rules = h('div.ed-scroll', { hidden: true }), all = Object.keys(GUARDS) as GuardId[], fps = numberInput({ get: () => post.settings.fps, set: (v) => post.set({ fps: v }), min: 5, max: 144, step: 1, unit: 'Bilder/s', label: 'Kleinste Bildrate' }), sum = h('span.ed-dim'), gear = iconButton('settings', 'Regeln und Grenzen einstellen', () => { rules.hidden = !rules.hidden; list.hidden = !rules.hidden; gear.setAttribute('aria-pressed', String(!rules.hidden)); }, { active: false });
  host.append(h('div.ed-bar-row', h('b', 'Wächter'), sum, h('span.ed-grow'), gear, iconButton('trash', 'Funde leeren', () => post.clear())), list, rules);
  const row = (f: Finding) => { const g = GUARDS[f.guard], here = f.actor !== undefined ? !!ctx.game.kit?.world?.actor(f.actor) : f.x !== undefined, el = h('div.rc-find-row', { class: g.level }, icon(g.level === 'error' ? 'warn' : 'info'), h('div', h('b', g.title, f.count > 1 ? h('span.co-count', `${f.count}×`) : null), h('span', f.text), h('small', [f.place, f.t !== null ? `bei ${timeText(f.t)}` : ''].filter(Boolean).join(', '))), here ? button('Hin', () => post.visit(f), { icon: 'search', title: 'Rückt die Stelle ins Bild' }) : null, f.t !== null ? iconButton('history', 'In der Rückschau ansehen', () => inTape(f.t!)) : null); contextMenu(el, () => [{ label: 'Kopieren', icon: 'copy', run: () => void navigator.clipboard.writeText(`${g.title}: ${f.text}`) }, { label: `„${g.title}“ nicht mehr melden`, run: () => post.set({ off: [...post.settings.off, f.guard] }) }]); return el; };
  /** Neueste zuerst. Solange die Maus auf der Liste steht, tauscht keine Zeile den Platz: Sonst träfe der Klick den Knopf des Nachbarn. */ let order: Finding[] = [];
  const sorted = () => { const fresh = [...post.list].sort((a, b) => b.at - a.at); if (list.matches(':hover')) { const was = new Map(order.map((f, i) => [f, i])), at = (f: Finding) => was.get(f) ?? Infinity; fresh.sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b))); } return (order = fresh); };
  const draw = () => {
    const n = post.list.length; sum.textContent = n ? `${n} Fund${n === 1 ? '' : 'e'}` : `${all.length - post.settings.off.length} Regeln passen auf`; view.setTitle(n ? `Wächter (${n})` : 'Wächter');
    clear(list, n ? sorted().map(row) : h('p.ed-empty', 'Alles in Ordnung. Sobald im Spiel etwas nicht stimmt, steht es hier.'));
    clear(rules, all.map((g) => { const b = h<HTMLInputElement>('input', { type: 'checkbox', onchange: () => post.set({ off: b.checked ? post.settings.off.filter((x) => x !== g) : [...post.settings.off, g] }) }); b.checked = !post.settings.off.includes(g); return h('label.rc-rule', b, h('span', GUARDS[g].title, h('small', GUARDS[g].hint))); }), h('div.ed-field', h('span.ed-lab', 'Kleinste Bildrate'), fps.el), (() => { const b = h<HTMLInputElement>('input', { type: 'checkbox', onchange: () => post.set({ stop: b.checked }) }); b.checked = post.settings.stop; return h('label.rc-rule', b, h('span', 'Bei schweren Funden anhalten', h('small', 'Das Spiel steht dann genau an der Stelle'))); })());
  };
  let due = false; const later = () => { if (due) return; due = true; setTimeout(() => { due = false; if (host.isConnected) /* Neue Funde kommen laufend: Wer gerade auf einen Knopf drückt, behält ihn bis zum Loslassen */ whenFree(host, draw); }, 150); }; post.changed.add(later); view.tidy.add(() => post.changed.delete(later)); draw();
}
