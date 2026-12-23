/**
 * Sammelt alle festen Sprechtexte mit Sprecher: npx tsx tools/voicelines.ts > zeilen.json
 * Nur fehlende (Text ohne Datei) und verwaiste Aufnahmen: npx tsx tools/voicelines.ts --offen
 * Neue Texte ohne Aufnahme für später vormerken: npx tsx tools/voicelines.ts --merken (schreibt tools/audio/stimmen-offen.json).
 * Erzählte Sätze zwischen „…" gehören der Erzählstimme und werden getrennt ausgewiesen.
 * Datensätze (NPCs, Visionen, Lore, Bossworte) kommen aus den Modulen, Zurufe der Bosse und Ereignisdialoge aus dem Quelltext.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseAst } from 'vite';
import '../src/sim/content';
import { NPCS } from '../src/data/npcs';
import { LORE } from '../src/data/lore';
import { ARRIVAL } from '../src/data/story/arrival';
import { BOSS_LINES } from '../src/data/story/bossLines';
import { ENDING, ENDING_AGAIN } from '../src/data/story/ending';
import { REST, VISIONS } from '../src/data/story/visions';
import type { TalkDef } from '../src/data/story/types';
import { voiceKey } from '../src/audio/speech';
import { MANIFEST } from '../src/audio/manifest';

export interface Line { key: string; who: string; where: string; text: string }
/**
 * Bewusst nicht vertont. Texte mit wechselnden Zahlen (Würfeltisch in data/events/bargains.ts) sammelt das Werkzeug gar nicht erst,
 * ebenso Kurzmeldungen (Toasts) und die Aufforderung der Segenswahl: Das ist Bedienung, keine Rede.
 */
const OPEN_FILE = fileURLToPath(new URL('./audio/stimmen-offen.json', import.meta.url));
const OPEN = JSON.parse(readFileSync(OPEN_FILE, 'utf8')) as { who: string; where: string; text: string }[];
export const UNVOICED: { text: string; why: string }[] = [
  { text: 'Halte durch. Ich bin bei dir!', why: 'Vier Begleiter sagen denselben Satz; der Schlüssel kennt nur den Text, nicht den Sprecher.' },
  ...OPEN.map((l) => ({ text: l.text, why: 'Neue Inhalte: Aufnahme steht noch aus, der Text ist als Untertitel zu lesen.' })),
];

type Node = { type: string } & Record<string, any>;
const SRC = fileURLToPath(new URL('../src/', import.meta.url)), SENTENCE = /[ …].*[.!?…]“?$/s;
const parse = (f: string) => parseAst(readFileSync(SRC + f, 'utf8'), { lang: 'ts' }) as unknown as Node;
const visit = (n: unknown, fn: (n: Node) => void): void => { if (Array.isArray(n)) return n.forEach((c) => visit(c, fn)); if (!n || typeof n !== 'object') return; if (typeof (n as Node).type === 'string') fn(n as Node); for (const c of Object.values(n)) visit(c, fn); };
const text = (n: Node | undefined): string | undefined => (n?.type === 'Literal' && typeof n.value === 'string' ? n.value : undefined);
/** Alle ganzen Sätze in einem Ausdruck; Namen von Listen derselben Datei werden verfolgt. */
function sentences(n: Node, file: Node, seen = new Set<string>()): string[] {
  const out: string[] = [];
  visit(n, (x) => {
    const t = text(x); if (t !== undefined) { if (SENTENCE.test(t)) out.push(t); return; }
    if (x.type !== 'Identifier' || seen.has(x.name)) return; seen.add(x.name);
    visit(file, (d) => { if (d.type === 'VariableDeclarator' && d.id.name === x.name && d.init?.type === 'ArrayExpression') out.push(...sentences(d.init, file, seen)); });
  });
  return out;
}
const prop = (o: Node | undefined, name: string): Node | undefined => (o?.type === 'ObjectExpression' ? o.properties.find((p: Node) => p.type === 'Property' && p.key.name === name)?.value : undefined);

