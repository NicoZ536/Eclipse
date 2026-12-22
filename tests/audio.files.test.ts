import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { UNVOICED, collectLines } from '../tools/voicelines';
import { ABILITY_ALIAS, ELEMENT_SOUND, FAMILIES, FX_SOUND, LOOT_SOUND, USE_SOUND, castSound, impactSound } from '../src/audio/cues';
import { MANIFEST } from '../src/audio/manifest';
import { TARGET, THROTTLE, fileGain, synthGain } from '../src/audio/mix';
import { FILE_LOUDNESS, SYNTH_LOUDNESS } from '../src/audio/levels';
import { RECIPES as SYNTH } from '../src/audio/synth';
import { SFX_BYTES } from '../src/audio/player';
import { CORE, bossSounds, kitSounds, regionSounds } from '../src/audio/preload';
import { voiceKey } from '../src/audio/speech';
import { STEP_SOUNDS } from '../src/audio/steps';
import { RECIPES } from '../src/audio/synth';
import { ZONE_SOUND } from '../src/audio/zones';
import { BOSS_IDS, CLASS_WEAPONS, ELEMENTS, EXPEDITION_REGIONS, GROUND, type ClassId, type RegionId } from '../src/contracts/ids';
import { Abilities, Classes, Enemies, Regions } from '../src/sim/registry';

const root = fileURLToPath(new URL('..', import.meta.url)), size = (f: string) => statSync(`${root}public/audio/${f}`).size;
const known = (n: string) => !!MANIFEST.sfx[n]?.length || n in RECIPES;
/** Sekunden bei 96 kbit/s */ const seconds = (n: string) => (MANIFEST.sfx[n] ?? []).reduce((s, f) => s + size(f) / 12000, 0);

