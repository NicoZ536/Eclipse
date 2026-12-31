import type { Shape } from '../section';
import { safePicture } from './game';

/**
 * Abschnitt `menus`: Fenster, Anzeigen und ganze Bildschirme aus Bausteinen. Ein Baustein ist eine Fläche (Reihe, Spalte, Raster, freie Lage) oder ein Inhalt. Maße stehen in Einheiten,
 * die mit dem Bildschirm wachsen: 1 = etwa ein Vierzigstel der kurzen Seite. Dieselbe Anordnung passt darum vom quer gehaltenen Telefon bis zum großen Bildschirm.
 */
export const ROLES = { title: ['Titelbild und Hauptmenü', 'Erscheint zuerst'], loading: ['Ladebild', 'Während das Spiel lädt'], hud: ['Anzeige im Spiel', 'Liegt über dem laufenden Spiel'], pause: ['Pause', 'Hält das Spiel an'], settings: ['Einstellungen', 'Lautstärke, Sprache, Bild'], won: ['Gewonnen', 'Nach dem Sieg'], lost: ['Verloren', 'Nach der Niederlage'], window: ['Fenster', 'Öffnet sich durch einen Knopf oder eine Blaupause'] } as const;
export type Role = keyof typeof ROLES;
export const BLOCKS = { box: 'Fläche', text: 'Text', button: 'Knopf', bar: 'Balken', card: 'Karte', list: 'Liste', image: 'Bild', slider: 'Regler', check: 'Schalter', choice: 'Auswahl', space: 'Abstand' } as const;
export type BlockKind = keyof typeof BLOCKS;
export const TRANSITIONS = { none: 'ohne', fade: 'Einblenden', up: 'Von unten', down: 'Von oben', left: 'Von links', right: 'Von rechts', grow: 'Aufgehen', pop: 'Federnd' } as const;
export type Transition = keyof typeof TRANSITIONS;
/** Neun Ecken und Kanten, an denen ein frei liegender Baustein hängt */
export const ANCHORS = { 'top-left': '↖', top: '↑', 'top-right': '↗', left: '←', center: '•', right: '→', 'bottom-left': '↙', bottom: '↓', 'bottom-right': '↘' } as const;
export type Anchor = keyof typeof ANCHORS;
export const TASKS = {
  '': 'nichts (nur Blaupause)', start: 'Spiel beginnen', resume: 'Weiterspielen', again: 'Noch einmal', title: 'Zum Titelbild', open: 'Fenster öffnen …', close: 'Dieses Fenster schließen', pause: 'Pause', level: 'Spielfeld beginnen …', players: 'Zahl der Spieler …', language: 'Sprache wechseln …', full: 'Vollbild', change: 'Wert ändern …',
} as const;
export type Task = keyof typeof TASKS;
/** Werte der Einstellungen für Regler, Schalter und Auswahl */
export const SETTINGS = { volume: 'Lautstärke', music: 'Musik', sfx: 'Geräusche', shake: 'Beben', large: 'Größere Schrift', language: 'Sprache' } as const;
export interface Show { value: string; op: 'ge' | 'le' | 'eq' | 'ne'; than: string }
/** Aussehen und Anordnung; alles darf fehlen */
export interface Style {
  dir?: 'row' | 'column' | 'grid' | 'free'; cols?: number; gap?: number; align?: 'start' | 'center' | 'end' | 'stretch'; justify?: 'start' | 'center' | 'end' | 'between'; wrap?: boolean; pad?: number; /** Einheiten; 0 oder fehlend = so groß wie der Inhalt */ w?: number; h?: number; /** füllt den übrigen Platz */ grow?: boolean;
  anchor?: Anchor; x?: number; y?: number; color?: string; back?: string; /** 0..1 */ veil?: number; border?: string; radius?: number; size?: number; bold?: boolean; font?: 'plain' | 'serif' | 'round' | 'mono'; text?: 'left' | 'center' | 'right'; hide?: boolean;
}
export interface Block { id: string; kind: BlockKind; name: string; style: Style; /** Abweichungen auf dem Telefon quer */ phone?: Style; /** Wortlaut; `{punkte}` steht für einen Wert */ text?: string; /** Wortlaut auf dem Telefon und mit Fingern; fehlt = derselbe */ phoneText?: string; /** Wert für Balken, Regler, Schalter, Auswahl, Liste */ value?: string; /** Balken und Regler: Höchstwert, Zahl oder Name eines Werts */ max?: string; /** Auswahl und Liste: Einträge, je Zeile einer */ items?: string; image?: string; task?: Task; with?: string; tone?: string; show?: Show; kids?: Block[] }
export interface Menu { id: string; name: string; role: Role; /** Farbe über dem Spiel, leer = keine */ back: string; /** 0..1 */ veil: number; picture: string; /** hält das Spiel an */ stops: boolean; in: Transition; out: Transition; /** s */ dur: number; tone: string; /** Nummer der Taste oder leer: öffnet und schließt es */ action: string; root: Block }
export interface MenusData { menus: Menu[]; images: Record<string, { name: string; url: string }> }
export const MENU_LIMITS = { menus: 40, blocks: 300, depth: 12, images: 60, image: 2_000_000, text: 1200 } as const;

