import type { Shape } from '../section';

/** Gestaltungsregel: gilt für alles, worauf `sel` passt, und damit auch nach jedem Neuaufbau der Oberfläche */
export interface UiRule { name: string; /** Merkmale des Elements (Klassen, Fenster, Lage), innerhalb von `#ui` */ sel: string; css: Record<string, string>; /** nur auf diesem Gerät, leer = überall */ on?: UiDevice; off?: boolean }
export type UiDevice = 'phone' | 'touch' | 'mouse';
/** Ersatz eines Textes, gefunden über seinen Wortlaut. `{n}` steht für eine Zahl. */
export interface UiText { from: string; to: string; /** nur innerhalb dieser Elemente; leer = überall */ sel: string }
export type PartKind = 'text' | 'image' | 'button' | 'bar' | 'copy';
/** Eigenes Element der Oberfläche */
export interface UiPart { name: string; kind: PartKind; /** Fläche, in der es steht */ into: string; css: Record<string, string>; /** Wortlaut; `{wert}` steht für den angezeigten Wert */ text?: string; image?: string; action?: string; /** Regler: angezeigter Wert */ value?: string; /** Vorlage einer Kopie */ of?: string }
export interface UiImage { name: string; url: string; w: number; h: number }
export interface InterfaceData { /** Farb- und Schriftvariablen */ vars: Record<string, string>; rules: Record<string, UiRule>; texts: Record<string, UiText>; parts: Record<string, UiPart>; images: Record<string, UiImage> }

/** Werte des laufenden Spiels für Balken und Texte */
export const VALUES: Record<string, { label: string; /** hat einen Höchstwert und taugt für Balken */ bar: boolean }> = {
  hp: { label: 'Leben', bar: true }, energy: { label: 'Energie', bar: true }, stamina: { label: 'Ausdauer', bar: true }, ult: { label: 'Ultimative Fähigkeit', bar: true }, shield: { label: 'Schild', bar: true }, xp: { label: 'Erfahrung dieses Levels', bar: true }, bosshp: { label: 'Leben des Bosses', bar: true }, mate: { label: 'Leben des Begleiters', bar: true },
  potions: { label: 'Tränke', bar: false }, level: { label: 'Level', bar: false }, gold: { label: 'Gold', bar: false }, kills: { label: 'Besiegte Gegner', bar: false }, foes: { label: 'Gegner in der Nähe', bar: false }, time: { label: 'Zeit der Reise', bar: false }, name: { label: 'Name des Wanderers', bar: false }, region: { label: 'Gebiet', bar: false }, fps: { label: 'Bilder je Sekunde', bar: false },
};
/** Befehle des Spiels für eigene Knöpfe; alles davon kann ein Spieler auch ohne sie */
export const ACTIONS: Record<string, { label: string; group: string }> = {
  'panel:inventory': { label: 'Gepäck öffnen', group: 'Fenster' }, 'panel:character': { label: 'Charakter öffnen', group: 'Fenster' }, 'panel:map': { label: 'Karte öffnen', group: 'Fenster' }, 'panel:friends': { label: 'Freunde öffnen', group: 'Fenster' }, 'panel:settings': { label: 'Einstellungen öffnen', group: 'Fenster' }, 'panel:guide': { label: 'Wegweiser öffnen', group: 'Fenster' }, 'panel:pause': { label: 'Pausemenü öffnen', group: 'Fenster' }, 'panel:news': { label: 'Neuigkeiten öffnen', group: 'Fenster' },
  zoomIn: { label: 'Kamera näher', group: 'Bild' }, zoomOut: { label: 'Kamera weiter weg', group: 'Bild' }, ping: { label: 'Stelle vor dem Helden markieren', group: 'Spiel' }, hub: { label: 'Zur Zuflucht zurückkehren', group: 'Spiel' }, title: { label: 'Zum Hauptmenü', group: 'Spiel' }, hints: { label: 'Hinweise ein- und ausschalten', group: 'Einstellungen' }, mute: { label: 'Ton ein- und ausschalten', group: 'Einstellungen' }, contrast: { label: 'Hohen Kontrast umschalten', group: 'Einstellungen' },
};

