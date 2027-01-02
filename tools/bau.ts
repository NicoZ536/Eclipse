/** Bausteine für vite.config.ts */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as three from 'three';
import type { Plugin } from 'vite';

/**
 * Freigeschaltete Etappen stehen beim Bauen fest: `upTo(3)` wird zu `true` oder `false`. Damit fällt weg, was nur mit einer ausgeschalteten Etappe vorkommt, statt bei jedem mitzuladen.
 * Beim Entwickeln und in Tests entscheidet weiter `VITE_ETAPPEN` zur Laufzeit (data/stages.ts).
 */
export function stagesFixed(want = process.env.VITE_ETAPPEN ?? ''): Plugin {
  return {
    name: 'etappen-fest', apply: 'build', enforce: 'pre',
    transform(code, id) {
      if (!/\/src\/data\/stages\.ts$/.test(id)) return null; const released = Number(/const RELEASED: number = (\d+)/.exec(code)?.[1] ?? NaN); if (Number.isNaN(released)) throw new Error('data/stages.ts: RELEASED nicht gefunden');
      const open = (n: number) => (want ? want === 'alle' || Number(want) >= n : released >= n); let found = 0; const out = code.replace(/(_READY): boolean = upTo\((\d)\);/g, (_m, tail: string, n: string) => { found++; return `${tail} = ${open(+n)};`; }); if (found !== 8) throw new Error(`data/stages.ts: ${found} statt 8 Schalter`); return { code: out, map: null };
    },
  };
}