type Raw = Record<string, unknown>;
const ID = /^[a-z0-9][\w-]{0,39}$/i, fail = (t: string): never => { throw new Error(t); }, obj = (v: unknown, what: string): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : fail(`${what} ist unlesbar.`));
const id = (v: unknown, what: string): string => (typeof v === 'string' && ID.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v) ? v : fail(`${what} hat keine brauchbare Kennung.`)), text = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');
const one = <K extends string>(v: unknown, of: Record<K, unknown>, or: K): K => (typeof v === 'string' && Object.hasOwn(of, v) ? (v as K) : or), COLOR = /^#[0-9a-f]{6}$/i;
const NUMBERS = { cols: [1, 12], gap: [0, 20], pad: [0, 20], w: [0, 200], h: [0, 200], x: [-100, 100], y: [-100, 100], veil: [0, 1], radius: [0, 40], size: [0.3, 20] } as const, FLAGS = ['wrap', 'grow', 'bold', 'hide'] as const, WORDS = { dir: ['row', 'column', 'grid', 'free'], align: ['start', 'center', 'end', 'stretch'], justify: ['start', 'center', 'end', 'between'], font: ['plain', 'serif', 'round', 'mono'], text: ['left', 'center', 'right'], anchor: Object.keys(ANCHORS) } as const;
export function checkStyle(v: unknown): Style {
  if (v === undefined || v === null) return {}; const r = obj(v, 'Ein Aussehen'), out: Raw = {}; for (const [k, [lo, hi]] of Object.entries(NUMBERS)) { const x = r[k]; if (typeof x === 'number' && Number.isFinite(x)) out[k] = Math.min(hi, Math.max(lo, x)); } for (const k of FLAGS) if (typeof r[k] === 'boolean') out[k] = r[k];
  for (const [k, l] of Object.entries(WORDS)) if ((l as readonly unknown[]).includes(r[k])) out[k] = r[k]; for (const k of ['color', 'back', 'border'] as const) if (typeof r[k] === 'string' && COLOR.test(r[k] as string)) out[k] = r[k]; return out as Style;
}
function checkBlock(v: unknown, seen: Set<string>, depth: number): Block {
  const r = obj(v, 'Ein Baustein'), kind = one(r.kind, BLOCKS, 'box'), key = id(r.id, 'Ein Baustein'); if (seen.has(key)) fail(`Der Baustein „${key}“ kommt in einem Fenster doppelt vor.`); seen.add(key); if (seen.size > MENU_LIMITS.blocks) fail(`Ein Fenster trägt höchstens ${MENU_LIMITS.blocks} Bausteine.`); if (depth > MENU_LIMITS.depth) fail('Die Bausteine sind zu tief verschachtelt.');
  const s = r.show ? obj(r.show, 'Eine Bedingung') : null, put = (k: string, max: number): Raw => (typeof r[k] === 'string' && r[k] ? { [k]: text(r[k], max) } : {});
  return { id: key, kind, name: text(r.name, 60) || BLOCKS[kind], style: checkStyle(r.style), ...(r.phone && Object.keys(checkStyle(r.phone)).length ? { phone: checkStyle(r.phone) } : {}), ...put('text', MENU_LIMITS.text), ...put('phoneText', MENU_LIMITS.text), ...put('value', 40), ...put('max', 40), ...put('items', MENU_LIMITS.text), ...put('with', 60), ...put('tone', 60), ...(r.image ? { image: id(r.image, 'Ein Bild') } : {}), ...(r.task ? { task: one(r.task, TASKS, '') } : {}), ...(s ? { show: { value: text(s.value, 40), op: one<Show['op']>(s.op, { ge: 1, le: 1, eq: 1, ne: 1 }, 'ge'), than: text(s.than, 60) } } : {}), ...(kind === 'box' || kind === 'card' ? { kids: (Array.isArray(r.kids) ? r.kids : []).map((k) => checkBlock(k, seen, depth + 1)) } : {}) };
}
export const shape: Shape<MenusData> = {
  id: 'menus', title: 'Eigene Fenster', empty: () => ({ menus: [], images: {} }),
  check(raw) {
    const r = obj(raw, 'Die Fenster'), l = r.menus ?? [], seen = new Set<string>(); if (!Array.isArray(l) || l.length > MENU_LIMITS.menus) fail(`Höchstens ${MENU_LIMITS.menus} Fenster sind möglich.`); const pics = Object.entries(obj(r.images ?? {}, 'Die Bilder')); if (pics.length > MENU_LIMITS.images) fail(`Höchstens ${MENU_LIMITS.images} Bilder sind möglich.`);
    const images = Object.fromEntries(pics.map(([k, v]) => { const p = obj(v, 'Ein Bild'), url = safePicture(p.url, MENU_LIMITS.image); return [id(k, 'Ein Bild'), url ? { name: text(p.name, 60) || 'Bild', url } : fail('Ein Bild ist unlesbar oder zu groß.')]; }));
    return { menus: (l as unknown[]).map((v): Menu => { const m = obj(v, 'Ein Fenster'), key = id(m.id, 'Ein Fenster'); if (seen.has(key)) fail(`Das Fenster „${key}“ gibt es doppelt.`); seen.add(key); const dur = Number(m.dur), veil = Number(m.veil); return { id: key, name: text(m.name, 60) || 'Fenster', role: one(m.role, ROLES, 'window'), back: typeof m.back === 'string' && COLOR.test(m.back) ? m.back : '', veil: veil >= 0 && veil <= 1 ? veil : 0.6, picture: typeof m.picture === 'string' && Object.hasOwn(images, m.picture) ? m.picture : '', stops: !!m.stops, in: one(m.in, TRANSITIONS, 'fade'), out: one(m.out, TRANSITIONS, 'fade'), dur: dur >= 0 && dur <= 3 ? dur : 0.25, tone: text(m.tone, 60), action: text(m.action, 30), root: checkBlock(m.root, new Set(), 0) }; }), images };
  },
  count: (d) => d.menus.length,
};
/** Alle Bausteine eines Fensters, von außen nach innen */
export function* blocksOf(b: Block, up: Block | null = null): Generator<{ block: Block; up: Block | null }> { yield { block: b, up }; for (const k of b.kids ?? []) yield* blocksOf(k, b); }
/** Bausteine, auf die eine Blaupause mit „Knopf im Fenster“ hören kann: `fenster.knopf` */
export const buttonsOf = (d: Readonly<MenusData>): { id: string; name: string }[] => d.menus.flatMap((m) => [...blocksOf(m.root)].filter(({ block: b }) => b.kind === 'button' || b.kind === 'card' || b.kind === 'choice').map(({ block: b }) => ({ id: `${m.id}.${b.id}`, name: `${m.name}: ${b.text?.slice(0, 40) || b.name}` })));

