import type { Cond, Effect } from '../../../pack/shape/kit/story';
import { PANELS, PLACES } from '../../../pack/shape/kit/story';
import { type Control, hint, numberInput, selectInput } from '../../ui/controls';
import { button, clear, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { type PickItem, openPicker, pickInput } from '../../ui/picker';
import { whenFree } from '../../ui/press';
import type { Desk, Fresh, List, Tab } from './desk';

/** Bedienteile der Reiter von „Geschichte und Gebiete“: Formulare, Bedingungen, Wirkungen, Orte, Listen. Jede Eingabe ist genau ein Schritt im Verlauf (`Section.edit`). */
export interface Piece { el: HTMLElement; refresh(): void }
export type Options = readonly (readonly [value: string, label: string])[];
interface Base { label: string; hint?: string; key?: string; /** weicht vom Spiel ab: Knopf zurück */ reset?: { on(): boolean; run(): void } }
export type Item = Base & (
  | { t: 'text'; get(): string; set(v: string): void; max?: number; lines?: number; ph?: string; must?: boolean }
  | { t: 'num'; get(): number; set(v: number): void; min: number; max: number; step?: number; unit?: string }
  | { t: 'yes'; get(): boolean; set(v: boolean): void } | { t: 'pick'; items: List | (() => PickItem[]); get(): string; set(v: string): void; empty?: string; /** „Neu …“ in der Auswahl und ein Pfeil zum Öffnen */ fresh?: Fresh }
  | { t: 'sel'; options: Options; get(): string; set(v: string): void } | { t: 'el'; piece: Piece; tall?: boolean });

let nr = 0;
/** Formular aus Zeilen „Beschriftung – Feld“ */
export function form(desk: Desk, items: readonly (Item | null | false)[], name = ''): Piece {
  const parts: Piece[] = [], el = h('div.wg-form'); for (const it of items) { if (!it) continue; const key = `${name}/${it.key ?? it.label}`, p = row(desk, it, key); parts.push(p); el.append(p.el); } return { el, refresh: () => { for (const p of parts) p.refresh(); } };
}
function row(desk: Desk, it: Item, key: string): Piece {
  let c: Control, tall = false; const label = h('span.ed-lab', { title: it.hint ?? it.label }, it.label);
  switch (it.t) {
    case 'text': { const i = h<HTMLInputElement>(it.lines ? 'textarea.ed-in' : 'input.ed-in', { ...(it.lines ? { rows: it.lines } : { type: 'text' }), maxlength: it.max === undefined ? undefined : String(it.max), placeholder: it.ph, 'aria-label': it.label, 'data-f': key }), show = () => { if (document.activeElement !== i || i.dataset.dirty === undefined) i.value = it.get(); }; i.addEventListener('input', () => { i.dataset.dirty = ''; }); i.addEventListener('change', () => { delete i.dataset.dirty; if (it.must && !i.value.trim()) { hint(i, 'Das darf nicht leer sein.'); show(); return; } it.set(i.value.trim()); }); show(); c = { el: i, refresh: show }; tall = !!it.lines; break; }
    case 'num': { const n = numberInput({ get: it.get, set: (v, p) => { if (p === 'end') it.set(v); }, min: it.min, max: it.max, step: it.step ?? 1, unit: it.unit, label: it.label }); n.el.querySelector('input')!.dataset.f = key; c = n; break; }
    case 'yes': { const b = h<HTMLInputElement>('input', { type: 'checkbox', 'aria-label': it.label, 'data-f': key }), show = () => { b.checked = it.get(); }; b.addEventListener('change', () => it.set(b.checked)); show(); c = { el: b, refresh: show }; break; }
    case 'pick': c = pick(desk, it.items, it.get, it.set, it.label, key, it.empty, it.fresh); if (it.fresh) c = opening(desk, c, it.fresh, it.get); break;
    case 'sel': c = select(it.options, it.get, it.set, it.label, key); break;
    case 'el': c = it.piece; tall = it.tall !== false; break;
  }
  const el = h('div.ed-field', { class: tall ? 'tall' : '', 'data-key': it.label }, label, c.el), r = it.reset, mark = () => { if (r) el.classList.toggle('mod', r.on()); }; if (r) el.append(iconButton('undo', `${it.label}: zurück zum Wert des Spiels`, () => r.run(), { cls: 'small back' })); mark(); return { el, refresh: () => { c.refresh(); mark(); } };
}
const FRESH: Record<Fresh, [Tab, string, string]> = { folk: ['people', 'Neuer Bewohner', 'Bewohner'], talks: ['talks', 'Neues Gespräch', 'Gespräch'] };
/** Auswahl mit Pfeil daneben, der das Gewählte in seinem Reiter öffnet */
function opening(desk: Desk, c: Control, what: Fresh, get: () => string): Control { const go = iconButton('right', 'Öffnen und bearbeiten', () => desk.go(FRESH[what][0], get()), { cls: 'small' }), refresh = () => { c.refresh(); go.hidden = !get(); }; refresh(); return { el: h('span.ed-row.wg-open', c.el, go), refresh }; }
export function pick(desk: Desk, items: List | (() => PickItem[]), get: () => string, set: (v: string) => void, label: string, key = `p${nr++}`, empty = 'wähle …', fresh?: Fresh): Control { const l = typeof items === 'string' ? () => desk.items(items) : items, c = pickInput({ items: l, get, set, label, empty, placeholder: `${label} suchen …`, ...(fresh ? { create: { label: FRESH[fresh][1], make: (name: string) => desk.ctx.history.batch(`${FRESH[fresh][2]} „${name}“ anlegen`, () => { const id = desk.quick(fresh, name); set(id); return id; }) } } : {}) }); (c.el.matches('button') ? c.el : c.el.querySelector('button') ?? c.el).dataset.f = key; return c; }
export function select(options: Options, get: () => string, set: (v: string) => void, label: string, key = `s${nr++}`): Control { const c = selectInput(options.map(([value, text]) => ({ value, label: text })), get, set, label); c.el.dataset.f = key; return c; }
export const section = (title: string, ...body: (Node | null | false)[]): HTMLElement => h('section.wg-sec', h('h4', title), ...body.filter((b): b is Node => !!b));
/** Aufklappbar; merkt sich, was offen ist */ const opened = new Set<string>();
export function fold(title: string, note: string, ...body: (Node | null | false)[]): HTMLElement { const d = h<HTMLDetailsElement>('details.wg-fold', h('summary', title, note ? h('small', note) : null), ...body.filter((b): b is Node => !!b)); d.open = opened.has(title); d.addEventListener('toggle', () => { if (d.open) opened.add(title); else opened.delete(title); }); return d; }

/** Baut nur neu, wenn sich der Aufbau ändert; sonst lesen die Felder ihre Werte neu ein. Der Fokus bleibt, wo er war. */
export function alive(host: HTMLElement, sig: () => unknown, build: () => Piece[]): Piece {
  let key = '', parts: Piece[] = [];
  const refresh = () => whenFree(host, () => {
    const now = JSON.stringify(sig()); if (now === key) { for (const p of parts) p.refresh(); return; } key = now; const at = host.contains(document.activeElement) ? (document.activeElement as HTMLElement).closest<HTMLElement>('[data-f]')?.dataset.f : undefined, top = host.scrollTop; parts = build(); clear(host, ...parts.map((p) => p.el)); host.scrollTop = top;
    if (at) [...host.querySelectorAll<HTMLElement>('[data-f]')].find((e) => e.dataset.f === at)?.focus({ preventScroll: true });
  });
  refresh(); return { el: host, refresh };
}
/** Aufbau eines Inhalts ohne seine Werte: Arten und Längen zählen, Texte und Zahlen nicht */
export const outline = (v: unknown, at = ''): unknown => (Array.isArray(v) ? v.map((x) => outline(x)) : typeof v === 'object' && v !== null ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, outline(x, k)])) : ['k', 'kind', 'id', 'bring', 'place'].includes(at) ? v : typeof v === 'string' ? (v ? 1 : 0) : typeof v);

