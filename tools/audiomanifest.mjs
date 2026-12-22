/**
 * Schreibt src/audio/manifest.ts aus dem Inhalt von public/audio: node tools/audiomanifest.mjs
 *   sfx/<name>_<n>.mp3 (Varianten) · ambience/<region>.mp3 · voice/<voiceKey>.mp3
 *   music/<name>.mp3, name = title, victory, defeat, eine Region, boss_<defId> oder boss (Ersatz für alle Bosse)
 * Fehlendes wird nur gemeldet: Ohne Datei bleibt Musik still, Effekte klingen prozedural. --check prüft nur, ob das Verzeichnis aktuell ist.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), out = `${root}src/audio/manifest.ts`;
const REGIONS = ['hub', 'woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'], BOSSES = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'];
const MUSIC = ['title', ...REGIONS, ...BOSSES.map((b) => `boss_${b}`), 'boss', 'victory', 'defeat'];
const list = (dir) => (existsSync(`${root}public/audio/${dir}`) ? readdirSync(`${root}public/audio/${dir}`).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort() : []);
const wrap = (words, w = 170) => words.reduce((l, x) => (l.length && l.at(-1).length + x.length < w ? (l[l.length - 1] += ` ${x}`) : l.push(x), l), []).map((l) => `  ${l}`).join('\n');

const sfx = new Map(); for (const f of list('sfx')) { const m = /^(.+)_(\d+)$/.exec(f); if (!m) throw new Error(`Effekt ohne Nummer: ${f}`); sfx.set(m[1], [...(sfx.get(m[1]) ?? []), +m[2]]); }
for (const [n, v] of sfx) if (v.sort((a, b) => a - b).some((x, i) => x !== i + 1)) throw new Error(`Varianten von ${n} sind nicht lückenlos ab 1 nummeriert`);
const music = list('music'), ambience = list('ambience'), voice = list('voice');
for (const m of music) if (!MUSIC.includes(m)) throw new Error(`Unbekanntes Musikstück: ${m}`); for (const a of ambience) if (!REGIONS.includes(a)) throw new Error(`Unbekannte Umgebung: ${a}`);

const text = `import { MUSIC } from './music';

/**
 * ERZEUGT von tools/audiomanifest.mjs aus public/audio – nicht von Hand ändern.
 * Fehlt ein Klang (\`sfx\`), übernimmt synth.ts; Musik, Ambiente und Sprache bleiben ohne Datei still.
 * \`sfx\`: Name -> Dateien (zufällige Variante); \`ab_<Fähigkeits-ID>\` ersetzt den allgemeinen Klang einer Fähigkeit, auch bei Ultimates. \`music\`/\`ambience\`: eine Datei. \`voice\`: Text-Hash (voiceKey) -> Datei.
 */
export interface AudioManifest { sfx: Record<string, string[]>; music: Record<string, string>; ambience: Record<string, string>; voice: Record<string, string> }
const words = (s: string) => s.trim().split(/\\s+/).filter(Boolean);
const one = (dir: string, s: string) => Object.fromEntries(words(s).map((n) => [n, \`\${dir}/\${n}.mp3\`]));
/** name:Anzahl -> sfx/name_1.mp3 … */
const many = (s: string) => Object.fromEntries(words(s).map((w) => { const [n, c] = w.split(':') as [string, string]; return [n, Array.from({ length: +c }, (_, i) => \`sfx/\${n}_\${i + 1}.mp3\`)]; }));
export const MANIFEST: AudioManifest = {
  sfx: many(\`
${wrap([...sfx].map(([n, v]) => `${n}:${v.length}`))}
  \`),
  music: MUSIC,
  ambience: one('ambience', '${ambience.join(' ')}'),
  voice: one('voice', \`
${wrap(voice)}
  \`),
};
`;
const missing = MUSIC.filter((m) => m !== 'boss' && !music.includes(m));
console.log(`${[...sfx.values()].flat().length} Effekte (${sfx.size} Namen), ${ambience.length} Umgebungen, ${voice.length} Sprachzeilen, ${music.length} Musikstücke${missing.length ? `; Musik fehlt noch: ${missing.join(', ')}` : ''}`);
if (process.argv.includes('--check')) { if (!existsSync(out) || readFileSync(out, 'utf8') !== text) { console.error('src/audio/manifest.ts ist veraltet: node tools/audiomanifest.mjs'); process.exitCode = 1; } } else writeFileSync(out, text);
