import './toolbar.css';
import { chordText } from '../core/keys';
import type { Ctx, ToolButton } from '../core/module';
import { clear, h } from '../ui/dom';
import { icon } from '../ui/icons';
import { type MenuItem, openMenu } from '../ui/menu';

/** Ausklappbare Gruppen der Leiste, in dieser Reihenfolge. `transform` steht immer offen; was hier fehlt, landet unter „Weitere“. */
export const TOOL_GROUPS: readonly { title: string; icon: string; of: readonly string[] }[] = [{ title: 'Hilfen', icon: 'magnet', of: ['how'] }, { title: 'Welt', icon: 'world', of: ['world'] }, { title: 'Figuren', icon: 'person', of: ['ai', 'gameplay', 'physics'] }, { title: 'Aussehen', icon: 'material', of: ['look'] }];
export interface ToolSet { title: string; icon: string; tools: ToolButton[] }
export function sortTools(tools: readonly ToolButton[]): { fixed: ToolButton[]; sets: ToolSet[] } {
  const known = new Set(['transform', ...TOOL_GROUPS.flatMap((g) => g.of)]), sets = [...TOOL_GROUPS.map((g) => ({ title: g.title, icon: g.icon, tools: tools.filter((t) => g.of.includes(t.group)) })), { title: 'Weitere', icon: 'more', tools: tools.filter((t) => !known.has(t.group)) }]; return { fixed: tools.filter((t) => t.group === 'transform'), sets: sets.filter((g) => g.tools.length) };
}
const KEY = 'eclipse-editor.toolnames', named = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
/** Kurzer Name unter dem Zeichen: der Titel bis zum ersten Doppelpunkt */ const short = (t: ToolButton) => t.title.split(':')[0]!;

/** Werkzeugleiste links: Auswählen und Bewegen immer offen, alles andere nach Aufgabe in Gruppen. Name und Kürzel erscheinen sofort beim Überfahren. */
export function toolbar(ctx: Ctx, tools: readonly ToolButton[], run: (id: string) => void): { el: HTMLElement; draw(): void } {
  const el = h('div.ed-toolbar', { role: 'toolbar', 'aria-label': 'Werkzeuge' }), tip = h('div.ed-tip', { hidden: true }); document.body.append(tip); let names = named();
  const keyOf = (t: ToolButton) => { const c = ctx.commands.get(t.command); return c ? chordText(ctx.keys.of(c)) : ''; }, hide = () => { tip.hidden = true; };
  const knob = (name: string, label: string, title: string, key: string, on: boolean | undefined, act: (b: HTMLElement) => void, more = false): HTMLElement => {
    const b: HTMLElement = h('button.ed-ib', { type: 'button', 'aria-label': key ? `${title} (${key})` : title, 'aria-pressed': on === undefined ? undefined : String(on), 'aria-haspopup': more ? 'menu' : undefined, class: more ? 'more' : '', onclick: () => { hide(); act(b); } }, icon(name), names ? h('span', label) : null);
    const show = () => { const r = b.getBoundingClientRect(); clear(tip, title, key ? h('kbd', key) : null); tip.hidden = false; tip.style.left = `${r.right + 8}px`; tip.style.top = `${r.top + r.height / 2}px`; }; b.addEventListener('pointerenter', show); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(); }); b.addEventListener('pointerleave', hide); b.addEventListener('blur', hide); return b;
  };
  const draw = () => {
    const { fixed, sets } = sortTools(tools), press = (t: ToolButton) => { /* Werkzeuge arbeiten im Bild: Liegt es hinter einem anderen Reiter, kommt es nach vorn */ if (!document.querySelector('[data-panel=viewport]')?.isConnected) ctx.dock.open('viewport'); run(t.command); draw(); }; el.classList.toggle('names', names); hide();
    clear(el, ...fixed.map((t) => knob(t.icon, short(t), t.title, keyOf(t), t.active?.(), () => press(t))), fixed.length && sets.length ? h('hr') : null,
      // Ein laufendes Werkzeug zeigt sein Zeichen auf der Gruppe, sonst sähe man nicht, was gerade gilt. Bloße Schalter der Hilfen zählen nicht dazu.
      ...sets.map((g) => { const on = g.title === 'Hilfen' ? undefined : g.tools.find((t) => t.active?.()); return knob(on?.icon ?? g.icon, g.title, on ? `${g.title}: ${on.title}` : `${g.title}: ${g.tools.map(short).join(', ')}`, '', on ? true : undefined, (b) => { const r = b.getBoundingClientRect(); openMenu(g.tools.map((t): MenuItem => ({ label: t.title, icon: t.icon, key: keyOf(t), checked: !!t.active?.(), run: () => press(t) })), r.right + 6, r.top); }, true); }),
      h('span.ed-grow'), knob(names ? 'back' : 'tag', 'Schmal', names ? 'Beschriftung ausblenden' : 'Werkzeuge beschriften', '', undefined, () => { names = !names; try { localStorage.setItem(KEY, names ? '1' : ''); } catch { /* gilt dann nur für diese Sitzung */ } draw(); }));
  };
  return { el, draw };
}