/** Kommentare in Shadertexten bleiben im Quelltext: Ausgeliefert wären es rund 15 kB Prosa allein in der Weltdatei, die der Browser lädt und der Übersetzer der Grafikkarte jedes Mal mitliest. */
export function shaderPlain(always = false): Plugin {
  const GLSL = /\b(?:vec[234]|float|mat3)\b/, NOTE = /\/\*[^]*?\*\/|\/\/[^\n]*(?=\n)/g; interface Node { type: string; start: number; end: number; [k: string]: unknown }
  return { name: 'shader-plain', enforce: 'post', ...(always ? {} : { apply: 'build' as const }), transform(code, id) {
    if (!/\/src\/render\/.*\.ts$/.test(id.split('?')[0]!) || !GLSL.test(code)) return null; const cuts: [number, number, string][] = [];
    const walk = (n: unknown): void => { if (Array.isArray(n)) { for (const q of n) walk(q); return; } if (!n || typeof n !== 'object') return; const q = n as Node; if (q.type === 'TemplateLiteral') { const parts = q.quasis as Node[]; if (parts.some((p) => GLSL.test(code.slice(p.start, p.end)))) for (const p of parts) { const old = code.slice(p.start, p.end), text = old.replace(NOTE, ' '); if (text !== old) cuts.push([p.start, p.end, text]); } } for (const k in q) if (k !== 'type') walk(q[k]); };
    walk(this.parse(code)); if (!cuts.length) return null; let out = code; for (const [a, b, t] of cuts.sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + t + out.slice(b); return { code: out, map: null };
  } };
}
/**
 * Die Helfer für Karten und Requisiten würfeln Gegenstände nur aus, sie zeichnen keine. Das Aussehen der Ausrüstung (`data/items/looks`, rund ein Achtel des Kartenhelfers) und was Bosse im Kampf sagen und was in Rückblicken erzählt wird (`data/story/*Lines`, `visions`) wird dort durch leere Bausteine ersetzt:
 * Jeder Aufruf, jedes Feld und jede Aufzählung ergibt wieder nichts. Der Helfer für Bodenstücke (`render/fx/gear.worker`) ist die Ausnahme: Er formt Ausrüstung und behält die Bausteine der Baupläne. `tests/laden.test.ts` vergleicht die Karten des gebauten Helfers mit denen des vollständigen Spiels.
 */
export function workerPlain(): Plugin {
  /** Jeder Helfer ist ein eigener Bau mit eigenem Exemplar dieses Zusatzes */ let shapes = false;
  return {
    name: 'helfer-ohne-aussehen', apply: 'build', enforce: 'pre',
    buildStart(o) { shapes = [o.input].flat().concat(...(typeof o.input === 'object' ? [Object.values(o.input)] : [])).some((f) => /\/fx\/gear\.worker\.ts$/.test(String(f))); },
    transform(code, id) {
      /* gezeichnet wird im Helfer nicht: Shader-Bausteine und Zeichner von three bleiben draußen (rund 25 kB), ebenso was sie umschreibt */
      if (/\/three\/build\/three\.module\.js$/.test(id)) return { code: "export * from './three.core.js';\nexport const ShaderChunk = {}, ShaderLib = {}, UniformsLib = {};", map: null };
      if (/\/src\/render\/core\/lightChunks\.ts$/.test(id)) return { code: 'export {};', map: null };
      if (shapes && /\/looks\/solids\.ts$/.test(id)) return null;
      if (!/\/src\/data\/(items\/looks\/\w+|story\/(?:\w+Lines|visions))\.ts$/.test(id)) return null; const names = [...code.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]); if (/^export (?!const |function |interface |type )/m.test(code)) throw new Error(`${id}: unbekannte Form von export`);
      return { code: `const none = new Proxy(() => {}, { apply: () => none, get: (_t, k) => (k === Symbol.iterator ? function* () {} : k === Symbol.toPrimitive ? () => 0 : none) });\nexport { ${names.map((n) => `none as ${n}`).join(', ')} };`, map: null };
    },
    /** Hinweise für das Aussieben ungenutzten Codes; im fertigen Helfer liest sie niemand mehr */
    generateBundle(_o, bundle) { for (const c of Object.values(bundle)) if (c.type === 'chunk') c.code = c.code.replace(/\/\* ?@__PURE__ ?\*\//g, ''); },
  };
}

/** Beim Entwickeln, in Tests und Werkzeugen hängen der Kartenbau fest an der Welt, alle Baupläne an den Requisiten, die Umrisse an ihrer Anmeldung und die Höhepunkte der Aufträge samt den Gesprächen der Bewohner an den Inhalten. Nur die gebaute Seite lässt all das weg: Karten rechnet dort der Helfer (sim/world/maker), der Rest kommt mit der ersten Karte, die ihn braucht (app/charts). */
export function makerAtHand(): Plugin {
  const line = "import { makeLevel } from './world/maker';";
  return { name: 'kartenbau-dabei', apply: 'serve', enforce: 'pre', transform(code, id) { if (/\/src\/render\/props\/index\.ts$/.test(id)) return { code: `${code}\nimport './parts/all';`, map: null }; if (/\/src\/sim\/content\.ts$/.test(id)) return { code: `${code}\nimport '../data/npcs'; import '../data/quests/moments';`, map: null }; if (/\/src\/sim\/world\/gen\/outline\.ts$/.test(id)) return { code: `${code}\nimport './outlineData';`, map: null }; if (/\/src\/app\/maps\.ts$/.test(id)) return { code: `${code}\nimport '../sim/world/generator';`, map: null }; if (!/\/src\/sim\/World\.ts$/.test(id)) return null; if (!code.includes(line)) throw new Error('sim/World.ts: Zeile für den Kartenbau fehlt'); return { code: code.replace(line, `${line} import './world/generator';`), map: null }; } };
}

/**
 * Die Helfer bauen nur Karten und Modelle (app/charts.worker, app/props.worker). An den Regeln hängen dort auch alle Gespräche der Bewohner, rund 40 kB, die niemand liest, und was die Hauptleute auf ihrer Flucht tun (`data/hunts/flights`): Beides fällt weg.
 * Fragt der Kartenbau doch einmal danach, wirft das: Der Helfer gilt dann als ausgefallen, und der Browser baut die Karte selbst, statt still eine andere zu liefern als der Server.
 */
export function withoutTalks(): Plugin {
  /** Gespräche, Ankunftssätze und Schlussworte selbst */ const TALK = /\/src\/sim\/world\/talk\.ts$/;
  /** Veröffentlichte Gespräche melden sich hier an (pack/sim/story/book). Es gibt keine zu erneuern, und daran darf der Helfer nicht ausfallen. */ const QUIET = new Set(['renewTalks']);
  /** Was ein Auftrag nur erzählt (data/chapters, data/hunts), auch wovon er zählt (`what`): Karten kennen davon weder Anlass noch Ansagen. Der Test vergleicht jede Karte mit der des Servers. */
  return {
    name: 'helfer-ohne-gespraeche', apply: 'build', enforce: 'pre',
    /** Die Kater kommen erst im laufenden Spiel dazu und stehen auf keiner Karte */
    load(id) { if (/\/src\/data\/hunts\/flights\.ts$/.test(id)) return 'export const FLIGHTS = {};'; if (/\/objects\/catKinds\.ts$/.test(id)) return 'export const CAT_KINDS = {};'; return /\/src\/data\/npcs\/index\.ts$/.test(id) ? "const none = () => { throw new Error('Im Helfer gibt es keine Bewohner (tools/bau.ts, withoutTalks)'); };\nexport const npcById = none, NPCS = [], HUB_NPCS = [];" : null; },
    /** Auch was Bewohner zu einem Auftrag sagen, liest der Kartenbau nie: Grund, Ziel, Auftragszeilen, Meldungen, Zurufe. Knopfbeschriftungen bleiben, sie stehen auf der Karte. */
    transform(code, id) {
      if (TALK.test(id)) { const names = [...code.matchAll(/^(?:\/\*\*.*\*\/ )?export (?:const|function) (\w+)/gm)].map((m) => m[1]), rest = code.match(/^export (?!const |function |interface |type ).*/m); if (rest) throw new Error(`${id}: unbekannte Form von export: ${rest[0]}`); return { code: `const none = () => { throw new Error('Im Helfer spricht niemand (tools/bau.ts, withoutTalks)'); }, still = () => {};\nexport { ${names.map((n) => `${QUIET.has(n) ? 'still' : 'none'} as ${n}`).join(', ')} };`, map: null }; }
      return /\/src\/data\/(?:chapters|hunts)\/\w+\.ts$/.test(id) ? { code: code.replace(SAID, "$1''").replace(SAID_LISTS, '$1[]'), map: null } : null;
    },
  };
}
const TEXT = "'(?:[^'\\\\\n]|\\\\.)*'", SAID = new RegExp(`\\b((?:why|won|then|call|done|line|goal|fell|retry|what): )${TEXT}`, 'g'), SAID_LISTS = new RegExp(`\\b((?:found|talk): )\\[(?:\\s*${TEXT},?)*\\s*\\]`, 'g');

/**
 * Auch alle übrigen Sätze unter `src/data` (Ereignisse, Bosse, Rückblicke, Fundstücke) und die Ansagen der Regeln unter `src/sim` liest beim Kartenbau niemand. Ein Satz ist hier ein Text ab 30 Zeichen mit Leerzeichen, auch einer mit eingesetzten Werten: Kennungen und Knopfbeschriftungen sind kürzer.
 * `src/sim/world/gen` bleibt, wie es ist: Dort sind lange Texte Grundrisse.
 * Fehlermeldungen bleiben stehen. Dass die Karten gleich bleiben, prüft `tests/laden.test.ts` am gebauten Helfer.
 */
export function withoutTales(): Plugin {
  /** steht auf der Karte */ const SHOWN = new Set(['prompt', 'name', 'label']);
  type Node = { type?: string; value?: unknown; start?: number; end?: number; [k: string]: unknown };
  return {
    name: 'helfer-ohne-erzaehltexte', apply: 'build', enforce: 'post',
    transform(code, id) {
      if (!/\/src\/(?:data|sim(?!\/world\/gen\/))\/.*\.ts$/.test(id)) return null; const cuts: [number, number][] = [];
      const walk = (n: unknown): void => {
        if (Array.isArray(n)) { n.forEach(walk); return; } if (!n || typeof n !== 'object') return; const o = n as Node; if (o.type === 'NewExpression' || o.type === 'ImportDeclaration' || o.type === 'TaggedTemplateExpression') return;
        if (o.type === 'Property' && !o.computed) { if (!SHOWN.has(String((o.key as Node).name ?? (o.key as Node).value))) walk(o.value); return; } if (o.type === 'Literal' && typeof o.value === 'string' && o.value.length >= 30 && o.value.includes(' ')) { cuts.push([o.start!, o.end!]); return; }
        if (o.type === 'TemplateLiteral') { const said = (o.quasis as { value: { raw: string } }[]).map((q) => q.value.raw).join(''); if (said.length >= 30 && said.includes(' ')) { cuts.push([o.start!, o.end!]); return; } }
        for (const k in o) if (k !== 'type') walk(o[k]);
      };
      walk(this.parse(code)); if (!cuts.length) return null; let out = '', at = 0; for (const [a, b] of cuts.sort((x, y) => x[0] - y[0])) { out += `${code.slice(at, a)}''`; at = b; } return { code: out + code.slice(at), map: null };
    },
  };
}

/**
 * Der Requisitenhelfer formt Netze, er zeichnet nicht. Was nur dem Zeichnen dient, fällt dort darum weg: Schattierertexte, reine Zeichenmodule (`DRAWN`), Figuren- und Gegenstandsdateien.
 * Das hält ihn klein und vor allem seinen Vorrat (app/propStore.ts) gültig: Der gilt, solange der Helfer derselbe ist, und was nicht in ihm steckt, kann auch nichts an seinen Netzen ändern.
 * Ein Eintrag hier kann also nie einen veralteten Vorrat zeigen, höchstens ein unvollständiges Netz liefern: Wer mit dem Ersatz rechnet, scheitert, und `tests/vorrat.helfer.test.ts` vergleicht jedes Netz mit dem des vollständigen Helfers.
 */
const DRAWN = /\/src\/render\/(?:closeup|talkcam|core\/(?:viewDepth|uploads|shadowOnly)|environment\/(?:types|sieve))\.ts$/;
/** Text für die Grafikkarte */ const SHADER = /\b(?:vec[234]|float|mat[34]|uniform|varying|smoothstep)\b|#(?:include|ifdef|define)\b|\bgl_\w/;
/** Text ergibt ''; wer damit rechnet, scheitert, statt still eine 0 zu bekommen */
const ABSENT = "const none = new Proxy(function () {}, { apply: () => none, construct: () => none, get: (_t, k) => (k === Symbol.toPrimitive ? (hint) => { if (hint === 'string') return ''; throw new Error('Im Requisitenhelfer wird nicht gezeichnet (tools/bau.ts, withoutDrawing)'); } : k === Symbol.iterator ? function* () {} : none) });";
export function withoutDrawing(): Plugin[] {
  interface Node { type: string; start: number; end: number; name?: string; value?: unknown; id?: Node; exported?: Node; quasis?: Node[]; body?: Node[]; declaration?: Node | null; declarations?: Node[]; specifiers?: Node[] }
  /** Nur im Requisitenhelfer: Der für Bodenstücke (`gear.worker`) baut Gegenstände. */ let props = false;
  const needed = (table: string) => { const list = /const OBJECTS = '([^']+)'/.exec(readFileSync(table, 'utf8'))?.[1]; if (!list) throw new Error(`${table}: OBJECTS fehlt`); return JSON.stringify(list.split(' ').map((n) => `./data/${n.replaceAll('/', '_')}.bin`).sort()); };
  const swap = (id: string, code: string, pairs: [RegExp, string][]) => { for (const [from, to] of pairs) { if (code.match(new RegExp(from, 'g'))?.length !== 1) throw new Error(`${id}: fehlt oder ist mehrdeutig: ${from}`); code = code.replace(from, () => to); } return { code, map: null }; };
  const files: Plugin = {
    name: 'requisitenhelfer-nur-requisiten', apply: 'build', enforce: 'pre',
    buildStart(o) { props = Object.values(typeof o.input === 'object' ? o.input : [o.input]).some((f) => /\/app\/props\.worker\.ts$/.test(f)); },
    transform(code, id) {
      if (!props) return null;
      if (/\/render\/imported\/table\.ts$/.test(id)) return swap(id, code, [[/figures: \{[^}]*\}/, 'figures: {}'], [/items: pieces\(\)/, 'items: {}']]);
      if (/\/render\/imported\/loader\.ts$/.test(id)) return swap(id, code, [[/'\.\/data\/\*\.bin'/, needed(join(id, '../table.ts'))], [/import\.meta\.glob<string>\('\.\/close\/\*\.bin',[^;]*\)/, '({} as Record<string, string>)'], [/import \* as make from '\.\/build';/, "import { propMesh } from './build'; const make = { propMesh };"]]);
      return null;
    },
  };
  /** nach der Übersetzung aus TypeScript */
  const drawing: Plugin = {
    name: 'requisitenhelfer-ohne-zeichnen', apply: 'build', enforce: 'post',
    transform(code, id) {
      if (!props || !/\/src\/render\/.*\.ts$/.test(id)) return null; const tree = this.parse(code) as unknown as Node;
      if (DRAWN.test(id)) {
        const names = tree.body!.flatMap((n) => { if (n.type === 'ExportAllDeclaration' || n.type === 'ExportDefaultDeclaration') throw new Error(`${id}: unbekannte Form von export`); if (n.type !== 'ExportNamedDeclaration') return []; const d = n.declaration; return d ? (d.declarations ?? [d]).map((q) => q.id!.name!) : n.specifiers!.map((q) => q.exported!.name!); });
        return { code: `${ABSENT}\nexport { ${names.map((n) => `none as ${n}`).join(', ')} };`, map: null };
      }
      const cuts: [number, number, string][] = [], walk = (v: unknown): void => {
        if (Array.isArray(v)) { v.forEach(walk); return; } if (!v || typeof v !== 'object') return; const n = v as Node; if (n.type === 'ImportDeclaration') return;
        if (n.type === 'Literal' && typeof n.value === 'string' && SHADER.test(n.value)) { cuts.push([n.start, n.end, "''"]); return; }
        if (n.type === 'TemplateLiteral' && n.quasis!.some((q) => SHADER.test(code.slice(q.start, q.end)))) { cuts.push([n.start, n.end, "''"]); return; }
        for (const [k, x] of Object.entries(n)) if (k !== 'type') walk(x);
      };
      walk(tree); if (!cuts.length) return null; for (const [a, b, t] of cuts.sort((x, y) => y[0] - x[0])) code = code.slice(0, a) + t + code.slice(b); return { code, map: null };
    },
  };
  return [files, drawing];
}

