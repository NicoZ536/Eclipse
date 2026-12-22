import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { UNVOICED, collectLines } from '../tools/voicelines';
import { ABILITY_ALIAS, ELEMENT_SOUND, FAMILIES, FX_SOUND, LOOT_SOUND, USE_SOUND, castSound, impactSound } from '../src/audio/cues';
import { CAPS, MIB, TOTAL, postOf, type Post } from '../src/audio/bank';
import { MANIFEST, PIECES, SOUNDS } from '../src/audio/manifest';
import { levelOf, limitsOf } from '../src/audio/mix';
import { CORE, RARE, START, bossSounds, kitSounds, placeSounds, regionSounds } from '../src/audio/preload';
import { voiceKey } from '../src/audio/speech';
import { STEP_SOUNDS } from '../src/audio/steps';
import { RECIPES } from '../src/audio/synth';
import { ARENA, UI_SOUND, WORLD_FX, gateSound } from '../src/audio/worldCues';
import { ZONE_SOUND } from '../src/audio/zones';
import { BOSS_IDS, CLASS_WEAPONS, ELEMENTS, EXPEDITION_REGIONS, GROUND, type ClassId, type RegionId } from '../src/contracts/ids';
import { Abilities, Classes, Enemies, Regions } from '../src/sim/registry';

const root = fileURLToPath(new URL('..', import.meta.url)), size = (f: string) => statSync(`${root}public/audio/${f}`).size;
const known = (n: string) => !!MANIFEST.sfx[n]?.length || n in RECIPES;
const measured = JSON.parse(readFileSync(`${root}tools/audio/messwerte.json`, 'utf8')) as Record<string, [number, number, number, number | null]>, open = JSON.parse(readFileSync(`${root}tools/audio/offen.json`, 'utf8')) as Record<'B' | 'C' | 'D', string[]>;
/** Kanäle aus dem ersten MP3-Rahmen */
const channels = (f: string) => { const b = readFileSync(`${root}public/audio/${f}`); let o = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6]! << 21) | (b[7]! << 14) | (b[8]! << 7) | b[9]!) : 0; while (b[o] !== 0xff || (b[o + 1]! & 0xe0) !== 0xe0) o++; return b[o + 3]! >> 6 === 3 ? 1 : 2; };
/** dekodierte Größe aller Fassungen in Byte */ const decoded = (n: string) => (MANIFEST.sfx[n] ?? []).reduce((s, f) => s + measured[f]![0] * SOUNDS[n]!.rate * 4 * channels(f), 0);

describe('Audiodateien', () => {
  it('jede Datei im Verzeichnis existiert, ist MP3 und hat eine brauchbare Größe', () => {
    const all: [string, number, number][] = [...Object.values(MANIFEST.sfx).flat().map((f): [string, number, number] => [f, 1_000, 600_000]), ...Object.values(MANIFEST.voice).map((f): [string, number, number] => [f, 5_000, 250_000]), ...Object.values(MANIFEST.ambience).map((f): [string, number, number] => [f, 100_000, 800_000]), ...Object.values(MANIFEST.music).map((f): [string, number, number] => [f, 50_000, 6_000_000])];
    expect(all.length).toBeGreaterThan(800);
    for (const [f, min, max] of all) { const n = size(f); expect(n, f).toBeGreaterThan(min); expect(n, f).toBeLessThan(max); const b = readFileSync(`${root}public/audio/${f}`).subarray(0, 3); expect(b.toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0), f).toBe(true); }
  });
  it('das Verzeichnis entspricht dem Ordnerinhalt', () => { expect(() => execFileSync(process.execPath, [`${root}tools/audiomanifest.mjs`, '--check'], { stdio: 'pipe' })).not.toThrow(); });
  it('jedes Gebiet hat seine Umgebung', () => { for (const r of ['hub', ...EXPEDITION_REGIONS]) expect(MANIFEST.ambience[r], r).toBeTruthy(); });
});