describe('Audiodateien', () => {
  it('jede Datei im Verzeichnis existiert, ist MP3 und hat eine brauchbare Größe', () => {
    const all: [string, number, number][] = [...Object.values(MANIFEST.sfx).flat().map((f): [string, number, number] => [f, 1_000, 100_000]), ...Object.values(MANIFEST.voice).map((f): [string, number, number] => [f, 5_000, 250_000]), ...Object.values(MANIFEST.ambience).map((f): [string, number, number] => [f, 100_000, 800_000]), ...Object.values(MANIFEST.music).map((f): [string, number, number] => [f, 50_000, 6_000_000])];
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
    const names = [...CORE, ...STEP_SOUNDS, ...Object.values(ELEMENT_SOUND), ...ELEMENTS.map(impactSound), ...Object.values(LOOT_SOUND), ...Object.values(USE_SOUND).filter((n) => n !== null), ...Object.values(FX_SOUND).flatMap((s) => [s[0], ...(s[3] ? [s[3]] : [])]), ...Object.values(ZONE_SOUND).flatMap((s) => [s.name, ...(s.fallback ? [s.fallback] : [])]),
      ...Object.values(ABILITY_ALIAS).map((a) => `ab_${a}`), ...FAMILIES.flatMap((f) => ['attack', 'hurt', 'death'].map((k) => `en_${f}_${k}`)), ...BOSS_IDS.flatMap((b) => ['roar', 'phase', 'death'].map((k) => `boss_${b}_${k}`)), ...BOSS_IDS.flatMap(bossSounds), ...(['hub', ...EXPEDITION_REGIONS] as RegionId[]).flatMap(regionSounds), ...Object.values(CLASS_WEAPONS).flat().map((w) => `wp_${w}`)];
    expect([...new Set(names)].filter((n) => !known(n!))).toEqual([]);
  });
  it('jeder wörtlich genannte Name im Code hat Datei oder Rezept', () => {
    const src = readdirSync(`${root}src/audio`).map((f) => readFileSync(`${root}src/audio/${f}`, 'utf8')).join('\n'), ui = [...readFileSync(`${root}src/contracts/app.ts`, 'utf8').matchAll(/ui\(sound: ([^)]+)\)/g)][0]![1]!;
    const names = [...src.matchAll(/(?:cue\((?:[^'(),]*\? )?|name: |fallback: |buffer\()'([a-z_]+)'/g), ...ui.matchAll(/'([a-z]+)'/g)].map((m) => m[1]!); expect(names.length).toBeGreaterThan(30); expect(names.filter((n) => !known(n))).toEqual([]);
  });
  it('jede Datei wird irgendwo ausgelöst und hat eine Lautstärke', () => {
    const src = ['src/audio', 'src/contracts'].flatMap((d) => readdirSync(`${root}${d}`).filter((f) => f !== 'manifest.ts' && f !== 'mix.ts' && f !== 'levels.ts').map((f) => readFileSync(`${root}${d}/${f}`, 'utf8'))).join('\n');
    const pattern = /^(imp|en|boss|wp)_/; for (const n of Object.keys(MANIFEST.sfx)) { expect(TARGET[n], n).toBeDefined(); if (n.startsWith('ab_')) expect(Abilities.find(n.slice(3)), n).toBeTruthy(); else if (!pattern.test(n)) expect(src.includes(`'${n}'`), n).toBe(true); }
    for (const n of [...Object.keys(TARGET), ...Object.keys(THROTTLE)]) expect(known(n), n).toBe(true);
  });
  it('jede Variante ist gemessen und jeder Ersatzklang auch', () => {
    for (const [n, f] of Object.entries(MANIFEST.sfx)) expect(FILE_LOUDNESS[n]?.filter(Number.isFinite), n).toHaveLength(f.length); expect(Object.keys(FILE_LOUDNESS).sort()).toEqual(Object.keys(MANIFEST.sfx).sort()); expect(Object.keys(SYNTH_LOUDNESS).sort()).toEqual(Object.keys(SYNTH).sort());
  });
  it('im Spiel stehen alle Klänge im Verhältnis', () => {
    const loud = (n: string) => MANIFEST.sfx[n]!.map((f, i) => FILE_LOUDNESS[n]![i]! + 20 * Math.log10(fileGain(f))), quiet = (n: string) => Math.min(...loud(n)), top = (n: string) => Math.max(...loud(n)), names = Object.keys(MANIFEST.sfx);
    for (const n of names) expect(top(n) - quiet(n), `Varianten von ${n}`).toBeLessThan(0.2); // Zufall wählt die Variante, nie die Lautstärke
    const ults = [...Object.keys(CLASS_WEAPONS)].flatMap((c) => Classes.get(c as ClassId).ultimates.map((u) => `ab_${u.id}`)), weapons = Object.values(CLASS_WEAPONS).flat().map((w) => `wp_${w}`);
    expect(Math.max(...ults.map(top)) - Math.min(...ults.map(quiet))).toBeLessThan(0.5); expect(Math.max(...weapons.map(top)) - Math.min(...weapons.map(quiet))).toBeLessThan(2.5);
    for (const order of [['hover', 'step', 'gold', 'item', 'item_rare', 'item_epic', 'legendary', 'item_mythic', 'hit_heavy', 'parry', 'eclipse_blast'], ['en_beast_hurt', 'en_beast_attack', 'hit', 'warn', 'boss_hollow_stag_roar', 'boss_hollow_stag_death'], ['click', 'swing_light', 'swing_heavy', 'hit', 'ult']]) for (let i = 1; i < order.length; i++) expect(quiet(order[i]!), `${order[i]} über ${order[i - 1]}`).toBeGreaterThan(top(order[i - 1]!));
    for (const n of Object.keys(SYNTH)) if (MANIFEST.sfx[n]) { const d = SYNTH_LOUDNESS[n]! + 20 * Math.log10(synthGain(n)) - top(n); expect(d, `Ersatz für ${n}`).toBeLessThan(1); if (!n.startsWith('step')) expect(d, `Ersatz für ${n}`).toBeGreaterThan(-6); }
  });
  it('Bodenarten sind vollständig vertont', () => { expect(Object.keys(GROUND)).toHaveLength(11); expect(STEP_SOUNDS).toHaveLength(6); });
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
  it('alles Vorgeladene passt zusammen in den Speicher', () => {
    const kits = (Object.keys(CLASS_WEAPONS) as ClassId[]).map((c) => kitSounds({ defId: c, level: 60, setup: null, look: { weapon: CLASS_WEAPONS[c][0] } } as any)); let worst = 0;
    for (const [i, r] of EXPEDITION_REGIONS.entries()) for (const k of kits) worst = Math.max(worst, [...new Set([...CORE, ...regionSounds(r), ...bossSounds(BOSS_IDS[i]!), ...k])].reduce((s, n) => s + seconds(n), 0));
    expect(worst * 48000 * 4).toBeLessThan(SFX_BYTES); // 48 kHz, 32 Bit, mono
  });
});