/** Im Helfer kommen die Abschnitte der Aufträge als eigener Teil (sim/world/gen/parts/map_sections). Der Titel braucht sie fest dabei: Auftragskarten nennen ihre Orte. */
export function sectionsLate(): Plugin {
  const LINES = ["import { SECTIONS } from './sections';", '  ...SECTIONS,'];
  return { name: 'helfer-abschnitte-spaeter', apply: 'build', enforce: 'pre', transform(code, id) { if (!/\/src\/sim\/world\/gen\/sites\.ts$/.test(id)) return null; for (const l of LINES) { if (code.split(l).length !== 2) throw new Error(`gen/sites.ts: Zeile fehlt: ${l}`); code = code.replace(l, ''); } return { code, map: null }; } };
}

/**
 * Aufträge, ihre Abläufe und Ereignisse spielt der Helfer nicht, er baut nur ihre Karten. Von jeder Anmeldung (`addBeat`, `addQuest`, `addEvent`) bleibt darum allein, was der Kartenbau liest; was nur dafür da war, fällt damit von selbst weg.
 * Liest der Kartenbau einmal mehr davon, gehört es in `BUILT`. Dass die Karten gleich bleiben, prüft `tests/laden.test.ts` am gebauten Helfer.
 */
export function withoutRules(): Plugin {
  const BUILT: Record<string, string[]> = { addBeat: ['place', 'way'], addQuest: ['plan', 'place'], addEvent: ['id', 'name', 'room', 'weight', 'regions', 'lock', 'place'] };
  type Node = { type: string; name?: string; start: number; end: number; expression?: Node; callee?: Node; arguments?: Node[]; properties?: Node[]; key?: Node; body?: Node[] };
  return {
    name: 'helfer-ohne-auftragsregeln', apply: 'build', enforce: 'post',
    transform(code, id) {
      if (!/\/src\/data\/(?:events|quests(?:\/beats)?)\/\w+\.ts$/.test(id)) return null; let out = '', at = 0;
      for (const { expression: e } of (this.parse(code) as unknown as Node).body!) {
        const keep = e?.type === 'CallExpression' ? BUILT[e.callee?.name ?? ''] : undefined, o = keep && e!.arguments!.at(-1); if (!o) continue; if (o.type !== 'ObjectExpression') throw new Error(`${id}: Anmeldung ohne Liste`);
        out += `${code.slice(at, o.start)}{ ${o.properties!.filter((p) => keep.includes(p.key?.name ?? '')).map((p) => code.slice(p.start, p.end)).join(', ')} }`; at = o.end;
      }
      return at ? { code: out + code.slice(at), map: null } : null;
    },
  };
}

