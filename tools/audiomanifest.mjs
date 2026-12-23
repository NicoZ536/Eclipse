/**
 * Schreibt src/audio/manifest.ts aus den Klanglisten und dem Inhalt von public/audio: node tools/audiomanifest.mjs
 *   tools/audio/listen/{bestand,kampf,gegner,welt,abgeleitet,akzente,zwischengegner}.json  Klänge mit Paket, Ladeart, Rate, Zielpegel
 *   tools/audio/listen/stuecke.json                              Musikstücke mit Schleifen und Taktraster
 *   tools/audio/laute.json, laute.messwerte.json                 Laute der Personen und Bosse (laute.py)
 *   tools/audio/messwerte.json                                   gemessene Lautheit und Tonhöhe je Datei (messen.py)
 * Listen, Messwerte und Dateien müssen genau zusammenpassen, sonst bricht das Werkzeug ab. --check prüft nur, ob das Verzeichnis aktuell ist.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), out = `${root}src/audio/manifest.ts`;
const REGIONS = ['hub', 'woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'], BOSSES = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'];
const MUSIC = ['title', ...REGIONS, ...BOSSES.map((b) => `boss_${b}`), 'victory', 'defeat'];
const LOAD = { sofort: 'now', bedarf: 'demand', strom: 'stream' };
const read = (f) => JSON.parse(readFileSync(`${root}tools/audio/${f}`, 'utf8')), problems = [];

const lists = ['bestand', 'kampf', 'gegner', 'welt', 'abgeleitet', 'akzente', 'zwischengegner'].map((n) => read(`listen/${n}.json`)), pieces = read('listen/stuecke.json'), people = read('laute.json'), uttered = read('laute.messwerte.json'), measured = read('messwerte.json');
const sounds = {}; for (const l of lists) for (const [n, e] of Object.entries(l)) { if (sounds[n]) problems.push(`doppelt: ${n}`); sounds[n] = e; }
const value = (f) => measured[f] ?? (problems.push(`nicht gemessen: ${f}`), [0, 0, 0, null]);

const listed = new Set(), rows = [], ambience = [];
for (const [name, e] of Object.entries(sounds)) {
  e.dateien.forEach((f) => listed.add(f)); const m = e.dateien.map(value), load = LOAD[e.ladeart]; if (!load) problems.push(`Ladeart von ${name}: ${e.ladeart}`);
  if (typeof e.rel_db !== 'number') problems.push(`ohne Zielpegel: ${name}`);
  const expect = load === 'stream' ? [`ambience/${name}.mp3`] : name.startsWith('ak_') ? [`music/${name}.mp3`] : e.dateien.map((_, i) => `sfx/${name}_${i + 1}.mp3`); if (expect.join() !== e.dateien.join()) problems.push(`Dateinamen von ${name}: ${e.dateien.join(' ')}`);
  if (load === 'stream') ambience.push(name); if (e.schleife && load !== 'stream' && e.schleifen?.length !== e.dateien.length) problems.push(`Schleifenpunkte von ${name}`);
  const tones = e.ton ? (e.hauptton_hz ? m.map(() => e.hauptton_hz) : e.schleife ? ['-'] : m.map((x) => x[3] ?? '-')) : [];
  rows.push([name, e.paket.replaceAll(' ', '_'), load, e.rate / 1000, e.rel_db, m.map((x) => x[1]).join(','), tones.join(','), (e.schleife && load !== 'stream' ? e.schleifen : []).map((l) => l.join('-')).join(','), e.eins_s ?? ''].join(' ').replace(/ (?= |$)/g, ' _').replace(/ $/, ' _'));
}
const scores = {};
for (const [name, p] of Object.entries(pieces)) {
  if (!MUSIC.includes(name)) problems.push(`Unbekanntes Musikstück: ${name}`); p.dateien.forEach((f) => { listed.add(f); value(f); });
  const own = value(p.dateien[0])[1]; scores[name] = { files: p.dateien, loops: p.schleifen, lufs: p.dateien.length > 1 ? value(`stueck:${name}`) : [own].flat(), bars: p.einsen, beats: p.schlaege.map((b, i, l) => (i ? b - l[i - 1] : b).toString(36)).join(' ') };
}
for (const m of MUSIC) if (!pieces[m]) problems.push(`Musik fehlt: ${m}`);
for (const r of REGIONS) if (!ambience.includes(`bed_${r}`)) problems.push(`Umgebung fehlt: ${r}`);
const voice = Object.entries(people).map(([who, p]) => [who, Object.entries(p.cuts).map(([tone, l]) => { l.forEach((_, i) => { const f = `${who}/${tone}_${i + 1}`; listed.add(`voice/${f}.mp3`); if (!uttered[f]) problems.push(`nicht gemessen: voice/${f}`); }); return `${tone}:${l.length}`; }).join(' ')]);
for (const f of readdirSync(`${root}public/audio/voice`, { recursive: true, encoding: 'utf8' })) if (/\.\w+$/.test(f) && !listed.has(`voice/${f}`)) problems.push(`nicht verzeichnet: voice/${f}`);
for (const dir of ['sfx', 'ambience', 'music']) for (const f of readdirSync(`${root}public/audio/${dir}`)) if (!listed.has(`${dir}/${f}`)) problems.push(`nicht verzeichnet: ${dir}/${f}`);
for (const f of listed) if (!existsSync(`${root}public/audio/${f}`)) problems.push(`Datei fehlt: ${f}`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

const text = `/**
 * ERZEUGT von tools/audiomanifest.mjs aus tools/audio/listen und public/audio – nicht von Hand ändern.
 * \`sfx\`: Name -> Dateien (wechselnde Fassungen) · \`music\`/\`ambience\`: eine Datei · \`voice\`: Person -> Stimmung -> Fassungen.
 */