// ---------------------------------------------------------------- Vorlagen
let n = 0; const uid = () => `b${(++n).toString(36)}`;
export const block = (kind: BlockKind, more: Partial<Block> = {}): Block => ({ id: uid(), kind, name: BLOCKS[kind], style: {}, ...(kind === 'box' || kind === 'card' ? { kids: [] } : {}), ...more });
const label = (t: string, size = 1, style: Style = {}): Block => block('text', { text: t, style: { size, ...style } }), press = (t: string, task: Task, more: Partial<Block> = {}): Block => block('button', { text: t, task, tone: 'click', style: { w: 14 }, ...more });
const page = (kids: Block[], style: Style = {}): Block => block('box', { name: 'Seite', style: { dir: 'column', align: 'center', justify: 'center', gap: 1, pad: 2, ...style }, kids });
const menu = (id: string, name: string, role: Role, root: Block, more: Partial<Menu> = {}): Menu => ({ id, name, role, back: '', veil: 0.6, picture: '', stops: role === 'pause' || role === 'settings', in: 'fade', out: 'fade', dur: 0.25, tone: '', action: role === 'pause' ? 'pause' : '', root, ...more });
const TOGETHER: Record<number, string> = { 2: 'Zu zweit spielen', 3: 'Zu dritt spielen', 4: 'Zu viert spielen' };
/** Knöpfe des Titelbilds für zwei bis `most` Personen */
export const playerButtons = (most: number): Block[] => Object.entries(TOGETHER).filter(([k]) => Number(k) <= most).map(([k, t]) => press(t, 'players', { name: t, with: k, /* Mit Fingern kann nur eine Person steuern */ phone: { hide: true } }));
/** Überschrift des Sieg-Fensters: nennt bei mehreren die Person, sonst „Gewonnen!“ */
export const winLines = (players: number): Block[] => (players < 2 ? [label('Gewonnen!', 3, { bold: true })] : [{ ...label('Gewonnen!', 3, { bold: true }), show: { value: 'sieger', op: 'eq', than: '' } }, winnerLine()]);
export const winnerLine = (): Block => ({ ...label('{sieger} gewinnt!', 3, { bold: true, text: 'center' }), name: 'Wer gewinnt', show: { value: 'sieger', op: 'ne', than: '' } });
/** Vollständiger Satz Bildschirme für ein neues Spiel. `hud` sind die Anzeigen im Spiel, `help` erklärt die Steuerung in einem Satz. */
export function startMenus(name: string, help: string, hud: Block[], o: { players?: number; best?: string; back?: string; /** Steuerung auf dem Telefon */ phone?: string } = {}): Menu[] {
  const best = o.best ? [label(`Bestwert: {${o.best}}`, 1)] : [];
  return [
    menu('titel', 'Titelbild', 'title', page([label(name, 3.4, { bold: true }), { ...label(help, 1, { text: 'center', w: 46 }), name: 'Hilfe', ...(o.phone ? { phoneText: o.phone } : {}) }, press('Spielen', 'start'), ...playerButtons(o.players ?? 1), press('Einstellungen', 'open', { with: 'einstellungen' }), ...best]), { back: o.back ?? '#1c2230', veil: 1 }),
    menu('laden', 'Ladebild', 'loading', page([label(name, 2.4, { bold: true }), block('bar', { value: 'laden', max: '100', style: { w: 22, h: 0.8 } })]), { back: o.back ?? '#1c2230', veil: 1 }),
    menu('anzeige', 'Anzeige', 'hud', block('box', { name: 'Seite', style: { dir: 'free' }, kids: hud }), { in: 'none', out: 'none' }),
    menu('pause', 'Pause', 'pause', page([block('box', { name: 'Tafel', style: { dir: 'column', align: 'center', gap: 0.8, pad: 2, radius: 1 }, kids: [label('Pause', 2, { bold: true }), press('Weiter', 'resume'), press('Noch einmal', 'again'), press('Einstellungen', 'open', { with: 'einstellungen' }), press('Zum Titelbild', 'title')] })])),
    menu('einstellungen', 'Einstellungen', 'settings', page([block('box', { name: 'Tafel', style: { dir: 'column', align: 'stretch', gap: 0.8, pad: 2, radius: 1, w: 26 }, kids: [label('Einstellungen', 1.8, { bold: true, text: 'center' }), block('slider', { text: 'Lautstärke', value: 'volume' }), block('slider', { text: 'Musik', value: 'music' }), block('check', { text: 'Beben', value: 'shake' }), block('check', { text: 'Größere Schrift', value: 'large' }), block('choice', { text: 'Sprache', value: 'language' }), press('Fertig', 'close', { style: { w: 0 } })] })])),
    menu('gewonnen', 'Gewonnen', 'won', page([...winLines(o.players ?? 1), label('{ende}', 1.2), ...best, press('Noch einmal', 'again'), press('Zum Titelbild', 'title')]), { in: 'pop', tone: 'win' }),
    menu('verloren', 'Verloren', 'lost', page([label('Verloren', 3, { bold: true }), label('{ende}', 1.2), press('Noch einmal', 'again'), press('Zum Titelbild', 'title')]), { tone: 'lose' }),
  ];
}
/** Felder der Anzeige, je Person eines: Name, dazu was gezählt wird, in ihrer Farbe. `id` macht sie wiederauffindbar. */
export const personId = (p: number): string => `person${p + 1}`;
export function personCounter(p: number, color: string, show: { points: boolean; lives: boolean }): Block {
  const n = p + 1, anchor = (['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const)[p]!, parts = [...(show.points || !show.lives ? [`Punkte {punkte${n}}`] : []), ...(show.lives ? [`Leben {leben${n}}`] : [])];
  return { ...counter(`{name${n}}: ${parts.join(' · ')}`, anchor), id: personId(p), name: `Person ${n}`, style: { anchor, x: anchor.includes('left') ? 1 : -1, y: anchor.startsWith('bottom') ? -3 : 1, size: 1.2, bold: true, color: '#f4f1e8', back: color, veil: 0.7, pad: 0.4, radius: 0.5 }, show: { value: 'spieler', op: 'ge', than: String(Math.max(2, n)) } };
}
/** Zähler für alle gemeinsam: nur, wenn einer allein spielt */ export const ALONE: Show = { value: 'spieler', op: 'le', than: '1' };
export const counter = (text: string, anchor: Anchor, more: Partial<Block> = {}): Block => block('text', { name: text.replace(/\s*\{.*/, '') || 'Zähler', text, style: { anchor, x: anchor.includes('left') ? 1 : anchor.includes('right') ? -1 : 0, y: anchor.startsWith('bottom') ? -1 : 1, size: 1.3, bold: true }, ...more });
export const lifeBar = (anchor: Anchor = 'bottom-left'): Block => block('bar', { name: 'Lebensbalken', value: 'hp', max: 'maxhp', text: '{hp}', style: { anchor, x: anchor.includes('left') ? 1 : 0, y: anchor.startsWith('bottom') ? -1 : 1, w: 16, h: 1.3, color: '#c0483a' } });
/** Fertige Teile für den Baukasten */
export const PARTS: Record<string, { label: string; hint: string; icon: string; make(): Block }> = {
  text: { label: 'Text', hint: 'Wortlaut, auch mit Werten wie {punkte}', icon: 'edit', make: () => label('Neuer Text') }, button: { label: 'Knopf', hint: 'Löst eine Aufgabe oder eine Blaupause aus', icon: 'trigger', make: () => press('Knopf', '') }, bar: { label: 'Balken', hint: 'Zeigt einen Wert mit Höchstwert', icon: 'profiler', make: () => block('bar', { value: 'punkte', max: '10', text: '{punkte}', style: { w: 12, h: 1.2 } }) },
  image: { label: 'Bild', hint: 'Eigenes Bild', icon: 'effect', make: () => block('image', { style: { w: 8, h: 8 } }) }, column: { label: 'Spalte', hint: 'Ordnet Bausteine untereinander', icon: 'layout', make: () => block('box', { name: 'Spalte', style: { dir: 'column', gap: 0.6, pad: 0.6, align: 'center' } }) }, row: { label: 'Reihe', hint: 'Ordnet Bausteine nebeneinander und bricht um, wenn der Platz fehlt', icon: 'layout', make: () => block('box', { name: 'Reihe', style: { dir: 'row', gap: 0.6, pad: 0.6, align: 'center', wrap: true } }) }, grid: { label: 'Raster', hint: 'Gleich breite Spalten', icon: 'grid', make: () => block('box', { name: 'Raster', style: { dir: 'grid', cols: 3, gap: 0.6, pad: 0.6 } }) },
  panel: { label: 'Tafel', hint: 'Fläche mit Rahmen, Überschrift und Text', icon: 'ui', make: () => block('box', { name: 'Tafel', style: { dir: 'column', gap: 0.8, pad: 1.4, align: 'center', radius: 1, back: '#2a3246' }, kids: [label('Überschrift', 1.6, { bold: true }), label('Hier steht dein Text.')] }) }, card: { label: 'Karte', hint: 'Zum Antippen, mit Bild und Text, etwa für eine Auswahl', icon: 'assets', make: () => block('card', { style: { dir: 'column', gap: 0.5, pad: 1, align: 'center', radius: 0.8, w: 10 }, kids: [label('Karte', 1.2, { bold: true }), label('Beschreibung', 0.9, { text: 'center' })] }) },
  list: { label: 'Liste', hint: 'Zeilen aus festem Text und Werten', icon: 'console', make: () => block('list', { items: 'Punkte: {punkte}\nLeben: {leben}\nRunde: {runde}', style: { gap: 0.3 } }) }, dialog: { label: 'Rückfrage', hint: 'Frage mit zwei Knöpfen', icon: 'info', make: () => block('box', { name: 'Rückfrage', style: { dir: 'column', gap: 1, pad: 1.6, align: 'center', radius: 1, back: '#2a3246' }, kids: [label('Wirklich aufhören?', 1.3, { bold: true }), block('box', { name: 'Antworten', style: { dir: 'row', gap: 0.8 }, kids: [press('Ja', 'title', { style: { w: 8 } }), press('Nein', 'close', { style: { w: 8 } })] })] }) },
  slider: { label: 'Regler', hint: 'Ändert eine Einstellung oder einen eigenen Wert', icon: 'settings', make: () => block('slider', { text: 'Lautstärke', value: 'volume', style: { w: 18 } }) }, check: { label: 'Schalter', hint: 'An oder aus', icon: 'check', make: () => block('check', { text: 'Beben', value: 'shake' }) }, choice: { label: 'Auswahl', hint: 'Eine von mehreren Antworten', icon: 'down', make: () => block('choice', { text: 'Sprache', value: 'language' }) }, space: { label: 'Abstand', hint: 'Leerer Platz, schiebt Nachbarn auseinander', icon: 'minus', make: () => block('space', { style: { h: 1 } }) },
};
export const freshMenu = (id: string, name: string): Menu => menu(id, name, 'window', page([block('box', { name: 'Tafel', style: { dir: 'column', align: 'center', gap: 0.8, pad: 2, radius: 1 }, kids: [label(name, 1.6, { bold: true }), press('Schließen', 'close')] })]), { stops: true, in: 'pop' });
/** Neue Kennungen für eine Kopie */
export const cloneBlock = (b: Block): Block => ({ ...structuredClone(b), id: uid(), ...(b.kids ? { kids: b.kids.map(cloneBlock) } : {}) });
/** Kennung, die in diesem Fenster noch frei ist: Die laufende Nummer beginnt nach jedem Laden von vorn */
export function settle(root: Block, b: Block): Block { const used = new Set([...blocksOf(root)].map((x) => x.block.id)); for (const { block: x } of blocksOf(b)) { while (used.has(x.id)) x.id = uid(); used.add(x.id); } return b; }