/** Zusätze für den Bau der Helfer, im Spiel, im Editor und in Tests dieselben */
export const helperPlugins = (stages?: string): Plugin[] => [stagesFixed(stages), withoutTalks(), workerPlain(), withoutTales(), withoutRules(), sectionsLate(), ...withoutDrawing()];

/**
 * Schichten des Programms. Der Name jeder Datei hängt an ihrem Inhalt, auch an den Namen der Dateien darunter: Was sich oft ändert, darf darum nie unter dem liegen, was selten wechselt.
 * `three` ändert sich nur mit der Bibliothek, `grund` (Figurenbau, Formen, Stoffe) selten; die Figurenpakete brauchen nur diese beiden. Ein Update an Regeln, Texten oder Oberfläche lässt sie alle im Zwischenspeicher gültig.
 */
interface Graph { getModuleInfo(id: string): { importedIds: readonly string[] } | null }
/** Alles, was die Startseite fest einbindet. Ohne diese Schicht zerfiele es in ein Dutzend kleiner Dateien, je nachdem, welche nachgeladenen Teile es mitbenutzen: mehr Abrufe und schlechter gepackt.
 * `regeln` (Simulation und Inhalte) bleibt für sich: Ändern sich nur Oberfläche oder Patchnotes, gilt es im Zwischenspeicher weiter. */
