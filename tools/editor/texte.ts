/**
 * Verzeichnis aller Texte des Spiels für das Fenster „Texte und Sprachen“: jede Zeichenkette im Quelltext, die ein Spieler zu sehen bekommt, mit Fundstelle. Es entsteht beim Bau des Editors
 * (`virtual:editor-texte`) und kommt nie ins Spiel. Zahlen und eingesetzte Werte stehen als `{1}`, `{2}` …; Texte der Andenken bleiben draußen.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { type Plugin, parseSync } from 'vite';
import { isPrivateText, templateOf } from '../../src/pack/shape/texts';

export interface TextLine { /** Wortlaut mit Platzhaltern */ t: string; /** Bereich */ g: string; /** erste Fundstelle */ f: string; l: number; /** weitere Fundstellen */ n?: number }
export const TEXTS_ID = 'virtual:editor-texte';
const AREAS: readonly (readonly [RegExp, string])[] = [[/^src\/data\/(items|legend|specials|affixes)/, 'Gegenstände'], [/^src\/data\/(abilities|talents|classes|synerg|boons|effects|statuses)/, 'Klassen und Fähigkeiten'], [/^src\/data\/(enemies|bosses|midbosses|elites)/, 'Gegner und Bosse'], [/^src\/data\/(quests|hunts|goals|events|chain|climb)/, 'Aufträge'], [/^src\/data\/(story|npcs|lore|prolog|chapters|doors|regions|stages|harbor|sanctuary)/, 'Geschichte und Gebiete'], [/^src\/data\/patchnotes/, 'Neuigkeiten'], [/^src\/data\//, 'Übrige Daten'], [/^src\/film\//, 'Filme'], [/^src\/ui\/panels\//, 'Menüs'], [/^src\/ui\/screens\//, 'Titel und Auswahl'], [/^src\/ui\/hud\//, 'Anzeige im Spiel'], [/^src\/ui\//, 'Übrige Oberfläche'], [/^src\/(sim|meta)\//, 'Meldungen im Spiel'], [/^src\/(app|net|input|social)\//, 'Konto und Verbindung']];
/** Quelltexte ohne Text für Spieler, dazu die der Andenken */ const SKIP = /(^|\/)(dev|icons|cursor|fonts|styles|art)\/|keepsake|cats?\.ts$|h_kater|reading\.ts$|outlines|colliders|tints|\.d\.ts$|worker/;
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.ts') ? [join(d, e.name)] : []));
const NUL = '\u0000';
/** Sieht das nach Sprache aus und nicht nach Kennung, Farbe, Auswahl oder Zeichnung? */
export function isSpoken(s: string): boolean {
  const t = s.replaceAll(NUL, ' ').trim(); if (t.length < 2 || t.length > 3000 || !/\p{L}{2}/u.test(t)) return false; if (/^[a-z0-9_.:/#@[\]*>+~=()-]+$/.test(t) || /^[A-Z0-9_]+$/.test(t) && t.length > 5) return false;
  if (/[{};]\s*[a-z-]+\s*:|^[.#][\w-]+|=>|\bfunction\b|\bvar\(|\bcalc\(|rgba?\(|\bgl_|vec[234]|#include|\bpx\b|^M\d|translate\(|data:|https?:|\.(png|webp|mp3|ts|css|js)\b/.test(t)) return false; if (/[<>]|="|^(GET|POST|PUT|DELETE) |#[0-9a-f]{3}/.test(t)) return false; if (/^[a-z]+[A-Z]\w*$/.test(t) || /^[A-Z][a-z]+[A-Z]\w*$/.test(t)) return false;
  return /\s/.test(t) ? /\p{L}{2,}\s+\S|\S\s+\p{L}{2,}/u.test(t) && !/^[a-z-]+( [a-z-]+)*$/.test(t) || /[äöüß]/.test(t) || /^(der|die|das|ein|eine|noch|zu|mit|von|für|bei|im|in|und|oder|kein|keine|nur|bis|ab|je)\b/.test(t) : /^\p{Lu}[\p{Ll}äöüß-]+[.!?…:]?$/u.test(t) || /[äöüß]/.test(t);
}
/** Ein Stück HTML zeigt nur, was zwischen den Marken steht */ const pieces = (s: string): string[] => (/<\/?[a-z][^>]*>/i.test(s) ? s.split(/<[^>]*>/) : [s]).flatMap((p) => p.split('\n')).map((p) => p.trim()).filter(Boolean);

interface Node { type: string; start: number; [k: string]: unknown }
export function linesOf(code: string, file: string): { text: string; line: number }[] {
  const out: { text: string; line: number }[] = [], { program } = parseSync(file, code), starts = [0]; for (let i = code.indexOf('\n'); i >= 0; i = code.indexOf('\n', i + 1)) starts.push(i + 1); const lineOf = (at: number) => { let a = 0, b = starts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (starts[m]! <= at) a = m; else b = m - 1; } return a + 1; };
  const take = (s: string, at: number) => { for (const p of pieces(s)) if (isSpoken(p)) out.push({ text: p, line: lineOf(at) }); };
  const visit = (n: unknown, parent: Node | null, key: string): void => {
    if (Array.isArray(n)) { for (const x of n) visit(x, parent, key); return; } if (!n || typeof n !== 'object' || typeof (n as Node).type !== 'string') return; const o = n as Node;
    if (o.type.startsWith('TS') && !['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion', 'TSInstantiationExpression'].includes(o.type)) return; if (o.type.startsWith('Import') || o.type === 'ExportAllDeclaration') return;
    if (o.type === 'Literal') { if (typeof o.value === 'string' && !(parent?.type === 'Property' && key === 'key') && !(parent?.type === 'BinaryExpression' && /^[=!]==?$/.test(String(parent.operator)))) take(o.value.replace(/\{(\d+|[a-z]\w{0,11})\}/g, NUL), o.start); return; }
    if (o.type === 'TemplateLiteral') { const q = o.quasis as { value: { cooked: string } }[]; take(q.map((x) => x.value.cooked.replace(/\{(\d+|[a-z]\w{0,11})\}/g, NUL)).join(NUL), o.start); for (const e of o.expressions as Node[]) visit(e, o, 'expressions'); return; } if (o.type === 'TaggedTemplateExpression') return;
    if (o.type === 'CallExpression') { const c = o.callee as Node, name = String((c.type === 'MemberExpression' ? (c.property as Node).name : c.name) ?? ''); if (['querySelector', 'querySelectorAll', 'closest', 'matches', 'getItem', 'setItem', 'removeItem', 'addEventListener', 'error', 'warn', 'log'].includes(name) && (c.type !== 'MemberExpression' || name.length > 5 || (c.object as Node).name === 'console')) return; }
    for (const [k, v] of Object.entries(o)) if (k !== 'type' && k !== 'typeAnnotation' && k !== 'typeArguments' && k !== 'typeParameters' && k !== 'returnType' && v && typeof v === 'object') visit(v, o, k);
  };
  visit(program, null, ''); return out;
}
export function buildTexts(root: string): TextLine[] {
  const all = new Map<string, TextLine>(); for (const f of walk(join(root, 'src')).sort()) {
    const p = relative(root, f).split(sep).join('/'), g = AREAS.find(([re]) => re.test(p))?.[1]; if (!g || SKIP.test(p)) continue;
    for (const { text, line } of linesOf(readFileSync(f, 'utf8'), p)) { if (isPrivateText(text)) continue; let i = 0; const t = templateOf(text.replaceAll(NUL, '\u0001')).replace(/\{\d+\}|\u0001/g, () => `{${++i}}`); if (i > 9 || !/\p{L}{2}/u.test(t.replace(/\{\d\}/g, ''))) continue; const had = all.get(t); if (had) had.n = (had.n ?? 1) + 1; else all.set(t, { t, g, f: p, l: line }); }
  } return [...all.values()].sort((a, b) => (a.g < b.g ? -1 : a.g > b.g ? 1 : 0) || (a.f < b.f ? -1 : a.f > b.f ? 1 : a.l - b.l));
}
export function textDirectory(): Plugin {
  let root = process.cwd(), text: string | null = null; const id = `\0${TEXTS_ID}`;
  return { name: 'editor-texte', configResolved(c) { root = c.root; }, resolveId: (s) => (s === TEXTS_ID ? id : null), load: (s) => (s === id ? (text ??= `export default JSON.parse(${JSON.stringify(JSON.stringify(buildTexts(root)))});`) : null) };
}