const PROP = /^-?-?[a-z][a-z0-9-]{0,60}$/, VAR = /^--[\w-]{1,60}$/, ID = /^[\w-]{1,60}$/, IMAGE = /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i, IMAGE_MAX = 2_000_000;
/** Werte dürfen die Regel nicht verlassen und nichts aus dem Netz laden. */
export const safeValue = (v: string): boolean => v.length > 0 && v.length <= 400 && !/[{};<>\\]|\/\*|@import|expression\s*\(/i.test(v) && !/(?:url|image-set|image|src)\s*\(/i.test(v);
export const safeSelector = (s: string): boolean => s.length > 0 && s.length <= 600 && !/[{}<;@\\]|\/\*/.test(s) && !topComma(s);
/** Eine Liste gälte nur zum Teil innerhalb der Spieloberfläche. */ const topComma = (s: string) => { let depth = 0, quote = ''; for (const c of s) { if (quote) { if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c; else if (c === '(' || c === '[') depth++; else if (c === ')' || c === ']') depth--; else if (c === ',' && !depth) return true; } return false; };
type Raw = Record<string, unknown>; const fail = (t: string): never => { throw new Error(t); };
const obj = (v: unknown, what: string): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : fail(`${what} ist unlesbar.`)), text = (v: unknown, max = 400): string => (typeof v === 'string' ? v.slice(0, max) : '');
const css = (v: unknown, what: string): Record<string, string> => Object.fromEntries(Object.entries(obj(v ?? {}, what)).map(([k, x]) => (PROP.test(k) && typeof x === 'string' && safeValue(x) ? [k, x] : fail(`${what}: „${k}: ${String(x).slice(0, 60)}“ ist nicht zulässig.`))));
const selector = (v: unknown, what: string): string => (typeof v === 'string' && safeSelector(v) ? v : fail(`${what}: Die Merkmale „${String(v).slice(0, 60)}“ sind nicht zulässig.`));
const each = <T>(v: unknown, what: string, fn: (r: Raw, id: string) => T): Record<string, T> => Object.fromEntries(Object.entries(obj(v ?? {}, what)).map(([k, x]) => (ID.test(k) ? [k, fn(obj(x, what), k)] : fail(`${what}: unzulässige Kennung.`))));

export const shape: Shape<InterfaceData> = {
  id: 'interface', title: 'Spieloberfläche', empty: () => ({ vars: {}, rules: {}, texts: {}, parts: {}, images: {} }),
  check(raw) {
    const r = obj(raw, 'Der Abschnitt Spieloberfläche'), vars = Object.fromEntries(Object.entries(obj(r.vars ?? {}, 'Variablen')).map(([k, v]) => (VAR.test(k) && typeof v === 'string' && safeValue(v) ? [k, v] : fail(`Variable „${k}“ ist nicht zulässig.`))));
    const rules = each(r.rules, 'Gestaltungsregel', (x): UiRule => ({ name: text(x.name, 120) || 'Regel', sel: selector(x.sel, 'Gestaltungsregel'), css: css(x.css, 'Gestaltungsregel'), ...(x.on === 'phone' || x.on === 'touch' || x.on === 'mouse' ? { on: x.on } : {}), ...(x.off ? { off: true } : {}) })), texts = each(r.texts, 'Text', (x): UiText => ({ from: text(x.from, 2000) || fail('Einem Text fehlt der ursprüngliche Wortlaut.'), to: text(x.to, 2000), sel: x.sel ? selector(x.sel, 'Text') : '' }));
    const images = each(r.images, 'Bild', (x): UiImage => (typeof x.url === 'string' && IMAGE.test(x.url) && x.url.length <= IMAGE_MAX ? { name: text(x.name, 80) || 'Bild', url: x.url, w: Number(x.w) || 1, h: Number(x.h) || 1 } : fail('Ein Bild ist unlesbar oder zu groß.')));
    const parts = each(r.parts, 'Eigenes Element', (x): UiPart => { const kind = x.kind as PartKind; if (!['text', 'image', 'button', 'bar', 'copy'].includes(kind)) fail('Unbekannte Art eines eigenen Elements.'); if (x.action && !Object.hasOwn(ACTIONS, String(x.action))) fail(`Den Befehl „${String(x.action)}“ gibt es nicht.`); if (x.value && !Object.hasOwn(VALUES, String(x.value))) fail(`Den Wert „${String(x.value)}“ gibt es nicht.`);
      return { name: text(x.name, 120) || 'Element', kind, into: selector(x.into, 'Eigenes Element'), css: css(x.css, 'Eigenes Element'), ...(x.text !== undefined ? { text: text(x.text, 2000) } : {}), ...(x.image ? { image: text(x.image, 60) } : {}), ...(x.action ? { action: x.action as string } : {}), ...(x.value ? { value: x.value as string } : {}), ...(x.of ? { of: selector(x.of, 'Kopie') } : kind === 'copy' ? fail('Einer Kopie fehlt die Vorlage.') : {}) }; });
    return { vars, rules, texts, parts, images };
  },
  count: (d) => Object.keys(d.vars).length + Object.keys(d.rules).length + Object.keys(d.texts).length + Object.keys(d.parts).length,
};

/** Innerhalb der Spieloberfläche, auf Wunsch nur auf einem Gerät */
export const within = (sel: string, on?: UiDevice): string => { const root = `#ui${on ? `.${on}` : ''}`; return sel === ':root' || sel === '#ui' ? root : `${root} ${sel}`; };
/** Das ganze Aussehen als ein Stylesheet: Es überdauert jeden Neuaufbau und kostet im Bild nichts. */
export function toCss(d: Readonly<InterfaceData>): string {
  const block = (sel: string, o: Record<string, string>) => { const l = Object.entries(o).filter(([k, v]) => PROP.test(k) && safeValue(v)); return l.length ? `${sel}{${l.map(([k, v]) => `${k}:${v}!important`).join(';')}}` : ''; };
  return [block(':root', d.vars), ...Object.entries(d.parts).map(([id, p]) => block(within(`[data-pack="${id}"]`), p.css)), ...Object.values(d.rules).filter((r) => !r.off && safeSelector(r.sel)).map((r) => block(within(r.sel, r.on), r.css))].filter(Boolean).join('\n');
}

// ---- Texte
/** Macht aus einem Wortlaut eine Vorlage: Zahlen ändern sich im Spiel, darum stehen sie für jede Zahl. */
export const patternOf = (s: string): string => s.trim().replace(/[+\-−]?\d[\d.,:]*\d|\d/g, '{n}');
export interface TextMatcher { (now: string): string | null }
/** So viele Zahlen trägt eine Vorlage höchstens, und so lang ist ein Text, der noch verglichen wird */ const SLOTS = 20, LONGEST = 1000;
const NUMBER = /[+\-−]?\d[\d.,:]*/y;
/**
 * Zahlen an den Stellen der Vorlage, jede so lang wie möglich, oder null. Von Hand statt mit einem regulären Ausdruck: Der probierte bei mehreren Zahlen hintereinander
 * alle Aufteilungen durch, und eine fremde Vorlage hielte damit die Oberfläche an. Hier wird jede vergebliche Stelle nur einmal versucht.
 */
function numbersIn(parts: readonly string[], text: string): string[] | null {
  const failed = new Set<number>(), found: string[] = [];
  const from = (n: number, at: number): boolean => {
    const key = at * parts.length + n; if (failed.has(key)) return false; const next = at + parts[n]!.length;
    if (text.startsWith(parts[n]!, at)) {
      if (n === parts.length - 1) { if (next === text.length) return true; }
      else { NUMBER.lastIndex = next; const long = NUMBER.exec(text)?.[0] ?? '', least = /\d/.exec(long)?.index ?? 0; for (let l = long.length; l > least; l--) if (from(n + 1, next + l)) { found[n] = long.slice(0, l); return true; } }
    }
    failed.add(key); return false;
  }; return from(0, 0) ? found : null;
}
/** Liefert zum Text im Spiel den neuen, oder null, wenn er nicht gemeint ist. Ränder aus Leerzeichen bleiben. */
export function matcher(t: Pick<UiText, 'from' | 'to'>): TextMatcher {
  const parts = t.from.trim().split('{n}'); if (parts.length === 1) return (now) => (now.trim() === t.from.trim() ? now.replace(now.trim(), () => t.to) : null); if (parts.length > SLOTS + 1) return () => null;
  return (now) => { const text = now.trim(); if (text.length > LONGEST) return null; const found = numbersIn(parts, text); if (!found) return null; let i = 0; return now.replace(text, () => t.to.replace(/\{(n|\d)\}/g, (_, k: string) => found[k === 'n' ? i++ : Number(k) - 1] ?? '')); };
}