const titles = new WeakMap<Graph['getModuleInfo'], Set<string>>();
function titleOf(id: string, g: Graph): string | null {
  let l = titles.get(g.getModuleInfo); if (!l) { l = new Set(); titles.set(g.getModuleInfo, l); const todo = [join(process.cwd(), 'src/main.ts').replaceAll('\\', '/')]; for (let q = todo.pop(); q; q = todo.pop()) if (!l.has(q)) { l.add(q); todo.push(...(g.getModuleInfo(q)?.importedIds ?? [])); } }
  return !l.has(id) ? null : /\/src\/(sim|contracts|data\/(?!patchnotes))/.test(id) ? 'regeln' : 'spiel';
}
export const layers = [
  { name: titleOf, priority: 0 },
  { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 2 },
  // Ausgenommen ist, was nur ein einziger nachgeladener Teil braucht: `lit`, `weld`, `simplify`, `primer` und `heldView` die Welt, `livevisage` die Gäste. Es kommt mit ihm, statt im Titel zu liegen
  { name: 'grund', test: /[\\/]src[\\/](core[\\/]|render[\\/](geo[\\/](?!(?:lit|weld|simplify|primer)\.ts)|core[\\/](?!heldView\.ts)|style[\\/])|render[\\/]figures[\\/](core[\\/]|parts[\\/](?!livevisage\.ts)|anim[\\/](?!(?:foes|shield)\.ts)|twin\.ts|models[\\/](enemies_a_util|enemies_b_bits|npcs_parts|npcs_robe|soulcaller_parts|summons_parts)\.ts)|contracts[\\/]ids\.ts|data[\\/](stages|pace|tints|keepsake)\.ts)/, priority: 1 },
  // Bewegungen, die sich nur Gegnerpakete teilen. Nach `grund` an der Reihe, sonst zöge der Teil dessen Bausteine zu sich und hinge wieder am Titel
  { name: 'gegner', test: /[\\/]src[\\/]render[\\/]figures[\\/]anim[\\/](foes|shield)\.ts/, priority: 0.5 },
];

