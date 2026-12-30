import type { Card, Thing } from '../../../pack/shape/game';
import { BUILT_IN } from '../../../pack/shape/game';
import { CARDS, type CardDef, type CardField, cardDef, compileCard, newCard } from '../../../pack/shape/game/cards';
import type { Script, ScriptValue } from '../../../pack/shape/scripts';
import { type Control, numberInput, selectInput } from '../../ui/controls';
import { button, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { type PickItem, openPicker, pickInput } from '../../ui/picker';
import { type Desk, freshId } from './model';

/** Einträge für ein Auswahlfeld einer Karte */
export function choicesOf(d: Desk, kind: CardField['kind'], tones: Readonly<Record<string, string>> = TONES): PickItem[] {
  const g = d.game.data, files = (d.ctx.project.toJSON().sections.assets as { files?: Record<string, { kind: string; name: string }> } | undefined)?.files ?? {};
  switch (kind) {
    case 'value': return [...Object.entries(BUILT_IN).map(([value, label]) => ({ value, label, group: 'Immer da' })), ...g.values.map((v) => ({ value: v.name, label: v.label, group: 'Eigene Werte', note: v.save ? 'wird gemerkt' : '' }))]; case 'kind': return g.things.map((t) => ({ value: t.id, label: t.name, color: t.look.color }));
    case 'action': return d.controls.data.actions.map((a) => ({ value: a.id, label: a.name })); case 'level': return g.levels.map((l) => ({ value: l.id, label: l.name })); case 'tone': return [{ value: '', label: 'keiner' }, ...Object.entries(tones).map(([value, label]) => ({ value, label, group: 'Eingebaut' })), ...Object.entries(files).filter(([, f]) => f.kind === 'sound').map(([id, f]) => ({ value: `asset:${id}`, label: f.name, group: 'Eigene Klänge' }))];
    case 'spot': return [{ value: 'start', label: 'Startplatz', group: 'Spielfeld' }, ...g.levels.flatMap((l) => l.paths.map((p) => ({ value: `path:${p.id}`, label: `Anfang von „${p.name}“`, group: l.name }))), ...g.levels.flatMap((l) => l.items.filter((i) => i.name).map((i) => ({ value: `item:${i.id}`, label: i.name!, group: l.name }))), ...g.things.map((t) => ({ value: `kind:${t.id}`, label: `bei: ${t.name}`, group: 'Dinge' }))];
    default: return [];
  }
}
export const TONES: Readonly<Record<string, string>> = { coin: 'Münze', heal: 'Heilung', jump: 'Sprung', click: 'Klick', door: 'Tür', build: 'Bauen', pop: 'Platzen', hit: 'Treffer', hurt: 'Schmerz', shoot: 'Schuss', strike: 'Schlag', win: 'Gewonnen', lose: 'Verloren', step: 'Schritt', magic: 'Zauber', alarm: 'Warnung' };

/** Zeile aus Beschriftung und Feld */
export const row = (label: string, el: HTMLElement, hint = ''): HTMLElement => h('div.ed-field', h('span.ed-lab', { title: hint || label }, label), el);
export function checkbox(get: () => boolean, set: (v: boolean) => void, label = ''): Control { const c = h<HTMLInputElement>('input', { type: 'checkbox', 'aria-label': label, onchange: () => set(c.checked) }), refresh = () => { c.checked = get(); }; refresh(); return { el: c, refresh }; }
export function textInput(get: () => string, set: (v: string) => void, o: { label?: string; long?: boolean; max?: number; place?: string } = {}): Control { const i = h<HTMLInputElement>(o.long ? 'textarea.ed-in' : 'input.ed-in', { ...(o.long ? { rows: '2' } : { type: 'text' }), maxlength: String(o.max ?? 300), 'aria-label': o.label, placeholder: o.place, onchange: () => set(i.value) }), refresh = () => { if (document.activeElement !== i) i.value = get(); }; refresh(); return { el: i, refresh }; }

/** Regeln, die ein Spiel nur einmal haben kann */ const ONCE: ReadonlySet<string> = new Set(['lives', 'time', 'peace', 'all_foes']);
/** Karten eines Dings oder des Spiels: anlegen, ausfüllen, abschalten, als Blaupause anpassen */
export function cardList(d: Desk, thing: () => Thing | undefined, cards: () => readonly Card[]): HTMLElement {
  const of = thing() ? 'thing' : 'game', own = d.own, box = h('div.gm-cards'), known = CARDS.filter((c) => c.of === of && (own || c.both));
  const field = (c: Card, def: CardDef, f: CardField): HTMLElement | null => {
    const value = (): ScriptValue => c.values[f.key] ?? f.value; if (f.when && String(c.values[f.when[0]] ?? def.fields.find((x) => x.key === f.when![0])?.value) !== String(f.when[1])) return null;
    const set = (v: ScriptValue, live = false) => d.editCard(c, thing(), `${def.title}: ${f.label}`, (x) => { x.values[f.key] = v; }, live || typeof v === 'number' ? f.key : undefined); let el: HTMLElement;
    if (f.kind === 'number') { const n = numberInput({ get: () => Number(value()), set: (v, p) => set(v, p === 'live'), min: f.min, max: f.max, step: f.step ?? 1, unit: f.unit, label: f.label }), r = row(f.label, n.el, f.hint); n.handle(r.firstChild as HTMLElement); return r; }
    if (f.kind === 'bool') el = checkbox(() => value() === true, set, f.label).el; else if (f.kind === 'select') el = selectInput((f.options ?? []).map(([v, label]) => ({ value: v, label })), () => String(value()), set, f.label).el; else if (f.kind === 'text' || f.kind === 'long') el = textInput(() => String(value()), set, { label: f.label, long: f.kind === 'long', place: f.hint }).el;
    else el = pickInput({ items: () => [...(f.none ? [{ value: '', label: f.none }] : []), ...choicesOf(d, f.kind)], get: () => String(value()), set, label: f.label, ...(f.kind === 'value' ? { create: { label: 'Neuer Wert', make: (n: string) => d.newValue(n) } } : {}), empty: f.none ? f.none : f.kind === 'kind' ? 'Ding wählen …' : f.kind === 'value' ? 'keiner' : 'wählen …', name: (v) => choicesOf(d, f.kind).find((x) => x.value === v)?.label ?? '' }).el; const r = row(f.label, el, f.hint); if (f.kind === 'kind' && !f.none && !value()) r.classList.add('gm-miss'); return r;
  };
  /** Zählt „Punkte für Besiegte“ denselben Wert wie die Belohnung am Gegner, bekommt der Spieler beides */
  const twice = (c: Card, t: Thing | undefined): HTMLElement | null => { const g = d.game.data, v = (x: Card) => String(x.values.value ?? 'punkte'), rule = t ? g.cards.find((x) => x.on && x.card === 'kills') : c, foes = (t ? [t] : g.things).filter((x) => x.hp > 0 && x.cards.some((y) => y.on && y.card === 'reward' && rule && v(y) === v(rule) && Number(y.values.n ?? 1) !== 0)); return (t ? c.card === 'reward' : c.card === 'kills') && rule && foes.length ? h('p.gm-note.warn', t ? 'Die Regel „Punkte für Besiegte“ zählt denselben Wert noch einmal dazu.' : `Zählt zusätzlich zur „Belohnung, wenn zerstört“ von: ${foes.map((x) => x.name).join(', ')}.`) : null; };
  /** Leben, Zeit oder ein Zähler, den noch keine Anzeige nennt */
  const onScreen = (c: Card, def: CardDef): HTMLElement | null => { const name = c.card === 'lives' ? 'leben' : c.card === 'time' ? 'zeit' : def.fields.some((f) => f.key === 'value' && f.kind === 'value') ? String(c.values.value ?? def.fields.find((f) => f.key === 'value')!.value) : ''; return name && !d.onScreen(name) ? button(`„${d.valueName(name)}“ im Spiel anzeigen`, () => d.showValue(name), { icon: 'eye', title: 'Setzt einen Zähler in das Fenster „Anzeige“. Bisher sieht der Spieler diesen Wert nicht.' }) : null; };
  for (const c of cards()) {
    const def = cardDef(c.card); if (!def) { box.append(h('section.gm-card', h('p.ed-bad', `Unbekannte Karte „${c.card}“`), button('Entfernen', () => drop(c)))); continue; } const t = thing(), script = c.own ? d.scripts.find((s) => s.id === c.own) : null, plan = compileCard({ ...c, on: true }, t);
    box.append(h('section.gm-card', { class: c.on || c.own ? '' : 'off', 'data-card': c.card }, h('header', icon(def.icon), h('b', { title: def.hint }, def.title), h('span.ed-grow'), c.own ? null : h('label.ed-inline', { title: 'Ausgeschaltet bleibt die Karte stehen, tut aber nichts' }, checkbox(() => c.on, (v) => d.editCard(c, t, `„${def.title}“ ${v ? 'ein' : 'aus'}schalten`, (x) => { x.on = v; }), 'Karte an').el), iconButton('trash', 'Karte entfernen', () => drop(c), { cls: 'small' })),
      ...(c.own ? [h('p.gm-note', script ? 'Hier läuft deine eigene Blaupause.' : 'Die eigene Blaupause fehlt.'), h('div.ed-row', script ? button('Blaupause öffnen', () => void d.ctx.commands.run('script.open', c.own!).catch((e: Error) => d.ctx.log('error', e.message)), { icon: 'script' }) : null, button('Karte wiederherstellen', () => d.restore(c, t), { icon: 'undo', title: 'Verwirft die eigene Blaupause; Strg+Z holt sie zurück' }))]
        : [h('p.gm-note', def.hint), ...def.fields.map((f) => field(c, def, f)), c.on ? twice(c, t) : null, own && c.on && of === 'game' ? onScreen(c, def) : null, h('details.gm-plan', h('summary', 'Was passiert genau?'), ...(plan ? sentences(plan, d.shop) : []), button('Als Blaupause anpassen', () => d.adapt(c, thing()), { icon: 'script', title: 'Übernimmt diesen Ablauf als eigene Blaupause, die du frei verändern kannst' }))])));
  }
  const drop = (c: Card) => { const t = thing(); d.game.edit(`Karte „${cardDef(c.card)?.title ?? c.card}“ entfernen`, (g) => { if (t) { const x = g.things.find((y) => y.id === t.id); if (x) x.cards = x.cards.filter((y) => y.id !== c.id); } else g.cards = g.cards.filter((y) => y.id !== c.id); }); };
  const add = (def: CardDef) => { const t = thing(), card = newCard(def.id, freshId('c')); for (const f of def.fields) if (f.kind === 'kind' && !f.none && !card.values[f.key]) card.values[f.key] = d.game.data.things.find((x) => x.id !== t?.id)?.id ?? ''; d.game.edit(`Karte „${def.title}“ hinzufügen`, (g) => { (t ? g.things.find((x) => x.id === t.id)!.cards : g.cards).push(card); }); };
  box.append(button(of === 'thing' ? 'Verhalten hinzufügen …' : 'Regel hinzufügen …', (e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); /* Zweimal „Leben“ kostete je Verlust zwei Leben */ openPicker({ x: r.left, y: r.bottom + 2 }, known.filter((c) => !ONCE.has(c.id) || !cards().some((x) => x.card === c.id)).map((c) => ({ value: c.id, label: c.title, note: c.hint, icon: c.icon })), (id) => add(known.find((c) => c.id === id)!), { placeholder: 'Suchen …' }); }, { icon: 'plus', primary: !cards().length })); return box;
}
/** Der Ablauf einer Blaupause in Worten, Zeile für Zeile */
export function sentences(s: Script, shop: Desk['shop']): HTMLElement[] {
  const title = (type: string) => shop?.nodes.get(type)?.title ?? type, say = (id: string): string => { const n = s.nodes.find((x) => x.id === id)!, v = Object.entries(n.values ?? {}).filter(([, x]) => x !== '' && x !== false).map(([, x]) => (x === true ? 'ja' : String(x))).slice(0, 3).join(', '); return `${title(n.type)}${v ? ` (${v})` : ''}`; };
  const flow = new Set(['out', 'in', 'yes', 'no', 'late', 'body', 'on', 'off', 'none', 'more', 'gone']), lines: HTMLElement[] = [], walk = (id: string, depth: number, seen: Set<string>) => { if (seen.has(id) || depth > 9) return; seen.add(id); lines.push(h('li', { style: `padding-left:${depth * 14}px` }, depth ? '→ ' : 'Wenn ', depth ? say(id) : h('b', say(id)))); for (const w of s.wires.filter((x) => x.a === id && flow.has(x.ap) && (x.bp === 'in' || x.bp === 'reset'))) walk(w.b, depth + 1, seen); };
  for (const n of s.nodes) if (!s.wires.some((w) => w.b === n.id) && s.wires.some((w) => w.a === n.id && w.bp === 'in')) walk(n.id, 0, new Set()); return [h('ul', ...lines)];
}
