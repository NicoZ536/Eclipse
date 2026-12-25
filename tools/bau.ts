/** Bausteine für vite.config.ts */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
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

/**
 * Die Helfer für Karten und Requisiten würfeln Gegenstände nur aus, sie zeichnen keine. Das Aussehen der Ausrüstung (`data/items/looks`, rund ein Achtel des Kartenhelfers) wird dort durch leere Bausteine ersetzt:
 * Jeder Aufruf, jedes Feld und jede Aufzählung ergibt wieder nichts. `tests/laden.test.ts` vergleicht die Karten des gebauten Helfers mit denen des vollständigen Spiels.
 */
export function workerPlain(): Plugin {
  return {
    name: 'helfer-ohne-aussehen', apply: 'build', enforce: 'pre',
    transform(code, id) {
      if (!/\/src\/data\/items\/looks\/\w+\.ts$/.test(id)) return null; const names = [...code.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]); if (/^export (?!const |function |interface |type )/m.test(code)) throw new Error(`${id}: unbekannte Form von export`);
      return { code: `const none = new Proxy(() => {}, { apply: () => none, get: (_t, k) => (k === Symbol.iterator ? function* () {} : k === Symbol.toPrimitive ? () => 0 : none) });\nexport { ${names.map((n) => `none as ${n}`).join(', ')} };`, map: null };
    },
  };
}

/** Beim Entwickeln, in Tests und Werkzeugen hängt der Kartenbau fest an der Welt. Nur die gebaute Seite lässt ihn weg (sim/world/maker), dort rechnet ihn der Helfer. */
export function makerAtHand(): Plugin {
  const line = "import { makeLevel } from './world/maker';";
  return { name: 'kartenbau-dabei', apply: 'serve', enforce: 'pre', transform(code, id) { if (!/\/src\/sim\/World\.ts$/.test(id)) return null; if (!code.includes(line)) throw new Error('sim/World.ts: Zeile für den Kartenbau fehlt'); return { code: code.replace(line, `${line} import './world/generator';`), map: null }; } };
}

/**
 * Die Helfer bauen nur Karten und Modelle (app/charts.worker, app/props.worker). An den Regeln hängen dort auch alle Gespräche der Bewohner, rund 40 kB, die niemand liest: Sie fallen weg.
 * Fragt der Kartenbau doch einmal danach, wirft das: Der Helfer gilt dann als ausgefallen, und der Browser baut die Karte selbst, statt still eine andere zu liefern als der Server.
 */
export function withoutTalks(): Plugin {
  /** Was ein Auftrag nur erzählt (data/chapters): Karten kennen davon weder Anlass noch Ansagen. Der Test vergleicht jede Karte mit der des Servers. */
  return {
    name: 'helfer-ohne-gespraeche', apply: 'build', enforce: 'pre',
    load(id) { return /\/src\/data\/npcs\/index\.ts$/.test(id) ? "const none = () => { throw new Error('Im Helfer gibt es keine Bewohner (tools/bau.ts, withoutTalks)'); };\nexport const npcById = none, NPCS = [], HUB_NPCS = [];" : null; },
    /** Auch was Bewohner zu einem Auftrag sagen, liest der Kartenbau nie: Grund, Ziel, Auftragszeilen, Meldungen, Zurufe. Knopfbeschriftungen bleiben, sie stehen auf der Karte. */
    transform(code, id) { return /\/src\/data\/chapters\/\w+\.ts$/.test(id) ? { code: code.replace(SAID, "$1''").replace(SAID_LISTS, '$1[]'), map: null } : null; },
  };
}
const TEXT = "'(?:[^'\\\\\n]|\\\\.)*'", SAID = new RegExp(`\\b((?:why|won|then|call|done|line|goal|fell|retry): )${TEXT}`, 'g'), SAID_LISTS = new RegExp(`\\b((?:found|talk): )\\[(?:\\s*${TEXT},?)*\\s*\\]`, 'g');

/**
 * Schichten des Programms. Der Name jeder Datei hängt an ihrem Inhalt, auch an den Namen der Dateien darunter: Was sich oft ändert, darf darum nie unter dem liegen, was selten wechselt.
 * `three` ändert sich nur mit der Bibliothek, `grund` (Figurenbau, Formen, Stoffe) selten; die Figurenpakete brauchen nur diese beiden. Ein Update an Regeln, Texten oder Oberfläche lässt sie alle im Zwischenspeicher gültig.
 */
export const layers = [
  { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 2 },
  { name: 'grund', test: /[\\/]src[\\/](core[\\/]|render[\\/](geo|core|style)[\\/]|render[\\/]figures[\\/](core[\\/]|parts[\\/]|anim[\\/]|twin\.ts|models[\\/](enemies_a_util|enemies_b_bits|npcs_parts|npcs_robe)\.ts)|contracts[\\/]ids\.ts|data[\\/](stages|pace|tints)\.ts)/, priority: 1 },
];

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