export function collectLines(): Line[] {
  const out = new Map<string, Line>(), add = (who: string, where: string, text: string) => { const key = voiceKey(text); if (!out.has(key)) out.set(key, { key, who, where, text }); };
  const talk = (t: TalkDef, who: string) => { for (const [k, s] of Object.entries(t.steps)) { const w = s.who === undefined ? who : s.who || 'Erzählstimme'; add(w, `${t.id}/${k}`, s.text); for (const a of s.alt ?? []) add(w, `${t.id}/${k}/${a[0]}`, a[1]); if (s.group?.text) add(w, `${t.id}/${k}/gruppe`, s.group.text); } };
  for (const n of NPCS) { for (const t of n.talks) talk(t, n.name); for (const l of n.idle) add(n.name, `${n.id}/idle`, l.text); }
  for (const v of [...VISIONS, ENDING, ENDING_AGAIN]) talk(v, 'Erzählstimme');
  const walk = (who: string, where: string, v: unknown) => { if (typeof v === 'string') { if (v.length > 12 && /[ .!?…]/.test(v)) add(who, where, v); } else if (Array.isArray(v)) v.forEach((x) => walk(who, where, x)); else if (v && typeof v === 'object') { const t = (v as { text?: unknown }).text; if (typeof t === 'string') add(who, where, t); else for (const [k, x] of Object.entries(v)) walk(who, `${where}/${k}`, x); } };
  walk('Erzählstimme', 'arrival', ARRIVAL); walk('Erzählstimme', 'rest', REST); walk('Erzählstimme', 'lore', LORE);
  for (const [id, l] of Object.entries(BOSS_LINES)) walk(id, `boss/${id}`, l);
  // Bosshirne: Dort sind alle ganzen Sätze Rede.
  for (const f of readdirSync(`${SRC}sim/ai/bosses`)) { const file = `sim/ai/bosses/${f}`; visit(parse(file), (n) => { const t = text(n); if (t && SENTENCE.test(t)) add(f.replace('.ts', ''), file, t); }); }
  // Ereignisse: Text in offer(c, { … }) mit seinem Sprecher; überall sonst: Zurufe über bark(…) und { type: 'bark' }.
  for (const file of [...readdirSync(`${SRC}data/events`).map((f) => `data/events/${f}`), 'sim/ai/companions.ts', 'sim/ai/enemies.ts', 'sim/ai/summons.ts']) {
    const tree = parse(file);
    visit(tree, (n) => {
      const call = n.type === 'CallExpression' ? n.callee.name : '';
      if (call === 'offer') { const t = prop(n.arguments[1], 'text'); if (t && t.type !== 'TemplateLiteral') for (const s of sentences(t, tree)) add(text(prop(n.arguments[1], 'speaker')) ?? 'Erzählstimme', file, s); }
      if (call === 'bark') for (const s of sentences(n.arguments as Node, tree)) add('Zuruf', file, s);
      if (text(prop(n, 'type')) === 'bark') { const t = prop(n, 'text'); if (t) for (const s of sentences(t, tree)) add('Zuruf', file, s); }
    });
  }
  return [...out.values()];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = collectLines();
  if (process.argv.includes('--merken')) {
    const other = new Set(UNVOICED.map((u) => u.text).filter((t) => !OPEN.some((o) => o.text === t)));
    const open = all.filter((l) => !MANIFEST.voice[l.key] && !other.has(l.text)).map(({ who, where, text }) => ({ who, where, text }));
    writeFileSync(OPEN_FILE, `${JSON.stringify(open, null, 1)}\n`); console.log(`${open.length} Zeilen ohne Aufnahme vorgemerkt`);
  } else if (process.argv.includes('--offen')) {
    const keys = new Set(all.map((l) => l.key)), skip = new Set(UNVOICED.map((u) => u.text));
    console.log(JSON.stringify({ ohneAufnahme: all.filter((l) => !MANIFEST.voice[l.key] && !skip.has(l.text)), verwaist: Object.keys(MANIFEST.voice).filter((k) => !keys.has(k)) }, null, 1));
  } else console.log(JSON.stringify(all, null, 1));
}