// ---------------------------------------------------------------- Orte
const PLACE_NAME: Record<(typeof PLACES)[number], string> = { start: 'Am Startplatz', near: 'Bald nach dem Start', mid: 'Auf halbem Weg', far: 'Weit hinten', end: 'Im letzten Raum', boss: 'In der Bossarena', hero: 'Beim Spieler' };
/** Räume der gezeichneten Karte dieses Gebiets */ const roomsOf = (desk: Desk, region: string): string[] => (desk.ready && region ? desk.part.way(region) : []);
export function placeName(desk: Desk, p: string, region = ''): string { if (p in PLACE_NAME) return PLACE_NAME[p as 'start']; const [k, v = ''] = p.split(/:(.*)/s); return k === 'room' ? roomsOf(desk, region)[Number(v) - 1] || `Im ${v}. Raum des Wegs` : k === 'npc' ? `Bei ${desk.nameOf('folk', v)}` : k === 'made' ? `Objekt „${madeName(desk, v)}“` : k === 'at' ? `Stelle ${v.replace(',', ' | ')}` : p; }
const madeOf = (desk: Desk): { id: string; name: string; scene: string }[] => Object.entries(desk.ctx.project.raw<{ scenes?: Record<string, { made?: Record<string, { name?: string; kind: string }>; about?: Record<string, { name?: string }> }> }>('scene').scenes ?? {}).flatMap(([scene, e]) => Object.entries(e.made ?? {}).map(([id, m]) => ({ id, scene, name: e.about?.[`made:${id}`]?.name ?? m.name ?? m.kind })));
const madeName = (desk: Desk, id: string) => madeOf(desk).find((m) => m.id === id)?.name ?? id;
const roomItems = (desk: Desk, region: string): PickItem[] => { const l = roomsOf(desk, region), many = new Map<string, number>(); return l.length ? l.map((name, i) => { const n = (many.get(name) ?? 0) + 1; many.set(name, n); return { value: `room:${i + 1}`, label: !name ? `${i + 1}. Raum des Wegs` : n > 1 ? `${name} (${n})` : name, words: 'raum', group: 'Räume dieser Karte' }; }) : Array.from({ length: 12 }, (_, i) => ({ value: `room:${i + 1}`, label: `Im ${i + 1}. Raum des Wegs`, group: 'Räume' })); };
const placeItems = (desk: Desk, now: string, region: string): PickItem[] => [...PLACES.map((value) => ({ value, label: PLACE_NAME[value], group: 'Auf jeder Karte' })), ...roomItems(desk, region), ...desk.items('folk').map((n) => ({ value: `npc:${n.value}`, label: `Bei ${n.label}`, group: 'Bei jemandem' })), ...madeOf(desk).map((m) => ({ value: `made:${m.id}`, label: `Objekt „${m.name}“`, note: m.scene, group: 'Aus dem Szenen-Editor' })), ...(now.startsWith('at:') ? [{ value: now, label: placeName(desk, now), group: 'Feste Stelle' }] : [])];
export function placeInput(desk: Desk, get: () => string, set: (v: string) => void, label = 'Ort', key?: string, region: () => string = () => ''): Piece {
  const c = pick(desk, () => placeItems(desk, get(), region()), get, set, label, key), here = iconButton('pin', 'Die Stelle nehmen, an der der Held gerade steht', () => desk.try(() => { const p = desk.ctx.game.needWorld().players[0]; if (!p) throw new Error('Gerade ist kein Held in der Welt.'); set(`at:${Math.round(p.x * 10) / 10},${Math.round(p.z * 10) / 10}`); }), { cls: 'small' });
  return { el: h('span.ed-row.wg-open', c.el, here), refresh: c.refresh };
}