/**
 * Schichten der Helfer (Worker): Was fest an ihrer Startdatei hängt, liegt in `kern`, die Startdatei bindet ihn nur ein. Sonst holten sich die nachgeladenen Teile Gemeinsames aus der Startdatei selbst, und das
 * geht in Safari schief: WebKit führt sie nicht unter ihrer Adresse, legt sie beim Rückgriff ein zweites Mal an, und jeder Teil meldet sich im falschen Exemplar an. Der Helfer fiel dort jedes Mal aus.
 * Geprüft in tests/laden.test.ts und mit `KERN=webkit node e2e/helfer.mjs`.
 */
interface Upward { getModuleInfo(id: string): { isEntry: boolean; importers: readonly string[] } | null }
/** Ohne Zwischenspeicher: Jeder Helfer ist ein eigener Bau, `getModuleInfo` aber in allen dieselbe Funktion. */
function kernOf(id: string, g: Upward): string | null {
  if (g.getModuleInfo(id)?.isEntry) return null; // mit ihr im selben Teil wäre er wieder die Startdatei
  const seen = new Set([id]), todo = [id];
  for (let q = todo.pop(); q; q = todo.pop()) { const m = g.getModuleInfo(q); if (m?.isEntry) return 'kern'; for (const up of m?.importers ?? []) if (!seen.has(up)) { seen.add(up); todo.push(up); } }
  return null;
}
export const workerLayers = [{ name: kernOf }];