describe('Sprechzeilen', () => {
  const lines = collectLines(), skip = new Map(UNVOICED.map((u) => [u.text, u.why]));
  it('jede feste Zeile hat eine Aufnahme oder eine begründete Ausnahme', () => {
    expect(lines.length).toBeGreaterThan(500); expect(lines.filter((l) => !MANIFEST.voice[l.key] && !skip.has(l.text)).map((l) => `${l.where}: ${l.text}`)).toEqual([]);
  });
  it('keine Ausnahme ist überflüssig, keine Aufnahme verwaist', () => {
    for (const u of UNVOICED) { expect(lines.some((l) => l.text === u.text), u.text).toBe(true); expect(MANIFEST.voice[voiceKey(u.text)], u.text).toBeUndefined(); expect(u.why.length).toBeGreaterThan(20); }
    const keys = new Set(lines.map((l) => l.key)); expect(Object.keys(MANIFEST.voice).filter((k) => !keys.has(k))).toEqual([]);
  });
});

describe('Klangnamen', () => {
  it('jeder Name aus den Tabellen hat Datei oder Rezept', () => {
    const names = [...CORE, ...RARE, ...START, ...Object.values(ARENA), ...Object.values(UI_SOUND).flat(), ...Object.values(WORLD_FX).flatMap((s) => [s[0], ...(s[2] ? [s[2]] : [])]), ...STEP_SOUNDS, ...Object.values(ELEMENT_SOUND), ...ELEMENTS.map(impactSound), ...Object.values(LOOT_SOUND), ...Object.values(USE_SOUND).filter((n) => n !== null), ...Object.values(FX_SOUND).flatMap((s) => [s[0], ...(s[4] ? [s[4]] : [])]), ...Object.values(ZONE_SOUND).flatMap((s) => [s.name, ...(s.fallback ? [s.fallback] : [])]),
      ...Object.values(ABILITY_ALIAS).map((a) => `ab_${a}`), ...FAMILIES.flatMap((f) => ['attack', 'hurt', 'death'].map((k) => `en_${f}_${k}`)), ...BOSS_IDS.flatMap((b) => ['roar', 'phase', 'death'].map((k) => `boss_${b}_${k}`)), ...BOSS_IDS.flatMap(bossSounds), ...(['hub', ...EXPEDITION_REGIONS] as RegionId[]).flatMap(regionSounds), ...Object.values(CLASS_WEAPONS).flat().map((w) => `wp_${w}`)];
    expect([...new Set(names)].filter((n) => !known(n!))).toEqual([]);
  });
  it('jeder wörtlich genannte Name im Code hat Datei oder Rezept', () => {
    const src = readdirSync(`${root}src/audio`).map((f) => readFileSync(`${root}src/audio/${f}`, 'utf8')).join('\n'), ui = [...readFileSync(`${root}src/contracts/app.ts`, 'utf8').matchAll(/ui\(sound: ([^)]+)\)/g)][0]![1]!;
    const names = [...src.matchAll(/(?:cue\((?:[^'(),]*\? )?|name: |fallback: |load\()'([a-z_]+)'/g), ...ui.matchAll(/'([a-z]+)'/g)].map((m) => m[1]!); expect(names.length).toBeGreaterThan(30); expect(names.filter((n) => !known(n))).toEqual([]);
  });
  it('jede Datei wird irgendwo ausgelöst oder steht als offen in der Liste, jede hat einen gemessenen Pegel', () => {
    const src = ['src/audio', 'src/contracts'].flatMap((d) => readdirSync(`${root}${d}`).filter((f) => f !== 'manifest.ts' && f !== 'mix.ts').map((f) => readFileSync(`${root}${d}/${f}`, 'utf8'))).join('\n');
    const pattern = /^(imp_|wp_(?!crystal2)|en_|boss_|ak_boss_tod_|ak_aufstieg_)/, gates = ['thorns', 'fire', 'portcullis', 'veil'].flatMap((look) => [true, false].map((c) => gateSound({ look } as any, c)));
    const used = (n: string) => src.includes(`'${n}'`) || pattern.test(n) || gates.includes(n) || (n.startsWith('ab_') && !!Abilities.find(n.slice(3))) || (n.startsWith('bed_') && MANIFEST.ambience[n.slice(4)] !== undefined);
    const idle = Object.values(open).flat(); expect(new Set(idle).size).toBe(idle.length); expect(Object.keys(SOUNDS).filter((n) => !used(n)).sort()).toEqual([...idle].sort());
    for (const [n, i] of Object.entries(SOUNDS)) { expect(Number.isFinite(i.level), n).toBe(true); expect(i.lufs.length, n).toBeGreaterThan(0); for (const [k, l] of i.lufs.entries()) { expect(Number.isFinite(l), n).toBe(true); expect(levelOf(n, k), n).toBeLessThan(24); } expect(limitsOf(n).length, n).toBeGreaterThan(0); }
  });
  it('Bodenarten sind vollständig vertont', () => { expect(Object.keys(GROUND)).toHaveLength(11); expect([...STEP_SOUNDS].sort()).toEqual(['foot_crystal', 'foot_dirt', 'foot_grass', 'foot_stone', 'foot_tile', 'foot_wood', 'step_ash', 'step_water']); });
  it('jede Fähigkeit und Ultimative der vier Klassen hat einen eigenen Klang', () => {
    const ids = (Object.keys(CLASS_WEAPONS) as ClassId[]).flatMap((c) => [...Classes.get(c).abilities, ...Classes.get(c).ultimates].map((x) => x.id)); expect(ids).toHaveLength(40);
    expect(ids.filter((id) => castSound(Abilities.get(id)).name !== `ab_${id}`)).toEqual([]);
  });
  it('vorgeladen wird, was beim Wirken wirklich erklingt', () => {
    for (const [c, weapons] of Object.entries(CLASS_WEAPONS)) for (const w of weapons) {
      const ids = [`${w}_l1`, `${w}_h`, ...Classes.get(c as ClassId).abilities.slice(0, 4).map((x) => x.id)], kit = kitSounds({ defId: c, level: 60, setup: { weapon: w, abilities: ids.slice(2), ultimate: Classes.get(c as ClassId).ultimates[0]!.id } } as any);
      for (const id of ids) expect(kit, id).toContain(castSound(Abilities.get(id)).name);
    }
    for (const [i, r] of EXPEDITION_REGIONS.entries()) { for (const e of Regions.get(r).enemies) for (const id of Enemies.get(e.id).abilities) expect(regionSounds(r), id).toContain(castSound(Abilities.get(id)).name); for (const id of Enemies.get(BOSS_IDS[i]!).abilities) expect(bossSounds(BOSS_IDS[i]!), id).toContain(castSound(Abilities.get(id)).name); }
    expect(CORE).toContain('synergy');
  });
  it('alles Vorgeladene passt je Posten und zusammen in den Speicher, ganze Läufe samt Boss', () => {
    for (const [i, r] of EXPEDITION_REGIONS.entries()) for (const [c, weapons] of Object.entries(CLASS_WEAPONS)) for (const w of weapons) {
      const names = new Set([...START, ...kitSounds({ defId: c, level: 60, setup: null, look: { weapon: w } } as any), ...CORE, ...bossSounds(BOSS_IDS[i]!), ...regionSounds(r), ...RARE]), sum = {} as Record<Post, number>; for (const n of names) { const p = postOf(n, c as ClassId); sum[p] = (sum[p] ?? 0) + decoded(n) / MIB; }
      for (const [p, n] of Object.entries(sum)) expect(n, `${r}/${c}/${w}: ${p}`).toBeLessThan(CAPS[p as Post]); expect(Object.values(sum).reduce((x, y) => x + y, 0)).toBeLessThan(TOTAL);
    }
    expect((TOTAL + 3 + 3 + 10) * MIB).toBeLessThan(60e6); // dazu Hall, Stimme und Musik
  });
  it('das Titelbild lädt unter 0,1 MB, alles Vorgeladene eines Gebiets ist sofort oder auf Bedarf da', () => {
    expect(START.flatMap((n) => MANIFEST.sfx[n]!).reduce((s, f) => s + size(f), 0)).toBeLessThan(100_000); for (const r of EXPEDITION_REGIONS) for (const n of placeSounds(r)) expect(SOUNDS[n]?.load, n).not.toBe('stream');
  });
  it('die Listen nennen jede Musikdatei, und keine Datei liegt unbenutzt im Ordner', () => {
    const listed = new Set([...Object.values(MANIFEST.sfx).flat(), ...Object.values(MANIFEST.voice), ...Object.values(MANIFEST.ambience), ...Object.values(PIECES).flatMap((p) => p.files)]), found = readdirSync(`${root}public/audio`, { recursive: true, encoding: 'utf8' }).filter((f) => /\.\w+$/.test(f)); expect(found.filter((f) => !listed.has(f))).toEqual([]);
  });
});
