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