import type { Tone } from '../contracts/sim';

export interface AudioManifest { sfx: Record<string, string[]>; music: Record<string, string>; ambience: Record<string, string>; voice: Record<string, Partial<Record<Tone, string[]>>> }
export interface SoundInfo {
  /** Wozu er gehört: kern, klasse:guardian, fam:lost, boss:ash_tyrant, region:woods … */ pack: string;
  /** now: liegt dekodiert bereit · demand: wird dekodiert, wenn er gebraucht wird · stream: läuft über ein Audio-Element */ load: 'now' | 'demand' | 'stream';
  /** Dekodierrate in Hz */ rate: number;
  /** Zielpegel in dB; 0 = eigener leichter Treffer = −20 LUFS am Ausgang */ level: number;
  /** gemessene Lautheit je Datei */ lufs: number[];
  /** Hauptton je Datei in Hz (null = unbekannt); fehlt bei Geräuschen. Töne bekommen keine zufällige Tonhöhe */ tone?: (number | null)[];
  /** Schleife je Datei in Sekunden */ loop?: [start: number, end: number][];
  /** Akzente: Hier liegt die Eins des neuen Abschnitts, in Sekunden */ one?: number;
}
export interface Piece {
  /** Bett und, bei Gebieten, die Kampfschicht (links Schlagwerk, rechts Blech) */ files: string[];
  /** Schleifen in Abtastwerten bei 48 kHz; Bosse: eine je Phase; leer = einmal abspielen */ loops: [start: number, end: number][];
  /** Lautheit: je Phase, bei Gebieten [Bett, mit Schlagwerk, alles] */ lufs: number[];
  /** Schläge in Abtastwerten */ beats: number[]; /** Stellen in \`beats\`, die eine Eins sind */ bars: number[];
}
const words = (s: string) => s.trim().split(/\\s+/).filter(Boolean), list = <T>(s: string, fn: (x: string) => T) => (s === '_' ? [] : s.split(',').map(fn));
/** Name Paket Ladeart kHz Zielpegel Lautheit,… Hauptton,… Schleife,… Eins */
const TABLE = \`
${rows.join('\n')}
\`;
const files: Record<string, string[]> = {}, beds: Record<string, string> = {};
export const SOUNDS: Record<string, SoundInfo> = {};
for (const line of TABLE.trim().split('\\n')) {
  const [name, pack, load, khz, level, lufs, tone, loop, one] = line.split(' ') as [string, string, SoundInfo['load'], string, string, string, string, string, string];
  const s: SoundInfo = { pack, load, rate: +khz * 1000, level: +level, lufs: list(lufs, Number) }; SOUNDS[name] = s;
  if (tone !== '_') s.tone = list(tone, (x) => (x === '-' ? null : +x)); if (loop !== '_') s.loop = list(loop, (x) => x.split('-').map(Number) as [number, number]); if (one !== '_') s.one = +one;
  if (load === 'stream') beds[name.slice(4)] = \`ambience/\${name}.mp3\`; else files[name] = name.startsWith('ak_') ? [\`music/\${name}.mp3\`] : s.lufs.map((_, i) => \`sfx/\${name}_\${i + 1}.mp3\`);
}
/** Schläge stehen als Abstände zur Basis 36 */
const beats = (s: string) => { let at = 0; return words(s).map((x) => (at += parseInt(x, 36))); };
export const PIECES: Record<string, Piece> = {
${Object.entries(scores).map(([n, p]) => `  ${n}: { files: ${JSON.stringify(p.files)}, loops: ${JSON.stringify(p.loops)}, lufs: ${JSON.stringify(p.lufs)}, bars: ${JSON.stringify(p.bars)}, beats: beats('${p.beats}') },`).join('\n')}
};
export const MANIFEST: AudioManifest = {
  sfx: files,
  /** \`boss\`: Ersatz für Bosse, deren eigenes Stück nicht lädt */
  music: { ...Object.fromEntries(Object.entries(PIECES).map(([n, p]) => [n, p.files[0]!])), boss: 'music/boss_fallen_guardian.mp3' },
  ambience: beds,
  voice: Object.fromEntries(Object.entries({
${voice.map(([w, t]) => `    ${w}: '${t}',`).join('\n')}
  }).map(([who, tones]) => [who, Object.fromEntries(words(tones).map((t) => { const [tone, n] = t.split(':') as [Tone, string]; return [tone, Array.from({ length: +n }, (_, i) => \`voice/\${who}/\${tone}_\${i + 1}.mp3\`)]; }))])),
};
`;
console.log(`${rows.length - ambience.length} Klänge (${[...listed].filter((f) => !/^(ambience|voice)\//.test(f)).length} Dateien samt Musik), ${ambience.length} Umgebungen, ${voice.length} Personen mit ${Object.keys(uttered).length} Lauten, ${Object.keys(pieces).length} Musikstücke`);
if (process.argv.includes('--check')) { if (!existsSync(out) || readFileSync(out, 'utf8') !== text) { console.error('src/audio/manifest.ts ist veraltet: node tools/audiomanifest.mjs'); process.exitCode = 1; } } else writeFileSync(out, text);