/**
 * Die Abschnitte eines Projekts bekommen three von `src/pack/liveView.ts` gereicht. Als Ganzes hielte das jede Klasse der Bibliothek im Titel fest (rund 30 kB), auch ohne jeden Inhalt.
 * Im Bau steht dort darum nur, was unter `src/pack` als `THREE.Name` vorkommt; ein neuer Abschnitt zählt von selbst mit.
 */
export function threeNeeded(dir = 'src/pack'): Plugin {
  return {
    name: 'three-nach-bedarf', apply: 'build', enforce: 'pre',
    transform(code, id) {
      if (!/\/src\/pack\/liveView\.ts$/.test(id)) return null; const LINE = '...parts, registry, THREE,'; if (code.split(LINE).length !== 2) throw new Error(`liveView.ts: Zeile fehlt: ${LINE}`);
      const names = new Set<string>(); for (const f of readdirSync(dir, { recursive: true, encoding: 'utf8' })) if (f.endsWith('.ts')) for (const m of readFileSync(join(dir, f), 'utf8').matchAll(/\bTHREE\.([A-Za-z]\w*)/g)) names.add(m[1]!);
      return { code: code.replace(LINE, `...parts, registry, THREE: { ${[...names].filter((n) => n in three).sort().map((n) => `${n}: THREE.${n}`).join(', ')} } as unknown as typeof THREE,`), map: null };
    },
  };
}

/** Prüfsumme einer Klangdatei: der Anfang der Kennung, die auch der Spielserver bildet (server/static.ts) */
export const soundSum = (b: Buffer) => createHash('sha256').update(b).digest('base64url').slice(0, 6);
/** Trägt in src/audio/sums.ts je Klang „ordner/name:summe“ ein (src/audio/address.ts) */
export function soundSums(dir = 'public/audio'): Plugin {
  return {
    name: 'klang-pruefsummen', apply: 'build', enforce: 'pre',
    transform(code, id) {
      if (!/\/src\/audio\/sums\.ts$/.test(id)) return null; const l = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.mp3')).sort().map((f) => `${f.replaceAll('\\', '/').slice(0, -4)}:${soundSum(readFileSync(join(dir, f)))}`);
      if (!code.includes("= ''")) throw new Error('src/audio/sums.ts: Platz für die Prüfsummen fehlt'); return { code: code.replace("= ''", `= ${JSON.stringify(l.join(' '))}`), map: null };
    },
  };
}