// ---------------------------------------------------------------- Bedingungen und Wirkungen
type Part = { key: string; label: string } & ({ t: 'pick'; items: List } | { t: 'num'; min: number; max: number; step?: number; unit?: string } | { t: 'text'; ph?: string } | { t: 'sel'; options: Options } | { t: 'place' } | { t: 'step' } | { t: 'made' });
interface Kind { label: string; note: string; parts: Part[]; make: () => object; /** auch verneint */ not?: true }
const flagPart: Part = { key: 'flag', label: 'Merker', t: 'text', ph: 'x_name' };
export const CONDS: Record<Cond['k'], Kind> = {
  level: { label: 'Level mindestens', note: 'Der Held hat dieses Level erreicht', parts: [{ key: 'min', label: 'Level', t: 'num', min: 1, max: 60 }], make: () => ({ k: 'level', min: 5 }) },
  quest: { label: 'Auftrag geschafft', note: 'Ein bestimmter Auftrag ist erledigt', parts: [{ key: 'quest', label: 'Auftrag', t: 'pick', items: 'quests' }], make: () => ({ k: 'quest', quest: '' }), not: true },
  boss: { label: 'Boss besiegt', note: 'Dieser Boss ist schon einmal gefallen', parts: [{ key: 'boss', label: 'Boss', t: 'pick', items: 'bosses' }], make: () => ({ k: 'boss', boss: 'hollow_stag' }), not: true },
  region: { label: 'Eigenes Gebiet geschafft', note: 'Sein Boss ist besiegt oder sein letzter Raum erreicht', parts: [{ key: 'region', label: 'Gebiet', t: 'pick', items: 'ownLands' }], make: () => ({ k: 'region', region: '' }), not: true },
  flag: { label: 'Merker gesetzt', note: 'Eine Antwort oder Wirkung hat sich das gemerkt; auch gelesene Gespräche sind Merker', parts: [flagPart], make: () => ({ k: 'flag', flag: 'x_merker' }), not: true },
  class: { label: 'Klasse', note: 'Nur für eine Klasse', parts: [{ key: 'cls', label: 'Klasse', t: 'pick', items: 'classes' }], make: () => ({ k: 'class', cls: 'guardian' }), not: true },
  party: { label: 'Spieler mindestens', note: 'So viele spielen gerade zusammen', parts: [{ key: 'min', label: 'Spieler', t: 'num', min: 1, max: 4 }], make: () => ({ k: 'party', min: 2 }) },
  grade: { label: 'Schwierigkeit mindestens', note: '', parts: [{ key: 'min', label: 'Grad', t: 'sel', options: [['0', 'Wanderer'], ['1', 'Veteran'], ['2', 'Albtraum'], ['3', 'Eclipse']] }], make: () => ({ k: 'grade', min: 1 }) },
  has: { label: 'Hat genug dabei', note: 'Gold, Rohstoffe oder Tränke, die der Held gerade bei sich hat', parts: [{ key: 'n', label: 'Menge', t: 'num', min: 1, max: 1e6 }, { key: 'what', label: 'Was', t: 'pick', items: 'goods' }], make: () => ({ k: 'has', what: 'gold', n: 100 }) },
  step: { label: 'Schritt erledigt', note: 'Ein Schritt des laufenden Auftrags', parts: [{ key: 'step', label: 'Schritt', t: 'step' }], make: () => ({ k: 'step', step: '' }), not: true },
};
export const EFFECTS: Record<Effect['k'], Kind> = {
  give: { label: 'Etwas geben', note: 'Gold, Rohstoffe, Tränke oder Erfahrung', parts: [{ key: 'n', label: 'Menge', t: 'num', min: 1, max: 100_000 }, { key: 'what', label: 'Was', t: 'pick', items: 'goods' }], make: () => ({ k: 'give', what: 'gold', n: 100 }) },
  item: { label: 'Gegenstand geben', note: 'Ein bestimmter oder einer, der zum Helden passt', parts: [{ key: 'rarity', label: 'Seltenheit', t: 'pick', items: 'rarities' }, { key: 'base', label: 'Gegenstand', t: 'pick', items: 'bases' }], make: () => ({ k: 'item', rarity: 'rare' }) },
  toast: { label: 'Meldung zeigen', note: 'Ein kurzer Satz am Bildrand', parts: [{ key: 'text', label: 'Text', t: 'text', ph: 'Was steht da?' }, { key: 'tone', label: 'Ton', t: 'sel', options: [['info', 'Hinweis'], ['good', 'Gut'], ['bad', 'Schlecht'], ['epic', 'Groß']] }], make: () => ({ k: 'toast', text: 'Etwas hat sich verändert.', tone: 'info' }) },
  flag: { label: 'Merker setzen', note: 'Bleibt im Spielstand; Bedingungen können danach fragen', parts: [flagPart], make: () => ({ k: 'flag', flag: 'x_merker' }) },
  talk: { label: 'Gespräch beginnen', note: '', parts: [{ key: 'talk', label: 'Gespräch', t: 'pick', items: 'talks' }], make: () => ({ k: 'talk', talk: '' }) },
  shop: { label: 'Laden öffnen', note: '', parts: [{ key: 'shop', label: 'Laden', t: 'pick', items: 'shops' }], make: () => ({ k: 'shop', shop: '' }) },
  film: { label: 'Film zeigen', note: 'Das Spiel ruht so lange', parts: [{ key: 'film', label: 'Film', t: 'pick', items: 'films' }], make: () => ({ k: 'film', film: '' }) },
  look: { label: 'Kamera schwenken', note: 'Zeigt für ein paar Sekunden einen Ort', parts: [{ key: 'place', label: 'Ort', t: 'place' }, { key: 's', label: 'Dauer', t: 'num', min: 0.5, max: 20, step: 0.5, unit: 's' }], make: () => ({ k: 'look', place: 'end', s: 3 }) },
  sound: { label: 'Klang abspielen', note: '', parts: [{ key: 'name', label: 'Klang', t: 'pick', items: 'sounds' }], make: () => ({ k: 'sound', name: 'chest' }) },
  music: { label: 'Musik wechseln', note: '', parts: [{ key: 'name', label: 'Stück', t: 'pick', items: 'music' }], make: () => ({ k: 'music', name: '' }) },
  foes: { label: 'Gegner erscheinen', note: 'Rund um den, der es ausgelöst hat', parts: [{ key: 'n', label: 'Anzahl', t: 'num', min: 1, max: 12 }, { key: 'enemy', label: 'Gegner', t: 'pick', items: 'foes' }, { key: 'elite', label: 'Eigenschaft', t: 'pick', items: 'elites' }], make: () => ({ k: 'foes', enemy: 'lost', n: 3 }) },
  heal: { label: 'Heilen', note: '', parts: [{ key: 'n', label: 'Anteil', t: 'num', min: 1, max: 100, unit: '%' }], make: () => ({ k: 'heal', n: 100 }) },
  boon: { label: 'Segen anbieten', note: 'Jeder wählt einen aus dreien', parts: [], make: () => ({ k: 'boon' }) },
  take: { label: 'Etwas abnehmen', note: 'Höchstens so viel, wie da ist', parts: [{ key: 'n', label: 'Menge', t: 'num', min: 1, max: 100_000 }, { key: 'what', label: 'Was', t: 'pick', items: 'goods' }], make: () => ({ k: 'take', what: 'gold', n: 50 }) },
  gate: { label: 'Tor bewegen', note: 'Tor, Truhe oder Schalter aus dem Szenen-Editor', parts: [{ key: 'ref', label: 'Objekt', t: 'made' }, { key: 'how', label: '', t: 'sel', options: [['open', 'öffnen'], ['close', 'schließen']] }], make: () => ({ k: 'gate', ref: '', how: 'open' }) },
  step: { label: 'Zu einem Schritt springen', note: 'Im laufenden Auftrag', parts: [{ key: 'step', label: 'Schritt', t: 'step' }], make: () => ({ k: 'step', step: '' }) },
  signal: { label: 'Blaupause auslösen', note: 'Startet dort „Eigenes Ereignis“ mit diesem Namen', parts: [{ key: 'name', label: 'Ereignis', t: 'text', ph: 'Name' }], make: () => ({ k: 'signal', name: 'los' }) },
  panel: { label: 'Fenster öffnen', note: 'Nur in der Zuflucht', parts: [{ key: 'panel', label: 'Fenster', t: 'sel', options: PANELS.map((p) => [p, { smithy: 'Schmiede', archive: 'Archiv', sanctuary: 'Heiligtum', market: 'Händler', training: 'Trainingsplatz', portal: 'Portal', board: 'Jagdbrett', harbor: 'Hafen', altar: 'Altar', inventory: 'Gepäck', character: 'Held', map: 'Karte' }[p]] as const) }], make: () => ({ k: 'panel', panel: 'portal' }) },
  end: { label: 'Expedition beenden', note: '', parts: [{ key: 'won', label: '', t: 'sel', options: [['true', 'mit Sieg'], ['false', 'mit Niederlage']] }], make: () => ({ k: 'end', won: true }) },
};
/** Liste von Bedingungen oder Wirkungen, jede in einer Zeile */
export interface RowsOptions { /** Schritte des Auftrags, um den es geht */ steps?(): PickItem[]; key: string; /** Arten, die hier keinen Sinn ergeben */ without?: readonly string[]; empty: string; add: string }
export function rows<T extends Cond | Effect>(desk: Desk, table: Record<string, Kind>, get: () => readonly T[], set: (l: T[]) => void, o: RowsOptions): Piece {
  const host = h('div.wg-rows'), change = (i: number, key: string, v: unknown) => { const l = structuredClone(get()) as Record<string, unknown>[]; if (!l[i]) return; if (v === undefined) delete l[i]![key]; else l[i]![key] = v; set(l as unknown as T[]); };
  const input = (i: number, p: Part): Control => {
    const read = () => { const v = (get()[i] as unknown as Record<string, unknown> | undefined)?.[p.key]; return v === undefined ? '' : String(v); }, key = `${o.key}/${i}/${p.key}`;
    switch (p.t) {
      case 'pick': return pick(desk, p.items, read, (v) => change(i, p.key, v || (['base', 'elite'].includes(p.key) ? undefined : '')), p.label, key); case 'step': return pick(desk, () => [{ value: '', label: 'der nächste' }, ...(o.steps?.() ?? [])], read, (v) => change(i, p.key, v), p.label, key); case 'made': return pick(desk, () => madeOf(desk).map((m) => ({ value: `made:${m.id}`, label: m.name, note: m.scene })), read, (v) => change(i, p.key, v), p.label, key, 'Objekt wählen …');
      case 'num': { const n = numberInput({ get: () => Number(read()) || p.min, set: (v, ph) => { if (ph === 'end') change(i, p.key, v); }, min: p.min, max: p.max, step: p.step ?? 1, unit: p.unit, label: p.label }); n.el.querySelector('input')!.dataset.f = key; n.el.classList.add('wg-n'); return n; }
      case 'text': { const e = h<HTMLInputElement>('input.ed-in', { type: 'text', placeholder: p.ph, 'aria-label': p.label, 'data-f': key }), show = () => { if (document.activeElement !== e) e.value = read(); }; e.addEventListener('change', () => { let v = e.value.trim(); if (p.key === 'flag' && table === EFFECTS && v && !v.startsWith('x_')) v = `x_${v}`; if (p.key === 'flag') v = v.replace(/[^\w.-]/g, '_').slice(0, 60); if (!v) { hint(e, 'Das darf nicht leer sein.'); show(); return; } e.value = v; change(i, p.key, v); }); show(); return { el: e, refresh: show }; }
      case 'sel': return select(p.options, read, (v) => change(i, p.key, p.key === 'won' ? v === 'true' : p.key === 'min' ? Number(v) : v), p.label || 'Wie', key); case 'place': return placeInput(desk, read, (v) => change(i, p.key, v), p.label, key);
    }
  };
  const build = (): Piece[] => {
    const l = get(), out: Piece[] = l.map((x, i) => { const k = table[x.k]!, cs = k.parts.map((p) => input(i, p)), not = k.not ? select([['', 'ja'], ['1', 'nicht']], () => ((get()[i] as { not?: true } | undefined)?.not ? '1' : ''), (v) => change(i, 'not', v ? true : undefined), 'Verneint', `${o.key}/${i}/not`) : null; if (not) not.el.classList.add('wg-not'); return { el: h('div.wg-row', { 'data-k': x.k }, h('b', { title: k.note }, k.label), not?.el ?? null, ...cs.map((c) => c.el), iconButton('close', 'Entfernen', () => set(get().filter((_, j) => j !== i) as T[]), { cls: 'small' })), refresh: () => { not?.refresh(); for (const c of cs) c.refresh(); } }; });
    const add = h<HTMLButtonElement>('button.wg-add', { type: 'button', 'data-f': `${o.key}/add`, onclick: () => { const r = add.getBoundingClientRect(); openPicker({ x: r.left, y: r.bottom + 2 }, Object.entries(table).filter(([k]) => !o.without?.includes(k)).map(([value, k]) => ({ value, label: k.label, note: k.note })), (v) => set([...get(), table[v]!.make() as T]), { placeholder: `${o.add} suchen …` }); } }, icon('plus'), l.length ? o.add : `${o.add}: ${o.empty}`); out.push({ el: add, refresh() {} }); return out;
  };
  return alive(host, () => get().map((x) => x.k), build);
}
export const condRows = (desk: Desk, get: () => readonly Cond[], set: (l: Cond[]) => void, key: string, o: Partial<RowsOptions> = {}): Piece => rows(desk, CONDS, get, set, { key, add: 'Bedingung', empty: 'gilt immer', without: ['step'], ...o });
export const effectRows = (desk: Desk, get: () => readonly Effect[], set: (l: Effect[]) => void, key: string, o: Partial<RowsOptions> = {}): Piece => rows(desk, EFFECTS, get, set, { key, add: 'Wirkung', empty: 'nichts geschieht', without: ['step'], ...o });

// ---------------------------------------------------------------- Liste und Einzelansicht
export interface Entry { id: string; name: string; note?: string; group: string; own?: boolean; changed?: boolean; bad?: string }
export interface Shelf extends Piece { readonly at: string; pick(id: string): void }
/** Linke Spalte: Suche, Gruppen, Neu. Sie merkt sich die Wahl. */
export function shelf(o: { entries(): Entry[]; pick(id: string): void; add?: { label: string; run(): void }; find: string; empty: string }): Shelf {
  const find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: o.find, 'aria-label': o.find }), list = h('div.ed-scroll.wg-list', { role: 'listbox' }), el = h('aside.wg-side', h('div.wg-find', find, o.add ? button(o.add.label, () => o.add!.run(), { icon: 'plus', primary: true }) : null), list); let at = '', key = ''; const shut = new Set<string>();
  const draw = () => {
    const q = find.value.trim().toLowerCase(), all = o.entries(), l = all.filter((e) => !q || `${e.name} ${e.note ?? ''} ${e.group}`.toLowerCase().includes(q)); if (at && !all.some((e) => e.id === at)) at = ''; const now = JSON.stringify([q, l, at, [...shut]]); if (now === key) return; key = now; const by = new Map<string, Entry[]>(); for (const e of l) by.set(e.group, [...(by.get(e.group) ?? []), e]);
    clear(list, ...(l.length ? [...by].map(([g, es]) => { const closed = shut.has(g) && !q; return h('div', h('button.ed-sec', { type: 'button', 'aria-expanded': String(!closed), onclick: () => { if (!shut.delete(g)) shut.add(g); draw(); } }, icon(closed ? 'right' : 'down'), g, h('small', String(es.length))), ...(closed ? [] : es.map((e) => h('button.wg-item', { type: 'button', role: 'option', 'aria-selected': String(e.id === at), 'data-id': e.id, title: e.bad ?? e.note, class: `${e.own ? 'own' : ''} ${e.changed ? 'changed' : ''}`, onclick: () => self.pick(e.id) }, h('span', e.name), e.bad ? icon('warn') : e.changed ? h('i', { title: 'Geändert' }, '●') : null, e.note ? h('small', e.note) : null)))); }) : [h('p.ed-empty', q ? 'Nichts gefunden.' : o.empty)]));
  };
  find.addEventListener('input', draw); const self: Shelf = { el, refresh: draw, get at() { return at; }, pick(id) { at = id; const e = o.entries().find((x) => x.id === id); if (e) shut.delete(e.group); draw(); list.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); o.pick(id); } }; draw(); return self;
}
/** Kopf der Einzelansicht mit den Handlungen */
export const head = (title: string, note: string, ...acts: (HTMLElement | null | false)[]): HTMLElement => h('header.wg-head', h('div', h('h3', title), note ? h('p', note) : null), h('div.wg-acts', ...acts.filter((a): a is HTMLElement => !!a)));
export const faultList = (l: readonly { level: string; text: string; run?: () => void }[]): HTMLElement | null => (l.length ? h('ul.wg-faults', ...l.map((f) => h('li', { class: f.level }, icon(f.level === 'error' ? 'warn' : 'info'), f.run ? h('button', { type: 'button', onclick: f.run }, f.text) : f.text))) : null);
/** Vorlagen als Karten; null = abgebrochen */
export interface Template { id: string; name: string; note: string; icon: string }
export async function chooseTemplate(desk: Desk, title: string, intro: string, l: readonly Template[]): Promise<string | null> { let out: string | null = null; await desk.ctx.dialogs.show(title, (close) => [h('p.ed-dim', intro), h('div.wg-temps', ...l.map((t) => h('button', { type: 'button', 'data-temp': t.id, onclick: () => { out = t.id; close(); } }, icon(t.icon), h('b', t.name), h('small', t.note)))), h('div.ed-row.end', button('Abbrechen', () => close()))], true); return out; }
export { button, clear, h, icon, iconButton };
